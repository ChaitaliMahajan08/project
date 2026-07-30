import { Router } from 'express';
import {
  getDashboard,
  createReview,
  updateProfile,
  getAllSkills,
} from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/dashboard', authenticate, getDashboard);
router.get('/skills', getAllSkills);
router.post('/reviews', authenticate, createReview);
router.put('/profile/skills', authenticate, updateProfile);

export default router;
