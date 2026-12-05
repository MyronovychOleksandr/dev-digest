/* SkillBodyView — a skill body as rendered Markdown or as written. Raw shows
   what a rendered view hides (HTML comments, markup), which matters for text
   someone else wrote. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Chip, Markdown } from "@devdigest/ui";
import { s } from "./styles";

type Mode = "rendered" | "raw";

export function SkillBodyView({
  body,
  initialMode = "rendered",
}: {
  body: string;
  initialMode?: Mode;
}) {
  const t = useTranslations("skills");
  const [mode, setMode] = React.useState<Mode>(initialMode);

  return (
    <div>
      <div style={s.switch}>
        {(["rendered", "raw"] as const).map((m) => (
          <Chip key={m} active={mode === m} onClick={() => setMode(m)}>
            {t(`bodyView.${m}`)}
          </Chip>
        ))}
      </div>
      <div style={s.box}>
        {!body.trim() ? (
          <span style={s.empty}>{t("bodyView.empty")}</span>
        ) : mode === "raw" ? (
          <pre className="mono" style={s.raw}>
            {body}
          </pre>
        ) : (
          <Markdown>{body}</Markdown>
        )}
      </div>
    </div>
  );
}
