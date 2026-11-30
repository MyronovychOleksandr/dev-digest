import { and, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import type { Db } from '../../db/client.js';
import * as t from '../../db/schema.js';

/**
 * Each agent's latest successful review per PR, plus the findings of those
 * reviews. A review row is written before its run turns `done`, so a review
 * tied to an unfinished or failed run is skipped; one without a run (seeded)
 * counts. Reviews without an agent share one group per PR.
 */
export async function latestAgentFindings(db: Db, prIds: string[]) {
  const latestReviews = await db
    .selectDistinctOn([t.reviews.prId, t.reviews.agentId], {
      reviewId: t.reviews.id,
      prId: t.reviews.prId,
    })
    .from(t.reviews)
    .leftJoin(t.agentRuns, eq(t.agentRuns.id, t.reviews.runId))
    .where(
      and(
        inArray(t.reviews.prId, prIds),
        eq(t.reviews.kind, 'review'),
        or(isNull(t.reviews.runId), eq(t.agentRuns.status, 'done')),
      ),
    )
    .orderBy(t.reviews.prId, t.reviews.agentId, desc(t.reviews.createdAt), desc(t.reviews.id));

  const reviewIds = latestReviews.map((r) => r.reviewId);
  const findingRows =
    reviewIds.length > 0
      ? await db.select().from(t.findings).where(inArray(t.findings.reviewId, reviewIds))
      : [];

  return { latestReviews, findingRows };
}
