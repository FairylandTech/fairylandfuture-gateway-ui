import { Skeleton, Table, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { ErrorState } from '@/shared/ui/error-state';

import { useEffectivePluginsQuery, usePluginSettingsQuery } from '../api/plugin-queries';
import {
  canSetAt,
  type EffectivePlugin,
  type PluginDefinition,
  type PluginRuleType,
  type PluginSetting,
} from '../model/plugin';
import { EffectivePluginResult, EffectivePluginSource } from './effective-plugin-result';
import { OwnPluginSetting } from './own-plugin-setting';
import { PluginActions } from './plugin-actions';
import { PluginName } from './plugin-name';
import type { PendingPluginChange } from './plugin-preview-modal';
import type { PluginSettingTarget } from './plugin-setting-drawer';
import styles from './plugins.module.css';
import { useQuickPluginChange } from './use-quick-plugin-change';

/** 站点的一条规则。规则属于站点模块,由页面传入 */
export interface PluginRule {
  ruleId: number;
  path: string;
  type: PluginRuleType;
}

export interface RuleLevelTableProps {
  siteId: number;
  rule: PluginRule;
  definitions: readonly PluginDefinition[];
  onEdit: (target: PluginSettingTarget) => void;
  onPreview: (change: PendingPluginChange) => void;
}

interface RuleRow {
  definition: PluginDefinition;
  effective: EffectivePlugin;
  setting: PluginSetting | undefined;
}

/** 一条规则的插件:本层的选择、最终结果和来源 */
export function RuleLevelTable({
  siteId,
  rule,
  definitions,
  onEdit,
  onPreview,
}: RuleLevelTableProps) {
  const { t } = useTranslation('plugins');
  const scope = { level: 'RULE', siteId, ruleId: rule.ruleId } as const;
  const effectiveQuery = useEffectivePluginsQuery(siteId, rule.ruleId);
  const settingsQuery = usePluginSettingsQuery(scope);
  const buildQuickChange = useQuickPluginChange('RULE', rule.path);
  const failedQuery = [effectiveQuery, settingsQuery].find((query) => query.isError);

  if (failedQuery) {
    return (
      <ErrorState
        title={t('site.errorTitle')}
        error={failedQuery.error}
        onRetry={() => void Promise.all([effectiveQuery.refetch(), settingsQuery.refetch()])}
        isRetrying={effectiveQuery.isFetching || settingsQuery.isFetching}
      />
    );
  }
  if (!effectiveQuery.data || !settingsQuery.data) {
    return <Skeleton active paragraph={{ rows: 5 }} className={styles.loading} />;
  }
  const rateLimitBy = effectiveQuery.data.rateLimitBy;
  const settings = settingsQuery.data;
  // 按目录的顺序;不适用于这条规则的插件不在最终结果里
  const rows = definitions.flatMap((definition): RuleRow[] => {
    const effective = effectiveQuery.data.plugins.find((item) => item.name === definition.name);
    return effective
      ? [{ definition, effective, setting: settings.find((item) => item.name === definition.name) }]
      : [];
  });

  return (
    <Table<RuleRow>
      size="middle"
      rowKey={(row) => row.definition.name}
      pagination={false}
      dataSource={rows}
      scroll={{ x: 960 }}
      className={styles.cardTable}
      footer={
        rule.type === 'STATIC'
          ? () => <Typography.Text type="secondary">{t('site.notApplicable')}</Typography.Text>
          : undefined
      }
      columns={[
        {
          key: 'plugin',
          title: t('columns.plugin'),
          width: '23%',
          render: (_, { definition }) => <PluginName definition={definition} />,
        },
        {
          key: 'setting',
          title: t('columns.ruleSetting'),
          width: '19%',
          render: (_, { definition, setting }) => (
            <OwnPluginSetting name={definition.name} setting={setting} />
          ),
        },
        {
          key: 'effective',
          title: t('columns.effective'),
          width: '24%',
          render: (_, { effective }) => (
            <EffectivePluginResult plugin={effective} rateLimitBy={rateLimitBy} />
          ),
        },
        {
          key: 'source',
          title: t('columns.source'),
          render: (_, { effective }) => <EffectivePluginSource plugin={effective} />,
        },
        {
          key: 'actions',
          title: t('columns.actions'),
          align: 'right',
          width: 190,
          render: (_, { definition, effective, setting }) =>
            canSetAt(definition, 'RULE') ? (
              <PluginActions
                definition={definition}
                mode={setting?.mode ?? 'INHERIT'}
                onEdit={() =>
                  onEdit({
                    scope,
                    definition,
                    setting,
                    effective,
                    rateLimitBy,
                    targetLabel: rule.path,
                  })
                }
                onDisable={() =>
                  onPreview(buildQuickChange(scope, definition, 'DISABLED', setting))
                }
                onInherit={() => onPreview(buildQuickChange(scope, definition, 'INHERIT'))}
              />
            ) : null,
        },
      ]}
    />
  );
}
