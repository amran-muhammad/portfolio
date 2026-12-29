-- 4 of 4: returns everything the home page shows in one request.
-- It runs with the visitor's own rights, and also asks for published rows only,
-- so an admin's drafts never end up on the page.

create function public.get_site_content() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'profile', (select to_jsonb(p) - array['id', 'created_at', 'updated_at'] from public.profiles p),
    'settings', (select to_jsonb(s) - array['id', 'created_at', 'updated_at'] from public.site_settings s),
    'social_links', coalesce((
      select jsonb_agg(jsonb_build_object('platform', l.platform, 'url', l.url) order by l.sort_order, l.platform)
      from public.social_links l where l.is_published), '[]'),
    'strengths', coalesce((
      select jsonb_agg(to_jsonb(s) - array['id', 'sort_order', 'is_published', 'created_at', 'updated_at'] order by s.sort_order, s.title)
      from public.strengths s where s.is_published), '[]'),
    'skill_categories', coalesce((
      select jsonb_agg(jsonb_build_object('name', c.name, 'name_bn', c.name_bn, 'skills', (
        select jsonb_agg(jsonb_build_object('name', s.name, 'name_bn', s.name_bn, 'level', s.level) order by s.sort_order, s.name)
        from public.skills s where s.category_id = c.id and s.is_published)) order by c.sort_order, c.name)
      from public.skill_categories c
      where exists (select 1 from public.skills s where s.category_id = c.id and s.is_published)), '[]'),
    'project_categories', coalesce((
      select jsonb_agg(jsonb_build_object('slug', c.slug, 'name', c.name, 'name_bn', c.name_bn) order by c.sort_order, c.name)
      from public.project_categories c
      where exists (select 1 from public.projects p where p.category_id = c.id and p.is_published)), '[]'),
    'projects', coalesce((
      select jsonb_agg((to_jsonb(p) - array['id', 'category_id', 'body', 'body_bn', 'is_published', 'updated_at', 'created_at'])
        || jsonb_build_object(
          'category', c.slug,
          'created_on', p.created_at::date,
          'has_details', p.body is not null or exists (select 1 from public.project_images i where i.project_id = p.id))
        order by p.sort_order, p.title)
      from public.projects p join public.project_categories c on c.id = p.category_id where p.is_published), '[]'),
    'experiences', coalesce((
      select jsonb_agg(to_jsonb(e) - array['id', 'is_published', 'created_at', 'updated_at'] order by e.start_date desc, e.company)
      from public.experiences e where e.is_published), '[]'),
    'education', coalesce((
      select jsonb_agg(to_jsonb(e) - array['id', 'is_published', 'created_at', 'updated_at'] order by e.start_date desc, e.institution)
      from public.education e where e.is_published), '[]'),
    'certifications', coalesce((
      select jsonb_agg(to_jsonb(c) - array['id', 'is_published', 'created_at', 'updated_at'] order by c.issue_date desc, c.title)
      from public.certifications c where c.is_published), '[]'),
    'testimonials', coalesce((
      select jsonb_agg(to_jsonb(t) - array['id', 'sort_order', 'is_published', 'created_at', 'updated_at'] order by t.sort_order, t.client_name)
      from public.testimonials t where t.is_published), '[]'),
    'blog_posts', coalesce((
      select jsonb_agg(to_jsonb(b) order by b.published_at desc, b.slug) from (
        select slug, title, title_bn, summary, summary_bn, cover_path, cover_alt, published_at
        from public.blog_posts where is_published and published_at <= now()
        order by published_at desc, slug limit 3) b), '[]')
  );
$$;
revoke all on function public.get_site_content() from public;
grant execute on function public.get_site_content() to anon, authenticated;
