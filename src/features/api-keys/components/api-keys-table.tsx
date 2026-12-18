import { DeleteOutlined } from '@ant-design/icons';
import { Button, Flex, Table, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useNow } from '@/shared/hooks/use-now';
import { formatDate } from '@/shared/lib/format';
import { DateTime } from '@/shared/ui/date-time';
import { MonoText } from '@/shared/ui/mono-text';
import { StatusTag } from '@/shared/ui/status-tag';

import { getApiKeyStatus, type ApiKey } from '../model/api-key';
import { ApiKeyStatusTag } from './api-key-status-tag';
import styles from './api-keys.module.css';

/** 最近一分钟内使用过的显示“刚刚” */
const JUST_NOW_MS = 60_000;

export interface ApiKeysTableProps {
  keys: ApiKey[];
  isCurrentKey: (prefix: string) => boolean;
  onDelete: (key: ApiKey) => void;
  /** 没有密钥时显示的内容 */
  emptyState: ReactNode;
  /** 直接放在页面上时加外框;放在卡片里时不加 */
  isBordered?: boolean;
}

/** API Key 列表:我的 API Key 和用户详情共用 */
export function ApiKeysTable({
  keys,
  isCurrentKey,
  onDelete,
  emptyState,
  isBordered = false,
}: ApiKeysTableProps) {
  const { t } = useTranslation(['api-keys', 'common']);
  const now = useNow();
  return (
    <Table<ApiKey>
      size="middle"
      rowKey="id"
      pagination={false}
      dataSource={keys}
      scroll={{ x: 900 }}
      locale={{ emptyText: emptyState }}
      className={isBordered ? styles.borderedTable : undefined}
      footer={
        keys.length > 0
          ? () => (
              <Typography.Text type="secondary">
                {t('list.count', { count: keys.length })}
              </Typography.Text>
            )
          : undefined
      }
      columns={[
        {
          key: 'name',
          title: t('list.columns.name'),
          render: (_, key) => (
            <Flex align="center" gap={8} wrap>
              <span>{key.name}</span>
              {isCurrentKey(key.prefix) ? <StatusTag status="apiKeyThisSession" /> : null}
            </Flex>
          ),
        },
        {
          key: 'prefix',
          title: t('list.columns.key'),
          render: (_, key) => <MonoText>{`${key.prefix}…`}</MonoText>,
        },
        {
          key: 'created',
          title: t('list.columns.created'),
          render: (_, key) => <time dateTime={key.createdAt}>{formatDate(key.createdAt)}</time>,
        },
        {
          key: 'expires',
          title: t('list.columns.expires'),
          render: (_, key) =>
            key.expiresAt ? (
              <time dateTime={key.expiresAt}>{formatDate(key.expiresAt)}</time>
            ) : (
              <Typography.Text type="secondary">{t('list.noExpiry')}</Typography.Text>
            ),
        },
        {
          key: 'lastUsed',
          title: t('list.columns.lastUsed'),
          render: (_, key) =>
            key.lastUsedAt === null ? (
              <Typography.Text type="secondary">{t('common:time.never')}</Typography.Text>
            ) : now - Date.parse(key.lastUsedAt) < JUST_NOW_MS ? (
              t('common:time.justNow')
            ) : (
              <DateTime value={key.lastUsedAt} />
            ),
        },
        {
          key: 'status',
          title: t('list.columns.status'),
          render: (_, key) => <ApiKeyStatusTag status={getApiKeyStatus(key, now)} />,
        },
        {
          key: 'actions',
          title: t('list.columns.actions'),
          align: 'right',
          render: (_, key) => (
            <Button
              type="link"
              danger
              size="small"
              icon={<DeleteOutlined aria-hidden />}
              aria-label={t('delete.label', { name: key.name })}
              onClick={() => onDelete(key)}
            >
              {t('delete.button')}
            </Button>
          ),
        },
      ]}
    />
  );
}
