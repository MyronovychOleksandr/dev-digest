/* CreateSkillModal — write a skill from scratch. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Button, FormField, Modal, Textarea } from "@devdigest/ui";
import { useCreateSkill } from "../../../../../../lib/hooks/skills";
import { MODAL_WIDTH } from "../../constants";
import { EMPTY_DRAFT, isValidDraft, type SkillDraft } from "../../helpers";
import { SkillMetaFields } from "../SkillMetaFields";
import { s } from "./styles";

export function CreateSkillModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const t = useTranslations("skills");
  const create = useCreateSkill();
  const [draft, setDraft] = React.useState<SkillDraft>(EMPTY_DRAFT);
  const patch = (p: Partial<SkillDraft>) => setDraft((d) => ({ ...d, ...p }));

  const submit = () =>
    create.mutate(
      { ...draft, source: "manual" },
      {
        onSuccess: (skill) => {
          onClose();
          onCreated(skill.id);
        },
      },
    );

  return (
    <Modal
      width={MODAL_WIDTH}
      title={t("create.title")}
      subtitle={t("create.subtitle")}
      onClose={onClose}
      footer={
        <div style={s.footer}>
          <Button kind="ghost" onClick={onClose}>
            {t("create.cancel")}
          </Button>
          <Button
            kind="primary"
            icon="Plus"
            onClick={submit}
            disabled={!isValidDraft(draft) || create.isPending}
          >
            {create.isPending ? t("create.creating") : t("create.create")}
          </Button>
        </div>
      }
    >
      <div style={s.body}>
        <SkillMetaFields draft={draft} onChange={patch} showErrors={draft !== EMPTY_DRAFT} />
        <FormField label={t("form.body")} required hint={t("form.bodyHint")}>
          <Textarea
            value={draft.body}
            onChange={(body) => patch({ body })}
            placeholder={t("form.bodyPlaceholder")}
            rows={10}
            mono
          />
        </FormField>
      </div>
    </Modal>
  );
}
