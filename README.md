# Campus & Student Event Ticketing API

A backend service for student chapters, departmental clubs, and campus events to manage event creation, atomic seat reservations, unique access codes and QR tokens, gate check-in verification, and transactional email notifications.

---

## Features

- **Authentication & Role-Based Access Control (RBAC):** JWT authentication supporting `student`, `organizer`, and `admin` roles with `bcrypt` password hashing.
- **Event Management:** Create, list, view, and update campus events with capacity limits and automated attendee update emails on schedule/venue changes or cancellations.
- **Concurrency-Safe Ticket Booking:** Atomic PostgreSQL transactions (`BEGIN` / `COMMIT` / `ROLLBACK`) with row-level checks and unique constraints to prevent overbooking and duplicate registrations.
- **Access Codes & QR Tokens:** Generates unique human-readable ticket codes (e.g., `EVT-8F3A9C21`) alongside cryptographic QR tokens and QR code images upon registration.
- **Check-In Verification:** Organizer endpoint to verify tickets by `ticketCode` or `qrToken` with database-enforced duplicate scan protection.
- **Transactional Emails & Automated Reminders:** Powered by **Resend** for registration confirmations, event updates, and scheduled 24-hour pre-event reminders via `node-cron`.

---

## Tech Stack

- **Runtime & Framework:** Node.js, Express.js
- **Database:** PostgreSQL (`pg`)
- **Authentication:** JSON Web Tokens (`jsonwebtoken`), `bcrypt`
- **Email & QR Utilities:** Resend (`resend`), `qrcode`, `node-cron`
- **Security:** `helmet`, `cors`, `dotenv`

---

## Project Structure

```text
campus-event-ticketing/
├── migrations/
│   └── 001_init.sql              # PostgreSQL schema, indexes, and constraints
├── src/
│   ├── config/
│   │   ├── db.js                 # PostgreSQL connection pool
│   │   └── resend.js             # Resend client configuration
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── booking.controller.js
│   │   ├── checkin.controller.js
│   │   └── event.controller.js
│   ├── jobs/
│   │   └── reminder.job.js       # Cron job for 24-hour event reminders
│   ├── middleware/
│   │   ├── auth.middleware.js    # JWT verification & role guards
│   │   └── error.middleware.js   # Centralized error handler
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── booking.routes.js
│   │   ├── checkin.routes.js
│   │   └── event.routes.js
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── booking.service.js    # Atomic booking & cancellation transactions
│   │   ├── checkin.service.js
│   │   ├── email.service.js      # Resend email templates & dispatch
│   │   └── event.service.js
│   ├── utils/
│   │   ├── migrate.js            # Database migration runner
│   │   └── ticketGenerator.js    # Access code, QR token & QR data URL generator
│   └── server.js                 # Express app entrypoint
├── .env.example
├── .gitignore
└── package.json
```

---

## Database Schema

The relational schema in `migrations/001_init.sql` consists of four core tables:

- **`users`:** Stores user credentials (`id`, `full_name`, `email`, `password_hash`, `role`, `created_at`).
- **`events`:** Stores event details (`id`, `organizer_id`, `title`, `description`, `venue`, `starts_at`, `capacity`, `booked_count`, `status`, `created_at`) with a check constraint ensuring `0 <= booked_count <= capacity`.
- **`registrations`:** Links users to events (`id`, `event_id`, `user_id`, `ticket_code`, `qr_token`, `status`, `reminder_sent`, `created_at`) with a `UNIQUE (event_id, user_id)` constraint to prevent duplicate bookings.
- **`check_ins`:** Records gate scans (`id`, `registration_id`, `checked_in_by`, `checked_in_at`) with a `UNIQUE` constraint on `registration_id` to block duplicate check-ins.

---

## Getting Started

### 1. Prerequisites

- Node.js (v18+ recommended)
- PostgreSQL (v14+ recommended)
- A [Resend](https://resend.com) API key

### 2. Installation

```bash
git clone https://github.com/anele-destiny/campus-event-ticketing.git
cd campus-event-ticketing
npm install
```

### 3. Environment Variables

Create a `.env` file in the root directory based on `.env.example`:

```env
PORT=5000
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/campus_ticketing
JWT_SECRET=your_secure_random_jwt_secret
JWT_EXPIRES_IN=7d
RESEND_API_KEY=re_your_resend_api_key
EMAIL_FROM=Events <onboarding@resend.dev>
```

### 4. Database Setup & Migration

Create the PostgreSQL database (`campus_ticketing`) and run the migration script:

```bash
npm run migrate
```

### 5. Run the Server

```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

Verify the server is running:

```http
GET http://localhost:5000/health
```

---

## API Endpoints

### Health Check

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Returns service health status |

### Authentication

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new `student` or `organizer` account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT bearer token |

### Events

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | List all published upcoming events and remaining seats |
| `GET` | `/api/events/:id` | Public | Get details for a specific event |
| `POST` | `/api/events` | Organizer / Admin | Create and publish a new event |
| `PATCH` | `/api/events/:id` | Organizer / Admin | Update event details or cancel an event (notifies attendees) |

### Registrations & Tickets

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events/:eventId/register` | Authenticated | Atomically reserve a seat, generate ticket credentials, and email confirmation |
| `GET` | `/api/registrations/me` | Authenticated | Retrieve all tickets booked by the logged-in user |
| `PATCH` | `/api/registrations/:id/cancel` | Authenticated | Cancel a confirmed ticket and release the reserved seat |

### Check-In

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/check-ins/verify` | Organizer / Admin | Verify a ticket using `ticketCode` or `qrToken` and record check-in |

---

## Example Requests

### Register an Organizer
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "Anele Destiny Chigozie",
    "email": "organizer@campus.edu",
    "password": "Password123!",
    "role": "organizer"
  }'
```

### Create an Event
```bash
curl -X POST http://localhost:5000/api/events \
  -H "Authorization: Bearer <ORGANIZER_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Campus Tech & Engineering Summit",
    "description": "Annual departmental conference and workshop",
    "venue": "Main Auditorium",
    "startsAt": "2026-12-20T10:00:00Z",
    "capacity": 100
  }'
```

### Book a Ticket
```bash
curl -X POST http://localhost:5000/api/events/<EVENT_ID>/register \
  -H "Authorization: Bearer <STUDENT_TOKEN>"
```

### Verify Check-In
```bash
curl -X POST http://localhost:5000/api/check-ins/verify \
  -H "Authorization: Bearer <ORGANIZER_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "ticketCode": "EVT-8F3A9C21"
  }'
```

---

## Author

**Anele Destiny Chigozie**
BAD/2026/TC-9/0130
TechCrush Standalone Capstone Project
