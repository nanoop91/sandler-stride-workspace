create function public.agency_console(_agency_id uuid, _page integer default 0) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare result jsonb;
begin
 if not exists(select 1 from public.agency_members where agency_id=_agency_id and user_id=auth.uid() and role='agency_admin') then raise exception 'Agency access denied'; end if;
 if _page < 0 then raise exception 'Invalid page'; end if;
 select jsonb_build_object('id',a.id,'name',a.name,'seatPool',a.seat_pool,'allocated',coalesce((select sum(seat_limit) from public.companies where agency_id=a.id),0),'active', (select count(*) from public.company_members m join public.companies c on c.id=m.company_id where c.agency_id=a.id and m.active), 'total',(select count(*) from public.companies where agency_id=a.id), 'companies',coalesce((select jsonb_agg(to_jsonb(rows)) from (select c.id,c.name,c.seat_limit as "seatLimit",(select count(*) from public.company_members m where m.company_id=c.id and m.active) as active from public.companies c where c.agency_id=a.id order by c.name,c.id limit 20 offset _page*20) rows),'[]'::jsonb)) into result from public.agencies a where a.id=_agency_id;
 return result;
end $$;
revoke execute on function public.agency_console(uuid,integer) from public,anon;
grant execute on function public.agency_console(uuid,integer) to authenticated,service_role;

create function public.agency_roster(_company_id uuid, _page integer default 0) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
 if not exists(select 1 from public.companies c join public.agency_members a on a.agency_id=c.agency_id where c.id=_company_id and a.user_id=auth.uid() and a.role='agency_admin') then raise exception 'Agency access denied'; end if;
 if _page < 0 then raise exception 'Invalid page'; end if;
 return jsonb_build_object('total',(select count(*) from public.company_members where company_id=_company_id),'members',coalesce((select jsonb_agg(to_jsonb(rows)) from (select m.user_id as "userId",m.display_name as name,u.email,m.active,case when public.has_role(m.user_id,'manager') then 'manager' else 'rep' end as role from public.company_members m left join auth.users u on u.id=m.user_id where m.company_id=_company_id order by m.display_name,m.user_id limit 20 offset _page*20) rows),'[]'::jsonb));
end $$;
revoke execute on function public.agency_roster(uuid,integer) from public,anon;
grant execute on function public.agency_roster(uuid,integer) to authenticated,service_role;

create function public.agency_assign_rep(_company_id uuid, _email text) returns void language plpgsql security definer set search_path = public as $$
declare agency uuid; rep uuid; old_company uuid; old_agency uuid;
begin
 select c.agency_id into agency from public.companies c join public.agency_members a on a.agency_id=c.agency_id where c.id=_company_id and a.user_id=auth.uid() and a.role='agency_admin';
 if agency is null then raise exception 'Agency access denied'; end if;
 select id into rep from auth.users where lower(email)=lower(trim(_email)) and email_confirmed_at is not null;
 if rep is null then raise exception 'Use a confirmed, registered rep from your agency or an unassigned account'; end if;
 if rep=auth.uid() or public.has_role(rep,'manager') or exists(select 1 from public.agency_members where user_id=rep) then raise exception 'Only sales reps can be assigned with this action'; end if;
 -- Serialize assignments of the same rep, including reps with no membership yet.
 perform pg_advisory_xact_lock(hashtextextended(rep::text,0));
 select company_id into old_company from public.company_members where user_id=rep for update;
 if old_company is not null then
  select agency_id into old_agency from public.companies where id=old_company;
  if old_agency is distinct from agency then raise exception 'Use a confirmed, registered rep from your agency or an unassigned account'; end if;
 end if;
 insert into public.company_members(user_id,company_id,display_name,active) values(rep,_company_id,split_part(trim(_email),'@',1),true)
 on conflict(user_id) do update set company_id=excluded.company_id,active=true;
end $$;
revoke execute on function public.agency_assign_rep(uuid,text) from public,anon;
grant execute on function public.agency_assign_rep(uuid,text) to authenticated,service_role;

create function public.agency_set_member_active(_company_id uuid, _user_id uuid, _active boolean) returns void language plpgsql security definer set search_path = public as $$
begin
 if not exists(select 1 from public.companies c join public.agency_members a on a.agency_id=c.agency_id where c.id=_company_id and a.user_id=auth.uid() and a.role='agency_admin') then raise exception 'Agency access denied'; end if;
 if _user_id=auth.uid() then raise exception 'You cannot deactivate your own membership here'; end if;
 perform pg_advisory_xact_lock(hashtextextended(_user_id::text,0));
 update public.company_members set active=_active where user_id=_user_id and company_id=_company_id;
 if not found then raise exception 'Roster member not found'; end if;
end $$;
revoke execute on function public.agency_set_member_active(uuid,uuid,boolean) from public,anon;
grant execute on function public.agency_set_member_active(uuid,uuid,boolean) to authenticated,service_role;
comment on function public.agency_assign_rep(uuid,text) is 'Assigns only confirmed reps already in this agency or without any company; never steals memberships from unrelated companies. Calls stay in their original company.';