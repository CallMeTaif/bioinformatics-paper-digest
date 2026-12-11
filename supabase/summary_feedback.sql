-- Reader feedback on summary accuracy ("Was this summary accurate?").
-- Paste into Supabase → SQL Editor → New query → Run.
--
-- Anyone (signed in or not) may ADD a vote; nobody can read others' votes
-- except the admin account, which sees them in the /control dashboard.

create table if not exists public.summary_feedback (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  paper_slug text        not null check (char_length(paper_slug) between 1 and 200),
  helpful    boolean     not null,
  comment    text        check (comment is null or char_length(comment) <= 1000),
  user_id    uuid        references auth.users (id) on delete set null
);

create index if not exists summary_feedback_slug_idx on public.summary_feedback (paper_slug);

alter table public.summary_feedback enable row level security;

grant insert on public.summary_feedback to anon, authenticated;
grant select on public.summary_feedback to authenticated;

drop policy if exists "anyone can submit feedback" on public.summary_feedback;
drop policy if exists "admin reads feedback"       on public.summary_feedback;

-- Insert-only for the public. A signed-in voter may attach only their own id.
create policy "anyone can submit feedback" on public.summary_feedback
  for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());

-- Only the admin account can read the votes.
create policy "admin reads feedback" on public.summary_feedback
  for select using ((auth.jwt() ->> 'email') = 'ai.taif.alharbi@gmail.com');
