import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, signUpViaApi, uniqueUsername } from './support.ts';

async function orderLines(page: Page, lines: readonly string[]): Promise<void> {
  for (const [target, line] of lines.entries()) {
    const items = await page.getByRole('listitem').allTextContents();
    const current = items.findIndex((text) => text.includes(line));
    for (let index = current; index > target; index -= 1) {
      await page.getByRole('button', { name: `Move ${line} up` }).click();
    }
  }
}

async function check(page: Page, verdict: string): Promise<void> {
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText(verdict)).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
}

test('a mistake in a lesson can be reviewed in practice right away', async ({ page }) => {
  await signUpViaApi(page, uniqueUsername('practice'));

  await page.goto('/');
  await expect(page.getByText('As you finish lessons, questions you got wrong')).toBeVisible();

  await page.goto('/lesson/b-1');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'B', exact: true }).click();
  await check(page, 'Not quite');
  await page.getByRole('button', { name: 'True' }).click();
  await check(page, 'Correct!');
  await orderLines(page, ['int a = 1;', 'int b = a;', 'int c = b;']);
  await check(page, 'Correct!');
  await page.getByRole('button', { name: 'A', exact: true }).click();
  await check(page, 'Correct!');

  await expect(page.getByRole('heading', { name: 'Lesson complete!' })).toBeVisible();
  await page.getByRole('button', { name: 'Review your mistakes' }).click();

  await expect(page).toHaveURL(/\/practice\?lesson=b-1/);
  await expect(page.getByText('Lesson: b-1')).toBeVisible();
  await page.getByRole('button', { name: 'A', exact: true }).click();
  await expectAccessible(page);
  await check(page, 'Correct!');

  await expect(page.getByRole('heading', { name: 'Practice complete!' })).toBeVisible();
  await expect(page.getByText('+5 XP')).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page).toHaveURL(/\/learn/);

  await page.goto('/');
  await expect(page.getByText(/Nothing to review right now\. Next review:/)).toBeVisible();
  await expectAccessible(page);
});
