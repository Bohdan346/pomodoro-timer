import { expect, test, type Page } from '@playwright/test';

const FINISHED_TEXT = 'Focus finished — press Reset to start a new focus period.';
const T0 = new Date('2026-12-12T09:00:00.000Z');

const time = (page: Page, mmss: string) => page.getByText(mmss, { exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const status = (page: Page) => page.getByRole('status');

/**
 * Jump the clock forward like a long stretch of real time: the pending timeout fires once at the
 * new time. (runFor fires timers synchronously, before React can re-arm the next one, so it only
 * suits steps of about a second.)
 */
async function elapse(page: Page, ms: number) {
  await page.clock.fastForward(ms);
}

/** Install a paused fake clock before the app loads, so time only moves when the test says so. */
async function openWithClock(page: Page) {
  await page.clock.install({ time: T0 });
  await page.clock.pauseAt(T0);
  await page.goto('./');
  await expect(time(page, '25:00')).toBeVisible();
}

test.describe('focus period — run, pause, finish', () => {
  test('US-01: Start counts down from 25:00, rounded up, with Pause and Reset (AC-01)', async ({
    page,
  }) => {
    await openWithClock(page);
    await button(page, 'Start').click();
    await expect(time(page, '25:00')).toBeVisible();
    await expect(status(page)).toHaveText('Running');
    await expect(button(page, 'Start')).toHaveCount(0);
    await expect(button(page, 'Pause')).toBeVisible();
    await expect(button(page, 'Reset')).toBeVisible();

    await page.clock.runFor(1010);
    await expect(time(page, '24:59')).toBeVisible();
    await page.clock.runFor(1000);
    await expect(time(page, '24:58')).toBeVisible();
    await elapse(page, 25 * 60_000 - 2010 - 500);
    await expect(time(page, '00:01')).toBeVisible();
    await expect(status(page)).toHaveText('Running');
  });

  test('a Pause press within 500 ms of Start is ignored: it starts once and keeps running (AC-14)', async ({
    page,
  }) => {
    await openWithClock(page);
    await button(page, 'Start').click();
    await page.clock.runFor(300);
    await button(page, 'Pause').click();
    await expect(status(page)).toHaveText('Running');
    await expect(button(page, 'Pause')).toBeVisible();

    await page.clock.runFor(300); // now more than 500 ms after Start
    await button(page, 'Pause').click();
    await expect(status(page)).toHaveText('Paused');
  });

  test('US-02: Pause at 12:34 holds for the whole pause and Resume continues from it (AC-02)', async ({
    page,
  }) => {
    await openWithClock(page);
    await button(page, 'Start').click();
    await elapse(page, 25 * 60_000 - 754_000 + 10);
    await expect(time(page, '12:34')).toBeVisible();

    await button(page, 'Pause').click();
    await expect(status(page)).toHaveText('Paused');
    await expect(button(page, 'Resume')).toBeVisible();
    await elapse(page, 60 * 60_000);
    await expect(time(page, '12:34')).toBeVisible();

    await button(page, 'Resume').click();
    await expect(status(page)).toHaveText('Running');
    await expect(time(page, '12:34')).toBeVisible();
    await page.clock.runFor(1000);
    await expect(time(page, '12:33')).toBeVisible();
  });

  test('US-05: at zero it is finished — 00:00, message, Start unavailable, no Pause, focus on Reset; Reset → idle (AC-06, AC-07)', async ({
    page,
  }) => {
    await openWithClock(page);
    await button(page, 'Start').click();
    await elapse(page, 25 * 60_000 - 1000);
    await expect(time(page, '00:01')).toBeVisible();
    await expect(time(page, '00:00')).toHaveCount(0);

    await elapse(page, 1100);
    await expect(time(page, '00:00')).toBeVisible();
    await expect(status(page)).toHaveText(FINISHED_TEXT);
    await expect(button(page, 'Start')).toBeDisabled();
    await expect(button(page, 'Pause')).toHaveCount(0);
    await expect(button(page, 'Reset')).toBeFocused();

    await button(page, 'Reset').click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(time(page, '25:00')).toBeVisible();
    await expect(button(page, 'Start')).toBeEnabled();
    await expect(status(page)).toHaveText('');
  });
});

test.describe('focus period — keyboard only (QG-3)', () => {
  test('Tab and Enter drive start, pause, resume and finished; disabled Start is skipped', async ({
    page,
  }) => {
    await openWithClock(page);

    await page.keyboard.press('Tab');
    await expect(button(page, 'Start')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(status(page)).toHaveText('Running');

    await page.clock.runFor(1000); // past the 500 ms Start guard
    await page.keyboard.press('Tab');
    await expect(button(page, 'Pause')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(button(page, 'Reset')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(button(page, 'Pause')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(status(page)).toHaveText('Paused');

    await page.keyboard.press('Tab');
    await expect(button(page, 'Resume')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(status(page)).toHaveText('Running');

    await elapse(page, 25 * 60_000);
    await expect(status(page)).toHaveText(FINISHED_TEXT);
    await expect(button(page, 'Reset')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(button(page, 'Start')).not.toBeFocused();
    await expect(button(page, 'Reset')).not.toBeFocused();
    await page.keyboard.press('Tab');
    await expect(button(page, 'Reset')).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(time(page, '25:00')).toBeVisible();
    await expect(status(page)).toHaveText('');
    // Reset unmounts in idle, so focus falls back to the page; Start must still be reachable by Tab.
    // (The spec sets no focus target after a reset to idle.)
    let reached = false;
    for (let i = 0; i < 3 && !reached; i++) {
      await page.keyboard.press('Tab');
      reached = await button(page, 'Start').evaluate((el) => el === document.activeElement);
    }
    expect(reached).toBe(true);
    await page.keyboard.press('Enter');
    await expect(status(page)).toHaveText('Running');
  });
});

test.describe('focus period — response time (QG-2)', () => {
  /**
   * Measured inside the page: performance.now() at the click event vs. at the first DOM change
   * after it, so Playwright's own round trip is not counted. No fake clock here.
   */
  async function measureResponse(page: Page, name: string): Promise<number> {
    await page.evaluate(() => {
      const w = window as unknown as { __clickAt?: number; __changeAt?: number };
      w.__clickAt = undefined;
      w.__changeAt = undefined;
      document.addEventListener(
        'click',
        () => {
          w.__clickAt = performance.now();
        },
        { capture: true, once: true },
      );
      const observer = new MutationObserver(() => {
        if (w.__clickAt !== undefined && w.__changeAt === undefined) {
          w.__changeAt = performance.now();
          observer.disconnect();
        }
      });
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true, // opening the dialog only sets its `open` attribute
      });
    });
    await button(page, name).click();
    return page.evaluate(() => {
      const w = window as unknown as { __clickAt?: number; __changeAt?: number };
      return new Promise<number>((resolve) => {
        const check = () =>
          w.__changeAt !== undefined && w.__clickAt !== undefined
            ? resolve(w.__changeAt - w.__clickAt)
            : requestAnimationFrame(check);
        check();
      });
    });
  }

  test('Start, Pause and Reset each change the page within 100 ms', async ({ page }) => {
    await page.goto('./');
    expect(await measureResponse(page, 'Start')).toBeLessThanOrEqual(100);
    await expect(status(page)).toHaveText('Running');
    await page.waitForTimeout(600); // past the 500 ms Start guard
    expect(await measureResponse(page, 'Pause')).toBeLessThanOrEqual(100);
    await expect(status(page)).toHaveText('Paused');
    expect(await measureResponse(page, 'Reset')).toBeLessThanOrEqual(100);
    await expect(page.getByRole('dialog')).toBeVisible();
  });
});
