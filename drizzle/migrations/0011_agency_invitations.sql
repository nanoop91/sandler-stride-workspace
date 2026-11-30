create table public.agency_invitations (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id),
  company_id uuid references public.companies(id),
  email text not null,
  role text not null check (role in ('agency_admin','manager','rep')),
  token text not null unique default encode(extensions.gen_random_bytes(24),'hex'),
  invited_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz,
  accepted_by uuid,
  revoked_at timestamptz,
  check ((role = 'agency_admin') = (company_id is null))
);
grant all on public.agency_invitations to service_role;
alter table public.agency_invitations enable row level security;
create index agency_invitations_agency_idx on public.agency_invitations(agency_id, created_at desc);
create unique index agency_invitations_open_email on public.agency_invitations(agency_id, lower(email)) where accepted_at is null and revoked_at is null;

create function public.agency_create_invite(_agency_id uuid, _company_id uuid, _email text, _role text) returns jsonb language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(_email)); quota integer; used bigint; inv public.agency_invitations;
begin
 if not exists(select 1 from public.agency_members where agency_id=_agency_id and user_id=auth.uid() and role='agency_admin') then raise exception 'Agency access denied'; end if;
 if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 320 then raise exception 'Invalid email'; end if;
 if _role not in ('agency_admin','manager','rep') then raise exception 'Invalid role'; end if;
 if _role = 'agency_admin' then _company_id := null;
 else
  if _company_id is null or not exists(select 1 from public.companies where id=_company_id and agency_id=_agency_id) then raise exception 'Choose a client subaccount in this agency'; end if;
  select seat_limit into quota from public.companies where id=_company_id for update;
  select (select count(*) from public.company_members where company_id=_company_id and active)
       + (select count(*) from public.agency_invitations where company_id=_company_id and accepted_at is null and revoked_at is null and expires_at > now()) into used;
  if quota is not null and used >= quota then raise exception 'No available seats in this subaccount'; end if;
 end if;
 if exists(select 1 from public.agency_invitations where agency_id=_agency_id and lower(email)=e and accepted_at is null and revoked_at is null and expires_at > now()) then raise exception 'An open invitation already exists for this email'; end if;
 update public.agency_invitations set revoked_at=now() where agency_id=_agency_id and lower(email)=e and accepted_at is null and revoked_at is null;
 insert into public.agency_invitations(agency_id,company_id,email,role) values(_agency_id,_company_id,e,_role) returning * into inv;
 return jsonb_build_object('id',inv.id,'token',inv.token);
end $$;

create function public.agency_list_invites(_agency_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
 if not exists(select 1 from public.agency_members where agency_id=_agency_id and user_id=auth.uid() and role='agency_admin') then raise exception 'Agency access denied'; end if;
 return coalesce((select jsonb_agg(to_jsonb(r) order by r."createdAt" desc) from (
   select i.id, i.email, i.role, i.token, c.name as "companyName", i.created_at as "createdAt", i.expires_at as "expiresAt", (i.expires_at <= now()) as expired
   from public.agency_invitations i left join public.companies c on c.id=i.company_id
   where i.agency_id=_agency_id and i.accepted_at is null and i.revoked_at is null order by i.created_at desc limit 100) r), '[]'::jsonb);
end $$;

create function public.agency_revoke_invite(_invite_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin
 update public.agency_invitations i set revoked_at=now() where i.id=_invite_id and i.accepted_at is null and i.revoked_at is null
   and exists(select 1 from public.agency_members a where a.agency_id=i.agency_id and a.user_id=auth.uid() and a.role='agency_admin');
 if not found then raise exception 'Invitation not found'; end if;
end $$;

-- Public preview by token: only what the invitee needs to see.
create function public.invite_preview(_token text) returns jsonb language sql stable security definer set search_path = public as $$
 select jsonb_build_object('email',i.email,'role',i.role,'agencyName',a.name,'companyName',c.name)
 from public.agency_invitations i join public.agencies a on a.id=i.agency_id left join public.companies c on c.id=i.company_id
 where i.token=_token and length(_token) >= 32 and i.accepted_at is null and i.revoked_at is null and i.expires_at > now();
$$;

create function public.accept_invite(_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare inv public.agency_invitations; uemail text; confirmed timestamptz; old_company uuid; old_agency uuid;
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 select * into inv from public.agency_invitations where token=_token for update;
 if inv.id is null or inv.accepted_at is not null or inv.revoked_at is not null or inv.expires_at <= now() then raise exception 'Invitation is no longer valid'; end if;
 select lower(email), email_confirmed_at into uemail, confirmed from auth.users where id=auth.uid();
 if uemail is distinct from lower(inv.email) then raise exception 'Invitation is for a different email'; end if;
 if confirmed is null then raise exception 'Confirm your email first'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 if inv.role = 'agency_admin' then
  insert into public.agency_members(agency_id,user_id,role) values(inv.agency_id,auth.uid(),'agency_admin') on conflict do nothing;
 else
  select company_id into old_company from public.company_members where user_id=auth.uid() for update;
  if old_company is not null and old_company <> inv.company_id then
   select agency_id into old_agency from public.companies where id=old_company;
   if old_agency is distinct from inv.agency_id then raise exception 'This account belongs to another company'; end if;
  end if;
  insert into public.company_members(user_id,company_id,display_name,active) values(auth.uid(),inv.company_id,split_part(uemail,'@',1),true)
   on conflict(user_id) do update set company_id=excluded.company_id,active=true;
  insert into public.user_roles(user_id,role) select auth.uid(), inv.role::public.app_role
   where not exists(select 1 from public.user_roles where user_id=auth.uid() and role=inv.role::public.app_role);
 end if;
 update public.agency_invitations set accepted_at=now(), accepted_by=auth.uid() where id=inv.id;
 return jsonb_build_object('role',inv.role,'companyId',inv.company_id);
end $$;

revoke execute on function public.agency_create_invite(uuid,uuid,text,text), public.agency_list_invites(uuid), public.agency_revoke_invite(uuid), public.accept_invite(text), public.invite_preview(text) from public, anon;
grant execute on function public.agency_create_invite(uuid,uuid,text,text), public.agency_list_invites(uuid), public.agency_revoke_invite(uuid), public.accept_invite(text) to authenticated, service_role;
grant execute on function public.invite_preview(text) to anon, authenticated, service_role;