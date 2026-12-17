create table if not exists pace_backups (
 owner_id uuid primary key,
 revision integer not null default 1,
 document jsonb not null,
 saved_at timestamptz not null default now()
);
alter table pace_backups enable row level security;
