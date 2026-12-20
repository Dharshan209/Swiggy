-- Demo accounts + realistic demo data for the FlatMeals prototype. Safe to re-run: it deletes previous demo rows first.
-- Demo logins (password for both: FlatMeals@2026):
--   student.demo@flatmeals.test  (student)
--   kitchen.demo@flatmeals.test  (kitchen / ops)
do $$
declare
  pw text := extensions.crypt('FlatMeals@2026', extensions.gen_salt('bf'));
  today date := (now() at time zone 'Asia/Kolkata')::date;
  stu uuid := '11111111-1111-4111-8111-111111111111';
  kit uuid := '22222222-2222-4222-8222-222222222222';
  u uuid; s uuid; prev_s uuid; p uuid; o uuid; d date; i int; start_d date; v_diet text; per int; price int;
  firsts text[] := array['Aarav','Diya','Rohan','Ananya','Karthik','Meera','Vikram','Sneha','Aditya','Priya','Rahul','Nithya',
                         'Arjun','Kavya','Siddharth','Ishita','Varun','Pooja','Harsha','Lakshmi','Nikhil','Riya','Akash','Tanvi'];
  dishes_veg_l text[] := array['Rajma chawal + salad','Sambar rice, beans poriyal, curd','Paneer butter masala + 3 rotis','Veg pulao, raita, papad','Chole + jeera rice','Dal tadka, aloo gobi, 3 phulkas','Bisibele bath + boondi raita'];
  dishes_veg_d text[] := array['Kadhi pakora + rice','Veg biryani + mirchi salan','Palak paneer + 3 rotis','Lemon rice, rasam, cabbage poriyal','Mixed veg curry + jeera rice','Masala dosa + sambar + chutney','Paneer bhurji + 3 rotis'];
  dishes_nv_l text[] := array['Chicken curry + rice','Egg curry + 3 rotis','Chicken biryani + raita','Fish fry meals (rice, sambar, rasam)','Butter chicken + jeera rice','Chicken chettinad + 3 parottas','Egg fried rice + chilli chicken'];
  dishes_nv_d text[] := array['Mutton keema + 3 rotis','Chicken 65 + curd rice','Egg bhurji + 3 rotis','Andhra chicken curry + rice','Chicken pulao + raita','Kerala fish curry + appam','Tandoori chicken + dal + rotis'];
begin
  -- clean previous demo data
  delete from auth.users where email like '%@flatmeals.test';
  delete from public.fm_kitchen_emails where email like '%@flatmeals.test';
  delete from public.fm_daily_menu where updated_at is not null and description like '%(demo)%';

  insert into public.fm_kitchen_emails values ('kitchen.demo@flatmeals.test') on conflict do nothing;

  -- the two loginable demo accounts
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', stu, 'authenticated', 'authenticated', 'student.demo@flatmeals.test', pw, now(),
          '{"provider":"email","providers":["email"]}', '{}', now() - interval '45 days', now(), '', '', '', ''),
         ('00000000-0000-0000-0000-000000000000', kit, 'authenticated', 'authenticated', 'kitchen.demo@flatmeals.test', pw, now(),
          '{"provider":"email","providers":["email"]}', '{}', now() - interval '60 days', now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), stu, stu::text, jsonb_build_object('sub', stu::text, 'email', 'student.demo@flatmeals.test', 'email_verified', true), 'email', now(), now(), now()),
         (gen_random_uuid(), kit, kit::text, jsonb_build_object('sub', kit::text, 'email', 'kitchen.demo@flatmeals.test', 'email_verified', true), 'email', now(), now(), now());

  update public.fm_profiles set full_name = 'Arjun Mehta', phone = '9876543210', diet_pref = 'nonveg',
         flat_address = 'Flat 304, Sai Residency, Neeladri Nagar, Electronic City Phase 1, Bengaluru 560100'
   where id = stu;
  update public.fm_profiles set full_name = 'FlatMeals Kitchen (Electronic City)' where id = kit;

  -- kitchen menu: last 14 days + next 14 days
  for i in -14..14 loop
    d := today + i;
    insert into public.fm_daily_menu (menu_date, slot, diet, dish_name, description, restaurant_name) values
      (d, 'lunch', 'veg', dishes_veg_l[1 + ((i + 14) % 7)], 'Home-style, cooked fresh (demo)', 'FlatMeals Kitchen'),
      (d, 'dinner', 'veg', dishes_veg_d[1 + ((i + 14) % 7)], 'Home-style, cooked fresh (demo)', 'FlatMeals Kitchen'),
      (d, 'lunch', 'nonveg', dishes_nv_l[1 + ((i + 14) % 7)], 'Home-style, cooked fresh (demo)', 'FlatMeals Kitchen'),
      (d, 'dinner', 'nonveg', dishes_nv_d[1 + ((i + 14) % 7)], 'Home-style, cooked fresh (demo)', 'FlatMeals Kitchen')
    on conflict (menu_date, slot, diet) do update set dish_name = excluded.dish_name, description = excluded.description,
      restaurant_name = excluded.restaurant_name, updated_at = now();
  end loop;

  -- ===== demo student: last month completed (4 skipped -> credit applied), this month active since 12 days ago =====
  price := 850000; per := 14167;
  start_d := today - 42;
  insert into public.fm_payments (user_id, purpose, amount_paise, method, created_at) values (stu, 'subscription', price, 'upi', start_d - 1) returning id into p;
  insert into public.fm_subscriptions (user_id, diet, price_paise, per_meal_paise, credit_applied_paise, amount_paid_paise, start_date, end_date, status, payment_id, settled_at, created_at)
  values (stu, 'nonveg', price, per, 0, price, start_d, start_d + 29, 'completed', p, (start_d + 30)::timestamp, start_d - 1) returning id into prev_s;
  for d in select generate_series(start_d, start_d + 29, interval '1 day')::date loop
    insert into public.fm_meal_slots (subscription_id, user_id, slot_date, slot, delivery_at, cancel_deadline, status, cancelled_at) values
      (prev_s, stu, d, 'lunch', public.fm_slot_time(d,'lunch'), public.fm_slot_time(d,'lunch') - interval '2 hours',
        case when d in (start_d + 5, start_d + 6, start_d + 19) then 'cancelled' else 'delivered' end,
        case when d in (start_d + 5, start_d + 6, start_d + 19) then public.fm_slot_time(d,'lunch') - interval '5 hours' end),
      (prev_s, stu, d, 'dinner', public.fm_slot_time(d,'dinner'), public.fm_slot_time(d,'dinner') - interval '2 hours',
        case when d = start_d + 12 then 'cancelled' else 'delivered' end,
        case when d = start_d + 12 then public.fm_slot_time(d,'dinner') - interval '3 hours' end);
  end loop;

  start_d := today - 12;
  insert into public.fm_payments (user_id, purpose, amount_paise, method, created_at) values (stu, 'subscription', price - 4 * per, 'upi', start_d - 1) returning id into p;
  insert into public.fm_subscriptions (user_id, diet, price_paise, per_meal_paise, credit_applied_paise, amount_paid_paise, start_date, end_date, status, payment_id, created_at)
  values (stu, 'nonveg', price, per, 4 * per, price - 4 * per, start_d, start_d + 29, 'active', p, start_d - 1) returning id into s;
  insert into public.fm_credits (user_id, source_subscription_id, meals_cancelled, amount_paise, expires_at, status, applied_to_subscription_id, created_at)
  values (stu, prev_s, 4, 4 * per, ((today - 12 + 15)::timestamp at time zone 'Asia/Kolkata'), 'applied', s, (today - 12)::timestamp);
  for d in select generate_series(start_d, start_d + 29, interval '1 day')::date loop
    insert into public.fm_meal_slots (subscription_id, user_id, slot_date, slot, delivery_at, cancel_deadline, status, cancelled_at) values
      (s, stu, d, 'lunch', public.fm_slot_time(d,'lunch'), public.fm_slot_time(d,'lunch') - interval '2 hours',
        case when d in (today - 9, today - 3) then 'cancelled' when public.fm_slot_time(d,'lunch') < now() then 'delivered' else 'scheduled' end,
        case when d in (today - 9, today - 3) then public.fm_slot_time(d,'lunch') - interval '4 hours' end),
      (s, stu, d, 'dinner', public.fm_slot_time(d,'dinner'), public.fm_slot_time(d,'dinner') - interval '2 hours',
        case when d in (today - 6, today + 2) then 'cancelled' when public.fm_slot_time(d,'dinner') < now() then 'delivered' else 'scheduled' end,
        case when d in (today - 6, today + 2) then now() - interval '1 day' end);
  end loop;

  -- demo student also has a custom order for the weekend (Swiggy restaurant dishes)
  insert into public.fm_payments (user_id, purpose, amount_paise, method) values (stu, 'custom', 46800, 'card') returning id into p;
  insert into public.fm_custom_orders (user_id, plan_type, diet, start_date, end_date, total_paise, payment_id)
  values (stu, 'day', 'nonveg', today + 3, today + 3, 46800, p) returning id into o;
  insert into public.fm_custom_order_items (order_id, user_id, item_date, slot, delivery_at, cancel_deadline, swiggy_restaurant_id, restaurant_name, swiggy_item_id, item_name, is_veg, price_paise, qty) values
    (o, stu, today + 3, 'lunch', public.fm_slot_time(today + 3, 'lunch'), public.fm_slot_time(today + 3, 'lunch') - interval '2 hours', 'demo-r-biryani', 'Meghana Foods (demo)', 'demo-i-1', 'Chicken Boneless Biryani', false, 27900, 1),
    (o, stu, today + 3, 'dinner', public.fm_slot_time(today + 3, 'dinner'), public.fm_slot_time(today + 3, 'dinner') - interval '2 hours', 'demo-r-southindian', 'Vidyarthi Bhavan (demo)', 'demo-i-2', 'Masala Dosa + Filter Coffee', true, 18900, 1);

  -- ===== 24 other subscribers (no login) so the kitchen dashboard has realistic numbers =====
  for i in 1..24 loop
    u := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, email_change, email_change_token_new, recovery_token)
    values ('00000000-0000-0000-0000-000000000000', u, 'authenticated', 'authenticated', lower(firsts[i]) || '.' || i || '@flatmeals.test', null, now(),
            '{"provider":"email","providers":["email"]}', '{}', now() - interval '40 days', now(), '', '', '', '');
    v_diet := case when i % 5 in (0, 2) then 'veg' else 'nonveg' end;
    price := case when v_diet = 'veg' then 750000 else 850000 end;
    per := case when v_diet = 'veg' then 12500 else 14167 end;
    update public.fm_profiles set full_name = firsts[i] || ' ' || (array['Sharma','Iyer','Reddy','Nair','Gupta','Rao','Menon','Das'])[1 + i % 8],
           diet_pref = v_diet, flat_address = 'Electronic City, Bengaluru' where id = u;
    start_d := today - (i % 25);
    insert into public.fm_payments (user_id, purpose, amount_paise, method, created_at) values (u, 'subscription', price, case when i % 3 = 0 then 'card' else 'upi' end, start_d - 1) returning id into p;
    insert into public.fm_subscriptions (user_id, diet, price_paise, per_meal_paise, credit_applied_paise, amount_paid_paise, start_date, end_date, status, payment_id, created_at)
    values (u, v_diet, price, per, 0, price, start_d, start_d + 29, 'active', p, start_d - 1) returning id into s;
    insert into public.fm_meal_slots (subscription_id, user_id, slot_date, slot, delivery_at, cancel_deadline, status, cancelled_at)
    select s, u, g.d0::date, sl, public.fm_slot_time(g.d0::date, sl), public.fm_slot_time(g.d0::date, sl) - interval '2 hours',
           case when (abs(hashtext(u::text || g.d0::date::text || sl)) % 100) < 12 then 'cancelled'
                when public.fm_slot_time(g.d0::date, sl) < now() then 'delivered' else 'scheduled' end,
           case when (abs(hashtext(u::text || g.d0::date::text || sl)) % 100) < 12 then least(now(), public.fm_slot_time(g.d0::date, sl) - interval '3 hours') end
      from generate_series(start_d, start_d + 29, interval '1 day') as g(d0)
      cross join unnest(array['lunch','dinner']) as sl;
  end loop;
end $$;
