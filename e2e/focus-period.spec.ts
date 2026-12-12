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

test.describe('focus period — reset question (US-03)', () => {
  const dialog = (page: Page) => page.getByRole('dialog', { name: 'Reset focus period?' });
  const inDialog = (page: Page, name: string) =>
    dialog(page).getByRole('button', { name, exact: true });
  /** The page's own Reset, outside the dialog. */
  const pageReset = (page: Page) =>
    page
      .getByRole('region', { name: 'Focus timer' })
      .locator(':scope > div > button', { hasText: /^Reset$/ });

  async function startAndRun(page: Page, ms: number) {
    await openWithClock(page);
    await button(page, 'Start').click();
    await elapse(page, ms);
  }

  test('Reset opens the question with Cancel focused; confirm → idle at 25:00 (AC-03)', async ({
    page,
  }) => {
    await startAndRun(page, 60_010);
    await pageReset(page).click();
    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page)).toContainText('The timer goes back to 25:00.');
    await expect(inDialog(page, 'Cancel')).toBeFocused();
    await inDialog(page, 'Reset').click();
    await expect(dialog(page)).toBeHidden();
    await expect(time(page, '25:00')).toBeVisible();
    await expect(button(page, 'Start')).toBeEnabled();
  });

  test('Enter right after opening activates Cancel, so nothing is reset (AC-04)', async ({
    page,
  }) => {
    await startAndRun(page, 60_010);
    await pageReset(page).click();
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toBeHidden();
    await expect(status(page)).toHaveText('Running');
    await expect(pageReset(page)).toBeFocused();
  });

  test('Cancel: the countdown keeps going behind the question, nothing changes, focus back on Reset; Tab stays in the question (AC-04)', async ({
    page,
  }) => {
    await startAndRun(page, 60_010); // 24:00
    await pageReset(page).click();
    await page.clock.runFor(1000);
    await expect(time(page, '23:59')).toBeVisible();
    await page.clock.runFor(1000);
    await expect(time(page, '23:58')).toBeVisible();

    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      await expect(pageReset(page)).not.toBeFocused();
      await expect(button(page, 'Pause')).not.toBeFocused();
    }
    await inDialog(page, 'Cancel').click();
    await expect(dialog(page)).toBeHidden();
    await expect(status(page)).toHaveText('Running');
    await expect(pageReset(page)).toBeFocused();
  });

  test('Esc on a paused period declines: the remaining time is kept, focus back on Reset (AC-04)', async ({
    page,
  }) => {
    await startAndRun(page, 25 * 60_000 - 754_000 + 10); // 12:34
    await button(page, 'Pause').click();
    await pageReset(page).click();
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(status(page)).toHaveText('Paused');
    await expect(time(page, '12:34')).toBeVisible();
    await expect(pageReset(page)).toBeFocused();
  });

  test('a click outside the question declines (AC-04)', async ({ page }) => {
    await startAndRun(page, 60_010);
    await pageReset(page).click();
    await expect(dialog(page)).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(dialog(page)).toBeHidden();
    await expect(status(page)).toHaveText('Running');
    await expect(pageReset(page)).toBeFocused();
  });

  test('the end passes while the question is open: it stays open over 00:00; decline → finished, focus on Reset (AC-05)', async ({
    page,
  }) => {
    await startAndRun(page, 25 * 60_000 - 3000 + 10); // 00:03
    await pageReset(page).click();
    await elapse(page, 3500);
    await expect(time(page, '00:00')).toBeVisible();
    await expect(status(page)).toHaveText(FINISHED_TEXT);
    await expect(dialog(page)).toBeVisible();
    await expect(inDialog(page, 'Cancel')).toBeFocused();

    await inDialog(page, 'Cancel').click();
    await expect(dialog(page)).toBeHidden();
    await expect(status(page)).toHaveText(FINISHED_TEXT);
    await expect(pageReset(page)).toBeFocused();
  });

  test('the end passes while the question is open; confirm → idle at 25:00 (AC-05)', async ({
    page,
  }) => {
    await startAndRun(page, 25 * 60_000 - 3000 + 10);
    await pageReset(page).click();
    await elapse(page, 3500);
    await expect(status(page)).toHaveText(FINISHED_TEXT);
    await inDialog(page, 'Reset').click();
    await expect(dialog(page)).toBeHidden();
    await expect(time(page, '25:00')).toBeVisible();
  });
});

test.describe('focus period — returning to the tab (US-04)', () => {
  async function setVisibility(page: Page, state: 'visible' | 'hidden') {
    await page.evaluate((s) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s });
      document.dispatchEvent(new Event('visibilitychange'));
    }, state);
  }

  /** Move the page's clock with no timers firing, like a throttled or sleeping tab. */
  async function jumpWithoutUpdates(page: Page, ms: number) {
    const now = await page.evaluate(() => Date.now());
    await page.clock.setSystemTime(now + ms);
  }

  test('20:00 left, 7 minutes away, tab shown again → 13:00 ± 1 s within 1 s (AC-11)', async ({
    page,
  }) => {
    await openWithClock(page);
    await button(page, 'Start').click();
    await elapse(page, 5 * 60_000 + 10);
    await expect(time(page, '20:00')).toBeVisible();

    await setVisibility(page, 'hidden');
    await jumpWithoutUpdates(page, 7 * 60_000);
    await expect(time(page, '20:00')).toBeVisible(); // nothing ran while away
    await setVisibility(page, 'visible');
    await expect(page.getByText(/^13:0[01]$|^12:59$/)).toBeVisible({ timeout: 1000 });
  });

  test('15:00 left, 30 minutes asleep, window focused again → finished within 1 s (AC-12)', async ({
    page,
  }) => {
    await openWithClock(page);
    await button(page, 'Start').click();
    await elapse(page, 10 * 60_000 + 10);
    await expect(time(page, '15:00')).toBeVisible();

    await jumpWithoutUpdates(page, 30 * 60_000);
    await expect(time(page, '15:00')).toBeVisible(); // nothing ran while asleep
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(status(page)).toHaveText(FINISHED_TEXT, { timeout: 1000 });
    await expect(time(page, '00:00')).toBeVisible();
    await expect(button(page, 'Reset')).toBeFocused();
  });
});

test.describe('focus period — reloading (spec §3)', () => {
  test('reloading while a period runs opens idle at 25:00 with no "leave this page?" warning', async ({
    page,
  }) => {
    await openWithClock(page);
    const dialogs: string[] = [];
    page.on('dialog', (d) => {
      dialogs.push(d.type());
      void d.dismiss();
    });
    await button(page, 'Start').click();
    await elapse(page, 5010);
    await expect(time(page, '24:55')).toBeVisible();
    await expect(status(page)).toHaveText('Running');

    await page.reload();
    await expect(time(page, '25:00')).toBeVisible();
    await expect(status(page)).toHaveText('');
    await expect(button(page, 'Start')).toBeEnabled();
    expect(dialogs).toEqual([]);
  });
});
