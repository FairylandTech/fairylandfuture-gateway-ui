import { expect, test } from '@playwright/test';

import { mockGateway } from './support/mock-gateway';
import { expectSignedIn, signIn } from './support/sign-in';

test('管理员和普通用户看到的导航不同,普通用户不能进入管理员页面', async ({ page }) => {
  const gateway = await mockGateway(page);
  await page.goto('/login');
  await signIn(page, 'gwk_admin_e2e_key');
  await expectSignedIn(page);
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(navigation.getByRole('link', { name: 'Audit Logs' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'System status: Healthy' })).toBeVisible();

  await page.getByRole('button', { name: 'Account: admin' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await signIn(page, 'gwk_alice_e2e_key');
  await expectSignedIn(page);
  await expect(navigation.getByRole('link', { name: 'Sites' })).toBeVisible();
  await expect(navigation.getByRole('link', { name: 'Audit Logs' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /System status/ })).toHaveCount(0);

  const requestCount = gateway.requests.length;
  await page.goto('/audit-logs');
  await expect(
    page.getByRole('heading', { name: 'You don’t have access to this page' }),
  ).toBeVisible();
  // 只有打开页面时验证密钥的那一次请求
  expect(
    gateway.requests.slice(requestCount).map((request) => new URL(request.url).pathname),
  ).toEqual(['/api/v1/me']);
});

test('切换语言后停留在同一个页面,地址的前缀改变', async ({ page }) => {
  await mockGateway(page);
  await page.goto('/login?redirect=%2Fupstreams%3Fq%3Dorder');
  await signIn(page, 'gwk_admin_e2e_key');
  await expect(page).toHaveURL('/upstreams?q=order');

  await page.getByRole('button', { name: 'Language: English' }).click();
  await page.getByRole('menuitem', { name: '简体中文' }).click();

  await expect(page).toHaveURL('/zh-CN/upstreams?q=order');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(page).toHaveTitle('后端 · FairylandFuture Gateway');
  await expectSignedIn(page, '主导航');
});

test('切换主题后刷新仍然保留,加载时不闪烁', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/login');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.getByText('Dark', { exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  // 第一次绘制之前就是暗色:在页面脚本执行前检查
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      (window as unknown as { themeBeforeApp: string | undefined }).themeBeforeApp =
        document.documentElement.dataset.theme;
    });
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(
    await page.evaluate(() => (window as unknown as { themeBeforeApp?: string }).themeBeforeApp),
  ).toBe('dark');
});

test('页面没有违反内容安全策略', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && /Content Security Policy/i.test(message.text())) {
      violations.push(message.text());
    }
  });
  await mockGateway(page);
  await page.goto('/login');
  await signIn(page, 'gwk_admin_e2e_key');
  await expectSignedIn(page);
  expect(violations).toEqual([]);
});

test('系统设置了减少动态效果时,菜单和下拉框显示在屏幕里', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockGateway(page);
  await page.goto('/login?redirect=%2Fsites%2Fnew');
  await signIn(page, 'gwk_admin_e2e_key');
  await page.getByLabel('Rule 1 · Upstream').click();
  await expect(page.getByTitle('order-api — backend:8080')).toBeInViewport();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Add plugin: Rule 1' }).click();
  await expect(page.getByRole('menuitem', { name: 'Access key' })).toBeInViewport();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'admin' }).click();
  await expect(page.getByRole('menuitem', { name: 'Sign out' })).toBeInViewport();
});
