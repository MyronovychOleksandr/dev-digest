/* SkillsTab — which skills an agent uses and in what order. Every change is
   saved at once. */
"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Badge,
  Button,
  Checkbox,
  EmptyState,
  ErrorState,
  Icon,
  Skeleton,
  TextInput,
} from "@devdigest/ui";
import type { Agent } from "@devdigest/shared";
import { SkillTypeBadge } from "../../../../../../../components/skill-type-badge";
import { useAgentSkillLinks, useSetAgentSkillLinks } from "../../../../../../../lib/hooks/agents";
import { useSkills } from "../../../../../../../lib/hooks/skills";
import { filterRows, moveLink, setEnabled, toLinks, toRows, type LinkInput } from "./helpers";
import { s } from "./styles";

export function SkillsTab({ agent }: { agent: Agent }) {
  const t = useTranslations("agents");
  const router = useRouter();
  const skills = useSkills();
  const links = useAgentSkillLinks(agent.id);
  const save = useSetAgentSkillLinks(agent.id);
  const [query, setQuery] = React.useState("");
  const dragged = React.useRef<string | null>(null);

  if (skills.isError || links.isError) {
    return (
      <ErrorState
        body={t("skills.loadError")}
        onRetry={() => {
          void skills.refetch();
          void links.refetch();
        }}
      />
    );
  }
  if (!skills.data || !links.data) return <Skeleton height={160} />;
  if (skills.data.length === 0) {
    return (
      <EmptyState
        icon="Sparkles"
        title={t("skills.emptyTitle")}
        body={t("skills.emptyBody")}
        cta={t("skills.emptyCta")}
        onCta={() => router.push("/skills")}
      />
    );
  }

  const rows = toRows(skills.data, links.data);
  const current = toLinks(rows);
  // Positions in a filtered list would be misleading, so reordering pauses.
  const canReorder = query.trim() === "";
  const apply = (next: LinkInput[]) => {
    if (next !== current) save.mutate(next);
  };

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <h2 style={s.title}>{t("skills.title")}</h2>
        <Badge color="var(--accent-text)" bg="var(--accent-bg)">
          {t("skills.enabledCount", {
            linked: current.filter((l) => l.enabled).length,
            total: rows.length,
          })}
        </Badge>
        <div style={s.filter}>
          <TextInput
            value={query}
            onChange={setQuery}
            placeholder={t("skills.filterPlaceholder")}
            aria-label={t("skills.filterPlaceholder")}
          />
        </div>
      </div>
      <p style={s.hint}>{canReorder ? t("skills.orderHint") : t("skills.filteredHint")}</p>
      <ul style={s.list}>
        {filterRows(rows, query).map(({ skill, linked, enabled }) => {
          const position = current.findIndex((l) => l.skill_id === skill.id);
          const movable = linked && canReorder;
          return (
            <li
              key={skill.id}
              data-testid="skill-row"
              style={s.row(enabled)}
              draggable={movable}
              onDragStart={(e) => {
                dragged.current = skill.id;
                e.dataTransfer?.setData("text/plain", skill.id);
              }}
              onDragEnd={() => {
                dragged.current = null;
              }}
              onDragOver={(e) => {
                if (movable && dragged.current) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = dragged.current;
                dragged.current = null;
                if (movable && id) apply(moveLink(current, id, position));
              }}
            >
              <span style={s.handle(movable)} aria-hidden>
                <Icon.Menu size={14} />
              </span>
              <Checkbox
                checked={enabled}
                onChange={(on) => apply(setEnabled(current, skill.id, on))}
                label={
                  <span className="mono" style={s.name}>
                    {skill.name}
                  </span>
                }
              />
              <span style={s.spacer} />
              {!skill.enabled && (
                <Badge color="var(--warn)" bg="var(--warn-bg)">
                  {t("skills.disabledGlobally")}
                </Badge>
              )}
              <SkillTypeBadge type={skill.type} />
              <span style={s.moves}>
                {movable && (
                  <>
                    <Button
                      kind="tertiary"
                      size="sm"
                      icon="ArrowUp"
                      aria-label={t("skills.moveUp", { name: skill.name })}
                      disabled={position === 0}
                      onClick={() => apply(moveLink(current, skill.id, position - 1))}
                    />
                    <Button
                      kind="tertiary"
                      size="sm"
                      icon="ArrowDown"
                      aria-label={t("skills.moveDown", { name: skill.name })}
                      disabled={position === current.length - 1}
                      onClick={() => apply(moveLink(current, skill.id, position + 1))}
                    />
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
