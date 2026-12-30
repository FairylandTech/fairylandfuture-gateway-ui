import { Alert, App, Badge, Button, Card, Flex, Form, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { buildSitePath } from '@/shared/config/route-paths';
import { useApiErrorText } from '@/shared/hooks/use-api-error-text';
import { useUnsavedChangesPrompt } from '@/shared/hooks/use-unsaved-changes-prompt';
import { ButtonLink } from '@/shared/ui/button-link';
import { ErrorAlert } from '@/shared/ui/error-alert';

import { useReloadSite, useUpdateSiteMutation } from '../api/site-queries';
import { SiteHasNoDomainsError } from '../model/domain-bind';
import { hasRuleSetChanged, SiteRulesChangedError, type Site } from '../model/site';
import {
  buildRulesUpdateInput,
  canUpdateSite,
  siteToRulesFormValues,
  type RulesFormValues,
} from '../model/site-form';
import { AccessControlFields } from './access-control-fields';
import { RulesCount, RulesEditor } from './rules-editor';
import { applySiteErrorToFields, isRulesChangedError } from './site-form-errors';
import styles from './site-form.module.css';

function getRuleIds(site: Site): number[] {
  return site.rules.map((rule) => rule.ruleId);
}

export interface SiteRulesFormProps {
  site: Site;
}

/** 修改规则与访问控制。保存时一次替换全部规则和访问控制设置 */
export function SiteRulesForm({ site }: SiteRulesFormProps) {
  const { t } = useTranslation('sites');
  const { message } = App.useApp();
  const describeError = useApiErrorText();
  const [form] = Form.useForm<RulesFormValues>();
  const [initialValues] = useState(() => siteToRulesFormValues(site));
  // 表单里的内容对应哪些规则。保存时与最新的比较,有增减就不能覆盖
  const [loadedRuleIds, setLoadedRuleIds] = useState(() => getRuleIds(site));
  const [isDirty, setIsDirty] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const updateSite = useUpdateSiteMutation(site.id);
  const reloadSite = useReloadSite(site.id);
  useUnsavedChangesPrompt(isDirty);

  const showSite = (latest: Site) => {
    form.setFieldsValue(siteToRulesFormValues(latest));
    setLoadedRuleIds(getRuleIds(latest));
    setIsDirty(false);
  };

  const handleFinish = (values: RulesFormValues) => {
    const buildInput = (latest: Site) => {
      if (hasRuleSetChanged(latest.rules, loadedRuleIds)) {
        throw new SiteRulesChangedError();
      }
      return buildRulesUpdateInput(latest, values);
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
      onFinish={handleFinish}
      onValuesChange={() => {
        setIsDirty(true);
        if (updateSite.isError) {
          updateSite.reset();
        }
      }}
      scrollToFirstError={{ block: 'center' }}
      disabled={updateSite.isPending}
    >
      <div className={styles.alerts}>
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
        {updateSite.error &&
        !hasRulesChanged &&
        !(updateSite.error instanceof SiteHasNoDomainsError) ? (
          <ErrorAlert error={updateSite.error} title={t('rulesPage.saveFailed')} />
        ) : null}
      </div>
      <div className={styles.sections}>
        <Card title={t('rules.title')} extra={<RulesCount />}>
          <RulesEditor />
        </Card>
        <Card title={t('access.title')}>
          <AccessControlFields />
        </Card>
      </div>
      <Flex justify="flex-end" align="center" gap={16} wrap className={styles.actions}>
        <Typography.Text type="secondary">{t('rulesPage.replaceNote')}</Typography.Text>
        {isDirty ? <Badge status="warning" text={t('rulesPage.unsaved')} /> : null}
        <Button
          type="primary"
          htmlType="submit"
          loading={updateSite.isPending}
          disabled={hasNoDomains}
        >
          {t('rulesPage.save')}
        </Button>
      </Flex>
    </Form>
  );
}
