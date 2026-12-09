import { Router } from 'express';
import * as eventController from '../controllers/event.controller.js';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware.js';

const router = Router();
router.get('/', eventController.getAll);
router.get('/:id', eventController.getOne);
router.post('/', authenticate, authorizeRoles('organizer', 'admin'), eventController.create);
router.patch('/:id', authenticate, authorizeRoles('organizer', 'admin'), eventController.update);

export default router;