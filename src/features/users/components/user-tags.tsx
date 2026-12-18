import { Flex, Tag } from 'antd';
import { useTranslation } from 'react-i18next';

import { StatusTag } from '@/shared/ui/status-tag';

import { isBuiltInAdmin, type User } from '../model/user';

export interface UserTagsProps {
  user: User;
  /** 显示“内置”标签 */
  isBuiltInVisible?: boolean;
}

/** 用户的角色和启用状态 */
export function UserTags({ user, isBuiltInVisible = false }: UserTagsProps) {
  const { t } = useTranslation('users');
  return (
    <Flex gap={4} wrap>
      {isBuiltInVisible && isBuiltInAdmin(user) ? (
        <Tag variant="outlined">{t('list.builtIn')}</Tag>
      ) : null}
      <StatusTag status={user.role === 'ADMIN' ? 'roleAdmin' : 'roleUser'} />
      <StatusTag status={user.isEnabled ? 'userEnabled' : 'userDisabled'} />
    </Flex>
  );
}
