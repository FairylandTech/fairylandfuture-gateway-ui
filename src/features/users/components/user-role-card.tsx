import { App, Card, Flex, Select, Switch, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { useApiErrorText } from '@/shared/hooks/use-api-error-text';

import { useUpdateUserMutation } from '../api/user-queries';
import { isBuiltInAdmin, type User, type UserRole } from '../model/user';
import styles from './users.module.css';

export interface UserRoleCardProps {
  user: User;
}

/** 角色和启用状态。停用前说明后果:全部密钥立即失效,站点继续运行 */
export function UserRoleCard({ user }: UserRoleCardProps) {
  const { t } = useTranslation('users');
  const { modal, message } = App.useApp();
  const describeError = useApiErrorText();
  const updateUser = useUpdateUserMutation(user.id);
  // 内置管理员不能停用或降级
  const isLocked = isBuiltInAdmin(user);

  const apply = (change: { role: UserRole; isEnabled: boolean }, successText: string) =>
    updateUser
      .mutateAsync(change)
      .then(() => {
        void message.success(successText);
      })
      .catch((error: unknown) => {
        void message.error(describeError(error).message);
      });

  const handleRoleChange = (role: UserRole) => {
    modal.confirm({
      title:
        role === 'ADMIN'
          ? t('role.promoteTitle', { name: user.name })
          : t('role.demoteTitle', { name: user.name }),
      content: role === 'ADMIN' ? t('role.promoteDescription') : t('role.demoteDescription'),
      okText: t('role.confirm'),
      cancelText: t('create.cancel'),
      onOk: () =>
        apply(
          { role, isEnabled: user.isEnabled },
          t('role.changed', { name: user.name, role: t(`roles.${role}`) }),
        ),
    });
  };

  const handleEnabledChange = (isEnabled: boolean) => {
    if (isEnabled) {
      void apply({ role: user.role, isEnabled: true }, t('status.enabled', { name: user.name }));
      return;
    }
    modal.confirm({
      title: t('status.disableTitle', { name: user.name }),
      content: t('status.disableDescription'),
      okText: t('status.disableConfirm'),
      okButtonProps: { danger: true },
      cancelText: t('create.cancel'),
      onOk: () =>
        apply({ role: user.role, isEnabled: false }, t('status.disabled', { name: user.name })),
    });
  };

  return (
    <Card title={t('role.title')}>
      <Flex gap={32} wrap>
        <Flex vertical gap={8}>
          <label htmlFor="user-role">
            <Typography.Text>{t('role.label')}</Typography.Text>
          </label>
          <Select<UserRole>
            id="user-role"
            value={user.role}
            disabled={isLocked || updateUser.isPending}
            onChange={handleRoleChange}
            options={(['USER', 'ADMIN'] as const).map((role) => ({
              value: role,
              label: t(`roles.${role}`),
            }))}
            className={styles.roleSelect}
          />
        </Flex>
        <Flex vertical gap={8}>
          <Typography.Text id="user-sign-in">{t('status.label')}</Typography.Text>
          <Flex align="center" gap={8}>
            <Switch
              checked={user.isEnabled}
              disabled={isLocked}
              loading={updateUser.isPending}
              aria-labelledby="user-sign-in"
              onChange={handleEnabledChange}
            />
            <span>{user.isEnabled ? t('status.on') : t('status.off')}</span>
          </Flex>
        </Flex>
      </Flex>
      <Typography.Paragraph type="secondary" className={styles.dangerParagraph}>
        {t('status.note')}
      </Typography.Paragraph>
    </Card>
  );
}
