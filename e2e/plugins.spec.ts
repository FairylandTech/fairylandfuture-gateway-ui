import { expect, test, type Page } from '@playwright/test';

import { mockGateway } from './support/mock-gateway';
import { CHINESE, signIn } from './support/sign-in';

async function open(page: Page, path: string, apiKey = 'gwk_admin_e2e_key') {
  const isChinese = path.startsWith('/zh-CN');
  const target = isChinese ? path.replace('/zh-CN', '') : path;
  await page.goto(`${isChinese ? '/zh-CN' : ''}/login?redirect=${encodeURIComponent(target)}`);
  await signIn(page, apiKey, { text: isChinese ? CHINESE : undefined });
  await expect(page).toHaveURL(path);
}

function siteTable(page: Page, name = 'Set on this site') {
  return page.getByRole('table').filter({ has: page.getByRole('columnheader', { name }) });
}

function ruleTable(page: Page, name = 'Set on this rule') {
  return page.getByRole('table').filter({ has: page.getByRole('columnheader', { name }) });
}

test('在站点上设置限流,规则继承;在规则上禁用,再恢复继承', async ({ page }) => {
  await mockGateway(page);
  await open(page, '/sites/1/plugins');

  await siteTable(page).getByRole('button', { name: 'Set: Rate limit' }).click();
  const drawer = page.getByRole('dialog', { name: 'Rate limit · whole site' });
  await drawer.getByLabel('Per second').fill('50');
  await drawer.getByRole('button', { name: 'Save' }).click();
  await expect(drawer).toBeHidden();
  await expect(siteTable(page).getByText('50 per second')).toBeVisible();

  await page.getByRole('button', { name: '/ Static files' }).click();
  await expect(page).toHaveURL('/sites/1/plugins?rule=1');
  const limit = ruleTable(page).getByRole('row', { name: /Rate limit/ });
  await expect(limit).toContainText('Inherit');
  await expect(limit).toContainText('50 per second');
  await expect(limit).toContainText('Site');
  // 访问密钥不适用于静态文件规则
  await expect(ruleTable(page).getByRole('row', { name: /Access key/ })).toHaveCount(0);

  await limit.getByRole('button', { name: 'Disable: Rate limit' }).click();
  const dialog = page.getByRole('dialog', { name: 'Disable Rate limit on /?' });
  await expect(dialog.getByText(/isn’t kept/)).toHaveCount(0);
  await expect(dialog.getByText('Limits are relaxed on 1 rule')).toBeVisible();
  await dialog.getByRole('button', { name: 'Disable' }).click();
  await expect(limit).toContainText('Disabled');
  await expect(limit).toContainText('Off');
  await expect(limit).toContainText('This rule');

  await limit.getByRole('button', { name: 'Inherit again: Rate limit' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Inherit again' }).click();
  await expect(limit).toContainText('50 per second');
  await expect(limit).toContainText('Site');

  // 禁用已经填写的设置时,说明内容不会保留
  await siteTable(page).getByRole('button', { name: 'Disable: Rate limit' }).click();
  await expect(page.getByRole('dialog').getByText(/isn’t kept/)).toBeVisible();
});

test('改规则的路径后,规则的插件设置还在', async ({ page }) => {
  const gateway = await mockGateway(page);
  await open(page, '/sites/1/plugins?rule=2');
  await ruleTable(page).getByRole('button', { name: 'Set: Request size' }).click();
  const drawer = page.getByRole('dialog', { name: 'Request size · /api/' });
  await drawer.getByLabel('Largest body').fill('8');
  await drawer.getByRole('button', { name: 'Save' }).click();
  await expect(ruleTable(page).getByText('At most 8 MB').first()).toBeVisible();

  await page.getByRole('tab', { name: 'Rules & access control' }).click();
  await page.getByLabel('Rule 2 · Path').fill('/v2/');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Rules and access control saved')).toBeVisible();
  expect(gateway.sites[0]?.rules.map(({ ruleId, path }) => ({ ruleId, path }))).toEqual([
    { ruleId: 1, path: '/' },
    { ruleId: 2, path: '/v2/' },
  ]);

  await page.getByRole('tab', { name: 'Plugins' }).click();
  await page.getByRole('button', { name: '/v2/ Proxy to upstream' }).click();
  await expect(ruleTable(page).getByText('At most 8 MB').first()).toBeVisible();
});

test('普通用户可以设置自己站点的插件,看不到全局黑名单的地址', async ({ page }) => {
  const gateway = await mockGateway(page);
  gateway.plugins.save({ level: 'GLOBAL' }, 'ip-restriction', {
    mode: 'OVERRIDE',
    config: { deny: ['192.0.2.66', '192.0.2.67'] },
    enforced: true,
  });
  await open(page, '/zh-CN/sites/3/plugins', 'gwk_alice_e2e_key');
  // 只有一条规则,直接展开
  const lists = ruleTable(page, '本规则的设置').getByRole('row', { name: /IP 黑白名单/ });
  await expect(lists).toContainText('另有 2 条全局黑名单生效,地址只对管理员显示');
  await expect(lists).toContainText('黑名单:全局');
  await expect(page.getByText('192.0.2.66')).toHaveCount(0);
  await expect(siteTable(page, '本站点的设置')).toContainText('白名单:203.0.113.0/24');

  await siteTable(page, '本站点的设置')
    .getByRole('button', { name: '设置:跨域访问(CORS)' })
    .click();
  const drawer = page.getByRole('dialog', { name: '跨域访问(CORS) · 整个站点' });
  await drawer.getByLabel('允许的来源').fill('https://*.example.com');
  await drawer.getByRole('button', { name: '保存' }).click();
  await expect(drawer.getByText('请修正或删除格式不正确的行。')).toBeVisible();
  await drawer.getByLabel('允许的来源').fill('https://app.example.com');
  await drawer.getByRole('button', { name: '保存' }).click();
  await expect(drawer).toBeHidden();
  await expect(siteTable(page, '本站点的设置')).toContainText('来源:https://app.example.com');
  expect(gateway.requests.some(({ url }) => url.includes('/global/plugins'))).toBe(false);
});
