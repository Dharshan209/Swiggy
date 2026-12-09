create extension if not exists pgcrypto;

create table public.responses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  device_id text not null unique,
  fp_hash text,
  q1 text not null,
  q2 text not null,
  q3 text not null,
  q3_other text,
  q4 text not null,
  synced_to_sheet boolean not null default false,
  sync_error text
);

alter table public.responses enable row level security;

-- Anonymous visitors may only INSERT. No select/update/delete.
create policy "anon can insert" on public.responses
  for insert to anon with check (true);

alter table public.responses
  add constraint q2_valid check (q2 in ('₹100–₹200','₹200–₹300','₹300–₹400','₹400+')),
  add constraint q4_valid check (q4 in ('₹150–₹200','₹200–₹250','₹250–₹300','₹300+')),
  add constraint q1_len check (char_length(q1) between 1 and 300),
  add constraint q3_len check (char_length(q3) between 1 and 300),
  add constraint q3_other_len check (q3_other is null or char_length(q3_other) <= 140),
  add constraint device_id_len check (char_length(device_id) between 8 and 100);

-- anon may only insert the answer columns, never set sync fields
revoke all on public.responses from anon;
grant insert (device_id, fp_hash, q1, q2, q3, q3_other, q4) on public.responses to anon;

create index responses_unsynced_idx on public.responses (created_at) where synced_to_sheet = false;
