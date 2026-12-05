import type { CSSProperties } from "react";

export const s = {
  header: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "16px 28px 0",
    flexShrink: 0,
  } satisfies CSSProperties,
  name: { fontSize: 17, fontWeight: 700 } satisfies CSSProperties,
  tabs: { marginTop: 12, flexShrink: 0 } satisfies CSSProperties,
  body: { flex: 1, minHeight: 0, overflow: "auto", padding: 28 } satisfies CSSProperties,
  content: { maxWidth: 760 } satisfies CSSProperties,
} as const;
