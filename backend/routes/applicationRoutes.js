import { Router } from 'express';
import { acceptApplication } from '../controllers/applicationController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.patch('/:appId/accept', authenticate, acceptApplication);

export default router;
