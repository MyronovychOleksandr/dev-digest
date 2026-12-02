import type { Severity } from "@devdigest/shared";
import { SIZE_MEDIUM_MAX, SIZE_SMALL_MAX, type PrMeta, type SizeInfo } from "./constants";

/** Bucket a PR into S/M/L by total changed lines. */
export function sizeOf(pr: PrMeta): SizeInfo {
  const lines = pr.additions + pr.deletions;
  const size = lines < SIZE_SMALL_MAX ? "S" : lines < SIZE_MEDIUM_MAX ? "M" : "L";
  return { size, lines };
}

/** A PR's non-zero finding counts, from the most to the least severe level. */
export function severityCounts(pr: PrMeta): { severity: Severity; count: number }[] {
  const all: { severity: Severity; count: number }[] = [
    { severity: "CRITICAL", count: pr.findings_critical ?? 0 },
    { severity: "WARNING", count: pr.findings_warning ?? 0 },
    { severity: "SUGGESTION", count: pr.findings_suggestion ?? 0 },
  ];
  return all.filter((level) => level.count > 0);
}

/** Compact relative time for the list's UPDATED column (e.g. "3h", "2d"). */
export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "—";
  const m = Math.max(0, Math.round((Date.now() - then) / 60_000));
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.round(h / 24)}d`;
}
