import { Severity, type PrFindingPreview } from '@devdigest/shared';
import type { FindingRow } from '../../db/rows.js';
import { rollupSeverities } from './status.js';

/** How many findings the PR list preview carries per PR. */
export const PREVIEW_LIMIT = 3;

/** The four findings fields of a reviewed PR in the list response. */
export interface PrFindingsSummary {
  findings_critical: number;
  findings_warning: number;
  findings_suggestion: number;
  findings_preview: PrFindingPreview[];
}

/** `Severity` lists the levels from the most to the least severe. */
const rank = (severity: string): number => (Severity.options as string[]).indexOf(severity);

/** Most severe first, then most confident; file and line keep the order stable. */
function byPriority(a: FindingRow, b: FindingRow): number {
  return (
    rank(a.severity) - rank(b.severity) ||
    b.confidence - a.confidence ||
    a.file.localeCompare(b.file) ||
    a.startLine - b.startLine
  );
}

function toPreview(f: FindingRow): PrFindingPreview {
  return {
    title: f.title,
    severity: f.severity as PrFindingPreview['severity'],
    category: f.category as PrFindingPreview['category'],
    file: f.file,
    start_line: f.startLine,
    end_line: f.endLine,
    confidence: f.confidence,
    rationale: f.rationale,
  };
}

/**
 * Roll the findings of the selected reviews up per PR. A PR with a review but no
 * findings gets zeros; a PR without a review is absent. Dismissed findings
 * count; findings with an unknown severity are ignored.
 */
export function summarizeFindings(
  latestReviews: { reviewId: string; prId: string }[],
  findingRows: FindingRow[],
): Map<string, PrFindingsSummary> {
  const prByReview = new Map(latestReviews.map((r) => [r.reviewId, r.prId]));
  const findingsByPr = new Map<string, FindingRow[]>(latestReviews.map((r) => [r.prId, []]));
  for (const f of findingRows) {
    const prId = prByReview.get(f.reviewId);
    if (prId && rank(f.severity) >= 0) findingsByPr.get(prId)!.push(f);
  }

  return new Map(
    [...findingsByPr].map(([prId, rows]) => {
      const counts = rollupSeverities(rows);
      return [
        prId,
        {
          findings_critical: counts.critical,
          findings_warning: counts.warning,
          findings_suggestion: counts.suggestion,
          findings_preview: rows.sort(byPriority).slice(0, PREVIEW_LIMIT).map(toPreview),
        },
      ];
    }),
  );
}

export type PrSizeLabel = 'empty' | 'S' | 'M' | 'L' | 'XL';

/** Size bucket of a pull request, for the PR list. */
export function prSizeLabel(additions: number, deletions: number, filesCount: number): PrSizeLabel {
  const changed = additions + deletions;
  if (changed === 0) return 'empty';
  if (filesCount > 50) return 'XL';
  if (changed < 50) {
    return 'S';
  } else if (changed <= 300) {
    return 'M';
  }
  return 'L';
}
