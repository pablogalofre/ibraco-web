-- IBRACO: znbxirqmifjpxhsivlfe. Estructura sin datos personales.
begin;
do $$ begin
 if coalesce(current_setting('app.settings.project_ref',true),'') not in ('','znbxirqmifjpxhsivlfe') then raise exception 'Proyecto incorrecto'; end if;
 if to_regclass('public.ibraco_alumni_resources') is null or to_regclass('public.admin_profiles') is null then raise exception 'Instala primero el módulo Alumni'; end if;
end $$;
create table if not exists public.ibraco_alumni_contacts (
 id text primary key check(id ~ '^FOR-[0-9]{4}-[a-f0-9]{16}$'),
 cohort integer not null check(cohort between 2022 and 2026),
 full_name text not null check(char_length(full_name) between 3 and 200),
 document text not null default '' check(char_length(document)<=30),
 email text not null default '' check(char_length(email)<=254),
 phone text not null default '' check(char_length(phone)<=30),
 source_rows integer not null check(source_rows>0),
 issues jsonb not null default '[]' check(jsonb_typeof(issues)='array'),
 sources jsonb not null check(jsonb_typeof(sources)='array'),
 authorization_status text not null default 'unverified' check(authorization_status in ('unverified','authorized','withdrawn')),
 authorization_evidence text not null default '',
 created_at timestamptz not null default now()
);
create index if not exists ibraco_alumni_contacts_cohort_name on public.ibraco_alumni_contacts(cohort,full_name,id);
alter table public.ibraco_alumni_contacts enable row level security;
revoke all on public.ibraco_alumni_contacts from public,anon,authenticated;
grant select,insert,update on public.ibraco_alumni_contacts to service_role;
commit;
