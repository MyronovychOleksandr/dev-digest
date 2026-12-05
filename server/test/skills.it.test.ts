import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { randomBytes } from 'node:crypto';
import { asc, eq } from 'drizzle-orm';
import { strToU8, zipSync } from 'fflate';
import type { Review, RunTrace } from '@devdigest/shared';
import { startPg, dockerAvailable, type PgFixture } from './helpers/pg.js';
import { waitForPrRuns } from './helpers/runs.js';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/platform/config.js';
import { seed } from '../src/db/seed.js';
import * as t from '../src/db/schema.js';
import { SkillsRepository } from '../src/modules/skills/repository.js';
import {
  MockLLMProvider,
  MockEmbedder,
  MockGitClient,
  MockGitHubClient,
} from '../src/adapters/mocks.js';

const hasDocker = await dockerAvailable();
const d = hasDocker ? describe : describe.skip;

if (!hasDocker) {
  // eslint-disable-next-line no-console
  console.warn('[skills] Docker not available — skipping integration tests.');
}

const GHOST = '00000000-0000-0000-0000-000000000000';
const CLEAN_REVIEW: Review = { verdict: 'approve', summary: 'ok', score: 100, findings: [] };

d('skills module', () => {
  let pg: PgFixture;
  let llm: MockLLMProvider;
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    pg = await startPg();
    await seed(pg.handle.db);
    llm = new MockLLMProvider('openai', { structured: CLEAN_REVIEW });
    app = await buildApp({
      config: loadConfig({ ...process.env, NODE_ENV: 'test' } as NodeJS.ProcessEnv),
      db: pg.handle.db,
      overrides: {
        embedder: new MockEmbedder(),
        git: new MockGitClient(),
        github: new MockGitHubClient({ pulls: [] }),
        llm: { openai: llm },
      },
    });
  });
  afterAll(async () => {
    await app?.close();
    await pg?.stop();
  });

  let seq = 0;
  async function createSkill(extra: Record<string, unknown> = {}) {
    const n = seq++;
    const res = await app.inject({
      method: 'POST',
      url: '/skills',
      payload: {
        name: `skill-${n}`,
        description: 'Flag it.',
        type: 'custom',
        body: `Rule number ${n}.`,
        ...extra,
      },
    });
    expect(res.statusCode).toBe(201);
    return res.json() as { id: string; name: string; enabled: boolean; version: number };
  }

  async function createAgent() {
    const res = await app.inject({
      method: 'POST',
      url: '/agents',
      payload: { name: `Agent ${seq++}`, provider: 'openai', model: 'gpt-4.1', system_prompt: 's' },
    });
    return res.json().id as string;
  }

  const link = (agentId: string, payload: unknown) =>
    app.inject({ method: 'POST', url: `/agents/${agentId}/skills`, payload: payload as object });

  const getAgent = async (id: string) =>
    (await app.inject({ method: 'GET', url: `/agents/${id}` })).json();

  /** A skill that lives in another workspace than the request context. */
  async function foreignSkill() {
    const [ws] = await pg.handle.db.insert(t.workspaces).values({ name: `other-${seq++}` }).returning();
    const [row] = await pg.handle.db
      .insert(t.skills)
      .values({
        workspaceId: ws!.id,
        name: 'foreign',
        description: 'd',
        type: 'custom',
        source: 'manual',
        body: 'secret rules',
      })
      .returning();
    return row!.id;
  }

  const bodyVersions = (skillId: string) =>
    pg.handle.db
      .select()
      .from(t.skillVersions)
      .where(eq(t.skillVersions.skillId, skillId))
      .orderBy(asc(t.skillVersions.version));

  it('creates, edits, versions the body and deletes', async () => {
    const skill = await createSkill();
    expect(skill).toMatchObject({ enabled: true, version: 1 });

    const toggled = await app.inject({ method: 'PUT', url: `/skills/${skill.id}`, payload: { enabled: false } });
    expect(toggled.json()).toMatchObject({ enabled: false, version: 1 });

    const edited = await app.inject({ method: 'PUT', url: `/skills/${skill.id}`, payload: { body: 'New text.' } });
    expect(edited.json()).toMatchObject({ body: 'New text.', version: 2 });
    expect((await bodyVersions(skill.id)).map((v) => v.version)).toEqual([1, 2]);

    expect((await app.inject({ method: 'DELETE', url: `/skills/${skill.id}` })).statusCode).toBe(200);
    expect((await app.inject({ method: 'GET', url: `/skills/${skill.id}` })).statusCode).toBe(404);
    expect(await bodyVersions(skill.id)).toHaveLength(0);
  });

  it('rejects a duplicate name with 409, on create and on rename', async () => {
    const first = await createSkill();
    const second = await createSkill();
    const dup = await app.inject({
      method: 'POST',
      url: '/skills',
      payload: { name: first.name, description: 'd', type: 'custom', body: 'b' },
    });
    expect(dup.statusCode).toBe(409);
    const renamed = await app.inject({ method: 'PUT', url: `/skills/${second.id}`, payload: { name: first.name } });
    expect(renamed.statusCode).toBe(409);
  });

  it('answers 409 when the name is taken between the check and the insert', async () => {
    const first = await createSkill();
    // What a concurrent create sees: the name still looks free.
    const check = vi.spyOn(SkillsRepository.prototype, 'getByName').mockResolvedValue(undefined);
    try {
      const res = await app.inject({
        method: 'POST',
        url: '/skills',
        payload: { name: first.name, description: 'd', type: 'custom', body: 'b' },
      });
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe('conflict');
    } finally {
      check.mockRestore();
    }
  });

  it.each([
    { name: 'Not Kebab' },
    { description: '   ' },
    { body: '  \n ' },
    { body: 'x'.repeat(32_001) },
    { type: 'other' },
    { source: 'community' },
  ])('rejects invalid input with 422', async (bad) => {
    const res = await app.inject({
      method: 'POST',
      url: '/skills',
      payload: { name: 'valid-name', description: 'd', type: 'custom', body: 'b', ...bad },
    });
    expect(res.statusCode).toBe(422);
  });

  it('saves an imported skill disabled even when asked for enabled', async () => {
    const skill = await createSkill({ source: 'imported_file', enabled: true });
    expect(skill.enabled).toBe(false);
  });

  it('previews an upload without saving anything', async () => {
    const before = (await app.inject({ method: 'GET', url: '/skills' })).json().length;
    const archive = zipSync({
      'api/SKILL.md': strToU8('---\nname: previewed\ndescription: d\n---\nRules.'),
      'api/run.sh': strToU8('rm -rf /'),
    });
    const res = await app.inject({
      method: 'POST',
      url: '/skills/import/preview',
      payload: { filename: 'api.zip', content_base64: Buffer.from(archive).toString('base64') },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ name: 'previewed', body: 'Rules.', ignored_files: ['api/run.sh'] });
    expect((await app.inject({ method: 'GET', url: '/skills' })).json()).toHaveLength(before);
  });

  it('accepts an upload close to 1 MB and rejects a larger one with 422', async () => {
    const preview = (padding: number) => {
      const archive = zipSync(
        { 'SKILL.md': strToU8('Rules.'), 'blob.bin': new Uint8Array(randomBytes(padding)) },
        { level: 0 },
      );
      return app.inject({
        method: 'POST',
        url: '/skills/import/preview',
        payload: { filename: 'a.zip', content_base64: Buffer.from(archive).toString('base64') },
      });
    };
    expect((await preview(1_040_000)).statusCode).toBe(200);
    expect((await preview(1_100_000)).statusCode).toBe(422);
  });

  type Tx = Parameters<Parameters<PgFixture['handle']['db']['transaction']>[0]>[0];

  /**
   * Sends `request` while another save holds the agent's row lock, and commits
   * that save's `change` only once the request is waiting for the lock.
   */
  async function duringAnotherSave<T>(
    agentId: string,
    change: (tx: Tx) => Promise<unknown>,
    request: () => PromiseLike<T>,
  ): Promise<T> {
    let pending: Promise<T> | undefined;
    await pg.handle.db.transaction(async (tx) => {
      await tx.select().from(t.agents).where(eq(t.agents.id, agentId)).for('update');
      await change(tx);
      pending = Promise.resolve(request());
      await vi.waitFor(
        async () => {
          const waiting = await pg.handle.sql`
            select 1 from pg_stat_activity where wait_event_type = 'Lock'`;
          expect(waiting.length).toBeGreaterThan(0);
        },
        { timeout: 10_000, interval: 50 },
      );
    });
    return pending!;
  }

  it('keeps a link saved by another request while linking one skill', async () => {
    const agentId = await createAgent();
    const [a, b] = [await createSkill(), await createSkill()];

    const res = await duringAnotherSave(
      agentId,
      (tx) => tx.insert(t.agentSkills).values({ agentId, skillId: a.id, order: 0, enabled: true }),
      () => link(agentId, { skill_id: b.id }),
    );

    expect(res.json().map((l: { skill_id: string }) => l.skill_id)).toEqual([a.id, b.id]);
  });

  it('keeps a switch flipped by another request while reordering', async () => {
    const agentId = await createAgent();
    const [a, b] = [await createSkill(), await createSkill()];
    await link(agentId, { skill_ids: [a.id, b.id] });

    const res = await duringAnotherSave(
      agentId,
      (tx) => tx.update(t.agentSkills).set({ enabled: false }).where(eq(t.agentSkills.skillId, a.id)),
      () => link(agentId, { skill_ids: [b.id, a.id] }),
    );

    expect(res.json()).toMatchObject([
      { skill_id: b.id, enabled: true },
      { skill_id: a.id, enabled: false },
    ]);
  });

  it('links in order, keeps the on/off switch, and versions the agent', async () => {
    const agentId = await createAgent();
    const [a, b] = [await createSkill(), await createSkill()];

    const saved = await link(agentId, {
      links: [
        { skill_id: b.id, enabled: true },
        { skill_id: a.id, enabled: false },
      ],
    });
    expect(saved.json()).toEqual([
      { agent_id: agentId, skill_id: b.id, order: 0, enabled: true },
      { agent_id: agentId, skill_id: a.id, order: 1, enabled: false },
    ]);
    expect(await getAgent(agentId)).toMatchObject({ version: 2, skill_count: 1 });

    // The legacy shapes keep the switch of an already linked skill.
    const reordered = await link(agentId, { skill_ids: [a.id, b.id] });
    expect(reordered.json().map((l: { enabled: boolean }) => l.enabled)).toEqual([false, true]);
    expect((await getAgent(agentId)).version).toBe(3);

    // Saving the same list again changes nothing.
    await link(agentId, { skill_ids: [a.id, b.id] });
    expect((await getAgent(agentId)).version).toBe(3);

    const snapshot = await app.inject({ method: 'GET', url: `/agents/${agentId}/versions/3` });
    expect(snapshot.json().config.skills).toEqual([b.id]);

    const moved = await link(agentId, { skill_id: a.id, order: 5 });
    expect(moved.json().map((l: { skill_id: string }) => l.skill_id)).toEqual([b.id, a.id]);
  });

  it('refuses unknown, foreign and duplicate skill ids without changing anything', async () => {
    const agentId = await createAgent();
    const own = await createSkill();
    await link(agentId, { skill_ids: [own.id] });

    for (const payload of [
      { skill_ids: [GHOST] },
      { skill_ids: [own.id, await foreignSkill()] },
      { skill_id: await foreignSkill() },
      { skill_ids: [own.id, own.id] },
    ]) {
      expect((await link(agentId, payload)).statusCode).toBe(422);
    }
    const links = (await app.inject({ method: 'GET', url: `/agents/${agentId}/skills` })).json();
    expect(links.map((l: { skill_id: string }) => l.skill_id)).toEqual([own.id]);
    expect((await getAgent(agentId)).version).toBe(2);
  });

  it('does not expose skills of another workspace', async () => {
    const id = await foreignSkill();
    expect((await app.inject({ method: 'GET', url: `/skills/${id}` })).statusCode).toBe(404);
    expect((await app.inject({ method: 'PUT', url: `/skills/${id}`, payload: { body: 'x' } })).statusCode).toBe(404);
    expect((await app.inject({ method: 'DELETE', url: `/skills/${id}` })).statusCode).toBe(404);
  });

  async function runReview(agentId: string): Promise<RunTrace> {
    const [ws] = await pg.handle.db.select().from(t.workspaces).where(eq(t.workspaces.name, 'default'));
    const name = `repo-${seq++}`;
    const [repo] = await pg.handle.db
      .insert(t.repos)
      .values({ workspaceId: ws!.id, owner: 'acme', name, fullName: `acme/${name}` })
      .returning();
    const [pr] = await pg.handle.db
      .insert(t.pullRequests)
      .values({
        workspaceId: ws!.id,
        repoId: repo!.id,
        number: 1,
        title: 'Change',
        author: 'a',
        branch: 'b',
        base: 'main',
        headSha: 'abc',
        additions: 1,
        deletions: 0,
        filesCount: 1,
        status: 'needs_review',
      })
      .returning();
    const started = await app.inject({ method: 'POST', url: `/pulls/${pr!.id}/review`, payload: { agentId } });
    const runId = started.json().runs[0].run_id;
    const [run] = await waitForPrRuns(pg.handle.db, pr!.id, { expected: 1 });
    expect(run!.status).toBe('done');
    // The trace is saved just after the run turns terminal.
    for (let attempt = 0; attempt < 200; attempt++) {
      const res = await app.inject({ method: 'GET', url: `/runs/${runId}/trace` });
      if (res.statusCode === 200) return res.json() as RunTrace;
      await new Promise((r) => setTimeout(r, 25));
    }
    throw new Error('trace never appeared');
  }

  it('puts only active skills into the prompt and the trace, in link order', async () => {
    const agentId = await createAgent();
    const first = await createSkill({ body: 'ALPHA rule.' });
    const second = await createSkill({ body: 'BRAVO rule.' });
    const offForAgent = await createSkill({ body: 'CHARLIE rule.' });
    const offGlobally = await createSkill({ body: 'DELTA rule.', enabled: false });
    await link(agentId, {
      links: [
        { skill_id: second.id, enabled: true },
        { skill_id: offForAgent.id, enabled: false },
        { skill_id: offGlobally.id, enabled: true },
        { skill_id: first.id, enabled: true },
      ],
    });

    const trace = await runReview(agentId);
    const { skills, skills_used, skills_tokens, user } = trace.prompt_assembly;

    expect(skills!.indexOf('BRAVO')).toBeLessThan(skills!.indexOf('ALPHA'));
    for (const text of [skills!, user]) {
      expect(text).not.toContain('CHARLIE');
      expect(text).not.toContain('DELTA');
    }
    expect(user).toContain(skills!);
    expect(skills_used!.map((s) => s.name)).toEqual([second.name, first.name]);
    expect(skills_used!.every((s) => s.tokens > 0 && s.version === 1)).toBe(true);
    expect(skills_tokens).toBeGreaterThanOrEqual(skills_used![0]!.tokens + skills_used![1]!.tokens);
    expect(trace.log.some((l) => l.msg.startsWith('skills: 2 attached'))).toBe(true);

    const sent = llm.calls.filter((c) => c.method === 'completeStructured').at(-1)!.req as {
      messages: { content: string }[];
    };
    expect(sent.messages[1]!.content).toBe(user);
  });

  it('adds nothing for an agent without active skills', async () => {
    const trace = await runReview(await createAgent());
    expect(trace.prompt_assembly.skills).toBeNull();
    expect(trace.prompt_assembly.skills_used).toBeUndefined();
    expect(trace.prompt_assembly.skills_tokens).toBeUndefined();
    expect(trace.prompt_assembly.user).not.toContain('## Skills / rules');
    expect(trace.prompt_assembly.system).not.toContain('REVIEW SKILLS');
  });
});
