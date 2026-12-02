import type { CSSProperties } from "react";

/** Co-located styles for FindingsCell. */
export const s = {
  trigger: { display: "inline-flex", alignItems: "center", gap: 10 } satisfies CSSProperties,
  level: (color: string): CSSProperties => ({
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    color,
  }),
  count: {
    fontSize: 13,
    fontWeight: 600,
    textDecoration: "underline dotted",
    textUnderlineOffset: 3,
  } satisfies CSSProperties,
  muted: { color: "var(--text-muted)" } satisfies CSSProperties,
} as const;
