import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders } from '@/test/render-with-providers';

import { SecretOnceModal } from './secret-once-modal';

describe('SecretOnceModal', () => {
  it('显示完整的密钥和使用示例;不能按 Esc 或点空白处关闭,只能点“我已保存”', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <SecretOnceModal
        secret="gwk_full_secret_value"
        title="API key “laptop” created"
        secretLabel="API key"
        example='curl -H "Authorization: Bearer gwk_full_secret_value" https://gw.example.com/api/v1/me'
        onClose={onClose}
      />,
    );

    const dialog = await screen.findByRole('dialog', { name: 'API key “laptop” created' });
    expect(screen.getByLabelText('API key')).toHaveValue('gwk_full_secret_value');
    expect(screen.getByText('The full key is shown only this once')).toBeInTheDocument();
    expect(dialog).toHaveTextContent('Authorization: Bearer gwk_full_secret_value');
    expect(screen.queryByRole('button', { name: /close/i })).not.toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
    const mask = document.querySelector('.ant-modal-wrap');
    if (mask) {
      await user.click(mask);
    }
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'I’ve saved it' }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
