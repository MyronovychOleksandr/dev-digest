/** Constants for the skills module. */

export const INITIAL_SKILL_VERSION = 1;

/** kebab-case, 2–64 characters. */
export const SKILL_NAME_PATTERN = /^[a-z0-9][a-z0-9-]{1,63}$/;
export const MAX_SKILL_NAME_CHARS = 64;
export const MAX_SKILL_DESCRIPTION_CHARS = 300;
export const MAX_SKILL_BODY_CHARS = 32_000;

/** Unique index on (workspace_id, name), see db/schema/skills.ts. */
export const SKILL_NAME_UNIQUE_INDEX = 'skills_workspace_name_uq';

/** Fallback when no name can be derived from an upload. */
export const FALLBACK_SKILL_NAME = 'imported-skill';

// ---- import limits ---------------------------------------------------------

export const MAX_UPLOAD_BYTES = 1_048_576;
export const MAX_ARCHIVE_ENTRIES = 200;
export const MAX_MARKDOWN_BYTES = 65_536;
/** Request body limit of the preview route: base64 of the largest upload, plus JSON. */
export const IMPORT_BODY_LIMIT_BYTES = 2_097_152;

/** The one file read from a .zip (compared case-insensitively). */
export const SKILL_FILE_NAME = 'skill.md';
