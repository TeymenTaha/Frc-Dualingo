import { expect, test } from '@playwright/test';
import { expectAccessible, newContextLikeProject, signUpViaApi, uniqueUsername } from './support.ts';

test('two users become friends and see each other on the leaderboard', async ({ page: ada, browser }) => {
  const graceContext = await newContextLikeProject(browser);
  const grace = await graceContext.newPage();
  const adaName = uniqueUsername('ada');
  const graceName = uniqueUsername('grace');
  await signUpViaApi(ada, adaName);
  await signUpViaApi(grace, graceName);

  await ada.goto('/friends');
  await ada.getByLabel('Username').fill(graceName);
  await ada.getByRole('button', { name: 'Add friend' }).click();
  const sent = ada.locator('section', { hasText: 'Sent requests' });
  await expect(sent.getByRole('button', { name: `Cancel request to @${graceName}` })).toBeVisible();
  await expectAccessible(ada);

  await grace.goto('/notifications');
  await expect(grace.getByText(`@${adaName} sent you a friend request.`)).toBeVisible();
  await expectAccessible(grace);

  await grace.goto('/friends');
  await grace.getByRole('button', { name: `Accept @${adaName}` }).click();
  await expect(grace.getByRole('button', { name: `Remove @${adaName} from friends` })).toBeVisible();

  await ada.goto('/leaderboard');
  await expect(ada.getByText(`@${graceName}`)).toBeVisible();
  await expectAccessible(ada);

  await ada.goto(`/u/${graceName}`);
  await expect(ada.getByRole('heading', { name: new RegExp(graceName) })).toBeVisible();
  await expectAccessible(ada);

  await ada.goto('/profile');
  await expectAccessible(ada);
  await ada.goto('/settings');
  await expectAccessible(ada);

  await graceContext.close();
});
