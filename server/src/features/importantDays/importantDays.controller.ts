import { Request, Response } from 'express';
import {
  createImportantDay,
  getImportantDayById,
  listImportantDays,
  updateImportantDay,
  softDeleteImportantDay,
  addAttachment,
  removeAttachment,
} from "./importantDays.service";
import {
  createImportantDaySchema,
  updateImportantDaySchema,
  addAttachmentSchema,
  listImportantDaysSchema,
} from '../../validators/importantDays.validate';

import { AuthenticatedRequest } from '../../middleware/auth.js';

// Extracted from JWT middleware — typed on req.user by auth middleware
// interface AuthRequest extends Request {
//   user: { id: string };
// }

// ---------------------------------------------------------------------------
// GET /important-days
// ---------------------------------------------------------------------------
export async function list(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.userId;
    const query  = listImportantDaysSchema.safeParse(req.query);
    if (!query.success) return res.status(400).json({ errors: query.error.flatten() });

    const days = await listImportantDays(userId, query.data);
    return res.json({ data: days });
  } catch (err) {
    console.error('[list important days]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// ---------------------------------------------------------------------------
// GET /important-days/:id
// ---------------------------------------------------------------------------
export async function getOne(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.userId;
    const day    = await getImportantDayById(req.params.id as string, userId);
    if (!day) return res.status(404).json({ error: 'Important day not found' });
    return res.json({ data: day });
  } catch (err) {
    console.error('[get important day]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// ---------------------------------------------------------------------------
// POST /important-days
// ---------------------------------------------------------------------------
export async function create(req: AuthenticatedRequest, res: Response) {
  try {
    const userId  = req.user!.userId;
    console.log("Data is",req.body);
    const parsed  = createImportantDaySchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ errors: parsed.error.flatten() });
    
    

    const day = await createImportantDay({ ...parsed.data, userId });
    return res.status(201).json({ data: day });
  } catch (err) {
    console.error('[create important day]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// ---------------------------------------------------------------------------
// PATCH /important-days/:id
// ---------------------------------------------------------------------------
export async function update(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.userId;
    const parsed = updateImportantDaySchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ errors: parsed.error.flatten() });

    const day = await updateImportantDay(req.params.id as string, userId, parsed.data);
    if (!day) return res.status(404).json({ error: 'Important day not found' });
    return res.json({ data: day });
  } catch (err) {
    console.error('[update important day]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// ---------------------------------------------------------------------------
// DELETE /important-days/:id
// ---------------------------------------------------------------------------
export async function remove(req: AuthenticatedRequest, res: Response) {
  try {
    const userId  = req.user!.userId;
    const deleted = await softDeleteImportantDay(req.params.id as string, userId);
    if (!deleted) return res.status(404).json({ error: 'Important day not found' });
    return res.status(204).send();
  } catch (err) {
    console.error('[delete important day]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// ---------------------------------------------------------------------------
// POST /important-days/:id/attachments
// ---------------------------------------------------------------------------
export async function uploadAttachment(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.userId;

    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      return res.status(400).json({ error: 'No image files provided' });
    }

    const bodyParsed = addAttachmentSchema.safeParse(req.body);
    if (!bodyParsed.success) return res.status(422).json({ errors: bodyParsed.error.flatten() });

    const attachments = [];
    for (const file of req.files) {
      const attachment = await addAttachment(
        req.params.id as string,
        userId,
        file.path,
        file.filename,
        bodyParsed.data.caption,
      );
      attachments.push(attachment);
    }

    return res.status(201).json({ data: attachments });
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'Important day not found') return res.status(404).json({ error: msg });
    console.error('[upload attachment]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// ---------------------------------------------------------------------------
// DELETE /important-days/:id/attachments/:attachmentId
// ---------------------------------------------------------------------------
export async function deleteAttachment(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.userId;
    await removeAttachment(req.params.attachmentId as string, req.params.id as string, userId);
    return res.status(204).send();
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'Important day not found' || msg === 'Attachment not found') {
      return res.status(404).json({ error: msg });
    }
    console.error('[delete attachment]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}