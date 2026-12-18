import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';

import { apiSuccess } from '@/test/api-mocks';
import { server } from '@/test/msw-server';
import { renderWithProviders } from '@/test/render-with-providers';

import { AddDomainsModal } from './add-domains-modal';

describe('AddDomainsModal', () => {
  it('超过 1000 个时分批提交,汇总逐个结果;部分成功是正常情况', async () => {
    const batches: number[] = [];
    server.use(
      http.post('*/api/v1/sites/1/domains', async ({ request }) => {
        const { domains } = (await request.json()) as { domains: string[] };
        batches.push(domains.length);
        return apiSuccess(
          domains.map((input) =>
            input === 'taken.example.com'
              ? { input, domain: input, status: 'conflict', message: '域名已被其他站点占用' }
              : input === 'bad_name'
                ? { input, domain: null, status: 'invalid', message: '域名格式不正确' }
                : { input, domain: input, status: 'added', message: null },
          ),
        );
      }),
      // 增加后重新读取站点和证书
      http.get('*/api/v1/sites/1', () => apiSuccess(null)),
      http.get('*/api/v1/sites', () => apiSuccess([])),
      http.get('*/api/v1/sites/1/certificates', () => apiSuccess([])),
    );
    const lines = [
      ...Array.from({ length: 1200 }, (_, index) => `d${String(index)}.example.com`),
      'taken.example.com',
      'bad_name',
    ];
    const user = userEvent.setup();
    renderWithProviders(<AddDomainsModal siteId={1} isOpen onClose={() => undefined} />);

    const textarea = await screen.findByLabelText('Domains, one per line');
    textarea.focus();
    await user.paste(lines.join('\n'));
    expect(screen.getByText('1,202 lines')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add' }));

    const dialog = await screen.findByRole('dialog', { name: 'Results' });
    expect(batches).toEqual([1000, 202]);
    expect(
      within(dialog).getByText(
        '1,200 of 1,202 domains were added. Partial success is expected — fix the remaining lines and submit them again.',
      ),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(within(dialog).getByText('Used by another site')).toBeInTheDocument(),
    );
  });
});
