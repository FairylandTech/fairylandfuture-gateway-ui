import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, type JsonBodyType } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { apiFailure, apiSuccess } from '@/test/api-mocks';
import { server } from '@/test/msw-server';
import { PLUGIN_CATALOG } from '@/test/plugin-catalog';
import { renderWithProviders } from '@/test/render-with-providers';

import { GlobalPlugins } from './global-plugins';

const LIMIT = {
  name: 'rate-limiting',
  scope: 'GLOBAL',
  mode: 'OVERRIDE',
  enforced: false,
  config: { second: 100 },
  updatedAt: '2026-12-18T06:32:00Z',
};

let settings: JsonBodyType[] = [];
let requests: { method: string; path: string; body: unknown }[] = [];
let preview: Record<string, JsonBodyType> = {};
let shouldFailSave = false;

beforeEach(() => {
  settings = [];
  requests = [];
  preview = { affectedSiteCount: 0, affectedRuleCount: 0, changes: [] };
  shouldFailSave = false;
  const record = async (request: Request) => {
    requests.push({
      method: request.method,
      path: new URL(request.url).pathname.replace('/api/v1/global/plugins/', ''),
      body: request.method === 'DELETE' ? undefined : await request.json(),
    });
  };
  server.use(
    http.get('*/api/v1/plugins', () => apiSuccess(PLUGIN_CATALOG)),
    http.get('*/api/v1/global/plugins', () => apiSuccess(settings)),
    http.post('*/api/v1/global/plugins/:name/preview', async ({ request }) => {
      await record(request);
      return apiSuccess(preview);
    }),
    http.put('*/api/v1/global/plugins/:name', async ({ request }) => {
      await record(request);
      return shouldFailSave ? apiFailure(503, 'KONG_UNAVAILABLE') : apiSuccess(LIMIT);
    }),
    http.delete('*/api/v1/global/plugins/:name', async ({ request }) => {
      await record(request);
      return new Response(null, { status: 204 });
    }),
  );
});

async function findRow(plugin: string) {
  const cell = await screen.findByText(plugin);
  return within(cell.closest('tr')!);
}

/** 抽屉和预览可能同时打开,按标题找。标题可能渲染两份 */
async function findDialog(title: string) {
  const [heading] = await screen.findAllByText(title);
  return within(heading!.closest<HTMLElement>('[role="dialog"]')!);
}

describe('GlobalPlugins', () => {
  it('填写后先预览,放宽的规则没有列在明细里也要警告;确认后提交预览过的内容', async () => {
    preview = {
      affectedSiteCount: 9,
      affectedRuleCount: 40,
      relaxedRuleCount: 3,
      reviewRuleCount: 0,
      truncated: true,
      changes: [
        {
          siteId: 1,
          siteName: 'Customer portals',
          ruleId: 12,
          path: '/api/',
          plugins: [
            {
              name: 'rate-limiting',
              impact: 'TIGHTENED',
              before: { name: 'rate-limiting', mode: 'INHERIT', enabled: false, source: 'NONE' },
              after: {
                name: 'rate-limiting',
                mode: 'INHERIT',
                enabled: true,
                source: 'GLOBAL',
                config: { second: 100 },
              },
            },
          ],
        },
      ],
    };
    const user = userEvent.setup();
    renderWithProviders(<GlobalPlugins />);
    const row = await findRow('Rate limit');
    expect(row.getByText(/Not set/)).toBeInTheDocument();
    expect(row.queryByRole('button', { name: /Disable/ })).not.toBeInTheDocument();
    await user.click(row.getByRole('button', { name: 'Set: Rate limit' }));

    const drawer = await findDialog('Rate limit · global');
    expect(drawer.getByText(/makes it fail with 429/)).toBeInTheDocument();
    expect(drawer.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
    await user.type(drawer.getByRole('spinbutton', { name: 'Per second' }), '100');
    await user.click(drawer.getByRole('button', { name: 'Preview impact' }));

    let modal = await findDialog('Save the global Rate limit?');
    expect(await modal.findByText('Limits are relaxed on 3 rules')).toBeInTheDocument();
    expect(modal.getByText(/40 rules change. They belong to 9 sites./)).toBeInTheDocument();
    expect(modal.getByText('Customer portals')).toBeInTheDocument();
    expect(requests.map(({ method }) => method)).toEqual(['POST']);

    // 回去修改后,之前的预览作废,要重新预览
    await user.click(modal.getByRole('button', { name: 'Back to editing' }));
    await user.click(drawer.getByRole('switch', { name: 'Enforce on every site and rule' }));
    await user.click(drawer.getByRole('button', { name: 'Preview impact' }));
    modal = await findDialog('Save the global Rate limit?');
    expect(modal.getByText(/even when they are stricter/)).toBeInTheDocument();
    await modal.findByText('Limits are relaxed on 3 rules');
    await user.click(modal.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(requests).toHaveLength(3));
    const body = { mode: 'OVERRIDE', config: { second: 100 }, enforced: true };
    expect(requests[1]).toEqual({ method: 'POST', path: 'rate-limiting/preview', body });
    expect(requests[2]).toEqual({ method: 'PUT', path: 'rate-limiting', body });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('只改强制时带上现在的配置;保存失败时留在预览里,可以再试', async () => {
    settings = [LIMIT];
    shouldFailSave = true;
    const user = userEvent.setup();
    renderWithProviders(<GlobalPlugins />);
    const row = await findRow('Rate limit');
    expect(row.getByText('100 per second')).toBeInTheDocument();
    await user.click(row.getByRole('button', { name: 'Enforce: Rate limit' }));
    const modal = await findDialog('Enforce the global Rate limit?');
    await modal.findByText('Nothing changes for visitors.');
    await user.click(modal.getByRole('button', { name: 'Enforce' }));
    expect(await modal.findByText('Couldn’t apply the change')).toBeInTheDocument();

    shouldFailSave = false;
    await user.click(modal.getByRole('button', { name: 'Enforce' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requests.map(({ body }) => body)).toEqual(
      Array.from({ length: 3 }, () => ({
        mode: 'OVERRIDE',
        config: { second: 100 },
        enforced: true,
      })),
    );
  });

  it('删除前预览恢复继承,请求不带配置', async () => {
    settings = [{ ...LIMIT, enforced: true }];
    const user = userEvent.setup();
    renderWithProviders(<GlobalPlugins />);
    const row = await findRow('Rate limit');
    expect(row.getByText('Enforced')).toBeInTheDocument();
    expect(row.getByRole('button', { name: 'Stop enforcing: Rate limit' })).toBeInTheDocument();
    await user.click(row.getByRole('button', { name: 'Remove: Rate limit' }));
    const modal = await findDialog('Remove the global Rate limit?');
    await modal.findByText('Nothing changes for visitors.');
    await user.click(modal.getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests).toEqual([
      { method: 'POST', path: 'rate-limiting/preview', body: { mode: 'INHERIT' } },
      { method: 'DELETE', path: 'rate-limiting', body: undefined },
    ]);
  });

  it('访问密钥不能设置在全局上;IP 名单只能填写黑名单', async () => {
    const user = userEvent.setup();
    renderWithProviders(<GlobalPlugins />);
    const key = await findRow('Access key');
    expect(key.getByText('Can only be set on sites and rules.')).toBeInTheDocument();
    expect(key.queryByRole('button')).not.toBeInTheDocument();

    await user.click((await findRow('IP lists')).getByRole('button', { name: 'Set: IP lists' }));
    const drawer = await findDialog('IP lists · global');
    expect(drawer.queryByText('Allowlist')).not.toBeInTheDocument();
    expect(drawer.getByText(/Only the global blocklist is enforced/)).toBeInTheDocument();
    await user.click(drawer.getByRole('button', { name: 'Preview impact' }));
    expect(await drawer.findByText('This is required.')).toBeInTheDocument();
    expect(requests).toEqual([]);
    await user.type(drawer.getByLabelText('Blocklist'), '192.0.2.1');
    await user.click(drawer.getByRole('button', { name: 'Preview impact' }));
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0]?.body).toEqual({
      mode: 'OVERRIDE',
      config: { deny: ['192.0.2.1'] },
      enforced: false,
    });
  });
});
