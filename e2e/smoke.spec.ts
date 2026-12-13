import { expect, test, type Page } from '@playwright/test';

test('app boots idle at 25:00 with Start', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveTitle('Pomodoro Timer');
  await expect(page.getByText('25:00', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
});

test('a second tab gets its own idle period; acting there leaves the first running and counting (AC-13)', async ({
  page,
  browser,
}) => {
  const time = (p: Page, mmss: string) => p.getByText(mmss, { exact: true });
  const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true });

  // Tab 1 runs on a paused fake clock, so "still counting" is checked without a real wait.
  await page.clock.install({ time: new Date('2026-12-12T09:00:00.000Z') });
  await page.clock.pauseAt(new Date('2026-12-12T09:00:00.000Z'));
  await page.goto('./');
  await button(page, 'Start').click();
  await expect(page.getByRole('status')).toHaveText('Running');
  await page.clock.runFor(1010);
  await expect(time(page, '24:59')).toBeVisible();

  // Tab 2: a separate browser context, as on another device.
  const otherContext = await browser.newContext();
  const second = await otherContext.newPage();
  await second.clock.install({ time: new Date('2026-12-12T09:00:00.000Z') });
  await second.clock.pauseAt(new Date('2026-12-12T09:00:00.000Z'));
  await second.goto('./');
  await expect(time(second, '25:00')).toBeVisible();
  await expect(second.getByRole('status')).toHaveText('');
  await expect(button(second, 'Start')).toBeEnabled();

  // Act in tab 2: start, then reset with confirmation.
  await button(second, 'Start').click();
  await expect(second.getByRole('status')).toHaveText('Running');
  await second.clock.runFor(600); // past the 500 ms Start guard
  await button(second, 'Reset').click();
  await second
    .getByRole('dialog', { name: 'Reset focus period?' })
    .getByRole('button', { name: 'Reset', exact: true })
    .click();
  await expect(time(second, '25:00')).toBeVisible();
  await expect(second.getByRole('status')).toHaveText('');

  // Tab 1 is untouched and still counting.
  await expect(page.getByRole('status')).toHaveText('Running');
  await expect(time(page, '24:59')).toBeVisible();
  await expect(button(page, 'Pause')).toBeVisible();
  await page.clock.runFor(1000);
  await expect(time(page, '24:58')).toBeVisible();
  await page.clock.runFor(1000);
  await expect(time(page, '24:57')).toBeVisible();

  await otherContext.close();
});

test('a second tab in the same browser context also opens idle while the first keeps running (AC-13)', async ({
  page,
  context,
}) => {
  // Same context = shared localStorage and BroadcastChannel: a leak of timer state between
  // tabs (spec §3 forbids storing it) would show up here, not in a separate context. Tab 2 must
  // also act after it opens, because a broadcast or `storage` event only reaches tabs that
  // already exist.
  await page.goto('./');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Running');

  const second = await context.newPage();
  await second.goto('./');
  await expect(second.getByText('25:00', { exact: true })).toBeVisible();
  await expect(second.getByRole('status')).toHaveText('');
  await expect(second.getByRole('button', { name: 'Start', exact: true })).toBeEnabled();
  await expect(second.getByRole('button', { name: 'Pause', exact: true })).toHaveCount(0);

  // Act in tab 2: start, then reset with confirmation.
  await second.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(second.getByRole('status')).toHaveText('Running');
  await second.getByRole('button', { name: 'Reset', exact: true }).click();
  await second
    .getByRole('dialog', { name: 'Reset focus period?' })
    .getByRole('button', { name: 'Reset', exact: true })
    .click();
  await expect(second.getByText('25:00', { exact: true })).toBeVisible();
  await expect(second.getByRole('status')).toHaveText('');

  // Tab 1 is untouched: still running, with Pause and no reset question.
  await expect(page.getByRole('status')).toHaveText('Running');
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Reset focus period?' })).toHaveCount(0);

  await second.close();
});
