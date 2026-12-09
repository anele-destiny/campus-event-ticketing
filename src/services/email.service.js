import { resend, EMAIL_FROM } from '../config/resend.js';

export const sendRegistrationEmail = async ({
  to,
  fullName,
  eventTitle,
  venue,
  startsAt,
  ticketCode,
  qrToken,
  qrDataUrl,
}) => {
  const formattedDate = new Date(startsAt).toLocaleString('en-US', {
    dateStyle: 'full',
    timeStyle: 'short',
  });

  await resend.emails.send({
    from: EMAIL_FROM,
    to,
    subject: `Ticket Confirmed: ${eventTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto;">
        <h2>You're registered, ${fullName}!</h2>
        <p>Your seat for <strong>${eventTitle}</strong> has been reserved.</p>
        <p><strong>Venue:</strong> ${venue}<br/>
           <strong>Date & Time:</strong> ${formattedDate}</p>
        <div style="padding: 16px; border: 1px solid #ddd; border-radius: 8px; text-align: center;">
          <p style="margin: 0; font-size: 13px; color: #555;">ACCESS CODE</p>
          <p style="font-size: 22px; font-weight: bold; letter-spacing: 2px; margin: 8px 0;">${ticketCode}</p>
          <img src="${qrDataUrl}" alt="Ticket QR Code" width="180" height="180" />
          <p style="font-size: 11px; color: #888; word-break: break-all;">Token: ${qrToken}</p>
        </div>
      </div>
    `,
  });
};

export const sendReminderEmail = async ({ to, fullName, eventTitle, venue, startsAt, ticketCode }) => {
  const formattedDate = new Date(startsAt).toLocaleString('en-US', {
    dateStyle: 'full',
    timeStyle: 'short',
  });

  await resend.emails.send({
    from: EMAIL_FROM,
    to,
    subject: `Reminder: ${eventTitle} starts soon!`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto;">
        <h2>Hi ${fullName},</h2>
        <p>This is a reminder that <strong>${eventTitle}</strong> is coming up soon.</p>
        <p><strong>Venue:</strong> ${venue}<br/>
           <strong>Date & Time:</strong> ${formattedDate}<br/>
           <strong>Your Access Code:</strong> ${ticketCode}</p>
      </div>
    `,
  });
};

export const sendEventUpdateEmail = async ({ to, fullName, eventTitle, updateSummary }) => {
  await resend.emails.send({
    from: EMAIL_FROM,
    to,
    subject: `Event Update: ${eventTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto;">
        <h2>Update for ${eventTitle}</h2>
        <p>Hi ${fullName},</p>
        <p>${updateSummary}</p>
      </div>
    `,
  });
};