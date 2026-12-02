/* SkillTypeBadge — the coloured rubric / convention / security / custom chip. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@devdigest/ui";
import type { SkillType } from "@devdigest/shared";
import { SKILL_TYPE_COLOR } from "./constants";

export function SkillTypeBadge({ type }: { type: SkillType }) {
  const t = useTranslations("skills");
  return <Badge color={SKILL_TYPE_COLOR[type]}>{t(`type.${type}`)}</Badge>;
}
