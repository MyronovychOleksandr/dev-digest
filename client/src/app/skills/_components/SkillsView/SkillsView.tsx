/* SkillsView — /skills and /skills/:id: skill list on the left, the selected
   skill's editor on the right, plus the create and import modals. */
"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, Dropdown, EmptyState, ErrorState, Skeleton, TextInput } from "@devdigest/ui";
import { AppShell } from "../../../../components/app-shell";
import { useSkill, useSkills, useUpdateSkill } from "../../../../lib/hooks/skills";
import { CreateSkillModal } from "./_components/CreateSkillModal";
import { ImportSkillModal } from "./_components/ImportSkillModal";
import { SkillCard } from "./_components/SkillCard";
import { SkillEditor } from "./_components/SkillEditor";
import { filterSkills } from "./helpers";
import { s } from "./styles";

export function SkillsView({ selectedId }: { selectedId?: string }) {
  const t = useTranslations("skills");
  const router = useRouter();
  const { data: skills, isLoading, isError, refetch } = useSkills();
  const selected = useSkill(selectedId);
  const update = useUpdateSkill();
  const [query, setQuery] = React.useState("");
  const [modal, setModal] = React.useState<"create" | "import" | null>(null);

  const list = filterSkills(skills ?? [], query);
  const open = (id: string) => router.push(`/skills/${id}`);
  const crumb = [
    { label: t("page.crumbLab") },
    { label: t("page.crumbSkills"), href: "/skills" },
    ...(selected.data ? [{ label: selected.data.name }] : []),
  ];

  const renderMain = () => {
    if (selectedId) {
      if (selected.data) return <SkillEditor key={selected.data.id} skill={selected.data} />;
      if (selected.isError) {
        return (
          <ErrorState
            title={t("detail.notFound")}
            body={t("detail.loadError")}
            onRetry={() => selected.refetch()}
          />
        );
      }
      return (
        <div style={s.pad}>
          <Skeleton height={24} width={240} />
          <Skeleton height={200} />
        </div>
      );
    }
    if (skills && skills.length === 0) {
      return (
        <EmptyState
          icon="Sparkles"
          title={t("page.empty.title")}
          body={t("page.empty.body")}
          cta={t("page.empty.cta")}
          onCta={() => setModal("create")}
        />
      );
    }
    return (
      <EmptyState
        icon="Sparkles"
        title={t("page.selectPrompt.title")}
        body={t("page.selectPrompt.body")}
      />
    );
  };

  return (
    <AppShell crumb={crumb}>
      {modal === "create" && <CreateSkillModal onClose={() => setModal(null)} onCreated={open} />}
      {modal === "import" && <ImportSkillModal onClose={() => setModal(null)} onImported={open} />}
      <div style={s.layout}>
        <div style={s.listPanel}>
          <div style={s.listHeader}>
            <div style={s.titleRow}>
              <h1 style={s.title}>{t("page.heading")}</h1>
              <Dropdown
                width={220}
                align="right"
                trigger={
                  <Button kind="primary" size="sm" icon="Plus" iconRight="ChevronDown">
                    {t("page.addSkill")}
                  </Button>
                }
                items={[
                  { label: t("page.menu.fromFile"), icon: "Upload", onClick: () => setModal("import") },
                  { label: t("page.menu.fromScratch"), icon: "Edit", onClick: () => setModal("create") },
                ]}
              />
            </div>
            <TextInput
              value={query}
              onChange={setQuery}
              placeholder={t("page.filterPlaceholder")}
              aria-label={t("page.filterPlaceholder")}
            />
          </div>
          <div style={s.list}>
            {isLoading && <Skeleton height={90} />}
            {isError && <ErrorState body={t("page.loadError")} onRetry={() => refetch()} />}
            {skills && skills.length > 0 && list.length === 0 && (
              <p style={s.noMatch}>{t("page.noMatch")}</p>
            )}
            {list.map((skill) => (
              <SkillCard
                key={skill.id}
                skill={skill}
                active={skill.id === selectedId}
                onOpen={() => open(skill.id)}
                onToggle={(enabled) => update.mutate({ id: skill.id, patch: { enabled } })}
              />
            ))}
          </div>
        </div>
        <div style={s.main}>{renderMain()}</div>
      </div>
    </AppShell>
  );
}
