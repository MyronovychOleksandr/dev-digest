import type { CSSProperties } from "react";
import {
  PREVIEW_GAP,
  PREVIEW_MIN_SPACE,
  PREVIEW_WIDTH,
  VIEWPORT_MARGIN,
} from "./constants";

/**
 * Fixed position of the preview next to its cell: below it, or above it when the
 * space below is too small and there is more above. `left` stays inside the
 * viewport and the height is capped by the chosen side. The gap to the cell is
 * padding, so the pointer never leaves the preview on the way to it.
 */
export function previewPosition(
  anchor: Pick<DOMRect, "top" | "bottom" | "left">,
  viewport: { width: number; height: number },
): CSSProperties {
  const width = Math.min(PREVIEW_WIDTH, viewport.width - 2 * VIEWPORT_MARGIN);
  const left = Math.max(
    VIEWPORT_MARGIN,
    Math.min(anchor.left, viewport.width - width - VIEWPORT_MARGIN),
  );
  const below = viewport.height - anchor.bottom - VIEWPORT_MARGIN;
  const above = anchor.top - VIEWPORT_MARGIN;

  return below >= PREVIEW_MIN_SPACE || below >= above
    ? { left, width, top: anchor.bottom, paddingTop: PREVIEW_GAP, maxHeight: below }
    : {
        left,
        width,
        bottom: viewport.height - anchor.top,
        paddingBottom: PREVIEW_GAP,
        maxHeight: above,
      };
}
