create table if not exists pace_state (
  id int primary key,
  activity_name text not null,
  interval_min int not null,
  routine_due_at bigint not null,
  water_due_at bigint not null,
  book_due_at bigint not null,
  paused boolean not null default false,
  paused_remaining_ms bigint not null default 0,
  saving int not null,
  saving_target int not null,
  saving_name text not null,
  project_name text not null,
  project_days int not null,
  tasks jsonb not null,
  extras jsonb not null,
  prompted_key text not null default '',
  updated_at timestamptz not null default now(),
  constraint pace_state_one_row check (id = 1)
);

create table if not exists pace_events (
  id bigserial primary key,
  client_id text not null unique,
  kind text not null check (kind in ('kept', 'snoozed', 'skipped')),
  name text not null,
  at_ms bigint not null
);

create index if not exists pace_events_at_idx on pace_events (at_ms desc);
