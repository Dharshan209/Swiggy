-- Save the name entered on the sign-up form into the profile.
create or replace function public.fm_handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.fm_profiles (id, email, full_name, role)
  values (
    new.id, new.email,
    nullif(left(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), 80), ''),
    case when exists (select 1 from public.fm_kitchen_emails k where lower(k.email) = lower(new.email))
         then 'kitchen' else 'student' end
  )
  on conflict (id) do nothing;
  return new;
end; $$;
