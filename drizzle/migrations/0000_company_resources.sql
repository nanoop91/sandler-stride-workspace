create type public.app_role as enum ('rep','manager');
create type public.resource_category as enum ('Sales Process','Ideal Customer Profile','Training','Competitive Intel','Practice');
create type public.resource_status as enum ('draft','published','archived');
create type public.resource_kind as enum ('guidance','link');

create table public.companies (id uuid primary key default gen_random_uuid(), name text not null, created_at timestamptz not null default now());
grant select on public.companies to authenticated;
grant all on public.companies to service_role;
alter table public.companies enable row level security;

create table public.company_members (
  user_id uuid primary key,
  company_id uuid not null references public.companies(id) on delete cascade,
  display_name text not null default ''
);
grant select on public.company_members to authenticated;
grant all on public.company_members to service_role;
alter table public.company_members enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.user_company(_user_id uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select company_id from public.company_members where user_id = _user_id
$$;
create or replace function public.has_role(_user_id uuid, _role public.app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "own company" on public.companies for select to authenticated using (id = public.user_company(auth.uid()));
create policy "same company members" on public.company_members for select to authenticated using (company_id = public.user_company(auth.uid()));
create policy "own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  kind public.resource_kind not null default 'guidance',
  title text not null,
  description text not null default '',
  category public.resource_category not null,
  tags text[] not null default '{}',
  stage text,
  body text not null default '',
  url text check (url is null or url ~* '^https://'),
  status public.resource_status not null default 'draft',
  visible_to_reps boolean not null default false,
  ai_approved boolean not null default false,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.resources to authenticated;
grant all on public.resources to service_role;
alter table public.resources enable row level security;

create policy "managers read company resources" on public.resources for select to authenticated
  using (company_id = public.user_company(auth.uid()) and public.has_role(auth.uid(),'manager'));
create policy "reps read published visible" on public.resources for select to authenticated
  using (company_id = public.user_company(auth.uid()) and status = 'published' and visible_to_reps);
create policy "managers insert" on public.resources for insert to authenticated
  with check (company_id = public.user_company(auth.uid()) and public.has_role(auth.uid(),'manager') and created_by = auth.uid());
create policy "managers update" on public.resources for update to authenticated
  using (company_id = public.user_company(auth.uid()) and public.has_role(auth.uid(),'manager'))
  with check (company_id = public.user_company(auth.uid()));
create policy "managers delete" on public.resources for delete to authenticated
  using (company_id = public.user_company(auth.uid()) and public.has_role(auth.uid(),'manager'));

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
create trigger resources_touch before update on public.resources for each row execute function public.touch_updated_at();