import type { Agent, AgentVersion, CiFailOn, Provider, ReviewStrategy } from '@devdigest/shared';
import { AgentVersionConfig } from '@devdigest/shared';
import type { AgentRow, AgentVersionRow } from './repository.js';

/**
 * Pure helpers for the agents module — DB row ⇄ DTO mapping and the
 * config-version-bump rule. No I/O; behaviour-identical to the previous inline
 * implementations.
 */

/** Map a persisted agent row to the public `Agent` DTO. */
export function toAgentDto(row: AgentRow, skillCount?: number): Agent {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    provider: row.provider as Provider,
    model: row.model,
    system_prompt: row.systemPrompt,
    output_schema: row.outputSchema ?? null,
    enabled: row.enabled,
    version: row.version,
    strategy: row.strategy as ReviewStrategy,
    ci_fail_on: row.ciFailOn as CiFailOn,
    repo_intel: row.repoIntel,
    ...(skillCount !== undefined ? { skill_count: skillCount } : {}),
  };
}

/**
 * Map a persisted `agent_versions` row to the public `AgentVersion` DTO. The
 * stored `config_json` is untyped jsonb (a snapshot from an older config shape
 * could drift), so it is parsed through `AgentVersionConfig` — a malformed
 * snapshot throws here rather than leaking an unvalidated blob to the client.
 */
export function toAgentVersionDto(row: AgentVersionRow): AgentVersion {
  return {
    agent_id: row.agentId,
    version: row.version,
    config: AgentVersionConfig.parse(row.configJson),
    created_at: row.createdAt.toISOString(),
  };
}

/** One agent ⇄ skill link; position in the list is the prompt order. */
export interface SkillLinkInput {
  skillId: string;
  enabled: boolean;
}

/** True when both lists link the same skills, in the same order, equally enabled. */
export function sameSkillLinks(a: SkillLinkInput[], b: SkillLinkInput[]): boolean {
  return (
    a.length === b.length &&
    a.every((link, i) => link.skillId === b[i]!.skillId && link.enabled === b[i]!.enabled)
  );
}

/** Links for `skillIds` in that order; a skill already linked keeps its switch. */
export function reorderSkillLinks(
  current: SkillLinkInput[],
  skillIds: string[],
): SkillLinkInput[] {
  const enabled = new Map(current.map((l) => [l.skillId, l.enabled]));
  return skillIds.map((skillId) => ({ skillId, enabled: enabled.get(skillId) ?? true }));
}

/** `current` with `skillId` placed at `order` (default: the end). */
export function placeSkillLink(
  current: SkillLinkInput[],
  skillId: string,
  order?: number,
): SkillLinkInput[] {
  const links = current.filter((l) => l.skillId !== skillId);
  const enabled = current.find((l) => l.skillId === skillId)?.enabled ?? true;
  links.splice(Math.max(0, order ?? links.length), 0, { skillId, enabled });
  return links;
}

/** Fields whose change bumps the agent's config version (anything but `enabled`). */
export interface ConfigChangePatch {
  name?: string;
  description?: string;
  provider?: Provider;
  model?: string;
  systemPrompt?: string;
  outputSchema?: unknown;
  strategy?: ReviewStrategy;
  ciFailOn?: CiFailOn;
  repoIntel?: boolean;
}

/**
 * True when a patch changes config (vs. just toggling `enabled`) relative to the
 * existing row — a config change bumps the version and snapshots agent_versions.
 */
export function isConfigChange(
  existing: Pick<
    AgentRow,
    | 'name'
    | 'description'
    | 'provider'
    | 'model'
    | 'systemPrompt'
    | 'strategy'
    | 'ciFailOn'
    | 'repoIntel'
  >,
  patch: ConfigChangePatch,
): boolean {
  return (
    (patch.name !== undefined && patch.name !== existing.name) ||
    (patch.description !== undefined && patch.description !== existing.description) ||
    (patch.provider !== undefined && patch.provider !== existing.provider) ||
    (patch.model !== undefined && patch.model !== existing.model) ||
    (patch.systemPrompt !== undefined && patch.systemPrompt !== existing.systemPrompt) ||
    (patch.strategy !== undefined && patch.strategy !== existing.strategy) ||
    (patch.ciFailOn !== undefined && patch.ciFailOn !== existing.ciFailOn) ||
    (patch.repoIntel !== undefined && patch.repoIntel !== existing.repoIntel) ||
    patch.outputSchema !== undefined
  );
}
