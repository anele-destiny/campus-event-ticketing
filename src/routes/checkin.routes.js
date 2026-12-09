import { Router } from 'express';
import * as checkinController from '../controllers/checkin.controller.js';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware.js';

const router = Router();
router.post('/verify', authenticate, authorizeRoles('organizer', 'admin'), checkinController.checkIn);

export default router;