// The public pages against a local Supabase. Run with: npm run test:database
const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
const { createClient } = require('@supabase/supabase-js');
const { sidewaysOverflow } = require('../../tests/helpers');

const { API_URL, ANON_KEY, SERVICE_ROLE_KEY } = process.env;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(API_URL || '')) throw new Error('These tests only run on a local Supabase.');

const database = createClient(API_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const IMAGE = 'assets/img/projects/amrantv.webp';
let errors;

// These tests share the site settings, so they run in order.
test.describe.configure({ mode: 'default' });

async function add(table, values) {
  const { data, error } = await database.from(table).insert(values).select();
  if (error) throw error;
  return data[0];
}
async function set(table, values) {
  const { error } = await database.from(table).update(values).eq('id', 1);
  if (error) throw error;
}
const live = (page) => expect(page.locator('html')).toHaveAttribute('data-content', 'live');
const useBangla = (page) => page.addInitScript(() => localStorage.setItem('site-language', 'bn'));

test.beforeEach(async ({ page, baseURL }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route((url) => url.origin !== baseURL && url.origin !== API_URL, (route) => route.abort());
  await page.route('**/supabase-config.js', (route) => route.fulfill({ contentType: 'text/javascript', body: `window.SUPABASE_CONFIG = ${JSON.stringify({ url: API_URL, publishableKey: ANON_KEY })};` }));
});
test.afterEach(() => { expect(errors).toEqual([]); });

test('the saved copy in the page matches the starting content', async ({ page }) => {
  // Watches for changes, because an up-to-date page should not flicker.
  await page.addInitScript(() => {
    window.replaced = [];
    document.addEventListener('DOMContentLoaded', () => {
      document.querySelectorAll('[data-slot]:not(h2)').forEach((slot) => new MutationObserver(() => window.replaced.push(slot.dataset.slot)).observe(slot, { childList: true }));
    });
  });
  await page.goto('/');
  await live(page);
  await expect(page.locator('.project-card')).toHaveCount(10);
  expect(await page.evaluate(() => window.replaced)).toEqual([]);
});

test('empty sections stay hidden', async ({ page }) => {
  await page.goto('/');
  await live(page);
  for (const id of ['certifications', 'testimonials', 'blog']) await expect(page.locator(`#${id}`)).toHaveCount(0);
  await expect(page.locator('[data-section="blog-link"]').first()).toBeHidden();
});

test('new content appears without publishing the site again', async ({ page }) => {
  await add('testimonials', { client_name: 'Test Client', client_role: 'Test Role', quote: 'A test quote', rating: 4, is_published: true });
  await add('testimonials', { client_name: 'Draft Client', quote: 'Draft', rating: 5 });
  await add('certifications', { title: 'Test certificate', issuer: 'Test issuer', issue_date: '2025-03-01', credential_url: 'https://example.com/verify', is_published: true });
  await page.goto('/');
  await live(page);
  await expect(page.locator('#testimonials')).toContainText('Test Client');
  await expect(page.locator('#testimonials')).not.toContainText('Draft Client');
  await expect(page.getByRole('img', { name: 'Rated 4 out of 5' })).toBeVisible();
  await expect(page.locator('#certifications')).toContainText('Test issuer, March 2025');
  await expect(page.getByRole('link', { name: 'Verify' })).toHaveAttribute('href', 'https://example.com/verify');
  expect((await new AxeBuilder({ page }).analyze()).violations.map((violation) => violation.id)).toEqual([]);

  await set('site_settings', { show_testimonials: false, show_qa_lab: false });
  await page.reload();
  await live(page);
  await expect(page.locator('#testimonials')).toHaveCount(0);
  await expect(page.locator('#qa')).toBeHidden();
  await set('site_settings', { show_testimonials: true, show_qa_lab: true });
});

test('switching the language keeps edited content', async ({ page }) => {
  await set('profiles', { availability: 'Edited availability', availability_bn: null });
  await page.goto('/');
  await live(page);
  await expect(page.locator('.personal-profile__tag')).toHaveText('Edited availability');
  await page.locator('.menu .language-toggle').first().click();
  // Without a Bangla version the English one stays. Everything else changes.
  await expect(page.locator('.personal-profile__tag')).toHaveText('Edited availability');
  await expect(page.locator('#portfolio_header')).toContainText('আমার');
  await expect(page.locator('#portfolio')).toContainText('ব্যবহৃত প্রযুক্তি');
});

test('sorts projects', async ({ page }) => {
  await page.goto('/');
  await live(page);
  const titles = page.locator('.project-card__title');
  const recommended = await titles.allTextContents();
  await page.getByLabel('Sort projects').selectOption('name');
  expect(await titles.allTextContents()).toEqual([...recommended].sort((a, b) => a.localeCompare(b)));
  await page.getByLabel('Sort projects').selectOption('position');
  expect(await titles.allTextContents()).toEqual(recommended);
});

test('project page shows the details, gallery and links', async ({ page }) => {
  const { data: category } = await database.from('project_categories').select('id').limit(1).single();
  const project = await add('projects', {
    category_id: category.id, slug: 'test-project', title: 'Test project', summary: 'Test summary', technologies: ['Playwright'], thumbnail_path: IMAGE, thumbnail_alt: 'Test picture', repo_url: 'https://github.com/example/test', is_published: true,
    body: '## Challenge\n\n- **First** item\n- Second\n\n<img src=x onerror="window.hacked=1"> [bad](javascript:window.hacked=1) [good](https://example.com)',
  });
  await add('project_images', { project_id: project.id, image_path: IMAGE, alt: 'Gallery picture' });

  await page.goto('/');
  await live(page);
  const card = page.locator('.project-card', { hasText: 'Test project' });
  await expect(card.locator('.project-card__link')).toHaveCount(0);
  await card.getByRole('link', { name: 'Details: Test project' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Test project' })).toBeVisible();
  await expect(page).toHaveTitle(/^Test project \|/);
  await expect(page.getByRole('heading', { level: 2, name: 'Challenge' })).toBeVisible();
  await expect(page.locator('.prose li strong')).toHaveText('First');
  for (const name of ['Test picture', 'Gallery picture']) {
    const picture = page.getByRole('img', { name });
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => picture.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(page.getByRole('link', { name: 'Source code' })).toHaveAttribute('href', 'https://github.com/example/test');
  // HTML and script links in the text stay plain text.
  await expect(page.locator('.prose')).toContainText('<img src=x');
  await expect(page.locator('.prose a')).toHaveCount(1);
  expect(await page.evaluate(() => window.hacked)).toBeUndefined();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((violation) => violation.id)).toEqual([]);
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await sidewaysOverflow(page)).toBe(0);
});

test('missing projects, posts and drafts are explained', async ({ page }) => {
  await add('blog_posts', { slug: 'draft-post', title: 'Draft', summary: 'Draft', body: 'Draft' });
  for (const [url, heading] of [['/project.html?slug=nothing', 'Project not found'], ['/project.html', 'Project not found'], ['/post.html?slug=draft-post', 'Post not found']]) {
    await page.goto(url);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  }
});

test('blog has pages, and posts open', async ({ page }) => {
  await page.goto('/blog.html');
  await expect(page.getByText('No posts yet')).toBeVisible();
  await database.from('blog_posts').insert(Array.from({ length: 11 }, (_, index) => ({
    slug: `post-${index + 1}`, title: `Post number ${index + 1}`, title_bn: `পোস্ট ${index + 1}`, summary: 'Summary', body: '# Part\n\nSome `inline code` here.\n\n```\ncode <b>\n```', tags: ['Testing'],
    is_published: true, published_at: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
  }))).throwOnError();

  await page.reload();
  await expect(page.locator('article')).toHaveCount(9);
  await expect(page.locator('article h2').first()).toHaveText('Post number 11');
  expect((await new AxeBuilder({ page }).analyze()).violations.map((violation) => violation.id)).toEqual([]);
  await page.getByRole('link', { name: 'Older posts' }).click();
  await expect(page.locator('article')).toHaveCount(2);
  await expect(page.getByRole('link', { name: 'Older posts' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Post number 1', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Post number 1' })).toBeVisible();
  await expect(page.locator('pre')).toHaveText('code <b>');
  expect((await new AxeBuilder({ page }).analyze()).violations.map((violation) => violation.id)).toEqual([]);
  await page.locator('.language-toggle').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('পোস্ট 1');

  await page.goto('/');
  await live(page);
  await expect(page.locator('#blog article')).toHaveCount(3);
  await expect(page.locator('.menu [data-section="blog-link"]')).toBeVisible();
});

test('contact form saves the message, then sends the email alert', async ({ page }) => {
  await page.addInitScript(() => { window.emailjs = { send: (...args) => { window.sentEmail = args; return Promise.reject(new Error('down')); } }; });
  await page.goto('/');
  const send = async (subject) => {
    await page.getByLabel('Your name').fill('Site Visitor');
    await page.getByLabel('Your email').fill('site-visitor@example.com');
    await page.getByLabel('Subject').fill(subject);
    await page.getByLabel('Message', { exact: true }).fill('Hello');
    await page.getByRole('button', { name: 'Send message' }).click();
  };
  const saved = async () => (await database.from('contact_messages').select('subject').eq('email', 'site-visitor@example.com')).data.map((row) => row.subject);

  // A failing email does not matter once the message is saved.
  await send('First');
  await expect(page.locator('#contactStatus')).toContainText('has been sent');
  expect(await saved()).toEqual(['First']);
  expect(await page.evaluate(() => window.sentEmail[2].subject)).toBe('First');

  // Bots that fill in the hidden field get the same answer, but nothing is saved or sent.
  await page.locator('#contactTrap').evaluate((input) => { input.value = 'spam'; });
  await send('Spam');
  await expect(page.locator('#contactStatus')).toHaveAttribute('data-state', 'sent');
  await expect(page.getByLabel('Subject')).toHaveValue('');
  expect(await saved()).toEqual(['First']);
  expect(await page.evaluate(() => window.sentEmail[2].subject)).toBe('First');

  for (const subject of ['Second', 'Third']) {
    await send(subject);
    await expect(page.getByLabel('Subject')).toHaveValue('');
  }
  await send('Fourth');
  await expect(page.locator('#contactStatus')).toContainText('try again in an hour');
  await expect(page.getByLabel('Subject')).toHaveValue('Fourth');
});

test('works from the saved copy when Supabase is down', async ({ page }) => {
  await useBangla(page);
  await page.route(`${API_URL}/**`, (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-content', 'saved');
  await expect(page.locator('.project-card')).toHaveCount(10);
  await expect(page.locator('#portfolio_header')).toContainText('আমার');

  await page.goto('/blog.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('পেজটি লোড করা যায়নি');
  await page.unroute(`${API_URL}/**`);
  await page.getByRole('button', { name: 'আবার চেষ্টা করুন' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'ব্লগ' })).toBeVisible();
});
