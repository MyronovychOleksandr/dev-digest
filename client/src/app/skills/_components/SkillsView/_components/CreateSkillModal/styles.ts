import type { CSSProperties } from "react";

export const s = {
  body: { padding: "18px 24px" } satisfies CSSProperties,
  footer: { display: "flex", justifyContent: "flex-end", gap: 8 } satisfies CSSProperties,
} as const;
