-- Ejecutar exclusivamente en el proyecto IBRACO: znbxirqmifjpxhsivlfe.
-- Instalación aditiva. No importa bases, no modifica contactos ni envía mensajes.
begin;
do $$ begin
  if coalesce(current_setting('app.settings.project_ref',true),'') not in ('','znbxirqmifjpxhsivlfe') then raise exception 'Proyecto incorrecto'; end if;
  if to_regclass('public.admin_profiles') is null or to_regclass('public.events') is null then raise exception 'Faltan las tablas de administración o eventos de IBRACO'; end if;
end $$;

create table if not exists public.ibraco_alumni_resources (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('encuentro','podcast','entrevista','grabacion')),
  title text not null check (char_length(title) between 3 and 180),
  description text not null default '' check (char_length(description)<=1500),
  url text not null default '' check (char_length(url)<=1500),
  event_slug text not null default '' check (char_length(event_slug)<=200),
  mode text not null default 'Presencial' check (mode in ('Presencial','Virtual','Híbrido')),
  published boolean not null default false,
  position integer not null default 0 check (position between 0 and 9999),
  version integer not null default 1,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  check ((kind='encuentro' and event_slug<>'' and url='') or (kind<>'encuentro' and event_slug='' and url<>''))
);
create table if not exists public.ibraco_alumni_requests (
  id uuid primary key,
  request_type text not null check (request_type in ('join','update','unsubscribe')),
  full_name text not null check (char_length(full_name) between 3 and 160),
  email text not null check (email=lower(email) and char_length(email) between 5 and 254 and position('@' in email)>1),
  city text not null default '' check (char_length(city)<=100),
  study_year integer check (study_year between 1900 and 2100),
  interests text[] not null default '{}',
  privacy_accepted boolean not null check (privacy_accepted),
  privacy_version text not null default 'alumni-2026-12-v1' check (privacy_version='alumni-2026-12-v1'),
  created_at timestamptz not null default now(),
  ip_hash text not null check (ip_hash ~ '^[a-f0-9]{64}$'),
  status text not null default 'received' check (status in ('received','verified','closed')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  review_note text not null default '' check (char_length(review_note)<=1000),
  check (interests <@ array['charlas','conferencias','podcasts','grabaciones']::text[])
);
create index if not exists ibraco_alumni_requests_email_time on public.ibraco_alumni_requests(email,created_at);
create index if not exists ibraco_alumni_requests_ip_time on public.ibraco_alumni_requests(ip_hash,created_at);
alter table public.ibraco_alumni_resources enable row level security;
alter table public.ibraco_alumni_requests enable row level security;
revoke all on public.ibraco_alumni_resources,public.ibraco_alumni_requests from public,anon,authenticated;
grant select,insert,update on public.ibraco_alumni_resources,public.ibraco_alumni_requests to service_role;

-- Solo el servidor puede llamar esta función. No es una API pública de contactos.
create or replace function public.submit_ibraco_alumni_request(p_id uuid,p_type text,p_name text,p_email text,p_city text,p_year integer,p_interests text[],p_ip_hash text)
returns void language plpgsql security invoker set search_path='' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('alumni-ip:'||p_ip_hash,0));
  perform pg_advisory_xact_lock(hashtextextended('alumni-email:'||p_email,0));
  if exists(select 1 from public.ibraco_alumni_requests where id=p_id) then return; end if;
  if (select count(*) from public.ibraco_alumni_requests where email=p_email and created_at>now()-interval '1 hour')>=3
    or (select count(*) from public.ibraco_alumni_requests where ip_hash=p_ip_hash and created_at>now()-interval '1 hour')>=20 then
    raise exception 'ALUMNI_RATE_LIMIT';
  end if;
  insert into public.ibraco_alumni_requests(id,request_type,full_name,email,city,study_year,interests,privacy_accepted,ip_hash)
  values(p_id,p_type,p_name,p_email,p_city,p_year,p_interests,true,p_ip_hash);
end $$;
revoke all on function public.submit_ibraco_alumni_request(uuid,text,text,text,text,integer,text[],text) from public,anon,authenticated;
grant execute on function public.submit_ibraco_alumni_request(uuid,text,text,text,text,integer,text[],text) to service_role;
commit;
select 'Alumni instalado' as resultado, relname, relrowsecurity as rls_activo
from pg_class where oid in ('public.ibraco_alumni_resources'::regclass,'public.ibraco_alumni_requests'::regclass);
