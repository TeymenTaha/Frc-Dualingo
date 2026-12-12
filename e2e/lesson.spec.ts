import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, signUpViaApi, uniqueUsername } from './support.ts';

/** Puts the code-ordering lines in the given order with the accessible move-up buttons. */
async function orderLines(page: Page, lines: readonly string[]): Promise<void> {
  for (const [target, line] of lines.entries()) {
    const items = await page.getByRole('listitem').allTextContents();
    const current = items.findIndex((text) => text.includes(line));
    for (let index = current; index > target; index -= 1) {
      await page.getByRole('button', { name: `Move ${line} up` }).click();
    }
  }
}

async function checkAndContinue(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('Correct!')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
}

test('a learner opens a knowledge card, completes a lesson and finds the concept again', async ({ page }) => {
  await signUpViaApi(page, uniqueUsername('learner'));

  await page.goto('/lesson/b-1');
  await page.getByRole('button', { name: 'variables' }).click();
  const card = page.getByRole('dialog');
  await expect(card.getByRole('heading', { name: 'variable' })).toBeVisible();
  await expectAccessible(page);
  await card.getByRole('button', { name: 'I learned this' }).click();
  await expect(card.getByText('You marked this concept as learned.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();

  await page.getByRole('button', { name: 'Continue' }).click();

  await page.getByRole('button', { name: 'A', exact: true }).click();
  await expectAccessible(page);
  await checkAndContinue(page);

  await page.getByRole('button', { name: 'True' }).click();
  await checkAndContinue(page);

  await orderLines(page, ['int a = 1;', 'int b = a;', 'int c = b;']);
  await expectAccessible(page);
  await checkAndContinue(page);

  await expect(page.getByRole('heading', { name: 'Lesson complete!' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Back to the path' }).click();
  await expect(page).toHaveURL(/\/learn/);

  await page.goto('/concepts');
  await expect(page.getByRole('button', { name: /^variable variable summary/ })).toBeVisible();
  await expectAccessible(page);

  await page.goto('/');
  await expect(page.getByText(/XP/).first()).toBeVisible();
  await expectAccessible(page);
});
