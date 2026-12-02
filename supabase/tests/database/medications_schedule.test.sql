-- Irregular dosage (S-05): schedule columns, their shape, grants, the anchor
-- window for new or changed interval schedules, the counted-today rule for
-- schedule changes, and RLS (B cannot change A's schedule).
-- Run with: npx supabase test db
begin;

select plan(34);

-- ---------------------------------------------------------------------------
-- Fixtures: user A and B, each with a profile and one daily medication.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, aud, role)
values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com', 'authenticated', 'authenticated');

set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000a', 'role', 'authenticated')::text, true);
insert into public.caregivers (user_id, display_name) values ('00000000-0000-0000-0000-00000000000a', 'Anna');
select set_config('test.profile_a', public.create_profile('Mom', 'parent', 'mint')::text, true);
insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose)
values (current_setting('test.profile_a')::uuid, 'Metformax', 30, 18, 2);

select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000b', 'role', 'authenticated')::text, true);
insert into public.caregivers (user_id, display_name) values ('00000000-0000-0000-0000-00000000000b', 'Bob');
select set_config('test.profile_b', public.create_profile('Me', 'me', 'rose')::text, true);
insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose)
values (current_setting('test.profile_b')::uuid, 'Vitamin D', 60, 40, 1);

reset role;
select set_config('test.med_a', (select id::text from public.medications where name = 'Metformax'), true);
select set_config('test.today', ((now() at time zone 'Europe/Warsaw')::date)::text, true);

-- ---------------------------------------------------------------------------
-- Columns and defaults: rows inserted without a schedule are daily.
-- ---------------------------------------------------------------------------
select col_default_is('public', 'medications', 'schedule_kind', 'daily'::text, 'schedule_kind defaults to daily');
select results_eq(
  $$select schedule_kind, interval_days, weekdays, schedule_anchor
    from public.medications where id = current_setting('test.med_a')::uuid$$,
  $$select 'daily'::text, null::smallint, null::smallint, null::date$$,
  'A medication inserted without a schedule is daily with no schedule details'
);

-- ---------------------------------------------------------------------------
-- Inserts by A: valid schedules.
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000a', 'role', 'authenticated')::text, true);

select lives_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind, interval_days, schedule_anchor)
    values (current_setting('test.profile_a')::uuid, 'Every 3 today', 30, 10, 1, 'interval', 3, current_setting('test.today')::date)$$,
  'A can insert an every-3-days medication starting today'
);
select lives_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind, interval_days, schedule_anchor)
    values (current_setting('test.profile_a')::uuid, 'Every 3 last', 30, 10, 1, 'interval', 3, current_setting('test.today')::date + 2)$$,
  'A can insert an every-3-days medication with the next dose on today + 2'
);
select lives_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind, weekdays)
    values (current_setting('test.profile_a')::uuid, 'Mon Thu', 30, 10, 1, 'weekdays', 9)$$,
  'A can insert a Mon, Thu medication'
);
select lives_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind)
    values (current_setting('test.profile_a')::uuid, 'Explicit daily', 30, 10, 1, 'daily')$$,
  'A can insert an explicitly daily medication'
);

-- Anchor window on insert.
select throws_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind, interval_days, schedule_anchor)
    values (current_setting('test.profile_a')::uuid, 'Too late', 30, 10, 1, 'interval', 3, current_setting('test.today')::date + 3)$$,
  'OP001', null, 'An interval anchor on today + N is rejected with OP001'
);
select throws_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind, interval_days, schedule_anchor)
    values (current_setting('test.profile_a')::uuid, 'Yesterday', 30, 10, 1, 'interval', 3, current_setting('test.today')::date - 1)$$,
  'OP001', null, 'An interval anchor yesterday is rejected with OP001 on insert'
);

-- Shape and range checks.
select throws_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind)
    values (current_setting('test.profile_a')::uuid, 'Monthly', 30, 10, 1, 'monthly')$$,
  '23514', null, 'An unknown schedule kind is rejected'
);
select throws_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind, interval_days, schedule_anchor)
    values (current_setting('test.profile_a')::uuid, 'Every 1', 30, 10, 1, 'interval', 1, current_setting('test.today')::date)$$,
  '23514', null, 'interval_days of 1 is rejected'
);
select throws_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind, interval_days, schedule_anchor)
    values (current_setting('test.profile_a')::uuid, 'Every 15', 30, 10, 1, 'interval', 15, current_setting('test.today')::date)$$,
  '23514', null, 'interval_days of 15 is rejected'
);
select throws_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind, weekdays)
    values (current_setting('test.profile_a')::uuid, 'No days', 30, 10, 1, 'weekdays', 0)$$,
  '23514', null, 'weekdays of 0 is rejected'
);
select throws_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind, weekdays)
    values (current_setting('test.profile_a')::uuid, 'All days', 30, 10, 1, 'weekdays', 127)$$,
  '23514', null, 'weekdays of 127 (all seven, saved as daily) is rejected'
);
select throws_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind, interval_days)
    values (current_setting('test.profile_a')::uuid, 'No anchor', 30, 10, 1, 'interval', 3)$$,
  '23514', null, 'An interval schedule without an anchor is rejected'
);
select throws_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind, weekdays, interval_days)
    values (current_setting('test.profile_a')::uuid, 'Mixed', 30, 10, 1, 'weekdays', 9, 3)$$,
  '23514', null, 'A weekdays schedule with interval_days set is rejected'
);
select throws_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, weekdays)
    values (current_setting('test.profile_a')::uuid, 'Daily with days', 30, 10, 1, 9)$$,
  '23514', null, 'A daily schedule with weekdays set is rejected'
);

-- ---------------------------------------------------------------------------
-- Updates by A: schedule changes with a baseline counted today.
-- ---------------------------------------------------------------------------
select lives_ok(
  $$update public.medications
    set schedule_kind = 'interval', interval_days = 2, schedule_anchor = current_setting('test.today')::date + 1,
        pills_counted = 18, counted_on = current_setting('test.today')::date
    where id = current_setting('test.med_a')::uuid$$,
  'A can switch a daily medication to every 2 days with a count dated today'
);
select results_eq(
  $$select schedule_kind, interval_days, weekdays, schedule_anchor
    from public.medications where id = current_setting('test.med_a')::uuid$$,
  $$select 'interval'::text, 2::smallint, null::smallint, current_setting('test.today')::date + 1$$,
  'A''s interval schedule is stored'
);
select throws_ok(
  $$update public.medications set schedule_anchor = current_setting('test.today')::date + 2
    where id = current_setting('test.med_a')::uuid$$,
  'OP001', null, 'Moving the anchor outside today … today + N - 1 is rejected with OP001'
);
select lives_ok(
  $$update public.medications
    set schedule_kind = 'weekdays', interval_days = null, schedule_anchor = null, weekdays = 9
    where id = current_setting('test.med_a')::uuid$$,
  'A can switch to chosen weekdays'
);
select lives_ok(
  $$update public.medications
    set schedule_kind = 'interval', interval_days = 2, schedule_anchor = current_setting('test.today')::date, weekdays = null
    where id = current_setting('test.med_a')::uuid$$,
  'A can switch back to every 2 days starting today'
);

-- ---------------------------------------------------------------------------
-- A stored anchor in the past with a baseline counted yesterday: restocks and
-- corrections with today's date pass, a schedule change without one does not.
-- ---------------------------------------------------------------------------
reset role;
alter table public.medications disable trigger medications_stock_counted_today;
alter table public.medications disable trigger medications_schedule_anchor_window;
update public.medications
  set counted_on = current_setting('test.today')::date - 1,
      schedule_anchor = current_setting('test.today')::date - 5
  where id = current_setting('test.med_a')::uuid;
alter table public.medications enable trigger medications_stock_counted_today;
alter table public.medications enable trigger medications_schedule_anchor_window;

set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000a', 'role', 'authenticated')::text, true);

select throws_ok(
  $$update public.medications set interval_days = 3 where id = current_setting('test.med_a')::uuid$$,
  'OP001', null, 'Changing interval_days on a row counted yesterday is rejected with OP001'
);
select throws_ok(
  $$update public.medications
    set schedule_kind = 'weekdays', interval_days = null, schedule_anchor = null, weekdays = 9
    where id = current_setting('test.med_a')::uuid$$,
  'OP001', null, 'Changing the schedule kind on a row counted yesterday is rejected with OP001'
);
select throws_ok(
  $$update public.medications set schedule_anchor = current_setting('test.today')::date
    where id = current_setting('test.med_a')::uuid$$,
  'OP001', null, 'Changing the anchor on a row counted yesterday is rejected with OP001'
);
select lives_ok(
  $$update public.medications set name = 'Metformin' where id = current_setting('test.med_a')::uuid$$,
  'Renaming alone needs neither a new count nor a fresh anchor'
);
select lives_ok(
  $$update public.medications
    set pills_counted = 48, counted_on = current_setting('test.today')::date
    where id = current_setting('test.med_a')::uuid$$,
  'A restock dated today keeps the past anchor without re-checking it'
);
select results_eq(
  $$select schedule_anchor, pills_counted from public.medications where id = current_setting('test.med_a')::uuid$$,
  $$select current_setting('test.today')::date - 5, 48::numeric$$,
  'The past anchor is kept by the restock'
);
-- Resume restarts the interval cycle today.
select lives_ok(
  $$update public.medications
    set schedule_anchor = current_setting('test.today')::date, counted_on = current_setting('test.today')::date
    where id = current_setting('test.med_a')::uuid$$,
  'A can restart the interval cycle today with a count dated today'
);

-- ---------------------------------------------------------------------------
-- B cannot change A's schedule.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000b', 'role', 'authenticated')::text, true);

select lives_ok(
  $$update public.medications
    set schedule_kind = 'weekdays', interval_days = null, schedule_anchor = null, weekdays = 1,
        counted_on = current_setting('test.today')::date
    where id = current_setting('test.med_a')::uuid$$,
  'B''s schedule update of A''s medication runs without error (matches no rows)'
);
select lives_ok(
  $$update public.medications
    set schedule_kind = 'weekdays', weekdays = 64, counted_on = current_setting('test.today')::date
    where profile_id = current_setting('test.profile_b')::uuid$$,
  'B can change the schedule of their own medication'
);
select throws_ok(
  $$insert into public.medications (profile_id, name, package_size, pills_counted, daily_dose, schedule_kind, weekdays)
    values (current_setting('test.profile_a')::uuid, 'Intruder', 30, 10, 1, 'weekdays', 9)$$,
  '42501', null, 'B cannot insert a scheduled medication into A''s profile'
);

-- ---------------------------------------------------------------------------
-- anon cannot change schedules.
-- ---------------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);

select throws_ok(
  $$update public.medications set weekdays = 1 where id = current_setting('test.med_a')::uuid$$,
  '42501', null, 'anon cannot update schedules'
);

-- ---------------------------------------------------------------------------
-- Ground truth as postgres.
-- ---------------------------------------------------------------------------
reset role;

select results_eq(
  $$select name, schedule_kind, interval_days, weekdays, schedule_anchor
    from public.medications where id = current_setting('test.med_a')::uuid$$,
  $$select 'Metformin'::text, 'interval'::text, 2::smallint, null::smallint, current_setting('test.today')::date$$,
  'B''s update and the rejected updates left A''s schedule as A last set it'
);
select results_eq(
  $$select schedule_kind, weekdays from public.medications where profile_id = current_setting('test.profile_b')::uuid$$,
  $$select 'weekdays'::text, 64::smallint$$,
  'B''s own schedule change was applied'
);

select * from finish();
rollback;
