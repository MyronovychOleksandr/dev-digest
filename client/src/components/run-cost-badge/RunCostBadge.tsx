/* RunCostBadge — the recorded cost of a review run, or a PR's total over its
   successful runs (`total`, list column). `compact` is the price alone (list
   column, accordion header); `detailed` adds token usage (verdict banner).
   Unknown cost reads "—", never a made-up price. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@devdigest/ui";
import { formatCost, formatTokenFlow } from "@/lib/format-run";
import { s } from "./styles";

export function RunCostBadge({
  costUsd,
  tokensIn,
  tokensOut,
  variant = "compact",
  total = false,
}: {
  costUsd: number | null | undefined;
  tokensIn?: number | null;
  tokensOut?: number | null;
  variant?: "compact" | "detailed";
  total?: boolean;
}) {
  const t = useTranslations("prReview");
  const cost = formatCost(costUsd);
  const tokens = variant === "detailed" ? formatTokenFlow(tokensIn, tokensOut) : null;
  const label = total ? "totalLabel" : tokens ? "labelWithTokens" : "label";
  return (
    <span title={t(`runCost.${label}`)} style={s.wrap}>
      <Badge mono bg="transparent" color={s.color(costUsd != null)} style={s.badge}>
        {tokens ? `${cost} · ${tokens}` : cost}
      </Badge>
    </span>
  );
}

export default RunCostBadge;
