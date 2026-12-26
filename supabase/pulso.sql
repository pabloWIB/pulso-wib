begin;
create table if not exists public.pulso_rooms (
 id uuid primary key default gen_random_uuid(),
 title text not null check (length(title) between 1 and 48),
 host uuid not null references auth.users on delete cascade,
 guest uuid references auth.users on delete cascade,
 expires timestamptz not null default now()+interval '24 hours',
 host_seen timestamptz, guest_seen timestamptz,
 host_ok boolean not null default false, guest_ok boolean not null default false,
 bpm int not null default 72 check (bpm between 40 and 180),
 started timestamptz, cue text default '', messages jsonb not null default '[]',
 rev bigint not null default 0, closed boolean not null default false
);
alter table public.pulso_rooms
 add column if not exists host_alias text,
 add column if not exists guest_alias text,
 add column if not exists requested_by uuid,
 add column if not exists controller uuid;
alter table public.pulso_rooms enable row level security;
revoke all on public.pulso_rooms from public,anon,authenticated;
grant select on public.pulso_rooms to authenticated;
drop policy if exists pulso_members on public.pulso_rooms;
create policy pulso_members on public.pulso_rooms for select to authenticated
 using ((select auth.uid()) in (host,guest) and expires>now());
do $$ begin
 if not exists (select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='pulso_rooms') then
 alter publication supabase_realtime add table public.pulso_rooms;
 end if;
end $$;

create or replace function public.pulso_action(op text, room uuid default null, val text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid();
 r public.pulso_rooms;
 t timestamptz;
 mine boolean;
 live boolean;
begin
 if u is null then raise exception 'Inicia sesión'; end if;
 if op='create' then
  delete from public.pulso_rooms where expires<=now();
  if (select count(*) from public.pulso_rooms where host=u and not closed)>=10 then raise exception 'Límite de salas activas'; end if;
  insert into public.pulso_rooms(host,title,host_seen) values(u,btrim(val),now()) returning * into r;
 else
  select * into r from public.pulso_rooms where id=room for update;
  t:=clock_timestamp();
  if r.id is null or r.closed or r.expires<=t then raise exception 'Sala no disponible'; end if;
  mine:=r.host=u;
  if not mine and r.guest is distinct from u then
   if op='join' and r.guest is null then r.guest:=u;
   else raise exception 'Sala no disponible'; end if;
  end if;
  live:=coalesce(least(r.host_seen,r.guest_seen)>t-interval '15 seconds' and r.host_seen is not null and r.guest_seen is not null,false);
  -- Presence is only needed when confirming. An absence is not a stop.
  if mine then r.host_seen:=t; else r.guest_seen:=t; end if;
  case op
   when 'alias' then
    if mine then r.host_alias:=nullif(left(btrim(val),20),'');
    else r.guest_alias:=nullif(left(btrim(val),20),''); end if;
   when 'request_control' then
    if not (live and r.host_ok and r.guest_ok) or r.controller is not null or r.requested_by is not null then
     raise exception 'El control no está disponible';
    end if;
    r.requested_by:=u;
   when 'grant_control' then
    if not (live and r.host_ok and r.guest_ok) or r.requested_by is null or r.requested_by=u or r.controller is not null then
     raise exception 'No hay una solicitud de tu pareja';
    end if;
    r.controller:=r.requested_by; r.requested_by:=null;
   when 'share_control' then
    r.controller:=null; r.requested_by:=null;
   when 'stop' then
    r.controller:=null; r.requested_by:=null;
    r.host_ok:=false; r.guest_ok:=false; r.started:=null; r.cue:='';
   when 'ping','join' then null;
   when 'close' then
    r.controller:=null; r.requested_by:=null; r.host_alias:=null; r.guest_alias:=null;
    r.closed:=true; r.started:=null; r.messages:='[]'; r.cue:=''; r.title:='Cerrada';
   when 'chat' then
    if length(btrim(val)) between 1 and 400 then
     if jsonb_array_length(r.messages)>=30 then r.messages:=r.messages-0; end if;
     r.messages:=r.messages||jsonb_build_object('by',u,'text',btrim(val));
    end if;
   when 'ready' then
    if not live then raise exception 'Esperando conexión de ambos'; end if;
    if mine then r.host_ok:=true; else r.guest_ok:=true; end if;
   when 'play','pause','tempo','cue' then
    if not (r.host_ok and r.guest_ok) then raise exception 'Ambos deben confirmar'; end if;
    if op in ('play','tempo') and r.controller is not null and r.controller<>u then
     raise exception 'El ritmo lo controla tu pareja';
    end if;
    if op='play' then r.started:=t+interval '1 second';
    elsif op='pause' then r.started:=null;
    elsif op='tempo' then r.bpm:=greatest(40,least(180,val::int));
    else r.cue:=left(coalesce(val,''),140); end if;
   else raise exception 'Acción desconocida';
  end case;
  update public.pulso_rooms set guest=r.guest,host_seen=r.host_seen,guest_seen=r.guest_seen,
   controller=r.controller,requested_by=r.requested_by,host_alias=r.host_alias,guest_alias=r.guest_alias,
   host_ok=r.host_ok,guest_ok=r.guest_ok,started=r.started,bpm=r.bpm,cue=r.cue,
   messages=r.messages,closed=r.closed,title=r.title,rev=r.rev+1 where id=r.id returning * into r;
 end if;
 return jsonb_build_object('data',to_jsonb(r),'time',clock_timestamp());
end $$;
revoke all on function public.pulso_action(text,uuid,text) from public,anon,authenticated;
grant execute on function public.pulso_action(text,uuid,text) to authenticated;
commit;
