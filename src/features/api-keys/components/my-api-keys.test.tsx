import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';

import { apiSuccess } from '@/test/api-mocks';
import { server } from '@/test/msw-server';
import { renderWithProviders } from '@/test/render-with-providers';

import { MyApiKeys } from './my-api-keys';

const IN_45_DAYS = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString();

function key(id: number, name: string, prefix: string, expiresAt: string | null) {
  return {
    id,
    name,
    prefix,
    createdAt: '2026-11-02T00:00:00Z',
    expiresAt,
    lastUsedAt: '2026-12-17T00:00:00Z',
  };
}

describe('MyApiKeys', () => {
  it('与当前密钥开头相同的那一项标为当前登录;新密钥的过期时间不能晚于它', async () => {
    server.use(
      http.get('*/api/v1/api-keys', () =>
        apiSuccess([key(1, 'laptop', 'gwk_test_k', IN_45_DAYS), key(2, 'ci', 'gwk_other_', null)]),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<MyApiKeys />, { path: '/api-keys' });

    const laptopRow = (await screen.findByText('laptop')).closest('tr');
    expect(laptopRow && within(laptopRow).getByText('This session')).toBeInTheDocument();
    const ciRow = screen.getByText('ci').closest('tr');
    expect(ciRow && within(ciRow).queryByText('This session')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Create API key$/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Create API key' });
    // 当前密钥 45 天后过期:更长的选项不可用,默认选 30 天
    await waitFor(() =>
      expect(within(dialog).getByRole('radio', { name: '90 days' })).toBeDisabled(),
    );
    expect(within(dialog).getByRole('radio', { name: '1 year' })).toBeDisabled();
    expect(within(dialog).getByRole('radio', { name: 'No expiry' })).toBeDisabled();
    expect(within(dialog).getByRole('radio', { name: '30 days' })).toBeChecked();
    expect(
      within(dialog).getByText(/A new key can’t outlive the key you are signed in with/),
    ).toBeInTheDocument();
  });

  it('删除当前登录用的密钥前说明会退出登录,删除后结束会话', async () => {
    let deletedId: string | undefined;
    server.use(
      http.get('*/api/v1/api-keys', () => apiSuccess([key(1, 'laptop', 'gwk_test_k', null)])),
      http.delete('*/api/v1/api-keys/:id', ({ params }) => {
        deletedId = String(params.id);
        return new Response(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    const { sessionStore } = renderWithProviders(<MyApiKeys />, { path: '/api-keys' });

    await user.click(await screen.findByRole('button', { name: 'Delete API key laptop' }));
    expect(await screen.findByText(/This is the key you are signed in with/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete key' }));

    await waitFor(() => expect(deletedId).toBe('1'));
    await waitFor(() => expect(sessionStore.getState().status).toBe('signed-out'));
  });
});
