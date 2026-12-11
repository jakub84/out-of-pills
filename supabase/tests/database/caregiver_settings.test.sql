-- Settings on the caregiver row (FR-024, FR-025): display name and language
-- updates under RLS, and the checks that guard them.
-- Run with: npx supabase test db
begin;

select plan(11);

-- ---------------------------------------------------------------------------
-- Fixtures (as postgres): users A and B, each with a caregiver row.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, aud, role)
values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com', 'authenticated', 'authenticated');

insert into public.caregivers (user_id, display_name)
values
  ('00000000-0000-0000-0000-00000000000a', 'Anna'),
  ('00000000-0000-0000-0000-00000000000b', 'Bob');

select is(
  (select language from public.caregivers where user_id = '00000000-0000-0000-0000-00000000000a'),
  null,
  'A new caregiver row has no language yet'
);

-- ---------------------------------------------------------------------------
-- A updates their own row.
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000a', 'role', 'authenticated')::text, true);

select results_eq(
  $$update public.caregivers set display_name = 'Ania'
    where user_id = '00000000-0000-0000-0000-00000000000a' returning display_name$$,
  $$values ('Ania'::text)$$,
  'A can change their own display name'
);
select results_eq(
  $$update public.caregivers set language = 'pl'
    where user_id = '00000000-0000-0000-0000-00000000000a' returning language$$,
  $$values ('pl'::text)$$,
  'A can set their own language'
);
select results_eq(
  $$update public.caregivers set language = 'en'
    where user_id = '00000000-0000-0000-0000-00000000000a' returning language$$,
  $$values ('en'::text)$$,
  'A can switch their language back'
);

-- ---------------------------------------------------------------------------
-- Check constraints.
-- ---------------------------------------------------------------------------
select throws_ok(
  $$update public.caregivers set display_name = repeat('x', 41)
    where user_id = '00000000-0000-0000-0000-00000000000a'$$,
  '23514',
  null,
  'A 41-character display name is rejected'
);
select throws_ok(
  $$update public.caregivers set display_name = '   '
    where user_id = '00000000-0000-0000-0000-00000000000a'$$,
  '23514',
  null,
  'An empty (blank) display name is rejected'
);
select throws_ok(
  $$update public.caregivers set language = 'de'
    where user_id = '00000000-0000-0000-0000-00000000000a'$$,
  '23514',
  null,
  'An unsupported language is rejected'
);

-- ---------------------------------------------------------------------------
-- A cannot change B's row.
-- ---------------------------------------------------------------------------
select is_empty(
  $$update public.caregivers set display_name = 'Hacked'
    where user_id = '00000000-0000-0000-0000-00000000000b' returning 1$$,
  'A cannot change B''s display name'
);
select is_empty(
  $$update public.caregivers set language = 'pl'
    where user_id = '00000000-0000-0000-0000-00000000000b' returning 1$$,
  'A cannot change B''s language'
);

-- ---------------------------------------------------------------------------
-- Ground truth as postgres.
-- ---------------------------------------------------------------------------
reset role;

select results_eq(
  $$select display_name, language from public.caregivers
    where user_id = '00000000-0000-0000-0000-00000000000a'$$,
  $$values ('Ania'::text, 'en'::text)$$,
  'A''s row holds the last valid name and language'
);
select results_eq(
  $$select display_name, language from public.caregivers
    where user_id = '00000000-0000-0000-0000-00000000000b'$$,
  $$values ('Bob'::text, null::text)$$,
  'B''s row is unchanged'
);

select * from finish();
rollback;
