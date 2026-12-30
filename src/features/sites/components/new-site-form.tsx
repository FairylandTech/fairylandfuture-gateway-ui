import { Alert, App, Button, Card, Col, Flex, Form, Input, Row, Select, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useCurrentUser, useIsAdmin } from '@/features/auth';
import { InitialPluginsField, useInitialPluginsBuilder } from '@/features/plugins';
import { useUsersQuery } from '@/features/users';
import { hasErrorCode, readDetailText } from '@/shared/api/api-error';
import { buildSitePath, ROUTE_PATHS } from '@/shared/config/route-paths';
import { useApiErrorText } from '@/shared/hooks/use-api-error-text';
import { useScrollToError } from '@/shared/hooks/use-scroll-to-error';
import { useUnsavedChangesPrompt } from '@/shared/hooks/use-unsaved-changes-prompt';
import { LocalizedLink } from '@/shared/i18n/localized-link';
import { useLocalizedNavigate } from '@/shared/i18n/use-localized-navigate';
import { ButtonLink } from '@/shared/ui/button-link';
import { ErrorAlert } from '@/shared/ui/error-alert';

import { useCreateSiteMutation } from '../api/site-queries';
import { MAX_EXTERNAL_REF_LENGTH, MAX_SITE_NAME_LENGTH, type Site } from '../model/site';
import {
  buildNewSiteInput,
  createNewSiteFormValues,
  type BuildInitialPlugins,
  type NewSiteFormValues,
} from '../model/site-form';
import { DomainsCount, DomainsField } from './domains-field';
import { RulesCount, RulesEditor } from './rules-editor';
import { applySiteErrorToFields } from './site-form-errors';
import styles from './site-form.module.css';
import { SwitchField } from './switch-field';

/** 新建站点:基本信息、域名、规则,以及站点和每条规则的插件。一次提交 */
export function NewSiteForm() {
  const { t } = useTranslation(['sites', 'common']);
  const { message } = App.useApp();
  const describeError = useApiErrorText();
  const navigate = useLocalizedNavigate();
  const isAdmin = useIsAdmin();
  const currentUser = useCurrentUser();
  const usersQuery = useUsersQuery({ isEnabled: isAdmin });
  const [form] = Form.useForm<NewSiteFormValues>();
  const createSite = useCreateSiteMutation();
  const convertPlugins = useInitialPluginsBuilder();
  const [isDirty, setIsDirty] = useState(false);
  const [hasValidationErrors, setHasValidationErrors] = useState(false);
  const [createdSite, setCreatedSite] = useState<Site | null>(null);
  const [initialValues] = useState(() => createNewSiteFormValues(currentUser?.name));
  const alertsRef = useScrollToError(createSite.error);
  useUnsavedChangesPrompt(isDirty);

  // 创建成功后先放开离开页面的确认,再进入站点
  useEffect(() => {
    if (createdSite && !isDirty) {
      navigate(buildSitePath(createdSite.id));
    }
  }, [createdSite, isDirty, navigate]);

  const handleFinish = (values: NewSiteFormValues) => {
    setHasValidationErrors(false);
    const buildInitialPlugins: BuildInitialPlugins = (value, ruleType) =>
      convertPlugins(value, ruleType ? { level: 'RULE', ruleType } : { level: 'SITE' });
    createSite.mutate(buildNewSiteInput(values, { canChooseOwner: isAdmin, buildInitialPlugins }), {
      onSuccess: (site) => {
        void message.success(t('form.created', { name: site.name }));
        setIsDirty(false);
        setCreatedSite(site);
      },
      onError: (error) => {
        applySiteErrorToFields(
          form,
          error,
          {
            domains: (domains) => t('form.domainsConflict', { domains }),
            domainLimit: (text) => text,
            externalRefConflict: (siteId) => t('form.externalRefConflict', { siteId }),
            upstreamUnknown: (name) => t('rules.upstreamUnknown', { name }),
          },
          describeError(error).message,
          { hasDomainsField: true },
        );
      },
    });
  };

  const error = createSite.error;
  const conflictSiteId = hasErrorCode(error, 'EXTERNAL_REF_CONFLICT')
    ? (readDetailText(error, 'siteId') ?? null)
    : null;

  return (
    <Form<NewSiteFormValues>
      form={form}
      layout="vertical"
      initialValues={initialValues}
      onFinish={handleFinish}
      onFinishFailed={() => setHasValidationErrors(true)}
      onValuesChange={() => {
        setIsDirty(true);
        if (createSite.isError) {
          createSite.reset();
        }
      }}
      scrollToFirstError={{ block: 'center' }}
      disabled={createSite.isPending}
    >
      <div ref={alertsRef} className={styles.alerts}>
        {hasValidationErrors && !error ? (
          <Alert
            type="error"
            showIcon
            title={t('form.fixTitle')}
            description={t('form.fixDescription')}
          />
        ) : null}
        {error ? <ErrorAlert error={error} title={t('form.rejectedTitle')} /> : null}
        {conflictSiteId ? (
          <Typography.Paragraph className={styles.alerts}>
            <LocalizedLink to={buildSitePath(conflictSiteId)}>
              {t('form.openSite', { siteId: conflictSiteId })}
            </LocalizedLink>
          </Typography.Paragraph>
        ) : null}
      </div>

      <div className={styles.sections}>
        <Card title={t('form.basics')}>
          <Row gutter={16}>
            <Col xs={24} md={isAdmin ? 8 : 12}>
              <Form.Item
                name="name"
                label={t('form.name')}
                rules={[
                  { required: true, whitespace: true, message: t('form.nameRequired') },
                  { max: MAX_SITE_NAME_LENGTH, message: t('form.nameTooLong') },
                ]}
              >
                <Input autoComplete="off" />
              </Form.Item>
            </Col>
            <Col xs={24} md={isAdmin ? 8 : 12}>
              <Form.Item
                name="externalRef"
                label={
                  <>
                    {t('form.externalRef')}
                    <Typography.Text type="secondary" className={styles.optional}>
                      {t('common:state.optional')}
                    </Typography.Text>
                  </>
                }
                extra={t('form.externalRefHelp')}
                rules={[{ max: MAX_EXTERNAL_REF_LENGTH, message: t('form.externalRefTooLong') }]}
              >
                <Input autoComplete="off" spellCheck={false} className={styles.mono} />
              </Form.Item>
            </Col>
            {isAdmin ? (
              <Col xs={24} md={8}>
                <Form.Item name="owner" label={t('form.owner')} extra={t('form.ownerHelp')}>
                  <Select<string>
                    showSearch
                    loading={usersQuery.isPending}
                    options={(usersQuery.data ?? []).map((user) => ({
                      value: user.name,
                      label: user.name,
                    }))}
                  />
                </Form.Item>
              </Col>
            ) : null}
          </Row>
          <SwitchField
            name="forceHttps"
            label={t('form.forceHttps')}
            help={t('form.forceHttpsHelp')}
          />
        </Card>

        <Card title={t('form.domains')} extra={<DomainsCount />}>
          <DomainsField />
        </Card>

        <Card title={t('rules.title')} extra={<RulesCount />}>
          <RulesEditor accessKeyCount={0} />
        </Card>

        <Card title={t('form.sitePlugins')}>
          <InitialPluginsField
            target={{ level: 'SITE' }}
            name={['initialPlugins']}
            path={['initialPlugins']}
            targetLabel={t('form.wholeSite')}
            accessKeyCount={0}
          />
        </Card>
      </div>

      <Flex justify="flex-end" gap={8} className={styles.actions}>
        <ButtonLink to={ROUTE_PATHS.sites}>{t('form.cancel')}</ButtonLink>
        <Button type="primary" htmlType="submit" loading={createSite.isPending}>
          {t('form.create')}
        </Button>
      </Flex>
    </Form>
  );
}
