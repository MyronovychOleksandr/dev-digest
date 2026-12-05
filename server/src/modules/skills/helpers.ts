import { unzipSync, type UnzipFileInfo } from 'fflate';
import { SkillType, type Skill, type SkillImportPreview, type SkillSource } from '@devdigest/shared';
import type { SkillRow } from '../../db/rows.js';
import { ValidationError } from '../../platform/errors.js';
import {
  FALLBACK_SKILL_NAME,
  MAX_ARCHIVE_ENTRIES,
  MAX_MARKDOWN_BYTES,
  MAX_SKILL_BODY_CHARS,
  MAX_SKILL_DESCRIPTION_CHARS,
  MAX_SKILL_NAME_CHARS,
  MAX_UPLOAD_BYTES,
  SKILL_FILE_NAME,
  SKILL_NAME_UNIQUE_INDEX,
} from './constants.js';

/**
 * Pure helpers for the skills module: row ⇄ DTO mapping and upload parsing.
 * No I/O: an archive is only ever read in memory, and nothing in it runs.
 */

/** True for the database error of a skill name already used in the workspace. */
export function isSkillNameTaken(err: unknown): boolean {
  // Drizzle wraps the driver's error in `cause`.
  const cause = (err as { cause?: { code?: string; constraint_name?: string } }).cause;
  return cause?.code === '23505' && cause.constraint_name === SKILL_NAME_UNIQUE_INDEX;
}

export function toSkillDto(row: SkillRow): Skill {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    type: row.type,
    source: row.source as SkillSource,
    body: row.body,
    enabled: row.enabled,
    version: row.version,
    evidence_files: row.evidenceFiles ?? null,
  };
}

// ---- upload parsing --------------------------------------------------------

/** Parse an uploaded `.md` or `.zip` into what the user reviews before saving. */
export function parseSkillUpload(filename: string, bytes: Uint8Array): SkillImportPreview {
  if (bytes.length > MAX_UPLOAD_BYTES) throw new ValidationError('The file is larger than 1 MB');
  const lower = filename.toLowerCase();
  if (lower.endsWith('.md')) {
    return parseMarkdown(bytes, filename, fileStem(filename), []);
  }
  if (lower.endsWith('.zip')) return parseArchive(filename, bytes);
  throw new ValidationError('Only .md and .zip files can be imported');
}

function parseArchive(filename: string, bytes: Uint8Array): SkillImportPreview {
  if (hasEncryptedEntry(bytes)) throw new ValidationError('Encrypted archives are not supported');

  // First pass lists the entries without decompressing any of them.
  const entries = readZip(bytes, () => false).entries;
  const chosen = chooseSkillEntry(entries);
  if (chosen.originalSize > MAX_MARKDOWN_BYTES) {
    throw new ValidationError(`${chosen.name} is larger than 64 KB`);
  }
  // Second pass decompresses that one entry; everything else stays unread.
  const content = readZip(bytes, (f) => f.name === chosen.name).files[chosen.name];
  if (!content) throw new ValidationError('The archive is damaged');

  const folder = pathParts(chosen.name).slice(0, -1).pop();
  const isSkillFile = baseName(chosen.name).toLowerCase() === SKILL_FILE_NAME;
  const fallbackName = isSkillFile ? (folder ?? fileStem(filename)) : fileStem(chosen.name);
  const ignored = entries.filter((e) => e !== chosen).map((e) => e.name);
  return parseMarkdown(content, chosen.name, fallbackName, ignored);
}

function readZip(bytes: Uint8Array, extract: (file: UnzipFileInfo) => boolean) {
  const entries: UnzipFileInfo[] = [];
  try {
    const files = unzipSync(bytes, {
      filter: (file) => {
        if (/[\\/]$/.test(file.name)) return false; // directory
        entries.push(file);
        if (entries.length > MAX_ARCHIVE_ENTRIES) {
          throw new ValidationError(`The archive has more than ${MAX_ARCHIVE_ENTRIES} files`);
        }
        return extract(file);
      },
    });
    return { entries, files };
  } catch (err) {
    if (err instanceof ValidationError) throw err;
    throw new ValidationError('The archive is damaged or uses an unsupported format');
  }
}

/** Exactly one SKILL.md; failing that, exactly one markdown file. */
function chooseSkillEntry(entries: UnzipFileInfo[]): UnzipFileInfo {
  // macOS archives carry `__MACOSX/._name.md` metadata twins.
  const candidates = entries.filter((e) => pathParts(e.name)[0] !== '__MACOSX');
  const named = candidates.filter((e) => baseName(e.name).toLowerCase() === SKILL_FILE_NAME);
  if (named.length > 1) throw new ValidationError('The archive has more than one SKILL.md');
  if (named[0]) return named[0];
  const markdown = candidates.filter((e) => e.name.toLowerCase().endsWith('.md'));
  if (markdown.length === 1) return markdown[0]!;
  throw new ValidationError('The archive needs a SKILL.md (or exactly one .md file)');
}

const END_OF_CENTRAL_DIRECTORY = 0x06054b50;
const CENTRAL_DIRECTORY_ENTRY = 0x02014b50;

/**
 * fflate does not report encryption, so read the "encrypted" bit of each central
 * directory entry. A structure this cannot follow is left for unzip to reject.
 */
function hasEncryptedEntry(bytes: Uint8Array): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let end = bytes.length - 22; end >= 0 && end >= bytes.length - 22 - 0xffff; end--) {
    if (view.getUint32(end, true) !== END_OF_CENTRAL_DIRECTORY) continue;
    const count = view.getUint16(end + 10, true);
    let at = view.getUint32(end + 16, true);
    for (let i = 0; i < count && at + 46 <= bytes.length; i++) {
      if (view.getUint32(at, true) !== CENTRAL_DIRECTORY_ENTRY) return false;
      if (view.getUint16(at + 8, true) & 1) return true;
      at += 46 + view.getUint16(at + 28, true) + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    }
    return false;
  }
  return false;
}

function parseMarkdown(
  bytes: Uint8Array,
  sourcePath: string,
  fallbackName: string,
  ignoredFiles: string[],
): SkillImportPreview {
  if (bytes.length > MAX_MARKDOWN_BYTES) {
    throw new ValidationError(`${sourcePath} is larger than 64 KB`);
  }
  const text = decodeText(bytes);
  const { fields, body: rawBody } = splitFrontmatter(text);
  const body = rawBody.trim();
  if (!body) throw new ValidationError('The skill has no text');
  if (body.length > MAX_SKILL_BODY_CHARS) {
    throw new ValidationError(`The skill is longer than ${MAX_SKILL_BODY_CHARS} characters`);
  }

  const heading = /^#\s+(.+)$/m.exec(body)?.[1];
  const name =
    [fields.name, heading, fallbackName].map((c) => slugify(c ?? '')).find((s) => s.length >= 2) ??
    FALLBACK_SKILL_NAME;
  const description = (fields.description ?? '').slice(0, MAX_SKILL_DESCRIPTION_CHARS);
  const type = SkillType.safeParse(fields.type?.toLowerCase());

  return {
    name,
    description,
    type: type.success ? type.data : 'custom',
    body,
    source_path: sourcePath,
    ignored_files: ignoredFiles,
    warnings: findWarnings(text),
  };
}

function decodeText(bytes: Uint8Array): string {
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new ValidationError('The file is not valid UTF-8 text');
  }
  if (text.includes('\0')) throw new ValidationError('The file is not a text file');
  return text.replace(/\r\n?/g, '\n');
}

type FrontmatterKey = 'name' | 'description' | 'type';

/**
 * Read `name`, `description` and `type` from a `---` block. Deliberately not a
 * YAML parser: plain `key: value` lines, plus `>` / `|` indented text.
 */
function splitFrontmatter(text: string): {
  fields: Partial<Record<FrontmatterKey, string>>;
  body: string;
} {
  const match = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(text);
  if (!match) return { fields: {}, body: text };

  const fields: Partial<Record<FrontmatterKey, string>> = {};
  const lines = match[1]!.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const pair = /^(name|description|type):\s*(.*)$/.exec(lines[i]!);
    if (!pair) continue;
    let value = pair[2]!.trim();
    if (/^[>|][+-]?$/.test(value)) {
      const folded: string[] = [];
      while (i + 1 < lines.length && /^(\s|$)/.test(lines[i + 1]!)) folded.push(lines[++i]!.trim());
      value = folded.filter(Boolean).join(' ');
    } else {
      value = value.replace(/^(["'])(.*)\1$/, '$2');
    }
    fields[pair[1] as FrontmatterKey] = value;
  }
  return { fields, body: text.slice(match[0].length) };
}

/** Zero-width, bidi-control, soft-hyphen and Unicode "tag" characters. */
const INVISIBLE_CHARS =
  /[­​-‏‪-‮⁠-⁤⁦-⁩﻿\u{E0000}-\u{E007F}]/u;

/** Things a reader would not see in a rendered preview, but the model would. */
function findWarnings(text: string): string[] {
  const warnings: string[] = [];
  if (INVISIBLE_CHARS.test(text)) {
    warnings.push('The file contains invisible or text-direction characters.');
  }
  if (text.includes('<!--')) {
    warnings.push('The file contains HTML comments, which a rendered preview hides.');
  }
  return warnings;
}

function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, MAX_SKILL_NAME_CHARS)
    .replace(/-+$/, '');
}

/** Zip entries use `/`, but Windows `Compress-Archive` writes `\`. */
function pathParts(path: string): string[] {
  return path.split(/[\\/]/);
}

function baseName(path: string): string {
  return pathParts(path).pop() ?? path;
}

function fileStem(path: string): string {
  return baseName(path).replace(/\.[^.]*$/, '');
}
