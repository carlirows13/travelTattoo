-- ============================================================================
-- TravelTattoo Schema & Role Grants
-- Grants PostgreSQL privileges to Supabase API roles (`anon`, `authenticated`,
-- `service_role`) so RLS policies and server-side service-role queries work.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all routines in schema public to service_role;

grant select on public.artists, public.packages, public.addons, public.blackout_dates, public.studio_settings to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

grant execute on function public.is_admin() to anon, authenticated, service_role;

alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
