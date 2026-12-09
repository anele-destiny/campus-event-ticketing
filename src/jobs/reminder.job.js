import cron from 'node-cron';
import { query } from '../config/db.js';
import { sendReminderEmail } from '../services/email.service.js';

export const startReminderJob = () => {
  cron.schedule('*/30 * * * *', async () => {
    try {
      const { rows } = await query(
        `SELECT r.id AS registration_id, r.ticket_code,
                u.email, u.full_name,
                e.title, e.venue, e.starts_at
         FROM registrations r
         JOIN users u ON u.id = r.user_id
         JOIN events e ON e.id = r.event_id
         WHERE r.status = 'confirmed'
           AND r.reminder_sent = FALSE
           AND e.status = 'published'
           AND e.starts_at BETWEEN NOW() AND NOW() + INTERVAL '24 hours'`
      );

      for (const item of rows) {
        try {
          await sendReminderEmail({
            to: item.email,
            fullName: item.full_name,
            eventTitle: item.title,
            venue: item.venue,
            startsAt: item.starts_at,
            ticketCode: item.ticket_code,
          });

          await query('UPDATE registrations SET reminder_sent = TRUE WHERE id = $1', [
            item.registration_id,
          ]);
        } catch (err) {
          console.error(`Failed reminder for registration ${item.registration_id}:`, err);
        }
      }
    } catch (err) {
      console.error('Reminder cron job error:', err);
    }
  });
};