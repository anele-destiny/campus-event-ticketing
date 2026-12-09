import { pool, query } from '../config/db.js';
import { generateTicketCredentials } from '../utils/ticketGenerator.js';
import { sendRegistrationEmail } from './email.service.js';

export const bookEventTicket = async ({ eventId, userId }) => {
  const client = await pool.connect();
  let bookingPayload;

  try {
    await client.query('BEGIN');

    // 1. Check if user already has an active registration
    const existingReg = await client.query(
      'SELECT id, status FROM registrations WHERE event_id = $1 AND user_id = $2 FOR UPDATE',
      [eventId, userId]
    );

    if (existingReg.rows.length > 0 && existingReg.rows[0].status === 'confirmed') {
      const err = new Error('You are already registered for this event');
      err.statusCode = 409;
      throw err;
    }

    // 2. Atomically reserve 1 seat only if event is published and has remaining capacity
    const eventRes = await client.query(
      `UPDATE events
       SET booked_count = booked_count + 1
       WHERE id = $1
         AND status = 'published'
         AND booked_count < capacity
       RETURNING id, title, venue, starts_at, capacity, booked_count`,
      [eventId]
    );

    if (eventRes.rows.length === 0) {
      const err = new Error('Event is sold out, unavailable, or does not exist');
      err.statusCode = 409;
      throw err;
    }

    const event = eventRes.rows[0];
    const { ticketCode, qrToken, qrDataUrl } = await generateTicketCredentials();

    // 3. Insert new registration or reactivate a previously cancelled one
    let registration;
    if (existingReg.rows.length > 0) {
      const reactivated = await client.query(
        `UPDATE registrations
         SET status = 'confirmed', ticket_code = $1, qr_token = $2, reminder_sent = FALSE, created_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [ticketCode, qrToken, existingReg.rows[0].id]
      );
      registration = reactivated.rows[0];
    } else {
      const inserted = await client.query(
        `INSERT INTO registrations (event_id, user_id, ticket_code, qr_token, status)
         VALUES ($1, $2, $3, $4, 'confirmed')
         RETURNING *`,
        [eventId, userId, ticketCode, qrToken]
      );
      registration = inserted.rows[0];
    }

    const userRes = await client.query('SELECT full_name, email FROM users WHERE id = $1', [userId]);
    const user = userRes.rows[0];

    await client.query('COMMIT');

    bookingPayload = { registration, event, user, qrDataUrl };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  // 4. Send confirmation email via Resend after transaction commits
  try {
    await sendRegistrationEmail({
      to: bookingPayload.user.email,
      fullName: bookingPayload.user.full_name,
      eventTitle: bookingPayload.event.title,
      venue: bookingPayload.event.venue,
      startsAt: bookingPayload.event.starts_at,
      ticketCode: bookingPayload.registration.ticket_code,
      qrToken: bookingPayload.registration.qr_token,
      qrDataUrl: bookingPayload.qrDataUrl,
    });
  } catch (emailErr) {
    console.error('Resend email failed (ticket still valid):', emailErr);
  }

  return bookingPayload.registration;
};

export const cancelRegistration = async ({ registrationId, userId }) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const regRes = await client.query(
      `UPDATE registrations
       SET status = 'cancelled'
       WHERE id = $1 AND user_id = $2 AND status = 'confirmed'
       RETURNING id, event_id`,
      [registrationId, userId]
    );

    if (regRes.rows.length === 0) {
      const err = new Error('Active registration not found');
      err.statusCode = 404;
      throw err;
    }

    await client.query(
      `UPDATE events
       SET booked_count = GREATEST(booked_count - 1, 0)
       WHERE id = $1`,
      [regRes.rows[0].event_id]
    );

    await client.query('COMMIT');
    return { message: 'Registration cancelled and seat released' };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const getUserRegistrations = async (userId) => {
  const { rows } = await query(
    `SELECT r.id, r.ticket_code, r.qr_token, r.status, r.created_at,
            e.id AS event_id, e.title, e.venue, e.starts_at,
            (c.id IS NOT NULL) AS checked_in
     FROM registrations r
     JOIN events e ON e.id = r.event_id
     LEFT JOIN check_ins c ON c.registration_id = r.id
     WHERE r.user_id = $1
     ORDER BY e.starts_at ASC`,
    [userId]
  );
  return rows;
};