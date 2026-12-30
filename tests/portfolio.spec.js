const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
const { blockOtherSites, sidewaysOverflow } = require('./helpers');
const content = require('../data/content.json');

const { projects } = content;

test.beforeEach(({ page, baseURL }) => blockOtherSites(page, baseURL));

// Replaces the EmailJS library so tests never send a real email.
async function stubEmail(page, succeeds) {
  await page.route('**/@emailjs/**', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `window.emailjs = { send: (...args) => {
      window.sentEmail = args;
      return ${succeeds} ? Promise.resolve() : Promise.reject(new Error('stub'));
    } };`,
  }));
}

async function fillContactForm(page) {
  await page.getByLabel('Your name').fill('Test Visitor');
  await page.getByLabel('Your email').fill('visitor@example.com');
  await page.getByLabel('Subject').fill('Hello');
  await page.getByLabel('Message', { exact: true }).fill('A test message');
  await page.getByRole('button', { name: 'Send message' }).click();
}

test('loads without errors, missing files, broken images or sideways scroll', async ({ page, baseURL }) => {
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => {
    if (response.url().startsWith(baseURL) && response.status() >= 400) problems.push(response.url());
  });
  await page.goto('/');

  for (const image of await page.locator('img').all()) {
    await image.evaluate((el) => el.scrollIntoView());
    await expect.poll(() => image.evaluate((el) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
  }

  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
  expect(problems).toEqual([]);
});

test('has search and social sharing details', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Senior QA Automation Engineer/);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Playwright/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https:/);
});

test('every in-page link has a target', async ({ page }) => {
  await page.goto('/');
  const missing = await page.locator('a[href^="#"]').evaluateAll((links) =>
    links.map((link) => link.getAttribute('href')).filter((href) => !document.querySelector(href)));
  expect(missing).toEqual([]);
});

// The daily job updates this saved copy, so the tests follow the content.
const categories = [['All', projects.length], ...content.project_categories.map(({ name, slug }) => [name, projects.filter((project) => project.category === slug).length])];
for (const [category, count] of categories) {
  test(`filters projects by ${category}`, async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: category, exact: true }).click();
    await expect(page.locator('.project-card:visible')).toHaveCount(count);
    await expect(page.locator('#projectCount')).toHaveText(String(count));
  });
}

test('searches projects and explains an empty result', async ({ page }) => {
  await page.goto('/');
  await page.locator('#projectSearch').fill(projects[0].title.toLowerCase());
  await expect(page.locator('.project-card:visible').first()).toContainText(projects[0].title);
  expect(await page.locator('.project-card:visible').count()).toBeLessThan(projects.length);
  await expect(page.locator('#projectEmpty')).toBeHidden();
  await page.locator('#projectSearch').fill('no such project');
  await expect(page.locator('.project-card:visible')).toHaveCount(0);
  await expect(page.locator('#projectEmpty')).toBeVisible();
});

test('remembers the language and theme', async ({ page, isMobile }) => {
  await page.goto('/');
  if (isMobile) await page.locator('.menu__mobile-button').click();
  await page.locator('.language-toggle:visible').click();
  await page.locator('.theme-toggle:visible').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.contact-form button')).toHaveText('বার্তা পাঠান');
});

test('downloads the CV', async ({ page }) => {
  await page.goto('/');
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download CV' }).click();
  expect((await download).suggestedFilename()).toBe('MD_Amran_CV.pdf');
});

test('Let’s Talk opens the contact form', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Let’s Talk' }).click();
  await expect(page.locator('#contact')).toBeInViewport();
});

test('contact form sends the message', async ({ page }) => {
  await stubEmail(page, true);
  await page.goto('/');
  await fillContactForm(page);
  await expect(page.locator('#contactStatus')).toContainText('has been sent');
  await expect(page.getByLabel('Your name')).toHaveValue('');
  expect((await page.evaluate(() => window.sentEmail))[2]).toEqual({
    from_name: 'Test Visitor', email: 'visitor@example.com', subject: 'Hello', message: 'A test message',
  });
});

test('contact form keeps the message when sending fails', async ({ page }) => {
  await stubEmail(page, false);
  await page.goto('/');
  await fillContactForm(page);
  await expect(page.locator('#contactStatus')).toContainText('could not be sent');
  await expect(page.getByLabel('Message', { exact: true })).toHaveValue('A test message');
});

test('contact form rejects an invalid email address', async ({ page }) => {
  await stubEmail(page, true);
  await page.goto('/');
  await page.getByLabel('Your name').fill('Test Visitor');
  await page.getByLabel('Your email').fill('not-an-email');
  await page.getByRole('button', { name: 'Send message' }).click();
  expect(await page.evaluate(() => window.sentEmail)).toBeUndefined();
});

test('the content saved in the page matches the saved copy', async ({ page }) => {
  // Watches for changes, because an up-to-date page should not flicker.
  await page.addInitScript(() => {
    window.replaced = [];
    document.addEventListener('DOMContentLoaded', () => {
      document.querySelectorAll('[data-slot]').forEach((slot) => new MutationObserver(() => window.replaced.push(slot.dataset.slot)).observe(slot, { childList: true }));
    });
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-content', 'saved');
  expect(await page.evaluate(() => window.replaced)).toEqual([]);
});

test('the moving text can be paused', async ({ page }) => {
  await page.goto('/');
  const state = () => page.locator('.marquee__track').evaluate((track) => getComputedStyle(track).animationPlayState);
  expect(await state()).toBe('running');
  await page.getByRole('button', { name: 'Pause the moving text' }).press('Enter');
  expect(await state()).toBe('paused');
});

test('old contact page leads to the contact form', async ({ page }) => {
  await page.goto('/contact.html');
  await expect(page).toHaveURL(/index\.html#contact$/);
});

test('mobile menu works from the keyboard', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'The menu button only shows on small screens');
  await page.goto('/');
  const menu = page.locator('#mobileMenu');
  await page.locator('.menu__mobile-button').press('Enter');
  await expect(menu).toBeVisible();
  await page.getByRole('button', { name: 'Close menu' }).press('Enter');
  await expect(menu).toBeHidden();
});

for (const theme of ['dark', 'light']) {
  test(`has no accessibility violations in the ${theme} theme`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
    await page.goto('/');
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  });
}
