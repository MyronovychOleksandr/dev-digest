import type { CSSProperties } from "react";

export const s = {
  switch: { display: "flex", gap: 6, marginBottom: 10 } satisfies CSSProperties,
  box: {
    border: "1px solid var(--border)",
    borderRadius: 8,
    background: "var(--bg-surface)",
    padding: "14px 16px",
    fontSize: 13,
    maxHeight: 420,
    overflow: "auto",
  } satisfies CSSProperties,
  raw: {
    margin: 0,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    lineHeight: 1.6,
  } satisfies CSSProperties,
  empty: { color: "var(--text-muted)" } satisfies CSSProperties,
} as const;
