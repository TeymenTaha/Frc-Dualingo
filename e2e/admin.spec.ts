import { expect, test } from '@playwright/test';
import { expectAccessible, grantAdminViaCli, newContextLikeProject, signUpViaApi, uniqueUsername } from './support.ts';

test('a non-admin does not see the admin area', async ({ page }) => {
  await signUpViaApi(page, uniqueUsername('plain'));
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Admin' })).toHaveCount(0);
  expect((await page.request.get('/api/admin/overview')).status()).toBe(403);
});

test('an admin reviews content, suspends a user and manages teams', async ({ page, browser }) => {
  const adminName = uniqueUsername('admin');
  const memberName = uniqueUsername('member');
  // Own team number and region code, so parallel projects never touch the same records.
  const teamNumber = 10000 + Math.floor(Math.random() * 80000);
  const regionCode = `E2E-${teamNumber}`;

  const memberContext = await newContextLikeProject(browser);
  const member = await memberContext.newPage();
  await signUpViaApi(member, memberName);
  await signUpViaApi(page, adminName);
  expect((await page.request.put('/api/me/team', { data: { teamNumber } })).ok()).toBe(true);
  grantAdminViaCli(adminName);

  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Last 14 days' })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('link', { name: 'Content', exact: true }).click();
  await page.getByRole('link', { name: 'b-1', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'b-1', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sources' })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await page.getByLabel('Search users').fill(memberName);
  await page.getByRole('link', { name: new RegExp(memberName) }).click();
  await page.getByRole('button', { name: 'Suspend account' }).click();
  await page.getByRole('button', { name: 'Confirm: Suspend account' }).click();
  await expect(page.getByText('Suspended').first()).toBeVisible();
  await expectAccessible(page);
  // The suspended member's session ends at once.
  expect((await member.request.get('/api/me')).status()).toBe(401);

  await page.getByRole('link', { name: 'Teams', exact: true }).click();
  await page.getByRole('button', { name: 'Add region' }).click();
  await page.getByLabel('Code').fill(regionCode.toLowerCase());
  await page.getByLabel('Name', { exact: true }).fill('E2E region');
  await page.getByRole('button', { name: 'Add region' }).click();
  await expect(page.getByText(`${regionCode} · E2E region`)).toBeVisible();

  await page.getByLabel('Search teams').fill(String(teamNumber));
  await page.getByRole('button', { name: `Edit team ${teamNumber}` }).click();
  await page.getByLabel('Team name').fill('Playwright Pilots');
  await page.getByLabel('Region', { exact: true }).selectOption({ label: `${regionCode} · E2E region` });
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText(`Team ${teamNumber} · Playwright Pilots`)).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('link', { name: 'Audit log', exact: true }).click();
  await expect(page.getByText(regionCode).first()).toBeVisible();
  await expectAccessible(page);

  await memberContext.close();
});
