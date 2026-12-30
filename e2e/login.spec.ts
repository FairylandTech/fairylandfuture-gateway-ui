import { expect, test } from '@playwright/test';

import { mockGateway } from './support/mock-gateway';
import { CHINESE, expectSignedIn, signIn } from './support/sign-in';

test.describe('登录', () => {
  test('正确的密钥登录后进入总览,密钥只出现在 Authorization 请求头里', async ({ page }) => {
    const gateway = await mockGateway(page);
    await page.goto('/');

    await expect(page).toHaveURL('/login');
    await expect(page).toHaveTitle('Sign in · FairylandFuture Gateway');
    await signIn(page, 'gwk_admin_e2e_key');

    await expect(page).toHaveURL('/');
    await expectSignedIn(page);
    await expect(page).toHaveTitle('Overview · FairylandFuture Gateway');
    for (const request of gateway.requests) {
      expect(request.url).not.toContain('gwk_admin_e2e_key');
    }
    expect(gateway.requests[0]?.authorization).toBe('Bearer gwk_admin_e2e_key');
  });

  test('错误的密钥:说明原因,停留在登录页', async ({ page }) => {
    await mockGateway(page);
    await page.goto('/login');

    await signIn(page, 'gwk_wrong_key');

    await expect(page.getByRole('alert')).toContainText('That key didn’t work');
    await expect(page).toHaveURL('/login');
  });

  test('中文登录', async ({ page }) => {
    await mockGateway(page);
    await page.goto('/zh-CN/sites');

    await expect(page).toHaveURL('/zh-CN/login?redirect=%2Fsites');
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(page).toHaveTitle('登录 · FairylandFuture Gateway');
    await signIn(page, 'gwk_wrong_key', { text: CHINESE });
    await expect(page.getByRole('alert')).toContainText('这个密钥无法登录');

    await signIn(page, 'gwk_admin_e2e_key', { text: CHINESE });
    await expect(page).toHaveURL('/zh-CN/sites');
    await expectSignedIn(page, '主导航');
  });
});

test.describe('记住我', () => {
  test('不勾选时只在当前标签页有效,重新打开后要再登录', async ({ context, page }) => {
    await mockGateway(page);
    await page.goto('/login');
    await signIn(page, 'gwk_admin_e2e_key');
    await expectSignedIn(page);

    await page.reload();
    await expectSignedIn(page);

    const reopened = await context.newPage();
    await mockGateway(reopened);
    await page.close();
    await reopened.goto('/');
    await expect(reopened).toHaveURL('/login');
  });

  test('勾选后重新打开页面仍然登录;退出时其他标签页一起退出', async ({ context, page }) => {
    await mockGateway(page);
    await page.goto('/login');
    await signIn(page, 'gwk_alice_e2e_key', { isRemembered: true });
    await expectSignedIn(page);

    const reopened = await context.newPage();
    await mockGateway(reopened);
    await reopened.goto('/api-keys');
    await expectSignedIn(reopened);

    await reopened.getByRole('button', { name: 'Account: alice' }).click();
    await reopened.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(reopened).toHaveURL('/login');
    await expect(page).toHaveURL(/\/login/);
  });
});

test('请求返回 401 后回到登录页,登录后回到原来的页面', async ({ page }) => {
  const gateway = await mockGateway(page);
  await page.goto('/login');
  await signIn(page, 'gwk_admin_e2e_key');
  await expectSignedIn(page);
  // 等总览的请求都完成:否则旧页面上还没返回的请求会先拿到 401,在换页之前就结束会话
  await page.waitForLoadState('networkidle');

  gateway.isKeyRevoked = true;
  await page.goto('/upstreams?q=order');

  await expect(page).toHaveURL(/\/login\?redirect=/);
  await expect(page.getByText('Your session has ended.')).toBeVisible();

  gateway.isKeyRevoked = false;
  await signIn(page, 'gwk_admin_e2e_key');
  await expect(page).toHaveURL('/upstreams?q=order');
});
