-- 002_restrict_umindanao_domain.sql
-- Restrict new user creation to @umindanao.edu.ph and support Google OAuth profile names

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
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(new.email, '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create or replace function public.hook_restrict_umindanao_email(event jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  user_email text;
  local_part text;
  email_domain text;
begin
  user_email := lower(trim(coalesce(event -> 'user' ->> 'email', '')));
  local_part := split_part(user_email, '@', 1);
  email_domain := split_part(user_email, '@', 2);

  if local_part = '' or email_domain <> 'umindanao.edu.ph' or position('@' in substring(user_email from position('@' in user_email) + 1)) > 0 then
    return jsonb_build_object(
      'error',
      jsonb_build_object(
        'http_code', 403,
        'message', 'Only @umindanao.edu.ph email addresses are allowed.'
      )
    );
  end if;

  return '{}'::jsonb;
end;
$$;

grant execute on function public.hook_restrict_umindanao_email(jsonb) to supabase_auth_admin;
revoke execute on function public.hook_restrict_umindanao_email(jsonb) from public, anon, authenticated;
