import { LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { Avatar, Button, Dropdown, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { StatusTag } from '@/shared/ui/status-tag';

import { isAdmin } from '../model/session';
import { useCurrentUser, useSignOut } from './session-hooks';
import styles from './user-menu.module.css';

/** 顶栏的用户菜单:用户名、角色、退出登录 */
export function UserMenu() {
  const { t } = useTranslation('auth');
  const user = useCurrentUser();
  const signOut = useSignOut();
  if (!user) {
    return null;
  }
  return (
    <Dropdown
      trigger={['click']}
      menu={{
        items: [
          {
            key: 'user',
            type: 'group',
            label: (
              <Flex vertical gap={4} className={styles.identity}>
                <Typography.Text strong>{user.name}</Typography.Text>
                <span>
                  <StatusTag status={isAdmin(user) ? 'roleAdmin' : 'roleUser'} />
                </span>
              </Flex>
            ),
          },
          { type: 'divider' },
          { key: 'sign-out', icon: <LogoutOutlined aria-hidden />, label: t('userMenu.signOut') },
        ],
        onClick: ({ key }) => {
          if (key === 'sign-out') {
            signOut();
          }
        },
      }}
    >
      <Button
        type="text"
        aria-label={t('userMenu.labelWithName', { name: user.name })}
        className={styles.trigger}
      >
        <Avatar size="small" icon={<UserOutlined aria-hidden />} />
        <span className={styles.name}>{user.name}</span>
      </Button>
    </Dropdown>
  );
}
