import { DeleteOutlined, LockOutlined } from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Flex,
  Form,
  Input,
  Row,
  Select,
  Tag,
  Typography,
} from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useIsAdmin } from '@/features/auth';
import { useUsersQuery } from '@/features/users';
import { buildSitePath } from '@/shared/config/route-paths';
import { useApiErrorText } from '@/shared/hooks/use-api-error-text';
import { useUnsavedChangesPrompt } from '@/shared/hooks/use-unsaved-changes-prompt';
import { ButtonLink } from '@/shared/ui/button-link';
import { ErrorAlert } from '@/shared/ui/error-alert';

import { useUpdateSiteMutation } from '../api/site-queries';
import { SiteHasNoDomainsError } from '../model/domain-bind';
import { MAX_EXTERNAL_REF_LENGTH, MAX_SITE_NAME_LENGTH, type Site } from '../model/site';
import { buildSettingsUpdateInput, buildTransferInput, canUpdateSite } from '../model/site-form';
import { DeleteSiteModal } from './delete-site-modal';
import { applySiteErrorToFields } from './site-form-errors';
import styles from './site-settings.module.css';
import formStyles from './site-form.module.css';
import { SwitchField } from './switch-field';

interface GeneralFormValues {
  name: string;
  externalRef: string;
  forceHttps: boolean;
}

export interface SiteSettingsProps {
  site: Site;
  accessKeyCount: number | undefined;
  releaseCount: number | undefined;
}

/** 站点设置:名称、外部标识、HTTPS 跳转;转交所有者(管理员);删除站点 */
export function SiteSettings({ site, accessKeyCount, releaseCount }: SiteSettingsProps) {
  const { t } = useTranslation(['sites', 'common']);
  const { message, modal } = App.useApp();
  const describeError = useApiErrorText();
  const isAdmin = useIsAdmin();
  const usersQuery = useUsersQuery({ isEnabled: isAdmin });
  const [form] = Form.useForm<GeneralFormValues>();
  const [isDirty, setIsDirty] = useState(false);
  const [owner, setOwner] = useState(site.owner);
  const [isDeleting, setIsDeleting] = useState(false);
  const saveGeneral = useUpdateSiteMutation(site.id);
  const transfer = useUpdateSiteMutation(site.id);
  useUnsavedChangesPrompt(isDirty);

  const hasNoDomains =
    !canUpdateSite(site) ||
    saveGeneral.error instanceof SiteHasNoDomainsError ||
    transfer.error instanceof SiteHasNoDomainsError;

  const handleSave = (values: GeneralFormValues) => {
    saveGeneral.mutate((latest) => buildSettingsUpdateInput(latest, values), {
      onSuccess: (saved) => {
        void message.success(t('settings.saved'));
        form.setFieldsValue({
          name: saved.name,
          externalRef: saved.externalRef ?? '',
          forceHttps: saved.forceHttps,
        });
        setIsDirty(false);
      },
      onError: (error) => {
        applySiteErrorToFields(
          form,
          error,
          {
            domains: (domains) => domains,
            domainLimit: (text) => text,
            externalRefConflict: (siteId) => t('form.externalRefConflict', { siteId }),
            upstreamUnknown: (name) => name,
          },
          describeError(error).message,
          { hasDomainsField: false },
        );
      },
    });
  };

  const handleTransfer = () => {
    modal.confirm({
      title: t('settings.transferTitle', { site: site.name, owner }),
      content: t('settings.transferDescription', { owner }),
      okText: t('settings.transfer'),
      cancelText: t('domains.cancel'),
      onOk: () =>
        transfer
          .mutateAsync((latest) => buildTransferInput(latest, owner))
          .then((saved) => {
            void message.success(
              t('settings.transferred', { site: saved.name, owner: saved.owner }),
            );
          })
          .catch(() => undefined),
    });
  };

  const noDomainsAlert = hasNoDomains ? (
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
  ) : null;

  return (
    <Flex vertical gap={16}>
      {noDomainsAlert}
      <Card title={t('settings.general')}>
        <Form<GeneralFormValues>
          form={form}
          layout="vertical"
          initialValues={{
            name: site.name,
            externalRef: site.externalRef ?? '',
            forceHttps: site.forceHttps,
          }}
          onFinish={handleSave}
          onValuesChange={() => {
            setIsDirty(true);
            if (saveGeneral.isError) {
              saveGeneral.reset();
            }
          }}
          disabled={saveGeneral.isPending}
        >
          {saveGeneral.error && !(saveGeneral.error instanceof SiteHasNoDomainsError) ? (
            <div className={formStyles.alerts}>
              <ErrorAlert error={saveGeneral.error} title={t('settings.saveFailed')} />
            </div>
          ) : null}
          <Row gutter={16}>
            <Col xs={24} md={12}>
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
            <Col xs={24} md={12}>
              <Form.Item
                name="externalRef"
                label={
                  <>
                    {t('form.externalRef')}
                    <Typography.Text type="secondary" className={formStyles.optional}>
                      {t('common:state.optional')}
                    </Typography.Text>
                  </>
                }
                extra={t('settings.externalRefHelp')}
                rules={[{ max: MAX_EXTERNAL_REF_LENGTH, message: t('form.externalRefTooLong') }]}
              >
                <Input autoComplete="off" spellCheck={false} className={formStyles.mono} />
              </Form.Item>
            </Col>
          </Row>
          <SwitchField
            name="forceHttps"
            label={t('form.forceHttps')}
            help={t('form.forceHttpsHelp')}
          />
          <Button
            type="primary"
            htmlType="submit"
            loading={saveGeneral.isPending}
            disabled={hasNoDomains}
            className={styles.save}
          >
            {t('settings.save')}
          </Button>
        </Form>
      </Card>

      {isAdmin ? (
        <Card
          title={t('settings.owner')}
          extra={
            <Tag variant="outlined" icon={<LockOutlined aria-hidden />}>
              {t('settings.adminOnly')}
            </Tag>
          }
        >
          <Typography.Paragraph>{t('settings.ownerDescription')}</Typography.Paragraph>
          {transfer.error && !(transfer.error instanceof SiteHasNoDomainsError) ? (
            <div className={formStyles.alerts}>
              <ErrorAlert error={transfer.error} title={t('settings.transferFailed')} />
            </div>
          ) : null}
          <Flex gap={8} wrap>
            <Select<string>
              showSearch
              value={owner}
              onChange={setOwner}
              loading={usersQuery.isPending}
              aria-label={t('settings.owner')}
              options={(usersQuery.data ?? []).map((user) => ({
                value: user.name,
                label: user.name,
              }))}
              className={styles.ownerSelect}
            />
            <Button
              onClick={handleTransfer}
              disabled={owner === site.owner || hasNoDomains}
              loading={transfer.isPending}
            >
              {t('settings.transfer')}
            </Button>
          </Flex>
        </Card>
      ) : null}

      <Card
        title={<span className={styles.dangerTitle}>{t('settings.dangerZone')}</span>}
        className={styles.dangerCard}
      >
        <Flex justify="space-between" align="center" gap={24} wrap>
          <div className={styles.dangerText}>
            <Typography.Text strong>{t('settings.deleteTitle')}</Typography.Text>
            <Typography.Paragraph type="secondary" className={styles.dangerParagraph}>
              {t('settings.deleteSummary', { count: site.domains.length })}
            </Typography.Paragraph>
          </div>
          <Button danger icon={<DeleteOutlined aria-hidden />} onClick={() => setIsDeleting(true)}>
            {t('settings.delete')}
          </Button>
        </Flex>
      </Card>

      <DeleteSiteModal
        site={site}
        isOpen={isDeleting}
        onClose={() => setIsDeleting(false)}
        accessKeyCount={accessKeyCount}
        releaseCount={releaseCount}
      />
    </Flex>
  );
}
