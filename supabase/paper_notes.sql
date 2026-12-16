-- Private per-paper notes for BioRead.
-- Paste this into Supabase → SQL Editor → New query → Run.
--
-- One note per (user, paper). Row-level security guarantees each signed-in user
-- can only ever see and change their OWN notes — nobody else (not even other
-- signed-in users) can read them.

create table if not exists public.paper_notes (
  user_id    uuid        not null references auth.users (id) on delete cascade,
  paper_slug text        not null check (char_length(paper_slug) between 1 and 200),
  body       text        not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, paper_slug)
);

-- Keep updated_at fresh on every change (reuses the reading-list trigger function).
drop trigger if exists trg_touch_paper_notes on public.paper_notes;
create trigger trg_touch_paper_notes
  before update on public.paper_notes
  for each row execute function public.touch_reading_list();

alter table public.paper_notes enable row level security;

drop policy if exists "read own notes"   on public.paper_notes;
drop policy if exists "insert own notes" on public.paper_notes;
drop policy if exists "update own notes" on public.paper_notes;
drop policy if exists "delete own notes" on public.paper_notes;

create policy "read own notes"   on public.paper_notes
  for select using (auth.uid() = user_id);
create policy "insert own notes" on public.paper_notes
  for insert with check (auth.uid() = user_id);
create policy "update own notes" on public.paper_notes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own notes" on public.paper_notes
  for delete using (auth.uid() = user_id);
