import { Alert, App, Button, Flex, Modal, Skeleton, Table, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { ErrorAlert } from '@/shared/ui/error-alert';
import { MonoText } from '@/shared/ui/mono-text';
import { StatusTag } from '@/shared/ui/status-tag';
import type { StatusTagName } from '@/shared/ui/status-tag-presets';

import { useChangePluginMutation, type usePreviewPluginMutation } from '../api/plugin-queries';
import type {
  ChangeImpact,
  PluginChange,
  PluginDefinition,
  PluginPreview,
  PluginPreviewInput,
  PluginScope,
  RuleChange,
} from '../model/plugin';
import { EffectivePluginResult } from './effective-plugin-result';
import { usePluginText } from './use-plugin-text';

const IMPACT_TAGS: Record<ChangeImpact, StatusTagName> = {
  RELAXED: 'impactRelaxed',
  REVIEW: 'impactReview',
  TIGHTENED: 'impactTightened',
  CHANGED: 'impactChanged',
};

/** 等待确认的修改。确认时提交的就是预览的内容 */
export interface PendingPluginChange {
  scope: PluginScope;
  definition: PluginDefinition;
  input: PluginPreviewInput;
  title: string;
  /** 会发生什么 */
  description: ReactNode;
  confirmText: string;
  /** 默认是“取消”。从表单来的可以回去继续修改 */
  cancelText?: string;
  /** 完成后的提示 */
  doneText: string;
}

export interface PluginPreviewModalProps {
  /** 为 null 时关闭 */
  change: PendingPluginChange | null;
  preview: ReturnType<typeof usePreviewPluginMutation>;
  onClose: () => void;
  onDone: () => void;
}

/** 先显示会影响哪些规则,确认后才修改。没有预览的结果时不能确认 */
export function PluginPreviewModal({ change, preview, onClose, onDone }: PluginPreviewModalProps) {
  const { t } = useTranslation('plugins');
  const { message } = App.useApp();
  const applyChange = useChangePluginMutation();
  const result = preview.data;
  // 按全部规则的数量判断,不能只看列出来的:明细最多 20 条
  const isRisky = result !== undefined && result.relaxedRuleCount + result.reviewRuleCount > 0;

  const handleClose = () => {
    applyChange.reset();
    onClose();
  };
  const handleConfirm = () => {
    if (!change) {
      return;
    }
    applyChange.mutate(
      { scope: change.scope, name: change.definition.name, input: change.input },
      {
        onSuccess: () => {
          void message.success(change.doneText);
          onDone();
          handleClose();
        },
      },
    );
  };

  return (
    <Modal
      open={change !== null}
      title={change?.title}
      width={720}
      okText={change?.confirmText}
      cancelText={change?.cancelText ?? t('preview.cancel')}
      okButtonProps={{ danger: isRisky, disabled: result === undefined }}
      confirmLoading={applyChange.isPending}
      onOk={handleConfirm}
      onCancel={handleClose}
      destroyOnHidden
    >
      {change ? (
        <Flex vertical gap={16}>
          <Typography.Text>{change.description}</Typography.Text>
          {applyChange.error ? (
            <ErrorAlert error={applyChange.error} title={t('preview.applyFailed')} />
          ) : null}
          {result ? (
            <PreviewResult preview={result} isGlobal={change.scope.level === 'GLOBAL'} />
          ) : preview.isError ? (
            <Flex vertical gap={8} align="flex-start">
              <ErrorAlert error={preview.error} title={t('preview.failed')} />
              <Button
                onClick={() =>
                  preview.mutate({
                    scope: change.scope,
                    name: change.definition.name,
                    input: change.input,
                  })
                }
              >
                {t('preview.retry')}
              </Button>
            </Flex>
          ) : (
            <div role="status" aria-label={t('preview.loading')}>
              <Skeleton active paragraph={{ rows: 3 }} title={false} />
            </div>
          )}
        </Flex>
      ) : null}
    </Modal>
  );
}

interface ChangeRow {
  key: string;
  rule: RuleChange;
  plugin: PluginChange;
}

function PreviewResult({ preview, isGlobal }: { preview: PluginPreview; isGlobal: boolean }) {
  const { t } = useTranslation('plugins');
  const { getTitle } = usePluginText();
  const { affectedRuleCount, relaxedRuleCount, reviewRuleCount } = preview;
  if (affectedRuleCount === 0) {
    return <Alert type="info" showIcon title={t('preview.none')} description={t('preview.note')} />;
  }
  const rows = preview.changes.flatMap((rule): ChangeRow[] =>
    rule.plugins.map((plugin) => ({ key: `${String(rule.ruleId)}:${plugin.name}`, rule, plugin })),
  );
  return (
    <>
      <Typography.Text>
        {t('preview.affected', { count: affectedRuleCount })}
        {isGlobal ? ` ${t('preview.affectedSites', { count: preview.affectedSiteCount })}` : null}
      </Typography.Text>
      {relaxedRuleCount > 0 ? (
        <Alert
          type="warning"
          showIcon
          title={t('preview.relaxed', { count: relaxedRuleCount })}
          description={t('preview.relaxedDescription')}
        />
      ) : null}
      {reviewRuleCount > 0 ? (
        <Alert
          type="warning"
          showIcon
          title={t('preview.review', { count: reviewRuleCount })}
          description={t('preview.reviewDescription')}
        />
      ) : null}
      <Table<ChangeRow>
        size="small"
        pagination={false}
        rowKey="key"
        dataSource={rows}
        scroll={{ x: 560 }}
        columns={[
          {
            key: 'rule',
            title: t('preview.columns.rule'),
            render: (_, { rule, plugin }) => (
              <Flex vertical gap={4} align="flex-start">
                {isGlobal ? <span>{rule.siteName}</span> : null}
                <MonoText>{rule.path}</MonoText>
                <StatusTag
                  status={IMPACT_TAGS[plugin.impact]}
                  title={getTitle({ name: plugin.name, title: plugin.name })}
                />
                <SideEffects rule={rule} />
              </Flex>
            ),
          },
          {
            key: 'before',
            title: t('preview.columns.before'),
            render: (_, { plugin }) => <EffectivePluginResult plugin={plugin.before} />,
          },
          {
            key: 'after',
            title: t('preview.columns.after'),
            render: (_, { plugin }) => <EffectivePluginResult plugin={plugin.after} />,
          },
        ]}
      />
      {preview.isTruncated ? (
        <Typography.Text type="secondary">
          {t('preview.truncated', { count: preview.changes.length })}
        </Typography.Text>
      ) : null}
      <Typography.Text type="secondary">{t('preview.note')}</Typography.Text>
    </>
  );
}

/** 访问密钥的变化会改变限流的计数方式,以及用 HTTP 访问的结果 */
function SideEffects({ rule }: { rule: RuleChange }) {
  const { t } = useTranslation('plugins');
  const isCountingChanged =
    rule.rateLimitByBefore !== rule.rateLimitByAfter &&
    rule.rateLimitByBefore !== null &&
    rule.rateLimitByAfter !== null;
  const isHttpChanged = rule.httpRedirectStatusBefore !== rule.httpRedirectStatusAfter;
  return (
    <>
      {isCountingChanged && rule.rateLimitByAfter ? (
        <Typography.Text type="secondary">
          {t('preview.countedBy', { value: t(`rateLimitBy.${rule.rateLimitByAfter}`) })}
        </Typography.Text>
      ) : null}
      {isHttpChanged && rule.httpRedirectStatusAfter !== null ? (
        <Typography.Text type="secondary">
          {rule.httpRedirectStatusAfter === 426
            ? t('preview.httpRejected')
            : t('preview.httpRedirected')}
        </Typography.Text>
      ) : null}
    </>
  );
}
