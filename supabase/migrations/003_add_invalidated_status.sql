-- 003_add_invalidated_status.sql
-- Support invalidated quiz attempts with a recorded reason

alter table public.quiz_attempts
  drop constraint if exists quiz_attempts_status_check;

alter table public.quiz_attempts
  add constraint quiz_attempts_status_check
  check (status in ('in_progress', 'completed', 'abandoned', 'invalidated'));

alter table public.quiz_attempts
  add column if not exists invalidation_reason text;
