import { expect, test, type Page } from '@playwright/test';

import { mockGateway } from './support/mock-gateway';
import { CHINESE, expectSignedIn, signIn } from './support/sign-in';

async function signInAsAdmin(page: Page, path = '/login') {
  await page.goto(path);
  await signIn(page, 'gwk_admin_e2e_key', {
    text: path.startsWith('/zh-CN') ? CHINESE : undefined,
  });
}

async function chooseUpstream(page: Page, label: string, upstream: string) {
  await page.getByLabel(label).click();
  await page.getByTitle(upstream).click();
}

test.describe('站点', () => {
  test('新建站点:先就地发现格式错误,再处理网关返回的域名冲突', async ({ page }) => {
    await mockGateway(page);
    await signInAsAdmin(page);
    await expectSignedIn(page);
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'Sites' })
      .click();
    await page.getByRole('link', { name: 'New site' }).first().click();
    await expect(page).toHaveURL('/sites/new');

    await page.getByLabel('Name', { exact: true }).fill('Order API v2');
    const domains = page.getByLabel('Domains, one per line');
    await domains.fill('v2.example.com\nv2.example.com\nnot a domain');
    await expect(page.getByText('1 duplicate line, ignored on submit')).toBeVisible();
    await expect(page.getByText('1 invalid line: not a domain')).toBeVisible();

    await page.getByRole('button', { name: 'Create site' }).click();
    await expect(page.getByText('A few things need fixing')).toBeVisible();

    await domains.fill('v2.example.com\nwww.example.com');
    await chooseUpstream(page, 'Rule 1 · Upstream', 'order-api — backend:8080');
    await page.getByRole('button', { name: 'Create site' }).click();
    await expect(page.getByText('The gateway rejected this site')).toBeVisible();
    await expect(
      page.getByText(
        /Already used by another site, or reserved for the management API: www\.example\.com/,
      ),
    ).toBeVisible();

    await domains.fill('v2.example.com');
    await page.getByRole('button', { name: 'Create site' }).click();
    await expect(page).toHaveURL('/sites/4');
    await expect(page.getByRole('heading', { level: 1, name: 'Order API v2' })).toBeVisible();
  });

  test('中文新建站点', async ({ page }) => {
    await mockGateway(page);
    await signInAsAdmin(page, '/zh-CN/login?redirect=%2Fsites%2Fnew');
    await expect(page).toHaveURL('/zh-CN/sites/new');

    await page.getByLabel('名称', { exact: true }).fill('文档站');
    await page.getByLabel('域名,一行一个').fill('docs.example.com');
    await page.getByText('静态文件', { exact: true }).first().click();
    await page.getByRole('button', { name: '创建站点' }).click();

    await expect(page).toHaveURL('/zh-CN/sites/4');
    await expect(page.getByRole('heading', { level: 1, name: '文档站' })).toBeVisible();
    await expect(page.getByRole('tab', { name: '概览' })).toHaveAttribute('aria-selected', 'true');
  });

  test('增加域名:结果里有成功也有失败', async ({ page }) => {
    await mockGateway(page);
    await signInAsAdmin(page, '/login?redirect=%2Fsites%2F1%2Fdomains');
    await expect(page.getByRole('heading', { level: 1, name: 'Customer portals' })).toBeVisible();

    await page.getByRole('button', { name: 'Add domains' }).click();
    await page
      .getByLabel('Domains, one per line')
      .fill('new-one.example.com\nacme.portal.example.net\ntaken.example.com\nbad_name');
    await page.getByRole('button', { name: 'Add', exact: true }).click();

    const dialog = page.getByRole('dialog', { name: 'Results' });
    await expect(dialog.getByText('1 of 4 domains were added.', { exact: false })).toBeVisible();
    await expect(dialog.getByRole('row', { name: /new-one\.example\.com.*Added/ })).toBeVisible();
    await expect(
      dialog.getByRole('row', { name: /acme\.portal\.example\.net.*Already in this site/ }),
    ).toBeVisible();
    await expect(
      dialog.getByRole('row', { name: /taken\.example\.com.*Used by another site/ }),
    ).toBeVisible();
    await expect(dialog.getByRole('row', { name: /bad_name.*Invalid format/ })).toBeVisible();
    await dialog.getByRole('button', { name: 'Done' }).click();

    await page.getByLabel('Search domains').fill('new-one');
    // 域名表格用虚拟滚动,行没有 row 角色,用每行的复选框定位
    await expect(page.getByRole('checkbox', { name: 'new-one.example.com' })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'acme.portal.example.net' })).toHaveCount(0);
    await expect(page).toHaveURL(/q=new-one/);
  });

  test('上传 zip 发布新版本,再切换回旧版本', async ({ page }) => {
    await mockGateway(page);
    await signInAsAdmin(page, '/login?redirect=%2Fsites%2F1%2Freleases');
    await expect(page.getByRole('heading', { level: 1, name: 'Customer portals' })).toBeVisible();

    await page.locator('input[type="file"]').setInputFiles({
      name: 'portal-dist.zip',
      mimeType: 'application/zip',
      buffer: Buffer.from('PK fake zip content for the e2e test'),
    });
    await expect(page.getByText('Release #8 is live')).toBeVisible();
    await expect(page.getByRole('row', { name: /#8.*In use/ })).toBeVisible();

    await page.getByRole('button', { name: 'Switch to this release (#7)' }).click();
    await page.getByRole('button', { name: 'Switch release' }).click();
    await expect(page.getByText('Release #7 is now in use')).toBeVisible();
    await expect(page.getByRole('row', { name: /#7.*In use/ })).toBeVisible();
  });
});
