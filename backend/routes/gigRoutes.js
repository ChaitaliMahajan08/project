import { Router } from 'express';
import {
  listGigs,
  getGig,
  createGig,
  completeGig,
  getCategories,
} from '../controllers/gigController.js';
import { applyToGig } from '../controllers/applicationController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', listGigs);
router.get('/categories', getCategories);
router.get('/:id', getGig);
router.post('/', authenticate, createGig);
router.post('/:id/apply', authenticate, applyToGig);
router.patch('/:id/complete', authenticate, completeGig);

export default router;
