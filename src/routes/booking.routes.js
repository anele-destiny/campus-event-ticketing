import { Router } from 'express';
import * as bookingController from '../controllers/booking.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();
router.post('/events/:eventId/register', authenticate, bookingController.registerForEvent);
router.get('/registrations/me', authenticate, bookingController.myTickets);
router.patch('/registrations/:id/cancel', authenticate, bookingController.cancel);

export default router;