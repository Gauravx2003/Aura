import { Request } from 'express';
import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from '../config/cloudinary.js';

// Define the asset optimization storage mapping rules
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req: Request, file: Express.Multer.File) => {
    return {
      folder: 'aura_tracker_attachments', // Groups all app images into an isolated Cloudinary directory
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
      transformation: [{ width: 1080, height: 1080, crop: 'limit', quality: 'auto' }], // Optimizes image footprint on upload
    };
  },
});

// Build the localized upload interceptor instance
export const uploadFile = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // Safety parameter capping incoming files at 5MB max
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('INVALID_FORMAT: Only image attachments are allowed for daily tracking logs.'));
    }
  },
});