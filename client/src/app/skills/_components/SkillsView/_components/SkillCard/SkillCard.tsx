/* SkillCard — one row of the skill list: name, description, type, source and
   the global enabled switch. */
"use client";

import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge, Toggle } from "@devdigest/ui";
import type { Skill } from "@devdigest/shared";
import { SkillTypeBadge } from "../../../../../../components/skill-type-badge";
import { needsVetting } from "../../helpers";
import { s } from "./styles";

export function SkillCard({
  skill,
  active,
  onOpen,
  onToggle,
}: {
  skill: Skill;
  active: boolean;
  onOpen: () => void;
  onToggle: (enabled: boolean) => void;
}) {
  const t = useTranslations("skills");
  // An imported skill is switched on only inside it, after reading the body.
  const locked = needsVetting(skill);
  return (
    <div onClick={onOpen} style={s.card(active, skill.enabled)}>
      <div style={s.headerRow}>
        <Link
          href={`/skills/${skill.id}`}
          className="mono"
          style={s.name}
          onClick={(e) => e.stopPropagation()}
        >
          {skill.name}
        </Link>
        <div
          onClick={(e) => e.stopPropagation()}
          title={locked ? t("card.lockedToggle") : t("card.enabledToggle")}
          style={locked ? s.lockedToggle : undefined}
        >
          <Toggle
            on={skill.enabled}
            onChange={onToggle}
            size={14}
            disabled={locked}
            aria-label={skill.name}
          />
        </div>
      </div>
      <div style={s.description}>{skill.description}</div>
      <div style={s.metaRow}>
        <SkillTypeBadge type={skill.type} />
        <span style={s.source}>{t(`source.${skill.source}`)}</span>
        {needsVetting(skill) && (
          <span title={t("card.vettingTitle")}>
            <Badge color="var(--warn)" bg="var(--warn-bg)" icon="AlertTriangle">
              {t("card.needsVetting")}
            </Badge>
          </span>
        )}
      </div>
    </div>
  );
}
