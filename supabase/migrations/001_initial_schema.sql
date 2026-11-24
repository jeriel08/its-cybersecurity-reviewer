-- 001_initial_schema.sql
-- Idempotent initial schema for Interactive ITS Cybersecurity Reviewer

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      split_part(new.email, '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- 2. Questions Bank (150 ITS Cybersecurity items)
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  item_number smallint unique not null check (item_number > 0),
  category text not null,
  question_text text not null,
  options jsonb not null check (
    jsonb_typeof(options) = 'array'
    and jsonb_array_length(options) = 4
  ),
  correct_option_index smallint not null check (correct_option_index between 0 and 3),
  created_at timestamptz not null default now()
);

-- 3. Terms Glossary (17 ITS Cybersecurity terms)
create table if not exists public.terms (
  id uuid primary key default gen_random_uuid(),
  term text unique not null,
  full_name text not null,
  purpose text not null,
  created_at timestamptz not null default now()
);

-- 4. Quiz Attempts
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null default 'mixed' check (mode in ('mixed', 'questions_only', 'terms_only')),
  total_questions smallint not null default 50 check (total_questions > 0),
  score smallint check (score is null or (score >= 0 and score <= total_questions)),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'abandoned')),
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

-- 5. Attempt Answers (snapshot of randomized questions & options per attempt)
create table if not exists public.attempt_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.quiz_attempts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  position smallint not null check (position >= 1),
  source_type text not null check (source_type in ('question', 'term')),
  question_id uuid references public.questions(id) on delete set null,
  term_id uuid references public.terms(id) on delete set null,
  category text not null,
  prompt text not null,
  options jsonb not null check (
    jsonb_typeof(options) = 'array'
    and jsonb_array_length(options) = 4
  ),
  correct_option_index smallint not null check (correct_option_index between 0 and 3),
  selected_option_index smallint check (selected_option_index is null or selected_option_index between 0 and 3),
  is_correct boolean,
  is_flagged boolean not null default false,
  answered_at timestamptz,
  unique (attempt_id, position),
  constraint attempt_answers_source_fk_check check (
    (source_type = 'question' and question_id is not null and term_id is null)
    or (source_type = 'term' and term_id is not null and question_id is null)
  )
);

-- Indexes
create index if not exists idx_questions_category
  on public.questions (category);

create index if not exists idx_quiz_attempts_user_started
  on public.quiz_attempts (user_id, started_at desc);

create index if not exists idx_attempt_answers_user_id
  on public.attempt_answers (user_id);

create index if not exists idx_attempt_answers_question_id
  on public.attempt_answers (question_id);

create index if not exists idx_attempt_answers_term_id
  on public.attempt_answers (term_id);

-- Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.questions enable row level security;
alter table public.terms enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.attempt_answers enable row level security;

-- Least-privilege table grants
revoke all on public.profiles, public.questions, public.terms, public.quiz_attempts, public.attempt_answers from anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.questions, public.terms to authenticated;
grant select, insert, update, delete on public.quiz_attempts, public.attempt_answers to authenticated;

-- Profiles policies
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Questions policies (read-only for authenticated users)
drop policy if exists "Authenticated users can read questions" on public.questions;
create policy "Authenticated users can read questions"
  on public.questions
  for select
  to authenticated
  using (true);

-- Terms policies (read-only for authenticated users)
drop policy if exists "Authenticated users can read terms" on public.terms;
create policy "Authenticated users can read terms"
  on public.terms
  for select
  to authenticated
  using (true);

-- Quiz attempts policies
drop policy if exists "Users can view own quiz attempts" on public.quiz_attempts;
create policy "Users can view own quiz attempts"
  on public.quiz_attempts
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create own quiz attempts" on public.quiz_attempts;
create policy "Users can create own quiz attempts"
  on public.quiz_attempts
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own quiz attempts" on public.quiz_attempts;
create policy "Users can update own quiz attempts"
  on public.quiz_attempts
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own quiz attempts" on public.quiz_attempts;
create policy "Users can delete own quiz attempts"
  on public.quiz_attempts
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Attempt answers policies
drop policy if exists "Users can view own attempt answers" on public.attempt_answers;
create policy "Users can view own attempt answers"
  on public.attempt_answers
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own attempt answers" on public.attempt_answers;
create policy "Users can insert own attempt answers"
  on public.attempt_answers
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.quiz_attempts a
      where a.id = attempt_id
        and a.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can update own attempt answers" on public.attempt_answers;
create policy "Users can update own attempt answers"
  on public.attempt_answers
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.quiz_attempts a
      where a.id = attempt_id
        and a.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can delete own attempt answers" on public.attempt_answers;
create policy "Users can delete own attempt answers"
  on public.attempt_answers
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
