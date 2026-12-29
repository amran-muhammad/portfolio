// Tests the database rules on a local Supabase: npm run test:database
// The local database is reset first, so this refuses to use any other address.
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');

const { API_URL, ANON_KEY, SERVICE_ROLE_KEY } = process.env;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(API_URL || '')) throw new Error('These tests only run on a local Supabase.');

const client = (key) => createClient(API_URL, key, { auth: { persistSession: false } });
const visitor = client(ANON_KEY);
const member = client(ANON_KEY);
const admin = client(ANON_KEY);
const sql = (query) => execFileSync('docker', ['exec', '-i', 'supabase_db_portfolio', 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qAt'], { input: query, encoding: 'utf8' }).trim();
const png = () => new Blob([Buffer.from('89504e470d0a1a0a', 'hex')], { type: 'image/png' });

const ids = {};
// One valid draft row per table, plus a change to make to it.
const rows = {
  social_links: [{ platform: 'website', url: 'https://example.com' }, { url: 'https://example.org' }],
  strengths: [{ title: 'Test', description: 'Test' }, { title: 'Changed' }],
  skill_categories: [{ name: 'Test' }, { name: 'Changed' }],
  skills: [() => ({ category_id: ids.skillCategory, name: 'Test', level: 'working' }), { level: 'expert' }],
  project_categories: [{ slug: 'test', name: 'Test' }, { name: 'Changed' }],
  projects: [() => ({ category_id: ids.projectCategory, slug: 'test', title: 'Test', summary: 'Test' }), { title: 'Changed' }],
  project_images: [() => ({ project_id: ids.draftProject, image_path: 'projects/a.webp', alt: 'Test' }), { alt: 'Changed' }],
  experiences: [{ company: 'Test', job_title: 'Test', start_date: '2020-01-01' }, { end_date: '2021-01-01' }],
  education: [{ institution: 'Test', degree: 'Test', start_date: '2020-01-01' }, { degree: 'Changed' }],
  certifications: [{ title: 'Test', issuer: 'Test', issue_date: '2020-01-01' }, { title: 'Changed' }],
  testimonials: [{ client_name: 'Test', quote: 'Test', rating: 5 }, { rating: 4 }],
  blog_posts: [{ slug: 'test', title: 'Test', summary: 'Test', body: 'Test' }, { title: 'Changed' }],
};
const newRow = (table) => (typeof rows[table][0] === 'function' ? rows[table][0]() : rows[table][0]);
const alwaysVisible = ['skill_categories', 'project_categories'];

async function ok(query) {
  const { data, error, count } = await query;
  assert.equal(error, null, error && error.message);
  return count ?? data;
}
async function denied(query, message) {
  const { error } = await query;
  assert.ok(error, message);
  assert.equal(error.code, '42501', `${message}: ${error.message}`);
}

before(async () => {
  const service = client(SERVICE_ROLE_KEY);
  for (const [who, account] of [['member', member], ['admin', admin]]) {
    const login = { email: `${who}@example.com`, password: randomUUID() };
    const { data, error } = await service.auth.admin.createUser({ ...login, email_confirm: true });
    assert.equal(error, null, error && error.message);
    await ok(account.auth.signInWithPassword(login));
    if (who === 'admin') sql(`insert into public.admin_users (user_id) values ('${data.user.id}')`);
  }
  ids.skillCategory = (await ok(admin.from('skill_categories').select('id').limit(1).single())).id;
  ids.projectCategory = (await ok(admin.from('project_categories').select('id').limit(1).single())).id;
  ids.draftProject = (await ok(admin.from('projects').insert({ category_id: ids.projectCategory, slug: 'draft', title: 'Draft', summary: 'Draft' }).select().single())).id;
});

test('visitors see the starting content', async () => {
  const expected = { profiles: 1, site_settings: 1, social_links: 4, strengths: 4, skill_categories: 6, skills: 37, project_categories: 4, projects: 10, experiences: 7, education: 3 };
  for (const [table, count] of Object.entries(expected)) {
    assert.equal(await ok(visitor.from(table).select('*', { count: 'exact', head: true })), count, table);
  }
});

test('the home page content has every published item, and no drafts or private data', async () => {
  const content = await ok(visitor.rpc('get_site_content', {}, { get: true }));
  assert.deepEqual(['social_links', 'strengths', 'skill_categories', 'project_categories', 'projects', 'experiences', 'education', 'certifications', 'testimonials', 'blog_posts'].map((key) => content[key].length),
    [4, 4, 6, 4, 10, 7, 3, 0, 0, 0]);
  assert.equal(content.skill_categories.flatMap((group) => group.skills).length, 37);
  // An admin sees drafts in the tables, but the home page never includes them.
  assert.equal((await ok(admin.from('projects').select('id').eq('slug', 'draft'))).length, 1);
  assert.deepEqual(await ok(admin.rpc('get_site_content')), content);
  assert.ok(!('contact_messages' in content) && !JSON.stringify(content).includes('is_published'));
});

test('every public table has row level security', () => {
  assert.equal(sql("select string_agg(relname, ',') from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity"), '');
});

for (const table of Object.keys(rows)) {
  test(`${table}: admin can add, edit, publish and delete, and nobody else can change it`, async () => {
    const row = await ok(admin.from(table).insert(newRow(table)).select().single());
    const own = (who) => who.from(table).select('id').eq('id', row.id);

    for (const [name, who] of [['visitor', visitor], ['member', member]]) {
      if (!alwaysVisible.includes(table)) assert.equal((await ok(own(who))).length, 0, `${name} sees a draft`);
      await denied(who.from(table).insert(newRow(table)), `${name} inserts`);
      // Signed-in non-admins get no error for updates and deletes. The rules just match no rows.
      await who.from(table).update(rows[table][1]).eq('id', row.id);
      await who.from(table).delete().eq('id', row.id);
    }
    assert.deepEqual(await ok(admin.from(table).select('*').eq('id', row.id).single()), row, 'the row was changed');

    const changed = await ok(admin.from(table).update(rows[table][1]).eq('id', row.id).select().single());
    assert.equal(Object.entries(rows[table][1]).every(([key, value]) => changed[key] === value), true);
    assert.ok(changed.updated_at > row.updated_at, 'updated_at did not move');

    if ('is_published' in row) {
      await ok(admin.from(table).update({ is_published: true }).eq('id', row.id));
      assert.equal((await ok(own(visitor))).length, 1, 'visitor cannot see the published row');
    }
    await ok(admin.from(table).delete().eq('id', row.id));
    assert.equal((await ok(own(admin))).length, 0);
  });
}

for (const [table, change] of [['profiles', { name: 'Hacked' }], ['site_settings', { site_title: 'Hacked' }]]) {
  test(`${table}: only the admin can edit it, and it cannot be removed`, async () => {
    const original = await ok(visitor.from(table).select('*').single());
    await denied(visitor.from(table).update(change).eq('id', 1), 'visitor updates');
    assert.equal((await ok(member.from(table).update(change).eq('id', 1).select())).length, 0);
    await denied(admin.from(table).delete().eq('id', 1), 'admin deletes');
    const [key, value] = Object.entries(change)[0];
    assert.equal((await ok(admin.from(table).update(change).eq('id', 1).select().single()))[key], value);
    await ok(admin.from(table).update({ [key]: original[key] }).eq('id', 1));
  });
}

test('nobody can make themselves an admin through the API', async () => {
  const { data: { user } } = await member.auth.getUser();
  for (const who of [visitor, member, admin]) await denied(who.from('admin_users').insert({ user_id: user.id }), 'adds an admin');
  await denied(visitor.from('admin_users').select('*'), 'visitor reads admins');
  assert.equal((await ok(member.from('admin_users').select('*'))).length, 0);
  assert.equal((await ok(admin.from('admin_users').select('*'))).length, 1);
});

test('gallery images follow their project: hidden for drafts, visible once published', async () => {
  const image = await ok(admin.from('project_images').insert({ ...newRow('project_images'), image_path: 'projects/b.webp' }).select().single());
  const seen = async () => (await ok(visitor.from('project_images').select('id').eq('id', image.id))).length;
  assert.equal(await seen(), 0);
  await ok(admin.from('projects').update({ is_published: true }).eq('id', ids.draftProject));
  assert.equal(await seen(), 1);
  await ok(admin.from('projects').delete().eq('id', ids.draftProject));
  assert.equal((await ok(admin.from('project_images').select('id').eq('id', image.id))).length, 0, 'images outlive their project');
});

test('a scheduled post stays hidden until its date', async () => {
  const later = new Date(Date.now() + 864e5).toISOString();
  const post = await ok(admin.from('blog_posts').insert({ ...newRow('blog_posts'), slug: 'later', is_published: true, published_at: later }).select().single());
  assert.equal((await ok(visitor.from('blog_posts').select('id').eq('id', post.id))).length, 0);
  await ok(admin.from('blog_posts').delete().eq('id', post.id));
});

test('unsafe or invalid values are rejected', async () => {
  const bad = [
    ['social_links', { platform: 'website', url: 'javascript:alert(1)' }],
    ['projects', { ...newRow('projects'), live_url: 'javascript:alert(1)' }],
    ['projects', { ...newRow('projects'), thumbnail_path: 'javascript:alert(1)' }],
    ['projects', { ...newRow('projects'), slug: 'Not A Slug' }],
    ['projects', { ...newRow('projects'), title: '   ' }],
    ['experiences', { ...newRow('experiences'), end_date: '2019-01-01' }],
    ['testimonials', { ...newRow('testimonials'), rating: 6 }],
  ];
  for (const [table, row] of bad) {
    const { error } = await admin.from(table).insert(row);
    assert.equal(error && error.code, '23514', `${table} accepted ${JSON.stringify(row)}`);
  }
});

test('contact messages: anyone can send, only the admin can read', async () => {
  const send = (extra) => visitor.rpc('send_contact_message', { name: 'Test', email: 'person@example.com', subject: 'Hi', message: 'Hello', ...extra });
  await ok(send());
  await denied(visitor.from('contact_messages').insert({ name: 'x', email: 'a@b.co', subject: 'x', message: 'x' }), 'visitor inserts directly');
  await denied(visitor.from('contact_messages').select('*'), 'visitor reads');
  assert.equal((await ok(member.from('contact_messages').select('*'))).length, 0);

  const [message] = await ok(admin.from('contact_messages').select('*'));
  assert.equal(message.message, 'Hello');
  await ok(admin.from('contact_messages').update({ is_read: true }).eq('id', message.id));
  await denied(admin.from('contact_messages').update({ message: 'Changed' }).eq('id', message.id), 'admin rewrites a message');

  await ok(send({ email: 'bot@example.com', website: 'https://spam.example' }));
  assert.equal((await ok(admin.from('contact_messages').select('id').eq('email', 'bot@example.com'))).length, 0, 'the spam trap failed');
  assert.equal((await send({ email: 'not-an-email' })).error.code, '23514');

  const results = await Promise.all(Array.from({ length: 6 }, () => send({ email: 'PERSON@example.com' })));
  assert.equal(results.filter((result) => !result.error).length, 2, 'the limit is 3 an hour for each address');
  await ok(admin.from('contact_messages').delete().eq('id', message.id));
});

test('files: only the admin can upload, replace and delete, and types and sizes are limited', async () => {
  const images = (who) => who.storage.from('images');
  for (const who of [visitor, member]) assert.ok((await images(who).upload('test/a.png', png())).error);
  await ok(images(admin).upload('test/a.png', png()));
  const address = images(visitor).getPublicUrl('test/a.png').data.publicUrl;
  assert.equal((await fetch(address)).status, 200);

  for (const who of [visitor, member]) {
    assert.ok((await images(who).update('test/a.png', png())).error);
    await images(who).remove(['test/a.png']);
    assert.equal((await images(who).list('test')).data.length, 0);
  }
  await ok(images(admin).update('test/a.png', png()));
  assert.equal((await ok(images(admin).list('test'))).length, 1);

  assert.ok((await images(admin).upload('test/a.svg', new Blob(['<svg/>'], { type: 'image/svg+xml' }))).error, 'SVG accepted');
  assert.ok((await images(admin).upload('test/big.png', new Blob([Buffer.alloc(5242881)], { type: 'image/png' }))).error, 'large image accepted');
  assert.ok((await admin.storage.from('documents').upload('a.png', png())).error, 'image accepted as a document');
  await ok(admin.storage.from('documents').upload('a.pdf', new Blob(['%PDF-1.4'], { type: 'application/pdf' })));
  await ok(images(admin).remove(['test/a.png']));
  await ok(admin.storage.from('documents').remove(['a.pdf']));
  assert.equal((await ok(images(admin).list('test'))).length, 0);
});
