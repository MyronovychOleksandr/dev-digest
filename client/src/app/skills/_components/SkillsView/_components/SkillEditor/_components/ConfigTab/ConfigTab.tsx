/* ConfigTab — edit, enable and delete one skill. */
"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, FormField, Textarea, Toggle } from "@devdigest/ui";
import type { Skill } from "@devdigest/shared";
import { useDeleteSkill, useUpdateSkill } from "../../../../../../../../lib/hooks/skills";
import { useToast } from "../../../../../../../../lib/toast";
import { MAX_BODY_CHARS } from "../../../../constants";
import {
  approxTokens,
  isSameDraft,
  isValidDraft,
  needsVetting,
  toDraft,
  validateDraft,
  type SkillDraft,
} from "../../../../helpers";
import { SkillMetaFields } from "../../../SkillMetaFields";
import { s } from "./styles";

export function ConfigTab({
  skill,
  draft,
  onDraft,
}: {
  skill: Skill;
  draft: SkillDraft;
  onDraft: (draft: SkillDraft) => void;
}) {
  const t = useTranslations("skills");
  const router = useRouter();
  const toast = useToast();
  // Separate mutations, so toggling does not put the Save button in "saving".
  const save = useUpdateSkill();
  const toggle = useUpdateSkill();
  const del = useDeleteSkill();

  const patch = (p: Partial<SkillDraft>) => onDraft({ ...draft, ...p });
  const dirty = !isSameDraft(draft, toDraft(skill));
  const bodyError = validateDraft(draft).body;

  const submit = () =>
    save.mutate(
      { id: skill.id, patch: draft },
      {
        onSuccess: (saved) => {
          onDraft(toDraft(saved));
          toast.success(t("config.saved", { version: saved.version }));
        },
      },
    );

  const remove = () => {
    if (!window.confirm(t("config.deleteConfirm", { name: skill.name }))) return;
    del.mutate(skill.id, { onSuccess: () => router.push("/skills") });
  };

  return (
    <>
      <div style={s.titleRow}>
        <h3 style={s.title}>{t("config.title")}</h3>
        <label style={s.enabled}>
          {t("config.enabled")}
          <Toggle
            on={skill.enabled}
            onChange={(enabled) => toggle.mutate({ id: skill.id, patch: { enabled } })}
            size={16}
          />
        </label>
      </div>
      {needsVetting(skill) && <div style={s.notice}>{t("config.vettingNotice")}</div>}

      <SkillMetaFields draft={draft} onChange={patch} />
      <FormField
        label={t("form.body")}
        required
        hint={
          bodyError ? (
            <span style={s.error}>{t(`form.errors.${bodyError}`, { max: MAX_BODY_CHARS })}</span>
          ) : (
            t("form.bodyHint")
          )
        }
        right={
          <span className="mono" style={s.tokens}>
            {t("form.tokens", { count: approxTokens(draft.body) })}
          </span>
        }
      >
        <Textarea
          value={draft.body}
          onChange={(body) => patch({ body })}
          placeholder={t("form.bodyPlaceholder")}
          rows={18}
          mono
        />
      </FormField>

      <div style={s.actions}>
        <Button
          kind="primary"
          icon="Check"
          onClick={submit}
          disabled={!dirty || !isValidDraft(draft) || save.isPending}
        >
          {save.isPending ? t("config.saving") : t("config.save")}
        </Button>
        <Button kind="ghost" onClick={() => onDraft(toDraft(skill))} disabled={!dirty}>
          {t("config.reset")}
        </Button>
      </div>

      <div style={s.danger}>
        <div style={s.dangerText}>
          <div style={s.dangerTitle}>{t("config.deleteTitle")}</div>
          <div style={s.dangerBody}>{t("config.deleteBody")}</div>
        </div>
        <Button kind="danger" size="sm" icon="Trash" onClick={remove} disabled={del.isPending}>
          {t("config.delete")}
        </Button>
      </div>
    </>
  );
}
