import { Alert, App, Badge, Button, Card, Flex, Form, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  useInitialPluginsBuilder,
  usePluginTitle,
  useReadRulePluginSettings,
} from '@/features/plugins';
import { buildSitePath } from '@/shared/config/route-paths';
import { useApiErrorText } from '@/shared/hooks/use-api-error-text';
import { useScrollToError } from '@/shared/hooks/use-scroll-to-error';
import { useUnsavedChangesPrompt } from '@/shared/hooks/use-unsaved-changes-prompt';
import { ButtonLink } from '@/shared/ui/button-link';
import { ErrorAlert } from '@/shared/ui/error-alert';
import { MonoText } from '@/shared/ui/mono-text';

import { useReloadSite, useUpdateSiteMutation } from '../api/site-queries';
import { SiteHasNoDomainsError } from '../model/domain-bind';
import { hasRuleSetChanged, SiteRulesChangedError, type Site, type SiteRule } from '../model/site';
import {
  buildRulesUpdateInput,
  canUpdateSite,
  findReusedPaths,
  siteToRulesFormValues,
  type BuildInitialPlugins,
  type RulesFormValues,
} from '../model/site-form';
import { RulesCount, RulesEditor } from './rules-editor';
import {
  applySiteErrorToFields,
  isRulesChangedError,
  readPluginConflict,
} from './site-form-errors';
import styles from './site-form.module.css';

type LoadedRule = Pick<SiteRule, 'ruleId' | 'path'>;

/** 要删除、并且自己设置过插件的规则 */
interface RemovedRule {
  path: string;
  plugins: string[];
}

function getLoadedRules(site: Site): LoadedRule[] {
  return site.rules.map(({ ruleId, path }) => ({ ruleId, path }));
}

export interface SiteRulesFormProps {
  site: Site;
  /** 访问密钥的数量,还没有加载时为 undefined */
  accessKeyCount: number | undefined;
}

/** 修改规则。保存时一次替换全部规则;原有规则的插件保持不变,新增的规则一起提交它的插件 */
export function SiteRulesForm({ site, accessKeyCount }: SiteRulesFormProps) {
  const { t } = useTranslation('sites');
  const { message, modal } = App.useApp();
  const describeError = useApiErrorText();
  const [form] = Form.useForm<RulesFormValues>();
  const [initialValues] = useState(() => siteToRulesFormValues(site));
  // 表单里的内容对应哪些规则。保存时与最新的比较,有增减就不能覆盖
  const [loadedRules, setLoadedRules] = useState(() => getLoadedRules(site));
  const [isDirty, setIsDirty] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const updateSite = useUpdateSiteMutation(site.id);
  const reloadSite = useReloadSite(site.id);
  const convertPlugins = useInitialPluginsBuilder();
  const readRulePlugins = useReadRulePluginSettings(site.id);
  const getPluginTitle = usePluginTitle();
  const alertsRef = useScrollToError(updateSite.error);
  useUnsavedChangesPrompt(isDirty);

  const showSite = (latest: Site) => {
    form.setFieldsValue(siteToRulesFormValues(latest));
    setLoadedRules(getLoadedRules(latest));
    setIsDirty(false);
  };

  const save = (values: RulesFormValues) => {
    const buildInitialPlugins: BuildInitialPlugins = (value, ruleType) =>
      convertPlugins(value, { level: 'RULE', ruleType });
    const buildInput = (latest: Site) => {
      const loadedRuleIds = loadedRules.map((rule) => rule.ruleId);
      if (hasRuleSetChanged(latest.rules, loadedRuleIds)) {
        throw new SiteRulesChangedError();
      }
      return buildRulesUpdateInput(latest, values, buildInitialPlugins);
    };
    updateSite.mutate(buildInput, {
      onSuccess: (saved) => {
        void message.success(t('rulesPage.saved'));
        showSite(saved);
      },
      onError: (error) => {
        applySiteErrorToFields(
          form,
          error,
          {
            domains: (domains) => domains,
            domainLimit: (text) => text,
            externalRefConflict: (siteId) => siteId,
            upstreamUnknown: (name) => t('rules.upstreamUnknown', { name }),
          },
          describeError(error).message,
          { hasDomainsField: false },
        );
      },
    });
  };

  const findRemovedPlugins = async (values: RulesFormValues): Promise<RemovedRule[]> => {
    const removed = loadedRules.filter(
      (loaded) => !values.rules.some((rule) => rule.ruleId === loaded.ruleId),
    );
    const rules = await Promise.all(
      removed.map(async ({ ruleId, path }) => ({
        path,
        plugins: (await readRulePlugins(ruleId)).map((setting) => getPluginTitle(setting.name)),
      })),
    );
    return rules.filter((rule) => rule.plugins.length > 0);
  };

  /** 删除规则会一起删除它的插件设置,不能恢复。有设置时先列出来确认 */
  const handleFinish = async (values: RulesFormValues) => {
    let removedRules: RemovedRule[];
    setIsChecking(true);
    try {
      removedRules = await findRemovedPlugins(values);
    } catch (error) {
      void message.error(describeError(error).message);
      return;
    } finally {
      setIsChecking(false);
    }
    const reused = findReusedPaths(values.rules, loadedRules).filter((index) => {
      const rule = values.rules[index];
      return (
        (Array.isArray(rule?.initialPlugins) && rule.initialPlugins.length > 0) ||
        removedRules.some((removed) => removed.path === rule?.path.trim())
      );
    });
    if (reused.length > 0) {
      form.setFields(
        reused.map((index) => ({
          name: ['rules', index, 'path'],
          errors: [t('rulesPage.pathReused')],
        })),
      );
      return;
    }
    if (removedRules.length === 0) {
      save(values);
      return;
    }
    modal.confirm({
      title: t('rulesPage.removeTitle', { count: removedRules.length }),
      content: (
        <>
          <Typography.Paragraph>{t('rulesPage.removeDescription')}</Typography.Paragraph>
          <ul className={styles.noteList}>
            {removedRules.map((rule) => (
              <li key={rule.path}>
                <MonoText>{rule.path}</MonoText> · {rule.plugins.join(', ')}
              </li>
            ))}
          </ul>
        </>
      ),
      okText: t('rulesPage.removeConfirm'),
      okButtonProps: { danger: true },
      cancelText: t('form.cancel'),
      onOk: () => save(values),
    });
  };

  const handleReload = async () => {
    setIsReloading(true);
    try {
      showSite(await reloadSite());
      updateSite.reset();
    } catch (error) {
      void message.error(describeError(error).message);
    } finally {
      setIsReloading(false);
    }
  };

  const hasRulesChanged = isRulesChangedError(updateSite.error);
  const pluginConflict = readPluginConflict(updateSite.error);
  const pluginConflictAlert = pluginConflict ? (
    <Alert
      type="warning"
      showIcon
      role="alert"
      title={t('rulesPage.typeConflictTitle')}
      description={t('rulesPage.typeConflictDescription', {
        path: loadedRules.find((rule) => rule.ruleId === pluginConflict.ruleId)?.path ?? '',
        plugin: getPluginTitle(pluginConflict.plugin),
      })}
      action={
        <ButtonLink
          to={`${buildSitePath(site.id, 'plugins')}?rule=${String(pluginConflict.ruleId)}`}
          size="small"
        >
          {t('rulesPage.openPlugins')}
        </ButtonLink>
      }
    />
  ) : null;
  const hasNoDomains = !canUpdateSite(site) || updateSite.error instanceof SiteHasNoDomainsError;
  const noDomainsAlert = (
    <Alert
      type="warning"
      showIcon
      title={t('rulesPage.noDomainsTitle')}
      description={t('rulesPage.noDomainsDescription')}
      action={
        <ButtonLink to={buildSitePath(site.id, 'domains')} size="small">
          {t('rulesPage.addDomains')}
        </ButtonLink>
      }
    />
  );

  return (
    <Form<RulesFormValues>
      form={form}
      layout="vertical"
      initialValues={initialValues}
      onFinish={(values) => void handleFinish(values)}
      onValuesChange={() => {
        setIsDirty(true);
        if (updateSite.isError) {
          updateSite.reset();
        }
      }}
      scrollToFirstError={{ block: 'center' }}
      disabled={updateSite.isPending || isChecking}
    >
      <div ref={alertsRef} className={styles.alerts}>
        {hasNoDomains ? noDomainsAlert : null}
        {hasRulesChanged ? (
          <Alert
            type="warning"
            showIcon
            role="alert"
            title={t('rulesPage.changedTitle')}
            description={t('rulesPage.changedDescription')}
            action={
              <Button size="small" loading={isReloading} onClick={() => void handleReload()}>
                {t('rulesPage.reload')}
              </Button>
            }
          />
        ) : null}
        {pluginConflictAlert}
        {updateSite.error &&
        !hasRulesChanged &&
        !pluginConflict &&
        !(updateSite.error instanceof SiteHasNoDomainsError) ? (
          <ErrorAlert error={updateSite.error} title={t('rulesPage.saveFailed')} />
        ) : null}
      </div>
      <div className={styles.sections}>
        <Card title={t('rules.title')} extra={<RulesCount />}>
          <RulesEditor siteId={site.id} accessKeyCount={accessKeyCount} />
        </Card>
      </div>
      <Flex justify="flex-end" align="center" gap={16} wrap className={styles.actions}>
        <Typography.Text type="secondary">{t('rulesPage.replaceNote')}</Typography.Text>
        {isDirty ? <Badge status="warning" text={t('rulesPage.unsaved')} /> : null}
        <Button
          type="primary"
          htmlType="submit"
          loading={updateSite.isPending || isChecking}
          disabled={hasNoDomains}
        >
          {t('rulesPage.save')}
        </Button>
      </Flex>
    </Form>
  );
}
