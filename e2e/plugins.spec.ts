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

/** 在表单里添加一个插件。菜单关闭后才能打开下一个 */
async function addPlugin(page: Page, button: string, plugin: string) {
  await page.getByRole('button', { name: button }).click();
  await page.getByRole('menuitem', { name: plugin }).click();
  await expect(page.getByRole('menuitem', { name: plugin })).toHaveCount(0);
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

test('改规则的路径和站点的名称后,插件设置还在', async ({ page }) => {
  const gateway = await mockGateway(page);
  await open(page, '/sites/1/plugins?rule=2');
  await ruleTable(page).getByRole('button', { name: 'Set: Request size' }).click();
  const drawer = page.getByRole('dialog', { name: 'Request size · /api/' });
  await drawer.getByLabel('Largest body').fill('8');
  await drawer.getByRole('button', { name: 'Save' }).click();
  await expect(ruleTable(page).getByText('At most 8 MB').first()).toBeVisible();

  await page.getByRole('tab', { name: 'Rules', exact: true }).click();
  await page.getByLabel('Rule 2 · Path').fill('/v2/');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Rules saved')).toBeVisible();
  expect(gateway.sites[0]?.rules.map(({ ruleId, path }) => ({ ruleId, path }))).toEqual([
    { ruleId: 1, path: '/' },
    { ruleId: 2, path: '/v2/' },
  ]);

  await page.getByRole('tab', { name: 'Settings' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Portals');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Portals' })).toBeVisible();

  await page.getByRole('tab', { name: 'Plugins' }).click();
  await expect(siteTable(page).getByText('198.51.100.0/24')).toBeVisible();
  await page.getByRole('button', { name: '/v2/ Proxy to upstream' }).click();
  await expect(ruleTable(page).getByText('At most 8 MB').first()).toBeVisible();
  await expect(ruleTable(page).getByText('Access key required').first()).toBeVisible();
  await expect(ruleTable(page).getByText('10 per second').first()).toBeVisible();
});

for (const text of [
  {
    language: '英文',
    prefix: '',
    name: 'Name',
    domains: 'Domains, one per line',
    upstream: 'Rule 1 · Upstream',
    addToSite: 'Add plugin: Whole site',
    addToRule: 'Add plugin: Rule 1',
    rateLimit: 'Rate limit',
    perSecond: 'Per second',
    accessKey: 'Access key',
    create: 'Create site',
    pluginsTab: 'Plugins',
    ruleSetting: 'Set on this rule',
    required: 'Access key required',
    limit: '20 per second',
  },
  {
    language: '中文',
    prefix: '/zh-CN',
    name: '名称',
    domains: '域名,一行一个',
    upstream: '规则 1 · 后端',
    addToSite: '添加插件:整个站点',
    addToRule: '添加插件:规则 1',
    rateLimit: '限流',
    perSecond: '每秒',
    accessKey: '访问密钥',
    create: '创建站点',
    pluginsTab: '插件',
    ruleSetting: '本规则的设置',
    required: '需要访问密钥',
    limit: '每秒 20 次',
  },
]) {
  test(`新建站点时一起设置插件,只发一次请求(${text.language})`, async ({ page }) => {
    const gateway = await mockGateway(page);
    await open(page, `${text.prefix}/sites/new`);
    await page.getByLabel(text.name, { exact: true }).fill('Private API');
    await page.getByLabel(text.domains).fill('private.example.com');
    await page.getByLabel(text.upstream).click();
    await page.getByTitle('order-api — backend:8080').click();
    await addPlugin(page, text.addToSite, text.rateLimit);
    await page.getByLabel(text.perSecond, { exact: true }).fill('20');
    await addPlugin(page, text.addToRule, text.accessKey);
    const requestCount = gateway.requests.length;
    await page.getByRole('button', { name: text.create }).click();
    await expect(page).toHaveURL(`${text.prefix}/sites/4`);

    const changes = gateway.requests
      .slice(requestCount)
      .filter(({ method }) => method !== 'GET')
      .map(({ method, url }) => `${method} ${new URL(url).pathname}`);
    expect(changes).toEqual(['POST /api/v1/sites']);

    // 只有一条规则,直接展开
    await page.getByRole('tab', { name: text.pluginsTab }).click();
    const table = ruleTable(page, text.ruleSetting);
    await expect(table.getByText(text.required).first()).toBeVisible();
    await expect(table.getByText(text.limit)).toBeVisible();
  });
}

test('管理员强制全局的限流:先看到影响,确认后站点里标明被覆盖;解除后恢复', async ({ page }) => {
  await mockGateway(page);
  await open(page, '/plugins');
  const limit = page.getByRole('row', { name: /Rate limit/ });
  await limit.getByRole('button', { name: 'Set: Rate limit' }).click();
  const drawer = page.getByRole('dialog', { name: 'Rate limit · global' });
  await drawer.getByLabel('Per second').fill('100');
  await drawer.getByLabel('Per minute').fill('3000');
  await drawer.getByRole('switch', { name: 'Enforce on every site and rule' }).click();
  await drawer.getByRole('button', { name: 'Preview impact' }).click();

  // 规则原来是每秒 10 次,强制后反而放宽了
  const preview = page.getByRole('dialog', { name: 'Save the global Rate limit?' });
  await expect(preview.getByText('Limits are relaxed on 1 rule')).toBeVisible();
  await expect(preview.getByText(/4 rules change. They belong to 3 sites./)).toBeVisible();
  await preview.getByRole('button', { name: 'Save' }).click();
  await expect(preview).toBeHidden();
  await expect(drawer).toBeHidden();
  await expect(limit).toContainText('100 per second');
  await expect(limit).toContainText('Enforced');

  await page.goto('/sites/1/plugins?rule=2');
  const rule = ruleTable(page).getByRole('row', { name: /Rate limit/ });
  await expect(rule).toContainText('Has no effect now');
  await expect(rule).toContainText('100 per second');
  await expect(rule).toContainText('Global');

  await page.goto('/plugins');
  await limit.getByRole('button', { name: 'Stop enforcing: Rate limit' }).click();
  await page
    .getByRole('dialog', { name: 'Stop enforcing Rate limit?' })
    .getByRole('button', { name: 'Stop enforcing' })
    .click();
  await expect(limit).not.toContainText('Enforced');
  await page.goto('/sites/1/plugins?rule=2');
  await expect(rule).not.toContainText('Has no effect now');
  await expect(rule).toContainText('This rule');
});

test('在整个站点上设置访问密钥后,概览和访问密钥页都显示需要密钥', async ({ page }) => {
  await mockGateway(page);
  await open(page, '/sites/3/keys');
  await expect(page.getByText(/No rule on this site requires a key yet/)).toBeVisible();

  await page.getByRole('tab', { name: 'Plugins' }).click();
  await siteTable(page).getByRole('button', { name: 'Set: Access key' }).click();
  const drawer = page.getByRole('dialog');
  await expect(drawer.getByText('This site has no access keys yet')).toBeVisible();
  await drawer.getByRole('button', { name: 'Save' }).click();
  await expect(drawer).toBeHidden();

  await page.getByRole('tab', { name: 'Access keys' }).click();
  await expect(page.getByText(/1 rule requires a key/)).toBeVisible();
  await page.getByRole('tab', { name: 'Overview' }).click();
  await expect(page.getByText(/requests to these rules get 401/)).toBeVisible();
  await expect(page.getByText('Allowed: 203.0.113.0/24')).toBeVisible();
});

test('有访问密钥的规则不能改为静态文件;删除规则前说明会一起删除插件', async ({ page }) => {
  const gateway = await mockGateway(page);
  // 窗口矮时,保存按钮和表单最上面的提示不在同一屏
  await page.setViewportSize({ width: 1280, height: 500 });
  await open(page, '/sites/1/rules');
  const type = page.getByRole('radiogroup', { name: 'Rule 2 · Type' });
  await type.getByText('Static files').click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('This rule’s type can’t be changed')).toBeInViewport();
  await type.getByText('Proxy to upstream').click();

  await page.getByRole('button', { name: 'Remove rule 2' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('/api/ · Access key, Rate limit');
  await dialog.getByRole('button', { name: 'Remove and save' }).click();
  await expect(page.getByText('Rules saved')).toBeVisible();
  expect(gateway.sites[0]?.rules).toHaveLength(1);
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
