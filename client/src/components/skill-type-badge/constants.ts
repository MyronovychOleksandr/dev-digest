import type { SkillType } from "@devdigest/shared";

/** Theme token per skill type. */
export const SKILL_TYPE_COLOR: Record<SkillType, string> = {
  rubric: "var(--accent-text)",
  convention: "var(--ok)",
  security: "var(--crit)",
  custom: "var(--text-secondary)",
};
