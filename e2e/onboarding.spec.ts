import { expect, test } from '@playwright/test';
import { expectAccessible, PASSWORD, uniqueUsername } from './support.ts';

test('a new user registers, sets up learning and reaches the dashboard', async ({ page }) => {
  const username = uniqueUsername('reg');

  await page.goto('/login');
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Create an account' }).click();

  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await expectAccessible(page);
  await page.getByLabel('Email').fill(`${username}@example.test`);
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page.getByRole('heading', { name: 'What do you want to learn?' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('checkbox', { name: /Software/ }).check({ force: true });
  await page.getByRole('checkbox', { name: /Electronics/ }).check({ force: true });
  await page.getByRole('button', { name: 'Next' }).click();

  await expect(page.getByRole('heading', { name: 'Where do you want to start?' })).toBeVisible();
  await page.getByRole('radio', { name: /Software/ }).check({ force: true });
  await page.getByRole('button', { name: 'Next' }).click();

  await expect(page.getByRole('heading', { name: 'Which FRC team are you on?' })).toBeVisible();
  await page.getByLabel('FRC team number').fill('6232');
  await page.getByRole('button', { name: 'Next' }).click();

  await expect(page.getByRole('heading', { name: 'Pick a daily goal' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Start learning' }).click();

  await expect(page.getByRole('heading', { name: /^Good (morning|afternoon|evening), /, level: 1 })).toBeVisible();
  await expect(page.getByText('FIRST Robotics Competition / Team 6232')).toBeVisible();
  await expectAccessible(page);

  await page.goto('/learn');
  await expect(page.getByRole('button', { name: /^b-1/ })).toBeVisible();
  await expectAccessible(page);
});

test('signing in with a wrong password shows an error', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('nobody@example.test');
  await page.getByLabel('Password').fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
});
