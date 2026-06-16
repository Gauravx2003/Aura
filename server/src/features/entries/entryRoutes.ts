import { Router } from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { uploadFile } from '../../middleware/uploadHandler.js';
import { createDailyLog, getEntries } from './entryController.js';

const router = Router();

router.use(authenticateToken);

// Mount your log generation controller, protected by your Multer Cloudinary attachment engine
router.post('/', uploadFile.single('attachment'), createDailyLog);

// Fetch logs for the authenticated user
router.get('/', getEntries);

export default router;