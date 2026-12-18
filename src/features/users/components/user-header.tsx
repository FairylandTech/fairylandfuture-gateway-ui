import { Alert, Avatar, Flex, Typography } from 'antd';
import { Trans, useTranslation } from 'react-i18next';

import { formatDate } from '@/shared/lib/format';

import { isBuiltInAdmin, type User } from '../model/user';
import { UserTags } from './user-tags';
import styles from './users.module.css';

export interface UserHeaderProps {
  user: User;
  /** 名下的站点数量,还没有加载时为 undefined */
  ownedSiteCount: number | undefined;
}

/** 用户详情的页头 */
export function UserHeader({ user, ownedSiteCount }: UserHeaderProps) {
  const { t } = useTranslation('users');
  return (
    <header className={styles.header}>
      <Flex align="center" gap={12} wrap>
        <Avatar className={styles.avatar}>{user.name.slice(0, 1).toUpperCase()}</Avatar>
        <Typography.Title level={1} className={styles.title}>
          {user.name}
        </Typography.Title>
        <UserTags user={user} />
      </Flex>
      <div className={styles.meta}>
        {t('detail.created', { date: formatDate(user.createdAt) })}
        {ownedSiteCount === undefined
          ? null
          : ` · ${t('detail.ownsSites', { count: ownedSiteCount })}`}
      </div>
      {isBuiltInAdmin(user) ? (
        <Alert
          type="info"
          showIcon
          className={styles.alert}
          title={
            <Trans
              t={t}
              i18nKey="detail.builtInNote"
              components={{ code: <Typography.Text code /> }}
            />
          }
        />
      ) : null}
    </header>
  );
}
