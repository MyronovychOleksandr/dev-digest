import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { SkillType } from '@devdigest/shared';
import { getContext } from '../_shared/context.js';
import { IdParams } from '../_shared/schemas.js';
import { NotFoundError } from '../../platform/errors.js';
import { SkillsService } from './service.js';
import {
  IMPORT_BODY_LIMIT_BYTES,
  MAX_SKILL_BODY_CHARS,
  MAX_SKILL_DESCRIPTION_CHARS,
  SKILL_NAME_PATTERN,
} from './constants.js';

/**
 * Skills: markdown review rules. Text only; nothing in them is executed.
 *   GET    /skills                 → list
 *   GET    /skills/:id             → one
 *   POST   /skills                 → create (an import is saved disabled)
 *   PUT    /skills/:id             → edit / toggle
 *   DELETE /skills/:id             → delete (unlinks from every agent)
 *   POST   /skills/import/preview  → parse an upload, save nothing
 */

const name = z.string().regex(SKILL_NAME_PATTERN, 'Use kebab-case, 2–64 characters');
const description = z.string().trim().min(1).max(MAX_SKILL_DESCRIPTION_CHARS);
const body = z
  .string()
  .max(MAX_SKILL_BODY_CHARS)
  .refine((v) => v.trim().length > 0, 'The skill has no text');

const CreateSkillBody = z.object({
  name,
  description,
  type: SkillType,
  body,
  source: z.enum(['manual', 'imported_file']).default('manual'),
  enabled: z.boolean().optional(),
});

const UpdateSkillBody = z.object({
  name: name.optional(),
  description: description.optional(),
  type: SkillType.optional(),
  body: body.optional(),
  enabled: z.boolean().optional(),
});

const ImportPreviewBody = z.object({
  filename: z.string().min(1).max(255),
  content_base64: z.string().min(1).base64(),
});

export default async function skillsRoutes(appBase: FastifyInstance) {
  const app = appBase.withTypeProvider<ZodTypeProvider>();
  const service = new SkillsService(app.container);

  app.get('/skills', async (req) => {
    const { workspaceId } = await getContext(app.container, req);
    return service.list(workspaceId);
  });

  app.get('/skills/:id', { schema: { params: IdParams } }, async (req) => {
    const { workspaceId } = await getContext(app.container, req);
    const skill = await service.get(workspaceId, req.params.id);
    if (!skill) throw new NotFoundError('Skill not found');
    return skill;
  });

  app.post('/skills', { schema: { body: CreateSkillBody } }, async (req, reply) => {
    const { workspaceId } = await getContext(app.container, req);
    const skill = await service.create(workspaceId, req.body);
    reply.status(201);
    return skill;
  });

  app.put('/skills/:id', { schema: { params: IdParams, body: UpdateSkillBody } }, async (req) => {
    const { workspaceId } = await getContext(app.container, req);
    const skill = await service.update(workspaceId, req.params.id, req.body);
    if (!skill) throw new NotFoundError('Skill not found');
    return skill;
  });

  app.delete('/skills/:id', { schema: { params: IdParams } }, async (req) => {
    const { workspaceId } = await getContext(app.container, req);
    const ok = await service.delete(workspaceId, req.params.id);
    if (!ok) throw new NotFoundError('Skill not found');
    return { ok: true };
  });

  app.post(
    '/skills/import/preview',
    { schema: { body: ImportPreviewBody }, bodyLimit: IMPORT_BODY_LIMIT_BYTES },
    async (req) => {
      const { workspaceId } = await getContext(app.container, req);
      const { filename, content_base64 } = req.body;
      return service.previewImport(workspaceId, filename, Buffer.from(content_base64, 'base64'));
    },
  );
}
