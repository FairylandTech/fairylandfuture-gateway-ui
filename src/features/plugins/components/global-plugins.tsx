import { Button, Card, Flex, Skeleton, Table, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { DateTime } from '@/shared/ui/date-time';
import { ErrorState } from '@/shared/ui/error-state';
import { PageHeader } from '@/shared/ui/page-header';
import { StatusTag } from '@/shared/ui/status-tag';

import { usePluginDefinitionsQuery, usePluginSettingsQuery } from '../api/plugin-queries';
import {
  canSetAt,
  IP_RESTRICTION,
  type PluginDefinition,
  type PluginSetting,
  type PluginSettingInput,
} from '../model/plugin';
import { PluginConfigSummary } from './plugin-config-summary';
import { PluginName } from './plugin-name';
import { PluginPreviewModal } from './plugin-preview-modal';
import { PluginSettingDrawer, type PluginSettingTarget } from './plugin-setting-drawer';
import styles from './plugins.module.css';
import { usePluginPreview } from './use-plugin-preview';
import { usePluginText } from './use-plugin-text';

const SCOPE = { level: 'GLOBAL' } as const;

/**
 * 全局的插件(管理员):站点和规则没有自己的设置时使用的默认值,以及强制策略。
 * 影响全部业务站点,所以每个操作都先预览,确认后才提交。
 */
export function GlobalPlugins() {
  const { t } = useTranslation('plugins');
  const { getTitle } = usePluginText();
  const definitionsQuery = usePluginDefinitionsQuery();
  const settingsQuery = usePluginSettingsQuery(SCOPE);
  const [editing, setEditing] = useState<PluginSettingTarget | null>(null);
  const { change, preview, openPreview, closePreview } = usePluginPreview();

  const header = <PageHeader title={t('global.title')} description={t('global.description')} />;
  const failedQuery = [definitionsQuery, settingsQuery].find((query) => query.isError);
  if (failedQuery) {
    return (
      <>
        {header}
        <Card>
          <ErrorState
            title={t('site.errorTitle')}
            error={failedQuery.error}
            onRetry={() => void Promise.all([definitionsQuery.refetch(), settingsQuery.refetch()])}
            isRetrying={definitionsQuery.isFetching || settingsQuery.isFetching}
          />
        </Card>
      </>
    );
  }
  if (!definitionsQuery.data || !settingsQuery.data) {
    return (
      <>
        {header}
        <Card>
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      </>
    );
  }
  const settings = settingsQuery.data;
  const findSetting = (definition: PluginDefinition) =>
    settings.find((setting) => setting.name === definition.name);

  const describeEnforcement = (definition: PluginDefinition) =>
    definition.name === IP_RESTRICTION ? t('global.enforceIpHelp') : t('global.enforceHelp');

  const previewSave = ({ definition }: PluginSettingTarget, input: PluginSettingInput) => {
    const plugin = getTitle(definition);
    const isEnforced = input.mode === 'OVERRIDE' && input.isEnforced === true;
    openPreview({
      scope: SCOPE,
      definition,
      input,
      title: t('global.saveTitle', { plugin }),
      description: isEnforced ? describeEnforcement(definition) : t('global.saveDescription'),
      confirmText: t('editor.save'),
      cancelText: t('global.backToEdit'),
      doneText: t('editor.saved', { plugin }),
    });
  };

  /** PUT 是完整替换,只改强制时也要带上现在的配置 */
  const previewEnforcement = (definition: PluginDefinition, setting: PluginSetting) => {
    const plugin = getTitle(definition);
    const isEnforced = !setting.isEnforced;
    openPreview({
      scope: SCOPE,
      definition,
      input: { mode: 'OVERRIDE', config: setting.config ?? {}, isEnforced },
      title: isEnforced
        ? t('global.enforceTitle', { plugin })
        : t('global.releaseTitle', { plugin }),
      description: isEnforced ? describeEnforcement(definition) : t('global.releaseDescription'),
      confirmText: isEnforced ? t('global.enforce') : t('global.release'),
      doneText: isEnforced ? t('global.enforced', { plugin }) : t('global.released', { plugin }),
    });
  };

  const previewRemoval = (definition: PluginDefinition) => {
    const plugin = getTitle(definition);
    openPreview({
      scope: SCOPE,
      definition,
      input: { mode: 'INHERIT' },
      title: t('global.removeTitle', { plugin }),
      description: t('global.removeDescription'),
      confirmText: t('global.remove'),
      doneText: t('global.removed', { plugin }),
    });
  };

  return (
    <>
      {header}
      <Table<PluginDefinition>
        size="middle"
        rowKey="name"
        pagination={false}
        dataSource={definitionsQuery.data}
        scroll={{ x: 860 }}
        className={styles.table}
        footer={() => <Typography.Text type="secondary">{t('global.scopeNote')}</Typography.Text>}
        columns={[
          {
            key: 'plugin',
            title: t('columns.plugin'),
            width: '34%',
            render: (_, definition) => <PluginName definition={definition} />,
          },
          {
            key: 'setting',
            title: t('columns.globalSetting'),
            render: (_, definition) => (
              <GlobalSetting definition={definition} setting={findSetting(definition)} />
            ),
          },
          {
            key: 'updated',
            title: t('columns.updated'),
            width: 160,
            render: (_, definition) => {
              const updatedAt = findSetting(definition)?.updatedAt;
              return updatedAt ? <DateTime value={updatedAt} /> : null;
            },
          },
          {
            key: 'actions',
            title: t('columns.actions'),
            align: 'right',
            width: 220,
            render: (_, definition) => {
              const setting = findSetting(definition);
              return canSetAt(definition, 'GLOBAL') ? (
                <GlobalActions
                  definition={definition}
                  setting={setting}
                  onEdit={() =>
                    setEditing({
                      scope: SCOPE,
                      definition,
                      setting,
                      targetLabel: t('global.target'),
                    })
                  }
                  onToggleEnforcement={(current) => previewEnforcement(definition, current)}
                  onRemove={() => previewRemoval(definition)}
                />
              ) : null;
            },
          },
        ]}
      />
      <PluginSettingDrawer
        target={editing}
        onClose={() => setEditing(null)}
        onSaved={() => undefined}
        onPreview={previewSave}
      />
      <PluginPreviewModal
        change={change}
        preview={preview}
        onClose={closePreview}
        onDone={() => setEditing(null)}
      />
    </>
  );
}

function GlobalSetting({
  definition,
  setting,
}: {
  definition: PluginDefinition;
  setting: PluginSetting | undefined;
}) {
  const { t } = useTranslation('plugins');
  if (!canSetAt(definition, 'GLOBAL')) {
    return <Typography.Text type="secondary">{t('global.notAllowed')}</Typography.Text>;
  }
  if (!setting) {
    return <Typography.Text type="secondary">{t('global.notSet')}</Typography.Text>;
  }
  return (
    <Flex vertical gap={4} align="flex-start">
      {setting.config ? (
        <PluginConfigSummary plugin={definition.name} config={setting.config} />
      ) : null}
      {setting.isEnforced ? <StatusTag status="pluginEnforced" /> : null}
    </Flex>
  );
}

interface GlobalActionsProps {
  definition: PluginDefinition;
  setting: PluginSetting | undefined;
  onEdit: () => void;
  onToggleEnforcement: (setting: PluginSetting) => void;
  onRemove: () => void;
}

/** 全局只能设置或删除,没有“禁用” */
function GlobalActions({
  definition,
  setting,
  onEdit,
  onToggleEnforcement,
  onRemove,
}: GlobalActionsProps) {
  const { t } = useTranslation('plugins');
  const { getTitle } = usePluginText();
  const plugin = getTitle(definition);
  const renderAction = (action: string, onClick: () => void, isDanger = false) => (
    <Button
      type="link"
      size="small"
      danger={isDanger}
      aria-label={t('actions.label', { action, plugin })}
      onClick={onClick}
    >
      {action}
    </Button>
  );
  return (
    <Flex justify="flex-end" gap={4} wrap>
      {renderAction(setting ? t('actions.edit') : t('actions.set'), onEdit)}
      {setting ? (
        <>
          {renderAction(setting.isEnforced ? t('global.release') : t('global.enforce'), () =>
            onToggleEnforcement(setting),
          )}
          {renderAction(t('global.remove'), onRemove, true)}
        </>
      ) : null}
    </Flex>
  );
}
