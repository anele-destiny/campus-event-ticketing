import * as bookingService from '../services/booking.service.js';

export const registerForEvent = async (req, res, next) => {
  try {
    const registration = await bookingService.bookEventTicket({
      eventId: req.params.eventId,
      userId: req.user.id,
    });
    res.status(201).json({
      message: 'Registration confirmed',
      registration,
    });
  } catch (err) {
    next(err);
  }
};

export const cancel = async (req, res, next) => {
  try {
    const result = await bookingService.cancelRegistration({
      registrationId: req.params.id,
      userId: req.user.id,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
};

export const myTickets = async (req, res, next) => {
  try {
    const tickets = await bookingService.getUserRegistrations(req.user.id);
    res.json(tickets);
  } catch (err) {
    next(err);
  }
};