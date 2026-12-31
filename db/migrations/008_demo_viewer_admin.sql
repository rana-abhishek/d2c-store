-- A view-only demo admin. Its password hash matches nothing, so it can only be entered by the demo button.
alter table admins drop constraint admins_role_check;
alter table admins add constraint admins_role_check check (role in ('owner', 'admin', 'viewer'));

insert into admins (email, name, role, password_hash)
values ('viewer.demo@example.com', 'Demo Viewer', 'viewer', '!')
on conflict do nothing;
