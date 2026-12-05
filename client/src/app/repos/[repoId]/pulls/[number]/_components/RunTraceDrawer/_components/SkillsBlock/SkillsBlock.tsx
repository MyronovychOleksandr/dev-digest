/* SkillsBlock — the skills part of Prompt assembly: how many, what they cost in
   tokens and in which order. Traces saved without that data show the text only. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import type { RunTrace } from "@devdigest/shared";
import { PROMPT_COLORS } from "../../constants";
import { modelCalls } from "../../helpers";
import { s } from "../../styles";
import { PromptBlock } from "../PromptBlock";

const count = (n: number) => n.toLocaleString("en-US");

export function SkillsBlock({ trace, text }: { trace: RunTrace; text: string }) {
  const t = useTranslations("runs");
  const { skills_used: used, skills_tokens: tokens } = trace.prompt_assembly;
  const calls = modelCalls(trace);

  const summary =
    used && tokens != null
      ? [
          t("trace.prompt.skillsSummary", { count: used.length, tokens: count(tokens) }),
          ...(calls > 1 ? [t("trace.prompt.skillsPerCall", { count: calls })] : []),
        ].join(" · ")
      : undefined;

  return (
    <PromptBlock
      label={t("trace.prompt.skills")}
      text={text}
      color={PROMPT_COLORS.skills}
      summary={summary}
      details={
        used && (
          <ol style={s.skillList}>
            {used.map((skill) => (
              <li key={skill.id}>
                <span className="mono">{skill.name}</span>
                <span style={s.skillMeta}>
                  {` · v${skill.version} · ${t("trace.prompt.skillTokens", { tokens: count(skill.tokens) })}`}
                </span>
              </li>
            ))}
          </ol>
        )
      }
    />
  );
}
