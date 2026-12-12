import { expect, test } from '@playwright/test';

test('app boots idle at 25:00 with Start', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveTitle('Pomodoro Timer');
  await expect(page.getByText('25:00', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
});

test('a second page opens idle at 25:00 while the first one runs (AC-13)', async ({
  page,
  context,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('status')).toHaveText('Running');

  const second = await context.newPage();
  await second.goto('./');
  await expect(second.getByText('25:00', { exact: true })).toBeVisible();
  await expect(second.getByRole('button', { name: 'Start' })).toBeEnabled();
  await expect(second.getByRole('status')).toHaveText('');

  await expect(page.getByRole('status')).toHaveText('Running');
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
});
