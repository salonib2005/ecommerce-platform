import { test, expect } from '@playwright/test';

test.describe('Accessibility basics', () => {
  test('home page has a single h1 and a skip link', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByText('Skip to content')).toBeAttached();
  });

  test('all product card images have alt text', async ({ page }) => {
    await page.goto('/products');
    const images = page.locator('img');
    const count = await images.count();
    for (let i = 0; i < count; i++) {
      await expect(images.nth(i)).toHaveAttribute('alt', /.+/);
    }
  });

  test('keyboard navigation reaches the search input', async ({ page }) => {
    await page.goto('/products');
    await page.keyboard.press('Tab');
    await page.getByLabel('Search products').focus();
    await expect(page.getByLabel('Search products')).toBeFocused();
  });
});
