/* FindingsPreview — the hover card of a PR row: the total and the top findings,
   all from the list payload (no requests of its own). */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { SeverityBadge, CategoryTag, ConfidenceNum, SEV } from "@devdigest/ui";
import type { PrMeta } from "@/lib/types";
import { lineLabel } from "../../[number]/_components/FindingCard/helpers";
import { severityCounts } from "../../helpers";
import { s } from "./styles";

export function FindingsPreview({
  pr,
  position,
  ref,
}: {
  pr: PrMeta;
  position: React.CSSProperties;
  ref?: React.Ref<HTMLDivElement>;
}) {
  const t = useTranslations("prReview");
  const total = severityCounts(pr).reduce((sum, level) => sum + level.count, 0);
  return (
    // Portal events still bubble to the PR row, whose click opens the PR.
    <div ref={ref} onClick={(e) => e.stopPropagation()} style={{ ...s.popover, ...position }}>
      <div style={s.panel}>
        <div style={s.heading}>{t("list.findingsPreview.title", { count: total })}</div>
        {(pr.findings_preview ?? []).map((f, i) => (
          <article key={i} style={s.card}>
            <div style={s.titleRow}>
              <span title={SEV[f.severity].label}>
                <SeverityBadge severity={f.severity} compact />
              </span>
              <span style={s.title}>{f.title}</span>
              <CategoryTag category={f.category} />
            </div>
            <div style={s.metaRow}>
              <span className="mono" style={s.location}>
                {f.file}:{lineLabel(f)}
              </span>
              <ConfidenceNum value={f.confidence} />
            </div>
            <div style={s.rationale}>{f.rationale}</div>
          </article>
        ))}
      </div>
    </div>
  );
}
