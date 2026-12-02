/**
 * `summarizeFindings` (`modules/pulls/helpers.ts`) — the pure rollup behind the
 * PR list's FINDINGS column: counts per severity and the preview of the top few.
 */
import { describe, it, expect } from 'vitest';
import { summarizeFindings, PREVIEW_LIMIT } from '../src/modules/pulls/helpers.js';
import type { FindingRow } from '../src/db/rows.js';

let seq = 0;
function finding(reviewId: string, o: Partial<FindingRow> = {}): FindingRow {
  seq += 1;
  return {
    id: `f${seq}`,
    reviewId,
    file: 'src/a.ts',
    startLine: 1,
    endLine: 1,
    severity: 'WARNING',
    category: 'bug',
    title: `Finding ${seq}`,
    rationale: 'why',
    suggestion: null,
    confidence: 0.5,
    kind: 'finding',
    trifectaComponents: null,
    acceptedAt: null,
    dismissedAt: null,
    ...o,
  };
}

describe('summarizeFindings', () => {
  it('sums the counts over all of a PR’s reviews, dismissed findings included', () => {
    const summary = summarizeFindings(
      [
        { reviewId: 'r1', prId: 'p1' },
        { reviewId: 'r2', prId: 'p1' },
        { reviewId: 'r3', prId: 'p2' },
      ],
      [
        finding('r1', { severity: 'CRITICAL' }),
        finding('r1', { severity: 'SUGGESTION', dismissedAt: new Date() }),
        finding('r2', { severity: 'CRITICAL' }),
        finding('r2', { severity: 'WARNING' }),
        finding('r3', { severity: 'SUGGESTION' }),
      ],
    );

    expect(summary.get('p1')).toMatchObject({
      findings_critical: 2,
      findings_warning: 1,
      findings_suggestion: 1,
    });
    expect(summary.get('p2')).toMatchObject({
      findings_critical: 0,
      findings_warning: 0,
      findings_suggestion: 1,
    });
  });

  it('previews the top findings by severity, confidence, file and line', () => {
    const summary = summarizeFindings(
      [
        { reviewId: 'r1', prId: 'p1' },
        { reviewId: 'r2', prId: 'p1' },
      ],
      [
        finding('r1', { title: 'suggestion', severity: 'SUGGESTION', confidence: 1 }),
        finding('r1', { title: 'warn b:1', file: 'b.ts', confidence: 0.8 }),
        finding('r2', { title: 'warn a:9', file: 'a.ts', startLine: 9, confidence: 0.8 }),
        finding('r2', { title: 'warn a:2', file: 'a.ts', startLine: 2, confidence: 0.8 }),
        finding('r2', { title: 'critical', severity: 'CRITICAL', confidence: 0.1 }),
      ],
    );

    expect(PREVIEW_LIMIT).toBe(3);
    expect(summary.get('p1')!.findings_preview.map((f) => f.title)).toEqual([
      'critical',
      'warn a:2',
      'warn a:9',
    ]);
  });

  it('ranks a higher confidence first within one severity', () => {
    const summary = summarizeFindings(
      [{ reviewId: 'r1', prId: 'p1' }],
      [
        finding('r1', { title: 'low', file: 'a.ts', confidence: 0.4 }),
        finding('r1', { title: 'high', file: 'z.ts', confidence: 0.9 }),
      ],
    );

    expect(summary.get('p1')!.findings_preview.map((f) => f.title)).toEqual(['high', 'low']);
  });

  it('maps a preview entry to the API shape, keeping the whole rationale', () => {
    const rationale = 'long '.repeat(200);
    const summary = summarizeFindings(
      [{ reviewId: 'r1', prId: 'p1' }],
      [finding('r1', { title: 'T', startLine: 3, endLine: 7, rationale })],
    );

    expect(summary.get('p1')!.findings_preview).toStrictEqual([
      {
        title: 'T',
        severity: 'WARNING',
        category: 'bug',
        file: 'src/a.ts',
        start_line: 3,
        end_line: 7,
        confidence: 0.5,
        rationale,
      },
    ]);
  });

  it('gives zeros and an empty preview to a review without findings', () => {
    const summary = summarizeFindings([{ reviewId: 'r1', prId: 'p1' }], []);

    expect(summary.get('p1')).toEqual({
      findings_critical: 0,
      findings_warning: 0,
      findings_suggestion: 0,
      findings_preview: [],
    });
  });

  it('leaves a PR without a review out of the map', () => {
    const summary = summarizeFindings([{ reviewId: 'r1', prId: 'p1' }], []);

    expect(summary.has('p2')).toBe(false);
    expect(summarizeFindings([], []).size).toBe(0);
  });

  it('drops an unknown severity from both the counts and the preview', () => {
    const summary = summarizeFindings(
      [{ reviewId: 'r1', prId: 'p1' }],
      [finding('r1', { severity: 'INFO' }), finding('r1', { title: 'known' })],
    );

    expect(summary.get('p1')).toMatchObject({
      findings_critical: 0,
      findings_warning: 1,
      findings_suggestion: 0,
    });
    expect(summary.get('p1')!.findings_preview.map((f) => f.title)).toEqual(['known']);
  });
});
