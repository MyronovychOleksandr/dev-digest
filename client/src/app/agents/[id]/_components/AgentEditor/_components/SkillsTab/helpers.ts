import type { AgentSkillLink, Skill } from "@devdigest/shared";

/** One line of the tab: a workspace skill and its link to this agent, if any. */
export interface SkillRow {
  skill: Skill;
  linked: boolean;
  enabled: boolean;
}

/** One link as the API takes it; position in the list is the prompt order. */
export interface LinkInput {
  skill_id: string;
  enabled: boolean;
}

/** Linked skills in prompt order, then the rest in the order they came. */
export function toRows(skills: Skill[], links: AgentSkillLink[]): SkillRow[] {
  const byId = new Map(skills.map((skill) => [skill.id, skill]));
  const linked = [...links]
    .sort((a, b) => a.order - b.order)
    .flatMap((link) => {
      const skill = byId.get(link.skill_id);
      return skill ? [{ skill, linked: true, enabled: link.enabled }] : [];
    });
  const taken = new Set(linked.map((row) => row.skill.id));
  const rest = skills
    .filter((skill) => !taken.has(skill.id))
    .map((skill) => ({ skill, linked: false, enabled: false }));
  return [...linked, ...rest];
}

export function toLinks(rows: SkillRow[]): LinkInput[] {
  return rows.filter((r) => r.linked).map((r) => ({ skill_id: r.skill.id, enabled: r.enabled }));
}

/** Switching off keeps the position; the first switch-on appends to the end. */
export function setEnabled(links: LinkInput[], skillId: string, enabled: boolean): LinkInput[] {
  if (!links.some((l) => l.skill_id === skillId)) return [...links, { skill_id: skillId, enabled }];
  return links.map((l) => (l.skill_id === skillId ? { ...l, enabled } : l));
}

/** The same list with `skillId` moved to position `to`; unchanged if it cannot move. */
export function moveLink(links: LinkInput[], skillId: string, to: number): LinkInput[] {
  const from = links.findIndex((l) => l.skill_id === skillId);
  if (from < 0 || to < 0 || to >= links.length || to === from) return links;
  const next = [...links];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function filterRows(rows: SkillRow[], query: string): SkillRow[] {
  const q = query.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(
    ({ skill }) =>
      skill.name.toLowerCase().includes(q) || skill.description.toLowerCase().includes(q),
  );
}
