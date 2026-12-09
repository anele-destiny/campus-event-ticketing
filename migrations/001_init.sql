-- Enable UUID generation (if using UUIDs; SERIAL/BIGSERIAL works too)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users (students, event organizers, admins)
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name     VARCHAR(150) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          VARCHAR(20) NOT NULL DEFAULT 'student'
                  CHECK (role IN ('student', 'organizer', 'admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Events
CREATE TABLE events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id  UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title         VARCHAR(200) NOT NULL,
  description   TEXT,
  venue         VARCHAR(255) NOT NULL,
  starts_at     TIMESTAMPTZ NOT NULL,
  capacity      INTEGER NOT NULL CHECK (capacity > 0),
  booked_count  INTEGER NOT NULL DEFAULT 0 CHECK (booked_count >= 0 AND booked_count <= capacity),
  status        VARCHAR(20) NOT NULL DEFAULT 'published'
                  CHECK (status IN ('draft', 'published', 'cancelled', 'completed')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_events_starts_at ON events (starts_at);
CREATE INDEX idx_events_organizer ON events (organizer_id);

-- 3. Registrations / Tickets
CREATE TABLE registrations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id      UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ticket_code   VARCHAR(128) NOT NULL UNIQUE,
  qr_token      VARCHAR(128) NOT NULL UNIQUE,
  status        VARCHAR(20) NOT NULL DEFAULT 'confirmed'
                  CHECK (status IN ('confirmed', 'cancelled')),
  reminder_sent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Prevents a user from holding multiple active/registered rows for the same event
  CONSTRAINT uq_registration_event_user UNIQUE (event_id, user_id)
);

CREATE INDEX idx_registrations_event ON registrations (event_id);
CREATE INDEX idx_registrations_user ON registrations (user_id);

-- 4. Check-ins
CREATE TABLE check_ins (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id UUID NOT NULL UNIQUE REFERENCES registrations(id) ON DELETE CASCADE,
  checked_in_by   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  checked_in_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);