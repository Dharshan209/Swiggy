-- Swiggy FlatMeals prototype schema. Money is stored in paise (integer).
-- Lives next to the survey table (public.responses), which is untouched.

-- ---------- helpers ----------
create table public.fm_kitchen_emails (
  email text primary key
);
alter table public.fm_kitchen_emails enable row level security;

create table public.fm_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  phone text,
  role text not null default 'student' check (role in ('student','kitchen')),
  diet_pref text check (diet_pref in ('veg','nonveg')),
  flat_address text,
  swiggy_address_id text,
  created_at timestamptz not null default now()
);
alter table public.fm_profiles enable row level security;

create or replace function public.fm_is_kitchen()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fm_profiles where id = auth.uid() and role = 'kitchen');
$$;

-- create a profile for every new auth user
create or replace function public.fm_handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.fm_profiles (id, email, role)
  values (
    new.id, new.email,
    case when exists (select 1 from public.fm_kitchen_emails k where lower(k.email) = lower(new.email))
         then 'kitchen' else 'student' end
  )
  on conflict (id) do nothing;
  return new;
end; $$;

create trigger fm_on_auth_user_created
after insert on auth.users for each row execute function public.fm_handle_new_user();

-- ---------- plans ----------
create table public.fm_plan_prices (
  diet text primary key check (diet in ('veg','nonveg')),
  monthly_paise int not null,
  meals_per_month int not null default 60
);
insert into public.fm_plan_prices values ('veg', 750000, 60), ('nonveg', 850000, 60);
alter table public.fm_plan_prices enable row level security;
create policy "anyone reads prices" on public.fm_plan_prices for select to anon, authenticated using (true);

create table public.fm_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.fm_profiles(id) on delete cascade,
  purpose text not null check (purpose in ('subscription','custom')),
  amount_paise int not null check (amount_paise >= 0),
  method text not null check (method in ('upi','card','credit_only')),
  status text not null default 'success' check (status in ('success','failed')),
  reference text not null default ('DEMO-' || upper(substr(md5(random()::text), 1, 10))),
  created_at timestamptz not null default now()
);
alter table public.fm_payments enable row level security;

create table public.fm_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.fm_profiles(id) on delete cascade,
  diet text not null check (diet in ('veg','nonveg')),
  price_paise int not null,
  per_meal_paise int not null,
  credit_applied_paise int not null default 0,
  amount_paid_paise int not null,
  start_date date not null,
  end_date date not null,
  status text not null default 'active' check (status in ('active','completed')),
  payment_id uuid references public.fm_payments(id),
  settled_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.fm_subscriptions enable row level security;
create unique index fm_one_active_sub on public.fm_subscriptions(user_id) where status = 'active';

create table public.fm_meal_slots (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.fm_subscriptions(id) on delete cascade,
  user_id uuid not null references public.fm_profiles(id) on delete cascade,
  slot_date date not null,
  slot text not null check (slot in ('lunch','dinner')),
  delivery_at timestamptz not null,
  cancel_deadline timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','cancelled','delivered')),
  cancelled_at timestamptz,
  unique (subscription_id, slot_date, slot)
);
alter table public.fm_meal_slots enable row level security;
create index fm_slots_by_date on public.fm_meal_slots(slot_date, slot, status);

create table public.fm_credits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.fm_profiles(id) on delete cascade,
  source_subscription_id uuid not null unique references public.fm_subscriptions(id) on delete cascade,
  meals_cancelled int not null,
  amount_paise int not null,
  expires_at timestamptz not null,
  status text not null default 'available' check (status in ('available','applied','expired')),
  applied_to_subscription_id uuid references public.fm_subscriptions(id),
  created_at timestamptz not null default now()
);
alter table public.fm_credits enable row level security;

-- daily subscription menu set by the kitchen (dish may come from a Swiggy restaurant via MCP)
create table public.fm_daily_menu (
  id uuid primary key default gen_random_uuid(),
  menu_date date not null,
  slot text not null check (slot in ('lunch','dinner')),
  diet text not null check (diet in ('veg','nonveg')),
  dish_name text not null,
  description text,
  image_url text,
  restaurant_name text,
  swiggy_restaurant_id text,
  swiggy_item_id text,
  updated_at timestamptz not null default now(),
  unique (menu_date, slot, diet)
);
alter table public.fm_daily_menu enable row level security;

-- custom (pay-per-meal) plans
create table public.fm_custom_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.fm_profiles(id) on delete cascade,
  plan_type text not null check (plan_type in ('day','week')),
  diet text not null check (diet in ('veg','nonveg')),
  start_date date not null,
  end_date date not null,
  total_paise int not null check (total_paise >= 0),
  status text not null default 'paid' check (status in ('paid','cancelled')),
  payment_id uuid references public.fm_payments(id),
  created_at timestamptz not null default now()
);
alter table public.fm_custom_orders enable row level security;

create table public.fm_custom_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.fm_custom_orders(id) on delete cascade,
  user_id uuid not null references public.fm_profiles(id) on delete cascade,
  item_date date not null,
  slot text not null check (slot in ('lunch','dinner')),
  delivery_at timestamptz not null,
  cancel_deadline timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','cancelled','delivered')),
  swiggy_restaurant_id text,
  restaurant_name text,
  swiggy_item_id text,
  item_name text not null,
  is_veg boolean not null default true,
  price_paise int not null check (price_paise > 0),
  qty int not null default 1 check (qty between 1 and 5),
  image_url text
);
alter table public.fm_custom_order_items enable row level security;

-- ---------- RLS policies (reads; all writes go through RPCs below) ----------
create policy "own profile" on public.fm_profiles for select to authenticated using (id = auth.uid() or public.fm_is_kitchen());
create policy "update own profile" on public.fm_profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "own payments" on public.fm_payments for select to authenticated using (user_id = auth.uid() or public.fm_is_kitchen());
create policy "own subs" on public.fm_subscriptions for select to authenticated using (user_id = auth.uid() or public.fm_is_kitchen());
create policy "own slots" on public.fm_meal_slots for select to authenticated using (user_id = auth.uid() or public.fm_is_kitchen());
create policy "own credits" on public.fm_credits for select to authenticated using (user_id = auth.uid() or public.fm_is_kitchen());
create policy "menu readable" on public.fm_daily_menu for select to authenticated using (true);
create policy "kitchen writes menu" on public.fm_daily_menu for all to authenticated using (public.fm_is_kitchen()) with check (public.fm_is_kitchen());
create policy "own custom orders" on public.fm_custom_orders for select to authenticated using (user_id = auth.uid() or public.fm_is_kitchen());
create policy "own custom items" on public.fm_custom_order_items for select to authenticated using (user_id = auth.uid() or public.fm_is_kitchen());

revoke all on all tables in schema public from anon;
grant select on public.fm_plan_prices to anon;
grant select on public.fm_profiles, public.fm_payments, public.fm_subscriptions, public.fm_meal_slots,
  public.fm_credits, public.fm_daily_menu, public.fm_custom_orders, public.fm_custom_order_items,
  public.fm_plan_prices to authenticated;
grant update (full_name, phone, diet_pref, flat_address, swiggy_address_id) on public.fm_profiles to authenticated;
grant insert, update, delete on public.fm_daily_menu to authenticated;
-- keep the survey table insert-only for anon, as before
grant insert (device_id, fp_hash, q1, q2, q3, q3_other, q4) on public.responses to anon;

-- ---------- business logic ----------
-- fixed delivery times (IST): lunch 13:00, dinner 20:30; cancel deadline = 2 hours before
create or replace function public.fm_slot_time(p_date date, p_slot text)
returns timestamptz language sql immutable set search_path = '' as $$
  select (p_date + case when p_slot = 'lunch' then time '13:00' else time '20:30' end) at time zone 'Asia/Kolkata';
$$;

-- expire old credits and settle finished months (also run daily by cron)
create or replace function public.fm_settle_subscription(p_sub uuid)
returns public.fm_credits language plpgsql security definer set search_path = '' as $$
declare s public.fm_subscriptions; n int; c public.fm_credits;
begin
  select * into s from public.fm_subscriptions where id = p_sub for update;
  if s.id is null then raise exception 'subscription not found'; end if;
  -- callers are checked by fm_demo_end_month / cron; execute is not granted to app roles
  if s.status = 'completed' then
    select * into c from public.fm_credits where source_subscription_id = p_sub;
    return c;
  end if;
  update public.fm_meal_slots set status = 'delivered' where subscription_id = p_sub and status = 'scheduled';
  select count(*) into n from public.fm_meal_slots where subscription_id = p_sub and status = 'cancelled';
  update public.fm_subscriptions set status = 'completed', settled_at = now() where id = p_sub;
  if n > 0 then
    insert into public.fm_credits (user_id, source_subscription_id, meals_cancelled, amount_paise, expires_at)
    values (s.user_id, p_sub, n, n * s.per_meal_paise,
            ((s.end_date + 1 + 15)::timestamp at time zone 'Asia/Kolkata'))
    returning * into c;
  end if;
  return c;
end; $$;

create or replace function public.fm_daily_maintenance()
returns void language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  update public.fm_meal_slots set status = 'delivered' where status = 'scheduled' and delivery_at < now();
  update public.fm_custom_order_items set status = 'delivered' where status = 'scheduled' and delivery_at < now();
  update public.fm_credits set status = 'expired' where status = 'available' and expires_at < now();
  for r in select id from public.fm_subscriptions where status = 'active' and end_date < (now() at time zone 'Asia/Kolkata')::date loop
    perform public.fm_settle_subscription(r.id);
  end loop;
end; $$;

-- buy a month: applies available credits first, simulated payment for the rest, creates 60 meal slots
create or replace function public.fm_create_subscription(p_diet text, p_start date, p_method text)
returns public.fm_subscriptions language plpgsql security definer set search_path = '' as $$
declare price int; meals int; per_meal int; credit_total int := 0; to_pay int; pay_id uuid; s public.fm_subscriptions; d date;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if p_method not in ('upi','card') then raise exception 'invalid payment method'; end if;
  if p_start < (now() at time zone 'Asia/Kolkata')::date then raise exception 'start date is in the past'; end if;
  perform public.fm_daily_maintenance();
  select monthly_paise, meals_per_month into price, meals from public.fm_plan_prices where diet = p_diet;
  if price is null then raise exception 'invalid diet'; end if;
  per_meal := round(price::numeric / meals);
  select coalesce(sum(amount_paise), 0) into credit_total from public.fm_credits
   where user_id = auth.uid() and status = 'available' and expires_at > now();
  credit_total := least(credit_total, price);
  to_pay := price - credit_total;
  insert into public.fm_payments (user_id, purpose, amount_paise, method)
  values (auth.uid(), 'subscription', to_pay, case when to_pay = 0 then 'credit_only' else p_method end)
  returning id into pay_id;
  insert into public.fm_subscriptions (user_id, diet, price_paise, per_meal_paise, credit_applied_paise, amount_paid_paise, start_date, end_date, payment_id)
  values (auth.uid(), p_diet, price, per_meal, credit_total, to_pay, p_start, p_start + 29, pay_id)
  returning * into s;
  if credit_total > 0 then
    update public.fm_credits set status = 'applied', applied_to_subscription_id = s.id
     where user_id = auth.uid() and status = 'available' and expires_at > now();
  end if;
  for d in select generate_series(p_start, p_start + 29, interval '1 day')::date loop
    insert into public.fm_meal_slots (subscription_id, user_id, slot_date, slot, delivery_at, cancel_deadline)
    values (s.id, auth.uid(), d, 'lunch', public.fm_slot_time(d,'lunch'), public.fm_slot_time(d,'lunch') - interval '2 hours'),
           (s.id, auth.uid(), d, 'dinner', public.fm_slot_time(d,'dinner'), public.fm_slot_time(d,'dinner') - interval '2 hours');
  end loop;
  update public.fm_profiles set diet_pref = p_diet where id = auth.uid();
  return s;
end; $$;

-- cancel / un-cancel one subscription meal (only before the 2-hour deadline)
create or replace function public.fm_set_meal_cancelled(p_slot uuid, p_cancel boolean)
returns public.fm_meal_slots language plpgsql security definer set search_path = '' as $$
declare m public.fm_meal_slots;
begin
  select * into m from public.fm_meal_slots where id = p_slot for update;
  if m.id is null or m.user_id <> auth.uid() then raise exception 'meal not found'; end if;
  if now() >= m.cancel_deadline then raise exception 'too late: meals can only be changed up to 2 hours before delivery'; end if;
  if m.status = 'delivered' then raise exception 'meal already delivered'; end if;
  update public.fm_meal_slots
     set status = case when p_cancel then 'cancelled' else 'scheduled' end,
         cancelled_at = case when p_cancel then now() else null end
   where id = p_slot returning * into m;
  return m;
end; $$;

-- custom plan checkout: items = [{item_date, slot, swiggy_restaurant_id, restaurant_name, swiggy_item_id, item_name, is_veg, price_paise, qty, image_url}]
create or replace function public.fm_create_custom_order(p_plan_type text, p_diet text, p_items jsonb, p_method text)
returns public.fm_custom_orders language plpgsql security definer set search_path = '' as $$
declare total int; pay_id uuid; o public.fm_custom_orders; first_d date; last_d date; it jsonb; d date; sl text;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if p_method not in ('upi','card') then raise exception 'invalid payment method'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'no items'; end if;
  if jsonb_array_length(p_items) > 60 then raise exception 'too many items'; end if;
  select sum((x->>'price_paise')::int * coalesce((x->>'qty')::int,1)), min((x->>'item_date')::date), max((x->>'item_date')::date)
    into total, first_d, last_d from jsonb_array_elements(p_items) x;
  if first_d < (now() at time zone 'Asia/Kolkata')::date then raise exception 'date in the past'; end if;
  if p_plan_type = 'day' and first_d <> last_d then raise exception 'a day plan must be a single date'; end if;
  if p_plan_type = 'week' and last_d - first_d > 6 then raise exception 'a week plan covers at most 7 days'; end if;
  if p_diet = 'veg' and exists (select 1 from jsonb_array_elements(p_items) x where not coalesce((x->>'is_veg')::boolean, true)) then
    raise exception 'veg plan cannot include non-veg items';
  end if;
  insert into public.fm_payments (user_id, purpose, amount_paise, method) values (auth.uid(), 'custom', total, p_method) returning id into pay_id;
  insert into public.fm_custom_orders (user_id, plan_type, diet, start_date, end_date, total_paise, payment_id)
  values (auth.uid(), p_plan_type, p_diet, first_d, last_d, total, pay_id) returning * into o;
  for it in select * from jsonb_array_elements(p_items) loop
    d := (it->>'item_date')::date; sl := it->>'slot';
    insert into public.fm_custom_order_items (order_id, user_id, item_date, slot, delivery_at, cancel_deadline,
      swiggy_restaurant_id, restaurant_name, swiggy_item_id, item_name, is_veg, price_paise, qty, image_url)
    values (o.id, auth.uid(), d, sl, public.fm_slot_time(d, sl), public.fm_slot_time(d, sl) - interval '2 hours',
      it->>'swiggy_restaurant_id', it->>'restaurant_name', it->>'swiggy_item_id', it->>'item_name',
      coalesce((it->>'is_veg')::boolean, true), (it->>'price_paise')::int, coalesce((it->>'qty')::int, 1), it->>'image_url');
  end loop;
  return o;
end; $$;

-- kitchen-only demo helper: pretend a subscription's month has ended (for the demo video)
create or replace function public.fm_demo_end_month(p_sub uuid)
returns public.fm_credits language plpgsql security definer set search_path = '' as $$
declare s public.fm_subscriptions;
begin
  select * into s from public.fm_subscriptions where id = p_sub;
  if s.id is null then raise exception 'subscription not found'; end if;
  if s.user_id <> auth.uid() and not public.fm_is_kitchen() then raise exception 'not allowed'; end if;
  return public.fm_settle_subscription(p_sub);
end; $$;

-- kitchen dashboard numbers for a date
create or replace function public.fm_kitchen_day(p_date date)
returns table (slot text, diet text, scheduled int, cancelled int, custom_items int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.fm_is_kitchen() then raise exception 'kitchen only'; end if;
  return query
  with subs as (
    select m.slot, s.diet,
           count(*) filter (where m.status <> 'cancelled')::int as scheduled,
           count(*) filter (where m.status = 'cancelled')::int as cancelled
      from public.fm_meal_slots m join public.fm_subscriptions s on s.id = m.subscription_id
     where m.slot_date = p_date group by 1, 2),
  cust as (
    select i.slot, case when i.is_veg then 'veg' else 'nonveg' end as diet, sum(i.qty)::int as n
      from public.fm_custom_order_items i where i.item_date = p_date and i.status <> 'cancelled' group by 1, 2),
  grid as (select sl, dt from unnest(array['lunch','dinner']) sl cross join unnest(array['veg','nonveg']) dt)
  select g.sl, g.dt, coalesce(subs.scheduled,0), coalesce(subs.cancelled,0), coalesce(cust.n,0)
    from grid g left join subs on subs.slot = g.sl and subs.diet = g.dt
    left join cust on cust.slot = g.sl and cust.diet = g.dt
   order by g.sl desc, g.dt desc;
end; $$;

revoke all on function public.fm_settle_subscription(uuid), public.fm_daily_maintenance() from public, anon, authenticated;
revoke all on function public.fm_create_subscription(text, date, text), public.fm_set_meal_cancelled(uuid, boolean),
  public.fm_create_custom_order(text, text, jsonb, text), public.fm_demo_end_month(uuid), public.fm_kitchen_day(date),
  public.fm_is_kitchen(), public.fm_handle_new_user() from public, anon;
grant execute on function public.fm_create_subscription(text, date, text), public.fm_set_meal_cancelled(uuid, boolean),
  public.fm_create_custom_order(text, text, jsonb, text), public.fm_demo_end_month(uuid), public.fm_kitchen_day(date),
  public.fm_is_kitchen() to authenticated;

select cron.schedule('fm-daily-maintenance', '5 * * * *', $$ select public.fm_daily_maintenance(); $$);
