-- O mínimo do Supabase num Postgres vazio, para rodar os scripts daqui fora
-- dele: os papéis, auth.users, auth.uid() e os direitos que ele dá a tudo o
-- que nasce em public.
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth, public to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on functions to anon, authenticated, service_role;
-- No lugar do pg_cron, que só existe no Supabase.
create schema cron;
create table cron.job (jobname text);
create function cron.schedule(text, text, text) returns bigint
  language sql as $$ select 1::bigint $$;
create function cron.unschedule(text) returns boolean
  language sql as $$ select true $$;
