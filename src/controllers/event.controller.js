import * as eventService from '../services/event.service.js';

export const create = async (req, res, next) => {
  try {
    const { title, description, venue, startsAt, capacity } = req.body;
    if (!title || !venue || !startsAt || !capacity) {
      return res.status(400).json({ message: 'title, venue, startsAt, and capacity are required' });
    }
    const event = await eventService.createEvent(req.user.id, {
      title,
      description,
      venue,
      startsAt,
      capacity: Number(capacity),
    });
    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
};

export const getAll = async (_req, res, next) => {
  try {
    const events = await eventService.listEvents();
    res.json(events);
  } catch (err) {
    next(err);
  }
};

export const getOne = async (req, res, next) => {
  try {
    const event = await eventService.getEventById(req.params.id);
    res.json(event);
  } catch (err) {
    next(err);
  }
};

export const update = async (req, res, next) => {
  try {
    const event = await eventService.updateEvent(req.params.id, req.user.id, req.body);
    res.json(event);
  } catch (err) {
    next(err);
  }
};