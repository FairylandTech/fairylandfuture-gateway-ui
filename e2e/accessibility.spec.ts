import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { mockGateway } from './support/mock-gateway';
import { CHINESE, expectSignedIn, signIn } from './support/sign-in';

/** 用 axe 检查 WCAG 2.1 AA(含对比度、名称、结构)。列出违反的规则和元素,方便定位 */
async function expectAccessible(page: Page, label: string) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const violations = result.violations.map(
    (violation) =>
      `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`,
  );
  expect(violations, label).toEqual([]);
}

async function openPage(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('h1').first()).toBeVisible();
  // 等列表和卡片里的数据画出来
  await page.waitForLoadState('networkidle');
}

/** 全部页面分成几组,每组一个测试,可以并行,出问题时容易定位 */
const PAGE_GROUPS: { name: string; paths: string[]; hasSearch?: boolean }[] = [
  { name: '总览和站点列表', paths: ['/', '/sites', '/sites/new', '/sites/1'], hasSearch: true },
  {
    name: '站点详情',
    paths: [
      '/sites/1/domains',
      '/sites/1/rules',
      '/sites/1/plugins?rule=2',
      '/sites/1/releases',
      '/sites/1/keys',
    ],
  },
  {
    name: '后端、API Key、用户',
    paths: ['/sites/1/settings', '/upstreams', '/api-keys', '/users'],
  },
  { name: '管理员的页面', paths: ['/users/2', '/audit-logs', '/system', '/plugins', '/nowhere'] },
];

for (const colorScheme of ['light', 'dark'] as const) {
  for (const group of PAGE_GROUPS) {
    test(`${group.name}符合 WCAG 2.1 AA(${colorScheme === 'light' ? '亮色' : '暗色'})`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await mockGateway(page);
      await page.goto('/login');
      await expectAccessible(page, '/login');
      await signIn(page, 'gwk_admin_e2e_key');
      await expectSignedIn(page);
      for (const path of group.paths) {
        await openPage(page, path);
        await expectAccessible(page, path);
      }
      if (group.hasSearch === true) {
        await page.keyboard.press('ControlOrMeta+k');
        await page.getByRole('combobox').fill('order');
        await expect(page.getByRole('menuitem', { name: 'order-api' })).toBeVisible();
        await expectAccessible(page, '全局搜索');
      }
    });
  }
}

test('对话框、中文和窄屏符合 WCAG 2.1 AA', async ({ page }) => {
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockGateway(page);
  await page.goto('/zh-CN/login');
  await expectAccessible(page, '/zh-CN/login');
  await signIn(page, 'gwk_admin_e2e_key', { text: CHINESE });
  await expectSignedIn(page, '主导航');
  for (const path of ['/zh-CN/', '/zh-CN/sites/1/domains', '/zh-CN/sites/new', '/zh-CN/users/2']) {
    await openPage(page, path);
    await expectAccessible(page, path);
  }

  const dialogs: [string, string | RegExp][] = [
    ['/sites/1/domains', 'Add domains'],
    ['/sites/1/keys', /Create access key/],
    ['/sites/1/settings', /Delete site/],
    ['/upstreams', 'Register upstream'],
    ['/api-keys', 'Create API key'],
    ['/users', 'New user'],
  ];
  for (const [path, button] of dialogs) {
    await openPage(page, path);
    await page.getByRole('button', { name: button }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectAccessible(page, `${path} 的对话框`);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  }

  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/', '/sites', '/sites/1/domains', '/audit-logs']) {
    await openPage(page, path);
    await expectAccessible(page, `390 宽 ${path}`);
  }
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await expectAccessible(page, '390 宽的导航抽屉');
});

test('新建站点时添加的插件符合 WCAG 2.1 AA', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockGateway(page);
  await page.goto('/login?redirect=%2Fsites%2Fnew');
  await signIn(page, 'gwk_admin_e2e_key');
  for (const [target, plugin] of [
    ['Whole site', 'IP lists'],
    ['Whole site', 'Request size'],
    ['Rule 1', 'Access key'],
    ['Rule 1', 'Cross-origin access (CORS)'],
  ] as const) {
    await page.getByRole('button', { name: `Add plugin: ${target}` }).click();
    await page.getByRole('menuitem', { name: plugin }).click();
    await expect(page.getByRole('group', { name: `${target} · ${plugin}` })).toBeVisible();
  }
  await expectAccessible(page, '亮色');
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await expectAccessible(page, '暗色');
});

test('全局插件的抽屉和预览符合 WCAG 2.1 AA', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockGateway(page);
  await page.goto('/login?redirect=%2Fplugins');
  await signIn(page, 'gwk_admin_e2e_key');
  await page.getByRole('button', { name: 'Set: Rate limit' }).click();
  const drawer = page.getByRole('dialog', { name: 'Rate limit · global' });
  await drawer.getByLabel('Per second').fill('100');
  await expectAccessible(page, '抽屉');
  await drawer.getByRole('button', { name: 'Preview impact' }).click();
  await expect(page.getByText(/They belong to/)).toBeVisible();
  await expectAccessible(page, '预览');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(drawer).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, '窄屏');
});

test('插件的抽屉和预览、中文和窄屏符合 WCAG 2.1 AA', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockGateway(page);
  await page.goto('/zh-CN/login?redirect=%2Fsites%2F1%2Fplugins%3Frule%3D2');
  await signIn(page, 'gwk_admin_e2e_key', { text: CHINESE });
  await page.getByRole('button', { name: '设置:IP 黑白名单' }).click();
  const drawer = page.getByRole('dialog');
  await drawer.getByText('指定名单').click();
  await drawer.getByRole('button', { name: '保存' }).click();
  await expect(drawer.getByText('请至少填写一个 IP。', { exact: false })).toBeVisible();
  await expectAccessible(page, 'IP 名单的抽屉');
  await drawer.getByRole('button', { name: '取消' }).click();
  await expect(drawer).toBeHidden();

  await page.getByRole('button', { name: '禁用:访问密钥' }).last().click();
  await expect(page.getByText('1 条规则的限制会放宽')).toBeVisible();
  await expectAccessible(page, '预览');
  await page.getByRole('dialog').getByRole('button', { name: '取消' }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  await expectAccessible(page, '窄屏的插件标签页');
});

test('键盘:可以跳过导航;对话框关闭后焦点回到打开它的按钮', async ({ page }) => {
  await mockGateway(page);
  await page.goto('/login');
  await signIn(page, 'gwk_admin_e2e_key');
  await expectSignedIn(page);
  await openPage(page, '/api-keys');

  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();

  const createButton = page.getByRole('button', { name: 'Create API key' });
  await createButton.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Create API key' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(createButton).toBeFocused();
});
