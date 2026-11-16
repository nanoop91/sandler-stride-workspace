insert into public.companies (id, name) values
  ('11111111-1111-1111-1111-111111111111','Stride Demo Co'),
  ('22222222-2222-2222-2222-222222222222','Other Co');
insert into public.company_members (user_id, company_id, display_name)
select u.id, c.company_id, c.name from auth.users u join (values
  ('manager@stridedemo.com','11111111-1111-1111-1111-111111111111'::uuid,'Jordan Lee'),
  ('rep@stridedemo.com','11111111-1111-1111-1111-111111111111'::uuid,'Alex Rivera'),
  ('outsider@otherco-demo.com','22222222-2222-2222-2222-222222222222'::uuid,'Sam Outsider')
) as c(email, company_id, name) on u.email = c.email;
insert into public.user_roles (user_id, role)
select u.id, r.role::public.app_role from auth.users u join (values
  ('manager@stridedemo.com','manager'),('rep@stridedemo.com','rep'),('outsider@otherco-demo.com','manager')
) as r(email, role) on u.email = r.email;