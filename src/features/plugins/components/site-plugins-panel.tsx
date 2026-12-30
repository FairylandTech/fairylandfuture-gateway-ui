import { Card, Collapse, Flex, Skeleton, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { ErrorState } from '@/shared/ui/error-state';
import { MonoText } from '@/shared/ui/mono-text';
import { StatusTag } from '@/shared/ui/status-tag';

import { usePluginDefinitionsQuery, usePreviewPluginMutation } from '../api/plugin-queries';
import { PluginPreviewModal, type PendingPluginChange } from './plugin-preview-modal';
import { PluginSettingDrawer, type PluginSettingTarget } from './plugin-setting-drawer';
import styles from './plugins.module.css';
import { RuleLevelTable, type PluginRule } from './rule-level-table';
import { SiteLevelCard } from './site-level-card';

/** 展开的规则写在地址里,刷新和分享链接后不丢 */
const RULE_PARAM = 'rule';

export interface SitePluginsPanelProps {
  siteId: number;
  rules: readonly PluginRule[];
  /** 访问密钥的数量,还没有加载时为 undefined */
  accessKeyCount: number | undefined;
  /** 设置有变化。站点的响应里也有访问控制的字段,由页面刷新 */
  onChanged: () => void;
}

/** 站点和每条规则的插件:本层的选择、最终结果和来源 */
export function SitePluginsPanel({
  siteId,
  rules,
  accessKeyCount,
  onChanged,
}: SitePluginsPanelProps) {
  const { t } = useTranslation('plugins');
  const [searchParams, setSearchParams] = useSearchParams();
  const definitionsQuery = usePluginDefinitionsQuery();
  const [editing, setEditing] = useState<PluginSettingTarget | null>(null);
  const [pending, setPending] = useState<PendingPluginChange | null>(null);
  const preview = usePreviewPluginMutation();

  const handlePreview = (change: PendingPluginChange) => {
    preview.reset();
    setPending(change);
    preview.mutate({
      scope: change.scope,
      name: change.definition.name,
      input: change.input,
    });
  };

  if (definitionsQuery.isPending) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }
  if (definitionsQuery.isError) {
    return (
      <Card>
        <ErrorState
          title={t('site.errorTitle')}
          error={definitionsQuery.error}
          onRetry={() => void definitionsQuery.refetch()}
          isRetrying={definitionsQuery.isFetching}
        />
      </Card>
    );
  }
  const definitions = definitionsQuery.data;
  // 只有一条规则时直接展开
  const openKey =
    searchParams.get(RULE_PARAM) ?? (rules.length === 1 ? String(rules[0]?.ruleId) : '');

  return (
    <Flex vertical gap={16}>
      <SiteLevelCard
        siteId={siteId}
        definitions={definitions}
        onEdit={setEditing}
        onPreview={handlePreview}
      />
      <div>
        <Typography.Title level={2} className={styles.sectionTitle}>
          {t('site.rulesTitle')}
        </Typography.Title>
        <Typography.Paragraph type="secondary">{t('site.rulesDescription')}</Typography.Paragraph>
        {/* 不用 accordion:它的 tablist 角色不符合无障碍的结构要求,所以自己保持只展开一条 */}
        <Collapse
          destroyOnHidden
          activeKey={openKey}
          onChange={(keys) => {
            const key = keys.find((item) => item !== openKey);
            const next = new URLSearchParams(searchParams);
            // 空的值表示全部收起,与“没有选择过”不同
            next.set(RULE_PARAM, key ?? '');
            setSearchParams(next, { replace: true });
          }}
          className={styles.rules}
          items={rules.map((rule) => ({
            key: String(rule.ruleId),
            label: (
              <Flex align="center" gap={12} wrap>
                <MonoText>{rule.path}</MonoText>
                <StatusTag status={rule.type === 'PROXY' ? 'ruleProxy' : 'ruleStatic'} />
              </Flex>
            ),
            children: (
              <RuleLevelTable
                siteId={siteId}
                rule={rule}
                definitions={definitions}
                onEdit={setEditing}
                onPreview={handlePreview}
              />
            ),
            styles: { body: { padding: 0 } },
          }))}
        />
      </div>
      <PluginSettingDrawer
        target={editing}
        accessKeyCount={accessKeyCount}
        onClose={() => setEditing(null)}
        onSaved={onChanged}
      />
      <PluginPreviewModal
        change={pending}
        preview={preview}
        onClose={() => setPending(null)}
        onDone={onChanged}
      />
    </Flex>
  );
}
