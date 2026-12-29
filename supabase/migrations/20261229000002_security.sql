-- 2 of 3: who may read and write each table.
-- Visitors use the "anon" role. Signed-in users are "authenticated", but only
-- people listed in admin_users can see drafts or change anything.

-- The private schema is not reachable through the API.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;

-- Start from no access, then allow only what each role needs.
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

alter table public.admin_users enable row level security;
grant select on public.admin_users to authenticated;
create policy "Admins see their own entry" on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()));
-- No write access on purpose: add or remove admins in the SQL Editor.

-- Single-row tables: everyone reads, admins update.
do $$
declare
  name text;
begin
  foreach name in array array['profiles', 'site_settings'] loop
    execute format('alter table public.%I enable row level security', name);
    execute format('grant select on public.%I to anon, authenticated', name);
    execute format('grant update on public.%I to authenticated', name);
    execute format('create policy "Everyone reads" on public.%I for select to anon, authenticated using (true)', name);
    execute format('create policy "Admins update" on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', name);
  end loop;
end;
$$;

-- Lists: visitors read what each condition allows, admins do everything.
do $$
declare
  item record;
begin
  for item in
    select * from (values
      ('social_links', 'is_published'),
      ('strengths', 'is_published'),
      ('skill_categories', 'true'),
      ('skills', 'is_published'),
      ('project_categories', 'true'),
      ('projects', 'is_published'),
      ('project_images', 'exists (select 1 from public.projects p where p.id = project_id and p.is_published)'),
      ('experiences', 'is_published'),
      ('education', 'is_published'),
      ('certifications', 'is_published'),
      ('testimonials', 'is_published'),
      ('blog_posts', 'is_published and published_at <= now()')
    ) as list (name, visible)
  loop
    execute format('alter table public.%I enable row level security', item.name);
    execute format('grant select on public.%I to anon, authenticated', item.name);
    execute format('grant insert, update, delete on public.%I to authenticated', item.name);
    execute format('create policy "Visitors read published rows" on public.%I for select to anon using (%s)', item.name, item.visible);
    execute format('create policy "Signed-in users read published rows, admins read all" on public.%I for select to authenticated using ((select private.is_admin()) or (%s))', item.name, item.visible);
    execute format('create policy "Admins insert" on public.%I for insert to authenticated with check ((select private.is_admin()))', item.name);
    execute format('create policy "Admins update" on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', item.name);
    execute format('create policy "Admins delete" on public.%I for delete to authenticated using ((select private.is_admin()))', item.name);
  end loop;
end;
$$;

-- Contact messages: only admins read them. Visitors can only call the function below.
alter table public.contact_messages enable row level security;
grant select, delete on public.contact_messages to authenticated;
grant update (is_read) on public.contact_messages to authenticated;
create policy "Admins read" on public.contact_messages
  for select to authenticated using ((select private.is_admin()));
create policy "Admins mark as read" on public.contact_messages
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete" on public.contact_messages
  for delete to authenticated using ((select private.is_admin()));

-- "website" is a hidden form field. People leave it empty, simple bots fill it in.
create function public.send_contact_message(name text, email text, subject text, message text, website text default '')
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(website, '') <> '' then
    return; -- Looks like success, so the bot learns nothing.
  end if;

  -- One at a time, so parallel requests cannot slip past the limits.
  perform pg_advisory_xact_lock(hashtext('send_contact_message'));

  if (select count(*) from public.contact_messages m
      where lower(m.email) = lower(trim(send_contact_message.email)) and m.created_at > now() - interval '1 hour') >= 3
    or (select count(*) from public.contact_messages m where m.created_at > now() - interval '1 hour') >= 30
  then
    raise exception 'Too many messages. Please try again later.' using errcode = 'P0001', hint = 'rate_limit';
  end if;

  insert into public.contact_messages (name, email, subject, message)
  values (trim(send_contact_message.name), trim(send_contact_message.email), trim(send_contact_message.subject), trim(send_contact_message.message));
end;
$$;
revoke all on function public.send_contact_message(text, text, text, text, text) from public;
grant execute on function public.send_contact_message(text, text, text, text, text) to anon, authenticated;
