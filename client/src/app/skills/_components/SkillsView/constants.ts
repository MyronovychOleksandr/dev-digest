import type { SkillType } from "@devdigest/shared";

export const SKILL_TYPES: readonly SkillType[] = ["rubric", "convention", "security", "custom"];

/* Mirrors the API limits (server/src/modules/skills/constants.ts). */
export const SKILL_NAME_PATTERN = /^[a-z0-9][a-z0-9-]{1,63}$/;
export const MAX_DESCRIPTION_CHARS = 300;
export const MAX_BODY_CHARS = 32_000;
export const MAX_UPLOAD_BYTES = 1_048_576;
export const IMPORT_EXTENSIONS = [".md", ".zip"] as const;

export const LIST_WIDTH = 290;
export const MODAL_WIDTH = 760;
