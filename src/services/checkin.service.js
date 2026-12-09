import { query } from '../config/db.js';

export const verifyAndCheckIn = async ({ codeOrToken, organizerId }) => {
  const regRes = await query(
    `SELECT r.id AS registration_id, r.ticket_code, r.status AS reg_status,
            e.id AS event_id, e.title AS event_title, e.organizer_id,
            u.full_name AS attendee_name, u.email AS attendee_email
     FROM registrations r
     JOIN events e ON e.id = r.event_id
     JOIN users u ON u.id = r.user_id
     WHERE r.ticket_code = $1 OR r.qr_token = $1`,
    [codeOrToken.trim()]
  );

  if (regRes.rows.length === 0) {
    const err = new Error('Invalid ticket code or QR token');
    err.statusCode = 404;
    throw err;
  }

  const ticket = regRes.rows[0];

  if (ticket.organizer_id !== organizerId) {
    const err = new Error('You are not authorized to check in attendees for this event');
    err.statusCode = 403;
    throw err;
  }

  if (ticket.reg_status !== 'confirmed') {
    const err = new Error('This ticket has been cancelled');
    err.statusCode = 400;
    throw err;
  }

  try {
    const checkInRes = await query(
      `INSERT INTO check_ins (registration_id, checked_in_by)
       VALUES ($1, $2)
       RETURNING id, checked_in_at`,
      [ticket.registration_id, organizerId]
    );

    return {
      status: 'checked_in',
      checkedInAt: checkInRes.rows[0].checked_in_at,
      attendee: {
        name: ticket.attendee_name,
        email: ticket.attendee_email,
      },
      event: ticket.event_title,
      ticketCode: ticket.ticket_code,
    };
  } catch (err) {
    // PostgreSQL unique_violation error code = 23505
    if (err.code === '23505') {
      const dupErr = new Error('Ticket has already been checked in');
      dupErr.statusCode = 409;
      throw dupErr;
    }
    throw err;
  }
};