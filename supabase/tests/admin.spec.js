const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
const { createClient } = require('@supabase/supabase-js');
const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { sidewaysOverflow } = require('../../tests/helpers');

const { API_URL, ANON_KEY, SERVICE_ROLE_KEY } = process.env;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(API_URL || '')) throw new Error('These tests only run on a local Supabase.');

const visitor = createClient(API_URL, ANON_KEY, { auth: { persistSession: false } });
const LIBRARY = require.resolve('@supabase/supabase-js').replace(/dist.*$/, 'dist/umd/supabase.js');
let picture;
const image = (name = 'photo.png') => ({ name, mimeType: 'image/png', buffer: picture });
const PDF = { name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') };
let admin;
let member;

async function createUser(name, isAdmin) {
  const service = createClient(API_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const login = { email: `${name}-${randomUUID()}@example.com`, password: randomUUID() };
  const { data, error } = await service.auth.admin.createUser({ ...login, email_confirm: true });
  if (error) throw error;
  if (isAdmin) execFileSync('docker', ['exec', '-i', 'supabase_db_portfolio', 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1'], { input: `insert into public.admin_users values ('${data.user.id}')` });
  return login;
}

async function logIn(page, login = admin) {
  await page.goto('/admin/login.html');
  await page.getByLabel('Email').fill(login.email);
  await page.getByLabel('Password').fill(login.password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

async function open(page, section) {
  await logIn(page);
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
  if (section) {
    await page.getByRole('navigation').getByRole('link', { name: section, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: section })).toBeVisible();
  }
}

const field = (page, label) => page.getByLabel(new RegExp(`^${label}( \\*)?$`));
const save = (page) => page.getByRole('button', { name: 'Save', exact: true }).click();
const toast = (page, text) => expect(page.locator('.toast', { hasText: text }).first()).toBeVisible();
const row = (page, name) => page.locator('tbody tr', { hasText: name });

test.beforeAll(async ({ browser }) => {
  [admin, member] = await Promise.all([createUser('admin', true), createUser('member', false)]);
  // A real picture, because the page reads and resizes images before uploading.
  const page = await browser.newPage();
  await page.setContent('<div style="width:300px;height:200px;background:linear-gradient(red,blue)"></div>');
  picture = await page.locator('div').screenshot();
  await page.close();
});

test.beforeEach(async ({ page, baseURL }) => {
  await page.route((url) => url.origin !== baseURL && url.origin !== API_URL && !url.protocol.startsWith('blob'), (route) => route.abort());
  await page.route('**/supabase-config.js', (route) => route.fulfill({ contentType: 'text/javascript', body: `window.SUPABASE_CONFIG = ${JSON.stringify({ url: API_URL, publishableKey: ANON_KEY })};` }));
  await page.route('https://cdn.jsdelivr.net/**', (route) => route.fulfill({ path: LIBRARY, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
  page.on('pageerror', (error) => { throw error; });
});

test('access: visitors, wrong passwords and non-admins are kept out', async ({ page }) => {
  await page.goto('/admin/index.html');
  await expect(page).toHaveURL(/login\.html$/);
  await logIn(page, { ...admin, password: 'wrong' });
  await expect(page.getByRole('alert')).toHaveText('The email or password is not correct.');
  await logIn(page, member);
  await expect(page.getByRole('alert')).toHaveText('This account is not an admin.');
  await page.goto('/admin/index.html');
  await expect(page).toHaveURL(/login\.html$/);
});

test('session: stays logged in after a reload and ends on log out', async ({ page }) => {
  await open(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/login\.html$/);
  await page.goto('/admin/index.html');
  await expect(page).toHaveURL(/login\.html$/);
});

// Every list section goes through the same steps: add, check, edit, publish, delete.
const LISTS = [
  { section: 'Project categories', one: 'project category', table: 'project_categories', column: 'name', label: 'Name', fill: async () => {} },
  { section: 'Skill categories', one: 'skill category', table: 'skill_categories', column: 'name', label: 'Name', fill: async () => {} },
  { section: 'Skills', one: 'skill', table: 'skills', column: 'name', label: 'Name', fill: async (page) => { await field(page, 'Category').selectOption('Backend'); await field(page, 'Level').selectOption('Expert'); } },
  { section: 'Core strengths', one: 'strength', table: 'strengths', column: 'title', label: 'Title', fill: (page) => field(page, 'Description').fill('Text') },
  { section: 'Experience', one: 'job', table: 'experiences', column: 'company', label: 'Company', fill: async (page) => { await field(page, 'Job title').fill('Tester'); await field(page, 'Start date').fill('2020-01-01'); await field(page, 'Responsibilities').fill('One\nTwo'); } },
  { section: 'Education', one: 'education entry', table: 'education', column: 'institution', label: 'Institution', fill: async (page) => { await field(page, 'Degree').fill('BSc'); await field(page, 'Start date').fill('2020-01-01'); } },
  { section: 'Certifications', one: 'certification', table: 'certifications', column: 'title', label: 'Certificate title', fill: async (page) => { await field(page, 'Issuing organization').fill('Org'); await field(page, 'Issue date').fill('2020-01-01'); await field(page, 'Certificate PDF').setInputFiles(PDF); } },
  { section: 'Testimonials', one: 'testimonial', table: 'testimonials', column: 'client_name', label: 'Client name', fill: async (page) => { await field(page, 'Feedback').fill('Great'); await field(page, 'Rating, 1 to 5').fill('5'); await field(page, 'Photo').setInputFiles(image()); } },
  { section: 'Blog posts', one: 'blog post', table: 'blog_posts', column: 'title', label: 'Title', fill: async (page) => { await field(page, 'Summary').fill('Short'); await field(page, 'Post').fill('Text'); await field(page, 'Tags').fill('a, b'); } },
];

for (const { section, one, table, column, label, fill } of LISTS) {
  test(`${section}: add, edit, publish and delete`, async ({ page }) => {
    const find = async () => (await visitor.from(table).select('*').like(column, 'Zeta%')).data;
    const hasStatus = !section.endsWith('categories');
    await open(page, section);
    await page.getByRole('link', { name: `Add ${one}` }).click();
    await save(page);
    await expect(field(page, label)).toBeFocused(); // Required fields stop an empty form.
    await field(page, label).fill('Zeta one');
    await fill(page);
    await save(page);
    await toast(page, 'Saved.');
    await expect(row(page, 'Zeta one')).toBeVisible();
    expect((await find()).length).toBe(hasStatus ? 0 : 1);

    await page.getByRole('link', { name: 'Zeta one' }).click();
    await field(page, label).fill('Zeta two');
    await save(page);
    await expect(row(page, 'Zeta two')).toBeVisible();
    if (hasStatus) {
      await page.getByRole('button', { name: 'Publish Zeta two' }).click();
      await expect(row(page, 'Zeta two')).toContainText('Published');
    }
    expect((await find())[0][column]).toBe('Zeta two');

    await page.getByRole('button', { name: 'Delete Zeta two' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
    await expect(row(page, 'Zeta two')).toBeVisible();
    await page.getByRole('button', { name: 'Delete Zeta two' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await expect(row(page, 'Zeta two')).toHaveCount(0);
    expect(await find()).toEqual([]);
  });
}

test('Social links: add, edit and delete', async ({ page }) => {
  await open(page, 'Social links');
  await page.getByRole('link', { name: 'Add social link' }).click();
  await field(page, 'Platform').selectOption('YouTube');
  await field(page, 'Address').fill('javascript:alert(1)');
  await save(page);
  await expect(field(page, 'Address')).toBeFocused();
  await field(page, 'Address').fill('https://youtube.com/@test');
  await save(page);
  await row(page, 'YouTube').getByRole('link').click();
  await field(page, 'Address').fill('https://youtube.com/@changed');
  await save(page);
  await expect(row(page, 'YouTube')).toContainText('@changed');
  await page.getByRole('button', { name: 'Delete youtube' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(row(page, 'YouTube')).toHaveCount(0);
});

test('Projects: address, Bangla text, thumbnail and gallery, and files are cleaned up', async ({ page }) => {
  await open(page, 'Projects');
  await page.getByRole('link', { name: 'Add project' }).click();
  await field(page, 'Title').fill('My Test: Project!');
  await expect(field(page, 'Page address')).toHaveValue('my-test-project');
  await field(page, 'Category').selectOption('Tools');
  await field(page, 'Card description').fill('Text');
  await field(page, 'Technologies').fill('HTML, , CSS ');
  await field(page, 'Thumbnail').setInputFiles({ name: 'a.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
  await toast(page, 'Choose a JPG, PNG or WebP');
  await field(page, 'Thumbnail').setInputFiles(image());
  await expect(page.getByAltText('Thumbnail preview')).toBeVisible();
  await page.getByText('Bangla text (optional)').click();
  await page.getByLabel('Title (Bangla)', { exact: true }).fill('আমার প্রজেক্ট');
  await field(page, 'Published').check();
  await save(page);
  await expect(page.getByRole('heading', { name: 'Gallery images' })).toBeVisible();

  const get = async () => (await visitor.from('projects').select('*, project_images(*)').eq('slug', 'my-test-project').single()).data;
  const url = (path) => visitor.storage.from('images').getPublicUrl(path).data.publicUrl;
  const status = async (path) => (await fetch(`${url(path)}?t=${Date.now()}`)).status;
  let project = await get();
  expect(project).toMatchObject({ title_bn: 'আমার প্রজেক্ট', technologies: ['HTML', 'CSS'], technologies_bn: null, summary_bn: null });
  const first = project.thumbnail_path;
  expect(await status(first)).toBe(200);

  await page.getByLabel('New image').setInputFiles(image());
  await page.locator('#galleryAlt').fill('A picture');
  await page.getByRole('button', { name: 'Add image' }).click();
  await toast(page, 'Image added.');
  await page.locator('.gallery').getByLabel('Description', { exact: true }).fill('Better words');
  await page.getByRole('button', { name: 'Save image' }).click();
  await toast(page, 'Image saved.');

  await field(page, 'Thumbnail').setInputFiles(image('new.png'));
  await save(page);
  await expect(row(page, 'My Test: Project!')).toBeVisible();
  project = await get();
  expect(project.thumbnail_path).not.toBe(first);
  expect(project.project_images[0].alt).toBe('Better words');
  await expect.poll(() => status(first)).not.toBe(200);

  await page.getByRole('button', { name: 'Delete My Test: Project!' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await toast(page, 'was deleted');
  for (const path of [project.thumbnail_path, project.project_images[0].image_path]) await expect.poll(() => status(path)).not.toBe(200);
});

test('Projects: a duplicate address shows an error and keeps the form', async ({ page }) => {
  await open(page, 'Projects');
  await page.getByRole('link', { name: 'Add project' }).click();
  await field(page, 'Title').fill('ReelVault');
  await field(page, 'Category').selectOption('Tools');
  await field(page, 'Card description').fill('Text');
  await save(page);
  await expect(page.getByRole('alert')).toContainText('already exists');
  await expect(field(page, 'Card description')).toHaveValue('Text');
});

test('Blog posts: an image can be inserted into the text', async ({ page }) => {
  await open(page, 'Blog posts');
  await page.getByRole('link', { name: 'Add blog post' }).click();
  await page.getByLabel('Image for Post', { exact: true }).setInputFiles(image());
  await expect(field(page, 'Post')).toHaveValue(/!\[Describe this image\]\(http.+\/images\/blog\/.+\)/);
});

test('a category that is in use cannot be deleted', async ({ page }) => {
  await open(page, 'Skill categories');
  await page.getByRole('button', { name: 'Delete Backend' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await toast(page, 'still used by other items');
  await expect(row(page, 'Backend')).toBeVisible();
});

for (const [section, table, label, column] of [['Profile', 'profiles', 'Location', 'location'], ['Website settings', 'site_settings', 'Contact: heading', 'contact_heading']]) {
  test(`${section}: changes are saved and nothing else changes`, async ({ page }) => {
    const get = async () => (await visitor.from(table).select('*').single()).data;
    const before = await get();
    await open(page, section);
    await field(page, label).fill('Changed');
    await save(page);
    await toast(page, 'Saved.');
    const { updated_at: ignored, ...after } = await get();
    expect(after).toEqual({ ...before, updated_at: undefined, [column]: 'Changed' });
  });
}

test('Messages: read, mark as unread and delete, and content cannot run scripts', async ({ page }) => {
  const attack = '<img src=x onerror="document.title=\'hacked\'">';
  const { error } = await visitor.rpc('send_contact_message', { name: attack, email: 'sender@example.com', subject: `Zeta ${attack}`, message: attack });
  expect(error).toBeNull();
  await open(page);
  await expect(page.locator('.recent')).toContainText('Zeta <img');
  await page.locator('.recent').getByRole('link', { name: 'Zeta' }).click();
  await expect(page.locator('.message')).toHaveText(attack);
  await expect(page.locator('main img')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Reply by email' })).toHaveAttribute('href', /^mailto:sender%40example\.com/);
  await page.getByRole('button', { name: 'Mark as unread' }).click();
  await expect(row(page, 'Zeta')).toContainText('Unread');
  await row(page, 'Zeta').getByRole('button').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(row(page, 'Zeta')).toHaveCount(0);
});

test('lists: search and pages', async ({ page }) => {
  await open(page, 'Skills');
  await expect(page.locator('tbody tr')).toHaveCount(20);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.locator('.pager')).toContainText('Page 2');
  await page.getByRole('searchbox').fill('playwr');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.getByRole('searchbox').fill('100%');
  await expect(page.locator('tbody')).toContainText('Nothing matches.');
});

test('leaving a changed form asks first', async ({ page }) => {
  await open(page, 'Profile');
  await field(page, 'Location').fill('Not saved');
  await page.getByRole('link', { name: 'Projects', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(field(page, 'Location')).toHaveValue('Not saved');
  await page.getByRole('link', { name: 'Projects', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Leave page' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();
});

test('a lost connection shows an error with a way to try again', async ({ page }) => {
  await open(page);
  await page.route('**/rest/v1/skills*', (route) => route.abort());
  await page.getByRole('navigation').getByRole('link', { name: 'Skills', exact: true }).click();
  await expect(page.locator('main')).toContainText('Could not reach the server', { timeout: 15000 }); // The client retries a few times first.
  await page.unroute('**/rest/v1/skills*');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(20);
});

for (const theme of ['dark', 'light']) {
  test(`pages are accessible and fit a phone in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('site-theme', value), theme);
    const check = async (name) => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${name}: ${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
      expect(await sidewaysOverflow(page), name).toBeLessThanOrEqual(0);
    };
    await page.goto('/admin/login.html');
    await check('login');
    await open(page);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      for (const [hash, ready] of [['#/', '.tiles'], ['#/projects', 'tbody a'], ['#/projects/new', 'form'], ['#/profile', 'form']]) {
        await page.evaluate((value) => { location.hash = value; }, hash);
        await expect(page.locator(`main ${ready}`).first()).toBeVisible();
        await page.locator('main details').evaluateAll((all) => all.forEach((item) => { item.open = true; }));
        await check(`${hash} at ${width}`);
      }
    }
  });
}
