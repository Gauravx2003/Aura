import { Router } from 'express';
import { authenticateToken } from '../../middleware/auth';
import { uploadFile } from '../../middleware/uploadHandler';
import {
  list,
  getOne,
  create,
  update,
  remove,
  uploadAttachment,
  deleteAttachment,
} from './importantDays.controller';

const router = Router();

// All routes require a valid JWT
router.use(authenticateToken);

// ─── Important Day CRUD ────────────────────────────────────────────────────
// GET    /api/important-days              → list all (with ?upcoming=true filter)
// POST   /api/important-days              → create new
// GET    /api/important-days/:id          → get one with attachments + reminders
// PATCH  /api/important-days/:id          → update fields and/or reminders
// DELETE /api/important-days/:id          → soft delete

router.get('/',     list);
router.post('/',    create);
router.get('/:id',  getOne);
router.patch('/:id', update);
router.delete('/:id', remove);

// ─── Attachment sub-resource ───────────────────────────────────────────────
// POST   /api/important-days/:id/attachments              → upload one image
// DELETE /api/important-days/:id/attachments/:attachmentId → remove one image

router.post(  '/:id/attachments', uploadFile.array('attachments', 5), uploadAttachment);
router.delete('/:id/attachments/:attachmentId',      deleteAttachment);

export default router;