-- GasBird Postgres schema
-- Run once against your Postgres database:
--   psql "$DATABASE_URL" -f setup-postgres-tables.sql

-- gen_random_uuid() lives in pgcrypto on most Postgres versions.
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------
-- gasbird_data: raw telemetry rows from IoT devices
-- ---------------------------------------------------------------
create table if not exists gasbird_data (
  id           uuid        primary key default gen_random_uuid(),
  device_id    text        not null,
  gas_level    integer,
  device_data  jsonb,
  received_at  timestamptz not null default now(),
  client_ip    text,
  user_agent   text,
  created_at   timestamptz not null default now()
);

create index if not exists gasbird_data_device_received_idx
  on gasbird_data (device_id, received_at desc);

create index if not exists gasbird_data_received_at_idx
  on gasbird_data (received_at desc);

-- ---------------------------------------------------------------
-- bird_settings: per-device ntfy configuration
-- One row per device (bird_id = device_id from gasbird_data)
-- ---------------------------------------------------------------
create table if not exists bird_settings (
  id          uuid        primary key default gen_random_uuid(),
  bird_id     text        not null unique,
  ntfy_name   text,
  ntfy_mode   text
              check (
                ntfy_mode is null
                or (length(ntfy_mode) = 11 and ntfy_mode ~ '^GB-[A-Z0-9]{8}$')
              ),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- bird_notifs: rate-limit bookkeeping for outbound notifications
-- ---------------------------------------------------------------
create table if not exists bird_notifs (
  bird_id            text        primary key,
  battery_last_sent  timestamptz,
  updated_at         timestamptz not null default now()
);
