import type { CSSProperties } from "react";

/** Co-located styles for FindingsPreview. */
export const s = {
  // The positioned box: no background, so its padding stays a transparent gap.
  popover: {
    position: "fixed",
    zIndex: 40,
    display: "flex",
    flexDirection: "column",
    cursor: "default",
  } satisfies CSSProperties,
  panel: {
    minHeight: 0,
    overflowY: "auto",
    padding: 12,
    display: "flex",
    flexDirection: "column",
    gap: 8,
    background: "var(--bg-elevated)",
    border: "1px solid var(--border-strong)",
    borderRadius: 10,
    boxShadow: "var(--shadow-modal)",
  } satisfies CSSProperties,
  heading: {
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: "0.06em",
    color: "var(--text-muted)",
    textTransform: "uppercase",
  } satisfies CSSProperties,
  // Cards keep their height; the panel scrolls instead of squeezing them.
  card: {
    flexShrink: 0,
    padding: "10px 12px",
    border: "1px solid var(--border)",
    borderRadius: 8,
    background: "var(--bg-surface)",
  } satisfies CSSProperties,
  titleRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  } satisfies CSSProperties,
  title: {
    fontSize: 13,
    fontWeight: 600,
    color: "var(--text-primary)",
  } satisfies CSSProperties,
  metaRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    marginTop: 6,
  } satisfies CSSProperties,
  location: {
    minWidth: 0,
    overflowWrap: "anywhere",
    fontSize: 12,
    color: "var(--text-secondary)",
  } satisfies CSSProperties,
  rationale: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 1.5,
    color: "var(--text-secondary)",
    overflowWrap: "anywhere",
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 2,
    overflow: "hidden",
  } satisfies CSSProperties,
} as const;
