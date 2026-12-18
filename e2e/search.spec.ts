import { expect, test } from '@playwright/test';

import { mockGateway } from './support/mock-gateway';
import { expectSignedIn, signIn } from './support/sign-in';

test('全局搜索并跳转', async ({ page }) => {
  await mockGateway(page);
  await page.goto('/login');
  await signIn(page, 'gwk_admin_e2e_key');
  await expectSignedIn(page);

  await page.keyboard.press('ControlOrMeta+k');
  const input = page.getByRole('combobox', { name: /Search pages/ });
  await expect(input).toBeFocused();
  await input.fill('TENANT-0042');
  // 按域名找到的是它所属的站点,显示匹配到的域名
  const site = page.getByRole('menuitem', { name: /Customer portals/ });
  await expect(site).toHaveCount(1);
  await expect(site).toContainText('tenant-0042.portal.example.net');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL('/sites/1/domains?q=tenant-0042.portal.example.net');
  await expect(page.getByRole('textbox', { name: 'Search domains' })).toHaveValue(
    'tenant-0042.portal.example.net',
  );

  // 没有输入时显示最近访问和常用操作
  await page.getByRole('button', { name: /^Search/ }).click();
  await expect(input).toBeFocused();
  await expect(page.getByRole('menuitem', { name: /Customer portals/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(input).toBeHidden();

  // 操作:直接打开创建 API Key 的对话框
  await page.keyboard.press('ControlOrMeta+k');
  await input.fill('api key');
  await page.getByRole('menuitem', { name: 'Create API key' }).click();
  await expect(page).toHaveURL('/api-keys');
  await expect(page.getByRole('dialog', { name: 'Create API key' })).toBeVisible();
});
