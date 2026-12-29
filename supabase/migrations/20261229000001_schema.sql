-- 1 of 4: tables, constraints, indexes and triggers.
-- Fields ending in _bn hold the optional Bangla text. The site shows English when they are empty.

-- Links must be web addresses, so nothing like "javascript:" can be stored.
create domain public.web_url as text
  check (value ~* '^https?://[^\s]+$' and length(value) <= 2000);

-- Either a file in Supabase Storage ("projects/photo.webp"), a file shipped
-- with the site ("assets/img/photo.webp"), or a full https address.
create domain public.file_path as text
  check ((value ~* '^https://[^\s]+$' or value ~ '^[A-Za-z0-9][^:\\]*$') and value !~ '\.\.' and length(value) <= 1000);

create domain public.slug as text
  check (value ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(value) <= 120);

-- ---------------------------------------------------------------- Admins

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- Single-row tables

create table public.profiles (
  id smallint primary key default 1 check (id = 1),
  name text not null check (length(trim(name)) between 1 and 120),
  name_bn text,
  title text not null check (length(trim(title)) between 1 and 200),
  title_bn text,
  badges text[] not null default '{}',
  badges_bn text[],
  availability text,
  availability_bn text,
  intro text,
  intro_bn text,
  about text,
  about_bn text,
  background text,
  background_bn text,
  objectives text,
  objectives_bn text,
  email text check (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  phone text check (phone ~ '^\+?[0-9 ()-]{5,30}$'),
  location text,
  location_bn text,
  avatar_path public.file_path,
  resume_path public.file_path,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.site_settings (
  id smallint primary key default 1 check (id = 1),
  site_title text not null check (length(trim(site_title)) between 1 and 120),
  site_title_bn text,
  meta_description text not null check (length(trim(meta_description)) between 1 and 320),
  meta_description_bn text,
  share_image_path public.file_path,
  projects_eyebrow text,
  projects_eyebrow_bn text,
  projects_heading text,
  projects_heading_bn text,
  projects_intro text,
  projects_intro_bn text,
  contact_eyebrow text,
  contact_eyebrow_bn text,
  contact_heading text,
  contact_heading_bn text,
  contact_intro text,
  contact_intro_bn text,
  show_qa_lab boolean not null default true,
  show_strengths boolean not null default true,
  show_certifications boolean not null default true,
  show_testimonials boolean not null default true,
  show_blog boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null unique check (platform in ('github', 'linkedin', 'facebook', 'instagram', 'twitter', 'youtube', 'medium', 'stack-overflow', 'website')),
  url public.web_url not null,
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- Strengths and skills

create table public.strengths (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 120),
  title_bn text,
  description text not null check (length(trim(description)) between 1 and 600),
  description_bn text,
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.skill_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 80),
  name_bn text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  -- "restrict" stops a category from being deleted while it still has skills.
  category_id uuid not null references public.skill_categories (id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 80),
  name_bn text,
  level text check (level in ('basic', 'working', 'advanced', 'expert')),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category_id, name)
);

-- ---------------------------------------------------------------- Projects

create table public.project_categories (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  name text not null unique check (length(trim(name)) between 1 and 80),
  name_bn text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.project_categories (id) on delete restrict,
  slug public.slug not null unique,
  title text not null check (length(trim(title)) between 1 and 160),
  title_bn text,
  label text check (length(label) <= 80),
  label_bn text,
  summary text not null check (length(trim(summary)) between 1 and 1000),
  summary_bn text,
  body text,
  body_bn text,
  technologies text[] not null default '{}',
  technologies_bn text[],
  thumbnail_path public.file_path,
  thumbnail_alt text,
  thumbnail_alt_bn text,
  live_url public.web_url,
  repo_url public.web_url,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  image_path public.file_path not null,
  alt text not null check (length(trim(alt)) between 1 and 300),
  alt_bn text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, image_path)
);

-- ---------------------------------------------------------------- Career

create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  company text not null check (length(trim(company)) between 1 and 160),
  company_bn text,
  job_title text not null check (length(trim(job_title)) between 1 and 160),
  job_title_bn text,
  start_date date not null,
  end_date date, -- empty means "Present"
  description text,
  description_bn text,
  responsibilities text[] not null default '{}',
  responsibilities_bn text[],
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table public.education (
  id uuid primary key default gen_random_uuid(),
  institution text not null check (length(trim(institution)) between 1 and 200),
  institution_bn text,
  degree text not null check (length(trim(degree)) between 1 and 200),
  degree_bn text,
  start_date date not null,
  end_date date,
  description text,
  description_bn text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table public.certifications (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 200),
  title_bn text,
  issuer text not null check (length(trim(issuer)) between 1 and 160),
  issue_date date not null,
  credential_url public.web_url,
  -- A certificate can be an image or a PDF, and they live in different buckets.
  image_path public.file_path,
  document_path public.file_path,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (title, issuer)
);

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  client_name text not null check (length(trim(client_name)) between 1 and 120),
  client_role text check (length(client_role) <= 160),
  client_role_bn text,
  avatar_path public.file_path,
  quote text not null check (length(trim(quote)) between 1 and 2000),
  quote_bn text,
  rating smallint not null check (rating between 1 and 5),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- Blog

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  title text not null check (length(trim(title)) between 1 and 200),
  title_bn text,
  summary text not null check (length(trim(summary)) between 1 and 500),
  summary_bn text,
  body text not null check (length(trim(body)) between 1 and 100000),
  body_bn text,
  cover_path public.file_path,
  cover_alt text,
  tags text[] not null default '{}',
  is_published boolean not null default false,
  published_at timestamptz, -- a future date schedules the post
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- Contact messages

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  email text not null check (length(email) <= 120 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  subject text not null check (length(trim(subject)) between 1 and 120),
  message text not null check (length(trim(message)) between 1 and 3000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- Indexes
-- Unique columns already have an index. These cover the site's sorting and joins.

create index skills_category_idx on public.skills (category_id, sort_order);
create index projects_category_idx on public.projects (category_id);
create index projects_public_idx on public.projects (sort_order) where is_published;
create index project_images_project_idx on public.project_images (project_id, sort_order);
create index experiences_start_idx on public.experiences (start_date desc);
create index education_start_idx on public.education (start_date desc);
create index certifications_issue_idx on public.certifications (issue_date desc);
create index blog_posts_public_idx on public.blog_posts (published_at desc) where is_published;
create index contact_messages_created_idx on public.contact_messages (created_at desc);
create index contact_messages_email_idx on public.contact_messages (lower(email), created_at desc);

-- ---------------------------------------------------------------- Triggers

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
declare
  name text;
begin
  foreach name in array array['profiles', 'site_settings', 'social_links', 'strengths', 'skill_categories', 'skills',
    'project_categories', 'projects', 'project_images', 'experiences', 'education', 'certifications', 'testimonials', 'blog_posts']
  loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', name);
  end loop;
end;
$$;

-- Publishing a post without a date publishes it now.
create function public.set_published_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.is_published and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger set_published_at before insert or update on public.blog_posts
  for each row execute function public.set_published_at();
