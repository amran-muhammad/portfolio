const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
const { blockOtherSites, sidewaysOverflow } = require('./helpers');

const LIVE = 'https://raw.githubusercontent.com/**/quality.json';
const report = {
  generatedAt: '2026-01-02T03:04:05Z',
  source: 'ci',
  runUrl: 'https://github.com/amran-muhammad/portfolio/actions/runs/1',
  tests: {
    passed: 3, failed: 1, flaky: 0, skipped: 0, durationMs: 12300,
    list: [{ title: 'a broken thing', project: 'mobile', status: 'failed', ms: 900 }],
  },
  lighthouse: { performance: 91, accessibility: 100, bestPractices: 96, seo: 99 },
  history: [{ date: '2026-01-02T03:04:05Z', passed: 3, failed: 1, durationMs: 12300, performance: 91 }],
};

test.beforeEach(({ page, baseURL }) => blockOtherSites(page, baseURL));

test('dashboard shows the live results, including failures', async ({ page }) => {
  await page.route(LIVE, (route) => route.fulfill({ json: report, headers: { 'access-control-allow-origin': '*' } }));
  await page.goto('/quality.html');
  await expect(page.locator('#source')).toContainText('GitHub Actions');
  await expect(page.getByRole('link', { name: 'View this run' })).toHaveAttribute('href', report.runUrl);
  await expect(page.locator('#tiles')).toContainText('75%');
  await expect(page.locator('#tiles .status--failed')).toBeVisible();
  await expect(page.locator('#tests')).toContainText('a broken thing');
  await expect(page.locator('.score__value')).toHaveText(['91', '100', '96', '99']);
});

test('dashboard falls back to the saved results', async ({ page }) => {
  await page.route('**/data/quality.json', (route) => route.fulfill({ json: { ...report, source: 'local', runUrl: null } }));
  await page.goto('/quality.html');
  await expect(page.locator('#source')).toContainText('my own computer');
  await expect(page.locator('#report')).toBeVisible();
});

test('dashboard explains when no results load', async ({ page }) => {
  await page.route('**/data/quality.json', (route) => route.abort());
  await page.goto('/quality.html');
  await expect(page.locator('#source')).toContainText('could not be loaded');
  await expect(page.locator('#report')).toBeHidden();
});

for (const path of ['/quality.html', '/break.html']) {
  for (const theme of ['dark', 'light']) {
    test(`${path} is accessible and fits the screen in the ${theme} theme`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript((value) => localStorage.setItem('site-theme', value), theme);
      await page.route('**/data/quality.json', (route) => route.fulfill({ json: report }));
      await page.goto(path);
      await expect(page.locator('#report, #bugs')).toBeVisible();
      if (path === '/break.html') {
        await page.getByRole('button', { name: 'Show all answers' }).click();
        await page.locator('.bug details').evaluateAll((all) => all.forEach((item) => { item.open = true; }));
      }
      expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
}
