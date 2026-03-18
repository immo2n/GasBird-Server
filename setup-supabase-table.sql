-- bird_settings table
-- One row per device (bird_id = device_id from gasbird_data)

create table if not exists bird_settings (
  id          uuid        default gen_random_uuid() primary key,
  bird_id     text        not null unique,
  ntfy_name   text        default null,
  ntfy_mode   text        default null
                          check (
                            ntfy_mode is null
                            or (length(ntfy_mode) = 11 and ntfy_mode ~ '^GB-[A-Z0-9]{8}$')
                          ),
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- RLS: your API uses the anon key but handles auth itself via JWT cookies,
-- so grant the anon role full access (the real gate is your Next.js middleware).
alter table bird_settings enable row level security;

create policy "anon can read bird_settings"
  on bird_settings for select
  to anon using (true);

create policy "anon can insert bird_settings"
  on bird_settings for insert
  to anon with check (true);

create policy "anon can update bird_settings"
  on bird_settings for update
  to anon using (true) with check (true);
