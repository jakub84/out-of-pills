-- The caregiver's app language (FR-025), so it follows them across devices.
-- Additive only: null means "not chosen yet" (the language cookie decides).
-- RLS is already enabled on caregivers; the existing own-row select and update
-- policies and the table-level grants cover the new column.
-- The allowed values are mirrored in src/lib/i18n/locales.ts (LOCALES).

alter table public.caregivers
  add column language text check (language in ('en', 'pl'));
