/* SkillEditor — one skill: header, Config / Preview tabs (state in ?tab=).
   The draft lives here so it survives switching tabs. Mount with key=skill.id. */
"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Badge, Tabs } from "@devdigest/ui";
import type { Skill } from "@devdigest/shared";
import { SkillTypeBadge } from "../../../../../../components/skill-type-badge";
import { toDraft, type SkillDraft } from "../../helpers";
import { SkillBodyView } from "../SkillBodyView";
import { ConfigTab } from "./_components/ConfigTab";
import { TABS } from "./constants";
import { s } from "./styles";

export function SkillEditor({ skill }: { skill: Skill }) {
  const t = useTranslations("skills");
  const router = useRouter();
  const tab = useSearchParams().get("tab") === "preview" ? "preview" : "config";
  const [draft, setDraft] = React.useState<SkillDraft>(() => toDraft(skill));

  return (
    <>
      <div style={s.header}>
        <h2 className="mono" style={s.name}>
          {skill.name}
        </h2>
        <SkillTypeBadge type={skill.type} />
        <Badge color="var(--text-secondary)" icon="GitCommit">
          {t("detail.version", { version: skill.version })}
        </Badge>
      </div>
      <div style={s.tabs}>
        <Tabs
          tabs={TABS.map((tb) => ({ key: tb.key, label: t(`detail.tabs.${tb.key}`), icon: tb.icon }))}
          value={tab}
          onChange={(next) => router.replace(`/skills/${skill.id}?tab=${next}`)}
          pad="0 24px"
        />
      </div>
      <div style={s.body}>
        <div style={s.content}>
          {tab === "preview" ? (
            <SkillBodyView body={draft.body} />
          ) : (
            <ConfigTab skill={skill} draft={draft} onDraft={setDraft} />
          )}
        </div>
      </div>
    </>
  );
}
