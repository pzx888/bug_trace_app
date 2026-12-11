create table bugs (
  id integer generated always as identity primary key,
  stage text not null check (stage in ('production', 'preview')),
  title text not null,
  description text not null,
  steps text not null default '',
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  status text not null check (status in ('open', 'in_progress', 'resolved', 'closed')),
  reporter_sub text not null,
  reporter_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table bug_events (
  id integer generated always as identity primary key,
  bug_id integer not null references bugs (id),
  actor_sub text not null,
  actor_name text not null,
  kind text not null check (kind in ('created', 'status_changed', 'comment')),
  from_status text,
  to_status text,
  body text not null default '',
  created_at timestamptz not null default now()
);

create index bugs_stage_status_updated_idx on bugs (stage, status, updated_at desc);
create index bug_events_bug_id_idx on bug_events (bug_id, id);
