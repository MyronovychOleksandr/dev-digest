/* FindingsCell — a PR row's per-severity finding counts; hovering them opens the
   preview. The preview is portalled to <body> so the table card cannot clip it,
   and stays a React child, so moving the pointer into it keeps it open. */
"use client";

import React from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { Icon, SEV } from "@devdigest/ui";
import type { PrMeta } from "@/lib/types";
import { severityCounts } from "../../helpers";
import { FindingsPreview } from "../FindingsPreview";
import { previewPosition } from "./helpers";
import { s } from "./styles";

export function FindingsCell({ pr }: { pr: PrMeta }) {
  const t = useTranslations("prReview");
  const levels = severityCounts(pr);
  const [anchor, setAnchor] = React.useState<DOMRect | null>(null);
  const previewRef = React.useRef<HTMLDivElement>(null);

  // The preview is fixed to where the cell was, so any move of the page closes it.
  React.useEffect(() => {
    if (!anchor) return;
    const close = () => setAnchor(null);
    const onScroll = (e: Event) => {
      // The target may be `window`, which `contains` rejects as a non-Node.
      const inside = e.target instanceof Node && previewRef.current?.contains(e.target);
      if (!inside) close();
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [anchor]);

  if (levels.length === 0) {
    return (
      <div>
        <span style={s.muted}>—</span>
      </div>
    );
  }

  return (
    <div>
      <div
        style={s.trigger}
        onMouseEnter={(e) => setAnchor(e.currentTarget.getBoundingClientRect())}
        onMouseLeave={() => setAnchor(null)}
      >
        {levels.map(({ severity, count }) => {
          const { c, icon, label } = SEV[severity];
          const SevIcon = Icon[icon];
          return (
            <span
              key={severity}
              role="img"
              aria-label={t("panel.severityCount", { count, label })}
              style={s.level(c)}
            >
              <SevIcon size={13} />
              <span className="tnum" style={s.count}>
                {count}
              </span>
            </span>
          );
        })}
        {anchor &&
          createPortal(
            <FindingsPreview
              ref={previewRef}
              pr={pr}
              position={previewPosition(anchor, {
                width: document.documentElement.clientWidth || window.innerWidth,
                height: document.documentElement.clientHeight || window.innerHeight,
              })}
            />,
            document.body,
          )}
      </div>
    </div>
  );
}
