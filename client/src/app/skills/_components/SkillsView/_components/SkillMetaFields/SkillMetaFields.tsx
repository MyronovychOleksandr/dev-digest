/* SkillMetaFields — name, description and type; shared by the editor, the
   create modal and the import preview. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { FormField, SelectInput, TextInput } from "@devdigest/ui";
import type { SkillType } from "@devdigest/shared";
import { MAX_DESCRIPTION_CHARS, SKILL_TYPES } from "../../constants";
import { validateDraft, type SkillDraft } from "../../helpers";
import { s } from "./styles";

export function SkillMetaFields({
  draft,
  onChange,
  showErrors = true,
}: {
  draft: SkillDraft;
  onChange: (patch: Partial<SkillDraft>) => void;
  /** Off for an untouched empty form, so it does not open in red. */
  showErrors?: boolean;
}) {
  const t = useTranslations("skills");
  const errors = showErrors ? validateDraft(draft) : {};
  const error = (key: string) => (
    <span style={s.error}>{t(`form.errors.${key}`, { max: MAX_DESCRIPTION_CHARS })}</span>
  );

  return (
    <>
      <FormField
        label={t("form.name")}
        required
        hint={errors.name ? error(errors.name) : t("form.nameHint")}
      >
        <TextInput
          value={draft.name}
          onChange={(name) => onChange({ name })}
          placeholder={t("form.namePlaceholder")}
          aria-label={t("form.name")}
          mono
        />
      </FormField>
      <FormField
        label={t("form.description")}
        required
        hint={errors.description ? error(errors.description) : t("form.descriptionHint")}
      >
        <TextInput
          value={draft.description}
          onChange={(description) => onChange({ description })}
          placeholder={t("form.descriptionPlaceholder")}
          aria-label={t("form.description")}
        />
      </FormField>
      <FormField label={t("form.type")}>
        <SelectInput
          value={draft.type}
          onChange={(type) => onChange({ type: type as SkillType })}
          options={SKILL_TYPES.map((type) => ({ value: type, label: t(`type.${type}`) }))}
        />
      </FormField>
    </>
  );
}
