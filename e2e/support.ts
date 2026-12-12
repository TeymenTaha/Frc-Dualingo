import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
  type Page,
} from '@playwright/test';
import { e2eDatabaseUrl } from './database.ts';

export const PASSWORD = 'e2e-test-password';

let counter = 0;

/** A username unique across runs, within the 20 character limit. */
export function uniqueUsername(prefix: string): string {
  counter += 1;
  return `${prefix}_${(Date.now() % 1e7).toString(36)}${counter}`.slice(0, 20);
}

/**
 * Opens a page in a new, separately signed-in browser context with this project's device
 * settings (contexts from `browser.newContext()` do not inherit them on their own).
 */
export async function newContextLikeProject(browser: Browser): Promise<BrowserContext> {
  const { baseURL, locale, timezoneId, colorScheme, viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } =
    test.info().project.use;
  const options = {
    baseURL,
    locale,
    timezoneId,
    colorScheme,
    viewport,
    userAgent,
    deviceScaleFactor,
    isMobile,
    hasTouch,
  };
  const defined = Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined));
  return browser.newContext(defined as BrowserContextOptions);
}

/**
 * Registers and onboards a user through the API, sharing the page's cookies, so tests that are
 * not about sign-up start signed in. Like any non-browser client it sends no Origin header.
 */
export async function signUpViaApi(page: Page, username: string): Promise<void> {
  const register = await page.request.post('/api/auth/register', {
    data: {
      email: `${username}@example.test`,
      username,
      password: PASSWORD,
      locale: 'en',
      timezone: 'Europe/Istanbul',
    },
  });
  expect(register.ok(), await register.text()).toBe(true);
  const onboarding = await page.request.put('/api/me/onboarding', {
    data: { trackSlugs: ['software'], activeTrackSlug: 'software', teamNumber: 6232, dailyGoalXp: 20 },
  });
  expect(onboarding.ok(), await onboarding.text()).toBe(true);
}

/** Fails with a readable list when axe finds WCAG 2.1 A/AA violations on the current page. */
export async function expectAccessible(page: Page): Promise<void> {
  // Contrast is measured on the final colours, not halfway through an entrance fade.
  // Looping animations (such as the "Start" marker on the learn page) never finish and are skipped.
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
        .map((animation) => animation.finished),
    ),
  );
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const summary = results.violations.map(
    (violation) =>
      `${violation.id} (${violation.impact ?? 'n/a'}): ${violation.help}\n` +
      violation.nodes.map((node) => `    ${node.target.join(' ')}`).join('\n'),
  );
  expect(summary, `Accessibility violations on ${page.url()}`).toEqual([]);
}

/** Makes a user an admin with the real CLI (`npm run admin:grant`), against the E2E database. */
export function grantAdminViaCli(username: string): void {
  execFileSync(process.execPath, ['--env-file-if-exists=.env', 'src/scripts/admin.ts', 'grant', username], {
    cwd: fileURLToPath(new URL('../apps/api', import.meta.url)),
    // --env-file never overrides variables that are already set, so this database wins.
    env: { ...process.env, DATABASE_URL: e2eDatabaseUrl() },
    stdio: 'pipe',
  });
}
