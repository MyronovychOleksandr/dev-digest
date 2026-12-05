/* ImportSkillModal — pick a .md / .zip, review what the server read from it,
   and only then save. The preview request writes nothing. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Button, FormField, Modal } from "@devdigest/ui";
import type { SkillImportPreview } from "@devdigest/shared";
import { useCreateSkill, useSkillImportPreview } from "../../../../../../lib/hooks/skills";
import { IMPORT_EXTENSIONS, MODAL_WIDTH } from "../../constants";
import { isValidDraft, readAsBase64, toDraft, uploadProblem, type SkillDraft } from "../../helpers";
import { SkillBodyView } from "../SkillBodyView";
import { SkillMetaFields } from "../SkillMetaFields";
import { s } from "./styles";

export function ImportSkillModal({
  onClose,
  onImported,
}: {
  onClose: () => void;
  onImported: (id: string) => void;
}) {
  const t = useTranslations("skills");
  const parse = useSkillImportPreview();
  const create = useCreateSkill();
  const [preview, setPreview] = React.useState<SkillImportPreview | null>(null);
  const [draft, setDraft] = React.useState<SkillDraft | null>(null);
  const [problem, setProblem] = React.useState<"wrongType" | "tooLarge" | "unreadable" | null>(null);

  const pick = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    // Clear the input so choosing the same file again fires another change.
    input.value = "";
    if (!file) return;
    parse.reset();
    const invalid = uploadProblem(file);
    setProblem(invalid);
    if (invalid) return;
    let content_base64: string;
    try {
      content_base64 = await readAsBase64(file);
    } catch {
      setProblem("unreadable");
      return;
    }
    parse.mutate(
      { filename: file.name, content_base64 },
      {
        onSuccess: (result) => {
          setPreview(result);
          setDraft(toDraft(result));
        },
      },
    );
  };

  const startOver = () => {
    setPreview(null);
    setDraft(null);
    parse.reset();
  };

  const submit = () => {
    if (!draft) return;
    create.mutate(
      { ...draft, source: "imported_file" },
      {
        onSuccess: (skill) => {
          onClose();
          onImported(skill.id);
        },
      },
    );
  };

  return (
    <Modal
      width={MODAL_WIDTH}
      title={t("import.title")}
      subtitle={t("import.subtitle")}
      onClose={onClose}
      footer={
        <div style={s.footer}>
          <Button kind="ghost" onClick={onClose}>
            {t("import.cancel")}
          </Button>
          {preview && (
            <Button kind="secondary" icon="Upload" onClick={startOver}>
              {t("import.otherFile")}
            </Button>
          )}
          <Button
            kind="primary"
            icon="Check"
            onClick={submit}
            disabled={!draft || !isValidDraft(draft) || create.isPending}
          >
            {create.isPending ? t("import.saving") : t("import.save")}
          </Button>
        </div>
      }
    >
      <div style={s.body}>
        {!preview || !draft ? (
          <>
            <FormField label={t("import.file")} hint={t("import.fileHint")}>
              <input
                type="file"
                accept={IMPORT_EXTENSIONS.join(",")}
                aria-label={t("import.file")}
                disabled={parse.isPending}
                onChange={(e) => void pick(e.target)}
              />
            </FormField>
            {parse.isPending && <p style={s.status}>{t("import.reading")}</p>}
            {problem && (
              <p role="alert" style={s.error}>
                {t(`import.${problem}`)}
              </p>
            )}
            {parse.isError && (
              <p role="alert" style={s.error}>
                {t("import.failed")}: {parse.error.message}
              </p>
            )}
          </>
        ) : (
          <>
            <div style={s.notice}>{t("import.untrustedNotice")}</div>
            <div className="mono" style={s.source}>
              {t("import.source", { path: preview.source_path })}
            </div>
            {preview.warnings.length > 0 && (
              <>
                <div style={s.listTitle}>{t("import.warnings")}</div>
                <ul style={s.list}>
                  {preview.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </>
            )}
            <SkillMetaFields draft={draft} onChange={(p) => setDraft({ ...draft, ...p })} />
            <FormField label={t("import.bodyLabel")}>
              <SkillBodyView body={draft.body} initialMode="raw" />
            </FormField>
            {preview.ignored_files.length > 0 && (
              <>
                <div style={s.listTitle}>
                  {t("import.ignored", { count: preview.ignored_files.length })}
                </div>
                <ul className="mono" style={s.ignored}>
                  {preview.ignored_files.map((path, index) => (
                    <li key={`${index}:${path}`}>{path}</li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
