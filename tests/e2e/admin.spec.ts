import { test, expect } from '@playwright/test';

test.describe('Admin access control', () => {
  test('unauthenticated users are redirected away from /admin', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).not.toHaveURL(/\/admin$/);
  });

  test('admin can view the dashboard after signing in', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('admin@shop.dev');
    await page.getByLabel('Password').fill('Admin123!');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible();
  });

  test('a customer cannot reach the admin dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('customer@shop.dev');
    await page.getByLabel('Password').fill('Customer123!');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).not.toBeVisible();
  });
});
