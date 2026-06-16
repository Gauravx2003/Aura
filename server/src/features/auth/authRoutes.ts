import { Router } from 'express';
import { register, login } from './authController.js';

const router = Router();

// Mount controller methods to distinct authentication REST paths [cite: 1]
router.post('/register', register);
router.post('/login', login);

export default router;