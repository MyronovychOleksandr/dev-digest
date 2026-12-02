import type { CSSProperties } from "react";

export const s = {
  body: { padding: "18px 24px" } satisfies CSSProperties,
  footer: { display: "flex", justifyContent: "flex-end", gap: 8 } satisfies CSSProperties,
  status: { fontSize: 13, color: "var(--text-secondary)" } satisfies CSSProperties,
  error: { fontSize: 13, color: "var(--crit)" } satisfies CSSProperties,
  notice: {
    marginBottom: 16,
    padding: "10px 14px",
    borderRadius: 8,
    border: "1px solid var(--warn)",
    background: "var(--warn-bg)",
    fontSize: 13,
    lineHeight: 1.5,
  } satisfies CSSProperties,
  source: { fontSize: 12, color: "var(--text-muted)", marginBottom: 14 } satisfies CSSProperties,
  listTitle: { fontSize: 13, fontWeight: 600, marginBottom: 4 } satisfies CSSProperties,
  list: { margin: "0 0 16px", paddingLeft: 18, fontSize: 12.5, lineHeight: 1.6 } satisfies CSSProperties,
  ignored: {
    margin: "0 0 16px",
    paddingLeft: 18,
    fontSize: 12.5,
    lineHeight: 1.6,
    color: "var(--text-muted)",
    maxHeight: 110,
    overflow: "auto",
  } satisfies CSSProperties,
} as const;
