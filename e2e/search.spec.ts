import { expect, test } from '@playwright/test';

import { mockGateway } from './support/mock-gateway';
import { expectSignedIn, signIn } from './support/sign-in';

test('全局搜索并跳转', async ({ page }) => {
  const gateway = await mockGateway(page);
  await page.goto('/login');
  await signIn(page, 'gwk_admin_e2e_key');
  await expectSignedIn(page);

  const requestCount = gateway.requests.length;
  await page.keyboard.press('ControlOrMeta+k');
  const input = page.getByRole('combobox', { name: /Search pages/ });
  await expect(input).toBeFocused();
  await input.fill('TENANT-0042');
  // 按域名找到的是它所属的站点,显示匹配到的域名
  const site = page.getByRole('menuitem', { name: /Customer portals/ });
  await expect(site).toHaveCount(1);
  await expect(site).toContainText('tenant-0042.portal.example.net');
  // 只请求搜索接口,不加载完整的列表
  const requested = gateway.requests.slice(requestCount).map(({ url }) => new URL(url).pathname);
  expect(requested).toContain('/api/v1/search');
  for (const list of ['/api/v1/sites', '/api/v1/upstreams', '/api/v1/users']) {
    expect(requested).not.toContain(list);
  }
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

  // 结果没有列全时,到列表里查看全部
  await page.keyboard.press('ControlOrMeta+k');
  await input.fill('worker');
  await page.getByRole('menuitem', { name: 'Show all matches in Upstreams' }).click();
  await expect(page).toHaveURL('/upstreams?q=worker');
  await expect(page.getByRole('textbox', { name: 'Search by name or target' })).toHaveValue(
    'worker',
  );
  await expect(page.getByText('9 of 11 upstreams')).toBeVisible();

  // 操作:直接打开创建 API Key 的对话框
  await page.keyboard.press('ControlOrMeta+k');
  await input.fill('api key');
  await page.getByRole('menuitem', { name: 'Create API key' }).click();
  await expect(page).toHaveURL('/api-keys');
  await expect(page.getByRole('dialog', { name: 'Create API key' })).toBeVisible();
});
