import { expect, test } from '@playwright/test';

import { mockGateway, NEW_API_KEY } from './support/mock-gateway';
import { signIn } from './support/sign-in';

test('创建 API Key:完整的密钥只显示一次,关闭后只能看到开头几位', async ({ page }) => {
  await mockGateway(page);
  await page.goto('/login?redirect=%2Fapi-keys');
  await signIn(page, 'gwk_admin_e2e_key');
  await expect(page.getByRole('heading', { level: 1, name: 'My API keys' })).toBeVisible();
  await expect(page.getByRole('row', { name: /laptop.*This session/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /ci-deploy.*Expires in 5 days/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /old-script.*Expired/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /backup-cron.*Never used/ })).toBeVisible();

  await page.getByRole('button', { name: 'Create API key' }).click();
  const form = page.getByRole('dialog', { name: 'Create API key' });
  await form.getByLabel('Name').fill('deploy-bot');
  await form.getByRole('button', { name: 'Create' }).click();

  const once = page.getByRole('dialog', { name: 'API key “deploy-bot” created' });
  await expect(once.getByLabel('API key')).toHaveValue(NEW_API_KEY);
  await expect(once).toContainText(`Authorization: Bearer ${NEW_API_KEY}`);
  // 不能按 Esc 关闭
  await page.keyboard.press('Escape');
  await expect(once).toBeVisible();
  await once.getByRole('button', { name: 'I’ve saved it' }).click();
  await expect(once).toBeHidden();

  await expect(page.getByRole('row', { name: /deploy-bot.*gwk_e2eCre…/ })).toBeVisible();
  await expect(page.getByText(NEW_API_KEY)).toHaveCount(0);
  expect(await page.content()).not.toContain(NEW_API_KEY);
});
