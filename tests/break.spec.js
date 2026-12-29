const { test, expect } = require('@playwright/test');
const { blockOtherSites } = require('./helpers');

// The "Break this page" demo shows these checks to visitors, using the check/end markers.
const checks = {
  // check:quantity
  quantity: async (page) => {
    const quantity = page.getByLabel('Quantity of Notebook');
    await quantity.fill('-5');
    await quantity.press('Tab');
    await expect(quantity).toHaveValue('1');
  },
  // end
  // check:coupon
  coupon: async (page) => {
    await page.getByLabel('Coupon code').fill('SAVE10');
    await page.getByRole('button', { name: 'Apply' }).click();
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByTestId('discount')).toHaveText('-$4.00');
  },
  // end
  // check:shipping
  shipping: async (page) => {
    await page.getByLabel('Quantity of Pen set').fill('3');
    await page.getByLabel('Quantity of Pen set').press('Tab');
    await expect(page.getByTestId('subtotal')).toHaveText('$50.00');
    await expect(page.getByTestId('shipping')).toHaveText('Free');
  },
  // end
  // check:badge
  badge: async (page) => {
    await page.getByRole('button', { name: 'Remove Mug' }).click();
    await expect(page.getByTestId('cart-count')).toHaveText('2');
  },
  // end
  // check:email
  email: async (page) => {
    await page.getByLabel('Email for the receipt').fill('name@');
    await page.getByRole('button', { name: 'Place order' }).click();
    await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  },
  // end
  // check:double
  double: async (page) => {
    await page.getByLabel('Email for the receipt').fill('visitor@example.com');
    await page.getByRole('button', { name: 'Place order' }).dblclick();
    await expect(page.getByText('Thank you for your order.')).toBeVisible();
    await expect(page.getByTestId('orders').getByRole('listitem')).toHaveCount(1);
  },
  // end
};

test.beforeEach(({ page, baseURL }) => blockOtherSites(page, baseURL));

for (const [id, check] of Object.entries(checks)) {
  test(`demo shop, fixed version: ${id} check passes`, async ({ page }) => {
    await page.goto('/break.html?fixed=1');
    await check(page);
  });

  test(`demo shop, broken version: ${id} check catches the planted bug`, async ({ page }) => {
    await page.goto('/break.html');
    const caught = await check(page).then(() => false, () => true);
    expect(caught, 'the check should fail on the broken shop').toBe(true);
    // Exactly this bug, so the check cannot fail for an unrelated reason.
    await expect(page.locator('[data-found="true"]')).toHaveCount(1);
    await expect(page.locator(`[data-bug="${id}"]`)).toHaveAttribute('data-found', 'true');
  });
}

test('demo shop: normal use triggers no bug', async ({ page }) => {
  await page.goto('/break.html');
  await expect(page.getByTestId('total')).toHaveText('$46.00');
  await page.getByLabel('Email for the receipt').fill('visitor@example.com');
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByText('Order #1001 placed')).toBeVisible();
  await expect(page.locator('[data-found="true"]')).toHaveCount(0);
});

test('demo shop: answers show the real test code, and start again hides them', async ({ page }) => {
  await page.goto('/break.html');
  await page.getByRole('button', { name: 'Show all answers' }).click();
  await expect(page.locator('.bug pre')).toHaveCount(6);
  await expect(page.locator('[data-bug="shipping"] pre')).toContainText("toHaveText('Free')");
  await page.getByRole('button', { name: 'Start again' }).click();
  await expect(page.getByRole('heading', { name: 'Not found yet' })).toHaveCount(6);
});
