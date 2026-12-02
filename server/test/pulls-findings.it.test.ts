import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { PrMeta } from '@devdigest/shared';
import { startPg, dockerAvailable, type PgFixture } from './helpers/pg.js';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/platform/config.js';
import { seed } from '../src/db/seed.js';
import { MockGitHubClient } from '../src/adapters/mocks.js';
import * as t from '../src/db/schema.js';

const hasDocker = await dockerAvailable();
const d = hasDocker ? describe : describe.skip;

type FindingValues = Partial<typeof t.findings.$inferInsert>;

d('PR list findings (Testcontainers pg)', () => {
  let pg: PgFixture;
  let app: FastifyInstance;
  let workspaceId: string;

  beforeAll(async () => {
    pg = await startPg();
    await seed(pg.handle.db);
    const [ws] = await pg.handle.db.select().from(t.workspaces);
    workspaceId = ws!.id;
    app = await buildApp({
      config: loadConfig({ ...process.env, NODE_ENV: 'test' } as NodeJS.ProcessEnv),
      db: pg.handle.db,
      // no PRs to sync: the list endpoint must never reach the real GitHub
      overrides: { github: new MockGitHubClient({ pulls: [] }) },
    });
  });
  afterAll(async () => {
    await app?.close();
    await pg?.stop();
  });

  let repoSeq = 0;
  async function newRepo() {
    const name = `findings-${repoSeq++}`;
    const [repo] = await pg.handle.db
      .insert(t.repos)
      .values({ workspaceId, owner: 'acme', name, fullName: `acme/${name}` })
      .returning();
    return repo!.id;
  }

  async function newPr(repoId: string, number = 1) {
    const [pr] = await pg.handle.db
      .insert(t.pullRequests)
      .values({
        workspaceId,
        repoId,
        number,
        title: 'Add rate limiting',
        author: 'marisa.koch',
        branch: 'feat/rl',
        base: 'main',
        headSha: 'a1b2c3d4',
        // non-zero, so the list does not backfill diff stats
        additions: 1,
        filesCount: 1,
        status: 'open',
      })
      .returning();
    return pr!.id;
  }

  async function addRun(prId: string, status: 'done' | 'failed' | 'running') {
    const [run] = await pg.handle.db
      .insert(t.agentRuns)
      .values({ workspaceId, prId, status })
      .returning();
    return run!.id;
  }

  /** `run: null` = a review without a run, like the seeded one. */
  async function addReview(
    prId: string,
    o: {
      day: number;
      agentId?: string;
      run?: 'done' | 'failed' | 'running' | null;
      kind?: 'review' | 'summary';
      findings?: FindingValues[];
    },
  ) {
    const status = o.run === undefined ? 'done' : o.run;
    const [review] = await pg.handle.db
      .insert(t.reviews)
      .values({
        workspaceId,
        prId,
        agentId: o.agentId ?? null,
        runId: status ? await addRun(prId, status) : null,
        kind: o.kind ?? 'review',
        score: 80,
        createdAt: new Date(Date.UTC(2026, 5, o.day)),
      })
      .returning();
    if (o.findings?.length) {
      await pg.handle.db.insert(t.findings).values(
        o.findings.map((f) => ({
          reviewId: review!.id,
          file: 'src/config.ts',
          startLine: 11,
          endLine: 11,
          severity: 'WARNING',
          category: 'bug',
          title: 'Finding',
          rationale: 'why',
          confidence: 0.5,
          ...f,
        })),
      );
    }
  }

  async function list(repoId: string): Promise<PrMeta[]> {
    const res = await app.inject({ method: 'GET', url: `/repos/${repoId}/pulls` });
    expect(res.statusCode).toBe(200);
    return (res.json() as PrMeta[]).sort((a, b) => a.number - b.number);
  }

  const counts = (pr: PrMeta) => [
    pr.findings_critical,
    pr.findings_warning,
    pr.findings_suggestion,
  ];

  const many = (n: number, f: FindingValues): FindingValues[] => Array.from({ length: n }, () => f);

  it('counts only the latest review of each agent', async () => {
    const repoId = await newRepo();
    const prId = await newPr(repoId);
    const first = randomUUID();
    const second = randomUUID();
    // the newer review of the first agent is inserted before the older one
    await addReview(prId, { agentId: first, day: 2, findings: [{ severity: 'CRITICAL' }] });
    await addReview(prId, { agentId: first, day: 1, findings: many(2, { severity: 'CRITICAL' }) });
    await addReview(prId, { agentId: second, day: 1, findings: many(3, { severity: 'SUGGESTION' }) });
    await addReview(prId, { agentId: second, day: 3, findings: [{ severity: 'WARNING' }] });

    const [pr] = await list(repoId);
    expect(counts(pr!)).toEqual([1, 1, 0]);
    expect(pr!.findings_preview).toHaveLength(2);
  });

  it('keeps the successful review when a newer run failed or is still running', async () => {
    const repoId = await newRepo();
    const prId = await newPr(repoId);
    const agentId = randomUUID();
    await addReview(prId, { agentId, day: 1, findings: [{ severity: 'WARNING' }] });
    for (const run of ['failed', 'running'] as const) {
      await addReview(prId, { agentId, day: 2, run, findings: many(2, { severity: 'CRITICAL' }) });
    }
    await addRun(prId, 'failed'); // failed before any review row was written

    const [pr] = await list(repoId);
    expect(counts(pr!)).toEqual([0, 1, 0]);
  });

  it('counts dismissed findings and run-less reviews, ignores summaries', async () => {
    const repoId = await newRepo();
    const prId = await newPr(repoId);
    const agentId = randomUUID();
    await addReview(prId, {
      agentId,
      day: 1,
      run: null,
      findings: [{ severity: 'SUGGESTION', dismissedAt: new Date() }],
    });
    await addReview(prId, {
      agentId,
      day: 2,
      run: null,
      kind: 'summary',
      findings: [{ severity: 'CRITICAL' }],
    });

    const [pr] = await list(repoId);
    expect(counts(pr!)).toEqual([0, 0, 1]);
  });

  it('tells a PR without a successful review (null) from one without findings (zeros)', async () => {
    const repoId = await newRepo();
    await newPr(repoId, 1); // never reviewed
    const failed = await newPr(repoId, 2);
    await addReview(failed, { day: 1, run: 'failed', findings: [{ severity: 'CRITICAL' }] });
    const clean = await newPr(repoId, 3);
    await addReview(clean, { day: 1 });

    const [never, onlyFailed, empty] = await list(repoId);
    for (const pr of [never!, onlyFailed!]) {
      expect(pr).toMatchObject({
        findings_critical: null,
        findings_warning: null,
        findings_suggestion: null,
        findings_preview: null,
      });
    }
    expect(counts(empty!)).toEqual([0, 0, 0]);
    expect(empty!.findings_preview).toEqual([]);
  });

  it('previews at most three findings, sorted, with eight fields', async () => {
    const repoId = await newRepo();
    const prId = await newPr(repoId);
    await addReview(prId, {
      agentId: randomUUID(),
      day: 1,
      findings: [
        { title: 'suggestion', severity: 'SUGGESTION', confidence: 0.99 },
        { title: 'weak warning', severity: 'WARNING', confidence: 0.4 },
        { title: 'strong warning', severity: 'WARNING', confidence: 0.9 },
      ],
    });
    await addReview(prId, {
      agentId: randomUUID(),
      day: 1,
      findings: [
        {
          title: 'Hardcoded secret',
          severity: 'CRITICAL',
          category: 'security',
          file: 'src/keys.ts',
          startLine: 3,
          endLine: 5,
          rationale: 'A live key is committed.',
          confidence: 0.95,
          suggestion: 'Use an env variable.',
        },
      ],
    });

    const [pr] = await list(repoId);
    expect(counts(pr!)).toEqual([1, 2, 1]);
    expect(pr!.findings_preview!.map((f) => f.title)).toEqual([
      'Hardcoded secret',
      'strong warning',
      'weak warning',
    ]);
    expect(pr!.findings_preview![0]).toStrictEqual({
      title: 'Hardcoded secret',
      severity: 'CRITICAL',
      category: 'security',
      file: 'src/keys.ts',
      start_line: 3,
      end_line: 5,
      confidence: 0.95,
      rationale: 'A live key is committed.',
    });
  });
});
