import type { Container } from '../../platform/container.js';
import type { Skill, SkillImportPreview, SkillSource, SkillType } from '@devdigest/shared';
import { ConflictError } from '../../platform/errors.js';
import { isSkillNameTaken, parseSkillUpload, toSkillDto } from './helpers.js';
import type { UpdateSkill } from './repository.js';

export interface CreateSkillInput {
  name: string;
  description: string;
  type: SkillType;
  body: string;
  source: Extract<SkillSource, 'manual' | 'imported_file'>;
  enabled?: boolean;
}

const nameTaken = (name: string) => new ConflictError(`A skill named "${name}" already exists`);

export class SkillsService {
  constructor(private container: Container) {}

  private get repo() {
    return this.container.skillsRepo;
  }

  async list(workspaceId: string): Promise<Skill[]> {
    return (await this.repo.list(workspaceId)).map(toSkillDto);
  }

  async get(workspaceId: string, id: string): Promise<Skill | undefined> {
    const row = await this.repo.getById(workspaceId, id);
    return row ? toSkillDto(row) : undefined;
  }

  /**
   * An imported skill is someone else's text: it is always saved disabled, so a
   * person has to read it and switch it on.
   */
  async create(workspaceId: string, input: CreateSkillInput): Promise<Skill> {
    await this.assertNameFree(workspaceId, input.name);
    const row = await this.repo
      .insert({
        workspaceId,
        name: input.name,
        description: input.description,
        type: input.type,
        source: input.source,
        body: input.body,
        enabled: input.source === 'imported_file' ? false : (input.enabled ?? true),
      })
      .catch((err: unknown) => {
        // Another request took the name after the check above.
        throw isSkillNameTaken(err) ? nameTaken(input.name) : err;
      });
    return toSkillDto(row);
  }

  async update(workspaceId: string, id: string, patch: UpdateSkill): Promise<Skill | undefined> {
    if (patch.name !== undefined) await this.assertNameFree(workspaceId, patch.name, id);
    const row = await this.repo.update(workspaceId, id, patch);
    return row ? toSkillDto(row) : undefined;
  }

  async delete(workspaceId: string, id: string): Promise<boolean> {
    return this.repo.delete(workspaceId, id);
  }

  /** Parse an upload for review. Saves nothing. */
  async previewImport(
    workspaceId: string,
    filename: string,
    bytes: Uint8Array,
  ): Promise<SkillImportPreview> {
    const preview = parseSkillUpload(filename, bytes);
    if (await this.repo.getByName(workspaceId, preview.name)) {
      preview.warnings.push(`A skill named "${preview.name}" already exists: pick another name.`);
    }
    return preview;
  }

  /** The unique index is the backstop; this gives the caller a readable 409. */
  private async assertNameFree(workspaceId: string, name: string, ownId?: string): Promise<void> {
    const existing = await this.repo.getByName(workspaceId, name);
    if (existing && existing.id !== ownId) {
      throw nameTaken(name);
    }
  }
}
