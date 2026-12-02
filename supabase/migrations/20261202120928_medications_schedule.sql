-- Irregular dosage (S-05, FR-008): a medication is taken every day, every N
-- days, or on chosen weekdays. Additive only: earlier migrations stay as
-- pushed. Existing rows become 'daily' through the column default, so the
-- deployed code keeps inserting and updating daily medications unchanged.
-- RLS on medications is unchanged: the existing policies already scope every
-- row to the caller's profiles.
--
-- Schedule model (shared with src/lib/medications/stock.ts):
--   daily    — every day is a dose day.
--   interval — every interval_days days (2–14) on schedule_anchor + k·N, k ≥ 0.
--   weekdays — on the days set in the bitmask Mon = 1, Tue = 2, Wed = 4,
--              Thu = 8, Fri = 16, Sat = 32, Sun = 64; 1–126 (all seven days
--              are saved as daily by the app).

-- ---------------------------------------------------------------------------
-- Schedule columns. daily_dose keeps its name and now means tablets per dose
-- day.
-- ---------------------------------------------------------------------------
alter table public.medications
  add column schedule_kind text not null default 'daily'
    constraint medications_schedule_kind_check
      check (schedule_kind in ('daily', 'interval', 'weekdays')),
  add column interval_days smallint
    constraint medications_interval_days_check
      check (interval_days between 2 and 14),
  add column weekdays smallint
    constraint medications_weekdays_check
      check (weekdays between 1 and 126),
  add column schedule_anchor date,
  add constraint medications_schedule_shape_check
    check (
      (schedule_kind = 'daily'
        and interval_days is null and weekdays is null and schedule_anchor is null)
      or (schedule_kind = 'interval'
        and interval_days is not null and schedule_anchor is not null and weekdays is null)
      or (schedule_kind = 'weekdays'
        and weekdays is not null and interval_days is null and schedule_anchor is null)
    );

comment on column public.medications.daily_dose is
  'Tablets per dose day (the name predates irregular schedules).';
comment on column public.medications.schedule_anchor is
  'interval only: a dose day; dose days are schedule_anchor + k * interval_days.';

-- ---------------------------------------------------------------------------
-- Grants: the schedule is entered by the caregiver on insert and edit.
-- ---------------------------------------------------------------------------
grant insert (schedule_kind, interval_days, weekdays, schedule_anchor)
  on table public.medications to authenticated;
grant update (schedule_kind, interval_days, weekdays, schedule_anchor)
  on table public.medications to authenticated;

-- ---------------------------------------------------------------------------
-- A schedule change only stays correct with a stock baseline rebased today,
-- like a dose or pause change: on a baseline counted on an earlier day it
-- raises OP001. The trigger binding and the revoked EXECUTE stay as they are.
-- ---------------------------------------------------------------------------
create or replace function public.medications_stock_counted_today()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Warsaw')::date;
begin
  if (new.pills_counted is distinct from old.pills_counted
      or new.counted_on is distinct from old.counted_on
      or new.daily_dose is distinct from old.daily_dose
      or new.paused_on is distinct from old.paused_on
      or new.schedule_kind is distinct from old.schedule_kind
      or new.interval_days is distinct from old.interval_days
      or new.weekdays is distinct from old.weekdays
      or new.schedule_anchor is distinct from old.schedule_anchor)
     and new.counted_on is distinct from today
  then
    raise exception 'counted_on must be today''s date in Europe/Warsaw'
      using errcode = 'OP001';
  end if;

  if new.paused_on is distinct from old.paused_on
     and new.paused_on is not null
     and new.paused_on is distinct from today
  then
    raise exception 'paused_on must be today''s date in Europe/Warsaw'
      using errcode = 'OP001';
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- The next dose day of a new or changed interval schedule is one of today …
-- today + N − 1 (Europe/Warsaw). A stored anchor may later lie in the past;
-- restocks and corrections that leave the schedule alone are not re-checked.
-- A day outside the window (e.g. a form submitted just after midnight)
-- raises OP001 so the app can ask the user to check and retry.
-- ---------------------------------------------------------------------------
create function public.medications_schedule_anchor_window()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Warsaw')::date;
begin
  if new.schedule_kind = 'interval'
     and (tg_op = 'INSERT'
       or new.schedule_kind is distinct from old.schedule_kind
       or new.interval_days is distinct from old.interval_days
       or new.schedule_anchor is distinct from old.schedule_anchor)
     and (new.schedule_anchor < today
       or new.schedule_anchor > today + new.interval_days - 1)
  then
    raise exception 'schedule_anchor must be within today and the next % days in Europe/Warsaw',
      new.interval_days - 1
      using errcode = 'OP001';
  end if;

  return new;
end;
$$;

create trigger medications_schedule_anchor_window
  before insert or update on public.medications
  for each row
  execute function public.medications_schedule_anchor_window();

revoke execute on function public.medications_schedule_anchor_window() from public, anon, authenticated;
