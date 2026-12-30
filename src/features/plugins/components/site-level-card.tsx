import { Card, Flex, Skeleton, Table, Typography, type TableProps } from 'antd';
import { useTranslation } from 'react-i18next';

import { useIsAdmin } from '@/features/auth';
import { ErrorState } from '@/shared/ui/error-state';
import { StatusTag } from '@/shared/ui/status-tag';

import { usePluginSettingsQuery } from '../api/plugin-queries';
import { canSetAt, KEY_AUTH, type PluginDefinition, type PluginSetting } from '../model/plugin';
import { OwnPluginSetting } from './own-plugin-setting';
import { PluginActions } from './plugin-actions';
import { PluginConfigSummary } from './plugin-config-summary';
import { PluginName } from './plugin-name';
import type { PendingPluginChange } from './plugin-preview-modal';
import type { PluginSettingTarget } from './plugin-setting-drawer';
import styles from './plugins.module.css';
import { useQuickPluginChange } from './use-quick-plugin-change';

export interface SiteLevelCardProps {
  siteId: number;
  definitions: readonly PluginDefinition[];
  onEdit: (target: PluginSettingTarget) => void;
  onPreview: (change: PendingPluginChange) => void;
}

/** 站点这一层的插件,作用于全部规则 */
export function SiteLevelCard({ siteId, definitions, onEdit, onPreview }: SiteLevelCardProps) {
  const { t } = useTranslation('plugins');
  const isAdmin = useIsAdmin();
  const scope = { level: 'SITE', siteId } as const;
  const settingsQuery = usePluginSettingsQuery(scope);
  // 普通用户没有权限读取全局的设置
  const globalQuery = usePluginSettingsQuery({ level: 'GLOBAL' }, { isEnabled: isAdmin });
  const targetLabel = t('editor.wholeSite');
  const buildQuickChange = useQuickPluginChange('SITE', targetLabel);

  const findSetting = (definition: PluginDefinition) =>
    settingsQuery.data?.find((setting) => setting.name === definition.name);

  const columns: TableProps<PluginDefinition>['columns'] = [
    {
      key: 'plugin',
      title: t('columns.plugin'),
      width: '40%',
      render: (_, definition) => <PluginName definition={definition} />,
    },
    {
      key: 'setting',
      title: t('columns.siteSetting'),
      render: (_, definition) => {
        const setting = findSetting(definition);
        return (
          <Flex vertical gap={4} align="flex-start">
            <OwnPluginSetting name={definition.name} setting={setting} />
            {setting ? null : (
              <InheritedFromGlobal
                definition={definition}
                globalSettings={isAdmin ? globalQuery.data : undefined}
              />
            )}
          </Flex>
        );
      },
    },
    {
      key: 'actions',
      title: t('columns.actions'),
      align: 'right',
      width: 220,
      render: (_, definition) => {
        const setting = findSetting(definition);
        return (
          <PluginActions
            definition={definition}
            mode={setting?.mode ?? 'INHERIT'}
            onEdit={() => onEdit({ scope, definition, setting, targetLabel })}
            onDisable={() => onPreview(buildQuickChange(scope, definition, 'DISABLED', setting))}
            onInherit={() => onPreview(buildQuickChange(scope, definition, 'INHERIT'))}
          />
        );
      },
    },
  ];

  return (
    <Card title={t('site.cardTitle')} styles={{ body: { padding: 0 } }}>
      {settingsQuery.isPending ? (
        <Skeleton active paragraph={{ rows: 5 }} className={styles.loading} />
      ) : settingsQuery.isError ? (
        <ErrorState
          title={t('site.errorTitle')}
          error={settingsQuery.error}
          onRetry={() => void settingsQuery.refetch()}
          isRetrying={settingsQuery.isFetching}
        />
      ) : (
        <Table<PluginDefinition>
          size="middle"
          rowKey="name"
          pagination={false}
          dataSource={definitions.filter((definition) => canSetAt(definition, 'SITE'))}
          columns={columns}
          scroll={{ x: 720 }}
          className={styles.cardTable}
          footer={() => (
            <Typography.Text type="secondary">{t('site.cardDescription')}</Typography.Text>
          )}
        />
      )}
    </Card>
  );
}

/** 站点继承时会得到什么。没有接口给出站点的最终结果,普通用户只能在规则里看 */
function InheritedFromGlobal({
  definition,
  globalSettings,
}: {
  definition: PluginDefinition;
  globalSettings: readonly PluginSetting[] | undefined;
}) {
  const { t } = useTranslation('plugins');
  if (definition.name === KEY_AUTH) {
    // 访问密钥不能设置在全局上
    return <Typography.Text type="secondary">{t('site.notSet')}</Typography.Text>;
  }
  if (!globalSettings) {
    return <Typography.Text type="secondary">{t('site.inheritsUnknown')}</Typography.Text>;
  }
  const setting = globalSettings.find((item) => item.name === definition.name);
  if (!setting?.config) {
    return <Typography.Text type="secondary">{t('site.inheritsNothing')}</Typography.Text>;
  }
  return (
    <>
      <Flex align="center" gap={8} wrap>
        <Typography.Text type="secondary">{t('site.inheritsGlobal')}</Typography.Text>
        {setting.isEnforced ? <StatusTag status="pluginEnforced" /> : null}
      </Flex>
      <PluginConfigSummary plugin={definition.name} config={setting.config} />
    </>
  );
}
