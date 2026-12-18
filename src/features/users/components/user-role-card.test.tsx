import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';

import { apiSuccess } from '@/test/api-mocks';
import { server } from '@/test/msw-server';
import { renderWithProviders } from '@/test/render-with-providers';

import type { User } from '../model/user';
import { UserDangerZone } from './user-danger-zone';
import { UserRoleCard } from './user-role-card';

const ALICE: User = {
  id: 2,
  name: 'alice',
  role: 'USER',
  isEnabled: true,
  createdAt: '2026-09-02T00:00:00Z',
};
const ADMIN: User = {
  id: 1,
  name: 'admin',
  role: 'ADMIN',
  isEnabled: true,
  createdAt: '2026-08-14T00:00:00Z',
};

describe('UserRoleCard', () => {
  it('停用前说明后果,确认后提交角色和停用', async () => {
    let body: unknown;
    server.use(
      http.put('*/api/v1/users/2', async ({ request }) => {
        body = await request.json();
        return apiSuccess({
          id: 2,
          name: 'alice',
          role: 'USER',
          enabled: false,
          createdAt: ALICE.createdAt,
        });
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<UserRoleCard user={ALICE} />);

    await user.click(screen.getByRole('switch'));
    expect(
      await screen.findByText(
        'All of this user’s keys stop working immediately. Their sites keep running. You can enable the user again later.',
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Disable user' }));
    await waitFor(() => expect(body).toEqual({ role: 'USER', enabled: false }));
  });

  it('内置管理员不能停用或降级', () => {
    renderWithProviders(<UserRoleCard user={ADMIN} />);
    expect(screen.getByRole('switch')).toBeDisabled();
    expect(screen.getByRole('combobox')).toBeDisabled();
  });
});

describe('UserDangerZone', () => {
  it('名下还有站点时不能删除,列出这些站点', () => {
    renderWithProviders(
      <UserDangerZone user={ALICE} ownedSites={[{ id: 3, name: 'Order API' }]} />,
    );
    expect(screen.getByRole('button', { name: /Delete user$/ })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Order API' })).toHaveAttribute('href', '/sites/3');
  });

  it('删除前要输入用户名', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserDangerZone user={ALICE} ownedSites={[]} />);
    await user.click(screen.getByRole('button', { name: /Delete user$/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete alice?' });
    const dialogButton = within(dialog).getByRole('button', { name: 'Delete user' });
    expect(dialogButton).toBeDisabled();
    await user.type(screen.getByLabelText(/to confirm/), 'alice');
    expect(dialogButton).toBeEnabled();
  });
});
