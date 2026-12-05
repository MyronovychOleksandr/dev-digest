import type { Skill, SkillType } from "@devdigest/shared";
import {
  IMPORT_EXTENSIONS,
  MAX_BODY_CHARS,
  MAX_DESCRIPTION_CHARS,
  MAX_UPLOAD_BYTES,
  SKILL_NAME_PATTERN,
} from "./constants";

/** The editable part of a skill. */
export interface SkillDraft {
  name: string;
  description: string;
  type: SkillType;
  body: string;
}

export const EMPTY_DRAFT: SkillDraft = { name: "", description: "", type: "custom", body: "" };

export function toDraft(s: SkillDraft): SkillDraft {
  return { name: s.name, description: s.description, type: s.type, body: s.body };
}

export function isSameDraft(a: SkillDraft, b: SkillDraft): boolean {
  return (
    a.name === b.name && a.description === b.description && a.type === b.type && a.body === b.body
  );
}

/** Message keys (under `skills.form.errors`) for the fields that are invalid. */
export interface DraftErrors {
  name?: "name";
  description?: "descriptionRequired" | "descriptionTooLong";
  body?: "bodyRequired" | "bodyTooLong";
}

export function validateDraft(d: SkillDraft): DraftErrors {
  const errors: DraftErrors = {};
  if (!SKILL_NAME_PATTERN.test(d.name)) errors.name = "name";
  const description = d.description.trim();
  if (!description) errors.description = "descriptionRequired";
  else if (description.length > MAX_DESCRIPTION_CHARS) errors.description = "descriptionTooLong";
  if (!d.body.trim()) errors.body = "bodyRequired";
  else if (d.body.length > MAX_BODY_CHARS) errors.body = "bodyTooLong";
  return errors;
}

export function isValidDraft(d: SkillDraft): boolean {
  return Object.keys(validateDraft(d)).length === 0;
}

/** An imported skill nobody has switched on yet. */
export function needsVetting(s: Pick<Skill, "source" | "enabled">): boolean {
  return s.source === "imported_file" && !s.enabled;
}

export function filterSkills(skills: Skill[], query: string): Skill[] {
  const q = query.trim().toLowerCase();
  if (!q) return skills;
  return skills.filter(
    (s) => s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q),
  );
}

/** Rough size hint while typing; the run trace records the counted value. */
export function approxTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/** Client-side check before uploading; the API enforces the same limits. */
export function uploadProblem(file: File): "wrongType" | "tooLarge" | null {
  const name = file.name.toLowerCase();
  if (!IMPORT_EXTENSIONS.some((ext) => name.endsWith(ext))) return "wrongType";
  return file.size > MAX_UPLOAD_BYTES ? "tooLarge" : null;
}

export function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
