create type public.agency_role as enum ('agency_admin');
create table public.agencies (
 id uuid primary key default gen_random_uuid(), name text not null check (length(trim(name)) > 0),
 seat_pool integer not null default 0 check (seat_pool >= 0), created_at timestamptz not null default now()
);
grant select, update on public.agencies to authenticated;
grant all on public.agencies to service_role;
alter table public.agencies enable row level security;
create table public.agency_members (
 agency_id uuid not null references public.agencies(id) on delete cascade,
 user_id uuid not null, role public.agency_role not null default 'agency_admin',
 primary key (agency_id, user_id)
);
grant select on public.agency_members to authenticated;
grant all on public.agency_members to service_role;
alter table public.agency_members enable row level security;
create index agency_members_user_idx on public.agency_members(user_id, agency_id);
alter table public.companies add column agency_id uuid references public.agencies(id), add column seat_limit integer check (seat_limit >= 0);
create index companies_agency_idx on public.companies(agency_id);
alter table public.company_members add column active boolean not null default true;
create index company_members_company_active_idx on public.company_members(company_id, active);

create function public.admin_agency_ids() returns setof uuid language sql stable security definer set search_path = public as $$
 select agency_id from public.agency_members where user_id = auth.uid() and role = 'agency_admin'
$$;
revoke execute on function public.admin_agency_ids() from public, anon;
grant execute on function public.admin_agency_ids() to authenticated, service_role;
create function public.accessible_company_ids() returns setof uuid language sql stable security definer set search_path = public as $$
 select company_id from public.company_members where user_id = auth.uid() and active
 union select id from public.companies where agency_id in (select public.admin_agency_ids())
$$;
revoke execute on function public.accessible_company_ids() from public, anon;
grant execute on function public.accessible_company_ids() to authenticated, service_role;
create function public.managed_company_ids() returns setof uuid language sql stable security definer set search_path = public as $$
 select company_id from public.company_members where user_id = auth.uid() and active and public.has_role(auth.uid(), 'manager')
 union select id from public.companies where agency_id in (select public.admin_agency_ids())
$$;
revoke execute on function public.managed_company_ids() from public, anon;
grant execute on function public.managed_company_ids() to authenticated, service_role;
create or replace function public.user_company(_user_id uuid) returns uuid language sql stable security definer set search_path = public as $$
 select company_id from public.company_members where user_id = _user_id and active
$$;
create policy "agency admins read agencies" on public.agencies for select to authenticated using (id in (select public.admin_agency_ids()));
create policy "agency admins update agencies" on public.agencies for update to authenticated using (id in (select public.admin_agency_ids())) with check (id in (select public.admin_agency_ids()));
create policy "agency memberships visible" on public.agency_members for select to authenticated using (user_id = (select auth.uid()) or agency_id in (select public.admin_agency_ids()));

drop policy "own company" on public.companies;
create policy "accessible companies" on public.companies for select to authenticated using (id in (select public.accessible_company_ids()));
grant insert, update on public.companies to authenticated;
create policy "agency admins create subaccounts" on public.companies for insert to authenticated with check (agency_id in (select public.admin_agency_ids()) and seat_limit is not null);
create policy "agency admins update subaccounts" on public.companies for update to authenticated using (agency_id in (select public.admin_agency_ids())) with check (agency_id in (select public.admin_agency_ids()));
drop policy "same company members" on public.company_members;
create policy "accessible company roster" on public.company_members for select to authenticated using (company_id in (select public.accessible_company_ids()));

drop policy "managers read company calls" on public.calls;
drop policy "reps read own calls" on public.calls;
create policy "accessible calls" on public.calls for select to authenticated using (company_id in (select public.managed_company_ids()) or (company_id = (select public.user_company((select auth.uid()))) and rep_id = (select auth.uid())));
drop policy "members insert own calls" on public.calls;
create policy "members insert own calls" on public.calls for insert to authenticated with check (company_id in (select public.accessible_company_ids()) and rep_id = (select auth.uid()));
create index if not exists calls_company_client_idx on public.calls(company_id, client_id, created_at);
create index if not exists calls_rep_idx on public.calls(rep_id);

drop policy "managers read company resources" on public.resources;
drop policy "reps read published visible" on public.resources;
create policy "accessible resources" on public.resources for select to authenticated using (company_id in (select public.managed_company_ids()) or (company_id = (select public.user_company((select auth.uid()))) and status = 'published' and visible_to_reps));
drop policy "managers insert" on public.resources;
create policy "managers insert" on public.resources for insert to authenticated with check (company_id in (select public.managed_company_ids()) and created_by = (select auth.uid()));
drop policy "managers update" on public.resources;
create policy "managers update" on public.resources for update to authenticated using (company_id in (select public.managed_company_ids())) with check (company_id in (select public.managed_company_ids()));
drop policy "managers delete" on public.resources;
create policy "managers delete" on public.resources for delete to authenticated using (company_id in (select public.managed_company_ids()));
create index if not exists resources_company_updated_idx on public.resources(company_id, updated_at desc);

create function public.validate_company_seats() returns trigger language plpgsql security definer set search_path = public as $$
declare pool integer; allocated bigint; used bigint;
begin
 if tg_op = 'UPDATE' and new.agency_id is distinct from old.agency_id then
  raise exception 'Subaccounts cannot be moved between agencies through ordinary edits';
 end if;
 if new.agency_id is not null then
  if new.seat_limit is null then raise exception 'Agency subaccounts require a seat limit'; end if;
  select seat_pool into pool from public.agencies where id = new.agency_id for update;
  select coalesce(sum(seat_limit),0) into allocated from public.companies where agency_id = new.agency_id and id <> new.id;
  if allocated + new.seat_limit > pool then raise exception 'Seat allocation exceeds the agency seat pool'; end if;
 end if;
 select count(*) into used from public.company_members where company_id = new.id and active;
 if new.seat_limit is not null and used > new.seat_limit then raise exception 'Seat limit is below the active roster size'; end if;
 return new;
end $$;
create trigger company_seat_limits before insert or update on public.companies for each row execute function public.validate_company_seats();
create function public.validate_agency_seats() returns trigger language plpgsql security definer set search_path = public as $$
begin
 if new.seat_pool < (select coalesce(sum(seat_limit),0) from public.companies where agency_id = new.id) then raise exception 'Seat pool is below allocated subaccount seats'; end if;
 return new;
end $$;
create trigger agency_seat_limits before update on public.agencies for each row execute function public.validate_agency_seats();
create function public.validate_roster_seats() returns trigger language plpgsql security definer set search_path = public as $$
declare quota integer; used bigint;
begin
 if new.active then
  select seat_limit into quota from public.companies where id = new.company_id for update;
  select count(*) into used from public.company_members where company_id = new.company_id and active and user_id <> new.user_id;
  if quota is not null and used >= quota then raise exception 'No available seats in this subaccount'; end if;
 end if;
 return new;
end $$;
create trigger roster_seat_limits before insert or update on public.company_members for each row execute function public.validate_roster_seats();
revoke execute on function public.validate_company_seats(), public.validate_agency_seats(), public.validate_roster_seats() from public, anon, authenticated;
comment on table public.agency_members is 'Agency-scoped administrator roles. Provision through trusted administration only; never infer from editable user metadata.';
comment on column public.companies.seat_limit is 'Allocated seats; null preserves standalone legacy company behavior. Agency subaccounts must specify a limit.';