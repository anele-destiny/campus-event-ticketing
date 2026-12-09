import { query } from '../config/db.js';
import { sendEventUpdateEmail } from './email.service.js';

export const createEvent = async (organizerId, { title, description, venue, startsAt, capacity }) => {
  const { rows } = await query(
    `INSERT INTO events (organizer_id, title, description, venue, starts_at, capacity)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [organizerId, title, description, venue, startsAt, capacity]
  );
  return rows[0];
};

export const listEvents = async () => {
  const { rows } = await query(
    `SELECT e.*, u.full_name AS organizer_name, (e.capacity - e.booked_count) AS seats_remaining
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.status = 'published'
     ORDER BY e.starts_at ASC`
  );
  return rows;
};

export const getEventById = async (eventId) => {
  const { rows } = await query(
    `SELECT e.*, u.full_name AS organizer_name, (e.capacity - e.booked_count) AS seats_remaining
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [eventId]
  );
  if (rows.length === 0) {
    const err = new Error('Event not found');
    err.statusCode = 404;
    throw err;
  }
  return rows[0];
};

export const updateEvent = async (eventId, organizerId, updates) => {
  const { title, description, venue, startsAt, capacity, status } = updates;

  const { rows } = await query(
    `UPDATE events
     SET title       = COALESCE($1, title),
         description = COALESCE($2, description),
         venue       = COALESCE($3, venue),
         starts_at   = COALESCE($4, starts_at),
         capacity    = COALESCE($5, capacity),
         status      = COALESCE($6, status)
     WHERE id = $7 AND organizer_id = $8
     RETURNING *`,
    [title, description, venue, startsAt, capacity, status, eventId, organizerId]
  );

  if (rows.length === 0) {
    const err = new Error('Event not found or unauthorized');
    err.statusCode = 404;
    throw err;
  }

  const updatedEvent = rows[0];

  // Notify confirmed attendees if venue, time, or cancellation changed
  if (venue || startsAt || status === 'cancelled') {
    const attendees = await query(
      `SELECT u.email, u.full_name
       FROM registrations r
       JOIN users u ON u.id = r.user_id
       WHERE r.event_id = $1 AND r.status = 'confirmed'`,
      [eventId]
    );

    const summary =
      status === 'cancelled'
        ? 'This event has been cancelled by the organizer.'
        : `Event details updated — Venue: ${updatedEvent.venue}, Starts at: ${new Date(updatedEvent.starts_at).toLocaleString()}.`;

    await Promise.allSettled(
      attendees.rows.map((a) =>
        sendEventUpdateEmail({
          to: a.email,
          fullName: a.full_name,
          eventTitle: updatedEvent.title,
          updateSummary: summary,
        })
      )
    );
  }

  return updatedEvent;
};