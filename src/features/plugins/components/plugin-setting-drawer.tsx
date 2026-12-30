import { Alert, App, Button, Drawer, Flex, Form, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { hasErrorCode, readDetailText } from '@/shared/api/api-error';
import { buildSitePath } from '@/shared/config/route-paths';
import { useApiErrorText } from '@/shared/hooks/use-api-error-text';
import { ButtonLink } from '@/shared/ui/button-link';
import { ErrorAlert } from '@/shared/ui/error-alert';

import { useChangePluginMutation } from '../api/plugin-queries';
import {
  IP_RESTRICTION,
  KEY_AUTH,
  type EffectivePlugin,
  type PluginDefinition,
  type PluginScope,
  type PluginSetting,
  type RateLimitBy,
} from '../model/plugin';
import {
  configToFormValues,
  createFormValues,
  formValuesToConfig,
  type PluginFormValues,
} from '../model/plugin-form';
import { EffectivePluginResult } from './effective-plugin-result';
import { PluginConfigForm } from './plugin-config-form';
import styles from './plugins.module.css';
import { usePluginText } from './use-plugin-text';

const CONFIG_NAME = 'config';

interface DrawerFormValues {
  [CONFIG_NAME]?: PluginFormValues;
}

export interface PluginSettingTarget {
  scope: Exclude<PluginScope, { level: 'GLOBAL' }>;
  definition: PluginDefinition;
  /** 本层现在的设置,没有时为 undefined */
  setting: PluginSetting | undefined;
  /** 规则现在的最终结果。站点这一层没有 */
  effective?: EffectivePlugin;
  rateLimitBy?: RateLimitBy;
  /** 规则的路径,或“整个站点” */
  targetLabel: string;
}

export interface PluginSettingDrawerProps {
  /** 为 null 时关闭 */
  target: PluginSettingTarget | null;
  /** 站点的访问密钥数量,还没有加载时为 undefined */
  accessKeyCount: number | undefined;
  onClose: () => void;
  onSaved: () => void;
}

/** 填写一层的一个插件,保存为覆盖 */
export function PluginSettingDrawer({
  target,
  accessKeyCount,
  onClose,
  onSaved,
}: PluginSettingDrawerProps) {
  const { t } = useTranslation('plugins');
  const { getTitle } = usePluginText();
  const [form] = Form.useForm<DrawerFormValues>();
  const [isSaving, setIsSaving] = useState(false);
  // 填了一半时,点空白处不关闭
  const [isDirty, setIsDirty] = useState(false);

  return (
    <Drawer
      open={target !== null}
      onClose={onClose}
      mask={{ closable: !isDirty && !isSaving }}
      size={560}
      destroyOnHidden
      title={
        target
          ? t('editor.title', {
              plugin: getTitle(target.definition),
              target: target.targetLabel,
            })
          : undefined
      }
      footer={
        <Flex justify="flex-end" gap={8}>
          <Button onClick={onClose} disabled={isSaving}>
            {t('editor.cancel')}
          </Button>
          <Button type="primary" loading={isSaving} onClick={() => form.submit()}>
            {t('editor.save')}
          </Button>
        </Flex>
      }
    >
      {target ? (
        <PluginSettingForm
          form={form}
          target={target}
          accessKeyCount={accessKeyCount}
          onDirtyChange={setIsDirty}
          onSavingChange={setIsSaving}
          onSaved={() => {
            onSaved();
            onClose();
          }}
        />
      ) : null}
    </Drawer>
  );
}

interface PluginSettingFormProps {
  form: ReturnType<typeof Form.useForm<DrawerFormValues>>[0];
  target: PluginSettingTarget;
  accessKeyCount: number | undefined;
  onDirtyChange: (isDirty: boolean) => void;
  onSavingChange: (isSaving: boolean) => void;
  onSaved: () => void;
}

function PluginSettingForm({
  form,
  target,
  accessKeyCount,
  onDirtyChange,
  onSavingChange,
  onSaved,
}: PluginSettingFormProps) {
  const { t } = useTranslation('plugins');
  const { message } = App.useApp();
  const { getDescription, getNote, getTitle } = usePluginText();
  const describeError = useApiErrorText();
  const changePlugin = useChangePluginMutation();
  const { scope, definition, setting, effective, rateLimitBy } = target;
  const plugin = getTitle(definition);
  const note = getNote(definition);
  // 只填本层自己的设置。继承或禁用时是空表单
  const [initialValues] = useState<DrawerFormValues>(() => ({
    [CONFIG_NAME]: setting?.config
      ? configToFormValues(definition, setting.config)
      : createFormValues(definition),
  }));

  const handleFinish = (values: DrawerFormValues) => {
    onSavingChange(true);
    changePlugin.mutate(
      {
        scope,
        name: definition.name,
        input: {
          mode: 'OVERRIDE',
          config: formValuesToConfig(definition, values[CONFIG_NAME] ?? {}),
        },
      },
      {
        onSuccess: () => {
          void message.success(t('editor.saved', { plugin }));
          onDirtyChange(false);
          onSaved();
        },
        onError: (error) => {
          // 前端没有发现的问题,网关说明了是哪个字段时标在字段上
          const field = hasErrorCode(error, 'VALIDATION_FAILED')
            ? readDetailText(error, 'field')
            : undefined;
          if (field !== undefined && definition.fields.some((item) => item.name === field)) {
            const { message: text, serverMessage } = describeError(error);
            form.setFields([
              // 字段名由插件的定义决定,表单的类型里没有
              { name: [CONFIG_NAME, field] as never, errors: [serverMessage ?? text] },
            ]);
          }
        },
        onSettled: () => onSavingChange(false),
      },
    );
  };

  return (
    <Form<DrawerFormValues>
      form={form}
      layout="vertical"
      initialValues={initialValues}
      onFinish={handleFinish}
      onValuesChange={() => {
        onDirtyChange(true);
        if (changePlugin.isError) {
          changePlugin.reset();
        }
      }}
      scrollToFirstError={{ block: 'center' }}
      disabled={changePlugin.isPending}
    >
      {changePlugin.error ? (
        <div className={styles.alert}>
          <ErrorAlert error={changePlugin.error} title={t('editor.saveFailed', { plugin })} />
        </div>
      ) : null}
      <Typography.Paragraph>{getDescription(definition)}</Typography.Paragraph>
      {effective ? (
        <section className={styles.current} aria-label={t('editor.current')}>
          <Typography.Text type="secondary">{t('editor.current')}</Typography.Text>
          <EffectivePluginResult plugin={effective} rateLimitBy={rateLimitBy} />
        </section>
      ) : null}
      {setting?.isOverriddenByEnforced ? (
        <Alert
          type="info"
          showIcon
          title={t('state.overriddenByEnforced')}
          className={styles.alert}
        />
      ) : null}
      {definition.name === KEY_AUTH && accessKeyCount === 0 ? (
        <Alert
          type="warning"
          showIcon
          title={t('editor.noKeysTitle')}
          description={t('editor.noKeysDescription')}
          action={
            <ButtonLink to={buildSitePath(scope.siteId, 'keys')} size="small">
              {t('editor.openKeys')}
            </ButtonLink>
          }
          className={styles.alert}
        />
      ) : null}
      {note ? <Alert type="info" showIcon title={note} className={styles.alert} /> : null}
      {definition.fields.length === 0 ? (
        <Typography.Paragraph type="secondary">{t('editor.noFields')}</Typography.Paragraph>
      ) : (
        <PluginConfigForm definition={definition} level={scope.level} namePath={[CONFIG_NAME]} />
      )}
      {definition.fields.length > 0 && definition.name !== IP_RESTRICTION ? (
        <Typography.Paragraph type="secondary">{t('editor.ownHelp')}</Typography.Paragraph>
      ) : null}
    </Form>
  );
}
