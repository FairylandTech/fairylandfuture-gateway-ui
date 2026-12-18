import { Alert, App, Button, Flex, Form, Modal, Progress, Select, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ErrorAlert } from '@/shared/ui/error-alert';

import { useMoveDomainsMutation, useSitesQuery } from '../api/site-queries';
import type { BatchProgress } from '../model/domain-bind';
import { MAX_DOMAINS_PER_REQUEST } from '../model/site';

export interface MoveDomainsModalProps {
  siteId: number;
  /** 要移动的域名。为空时对话框关闭 */
  domains: string[];
  onClose: () => void;
  onMoved: () => void;
}

/** 把域名移到另一个站点,证书一起移动。每一批全有或全无 */
export function MoveDomainsModal({ siteId, domains, onClose, onMoved }: MoveDomainsModalProps) {
  const { t } = useTranslation('sites');
  const { message } = App.useApp();
  const [form] = Form.useForm<{ targetSiteId?: number }>();
  const sitesQuery = useSitesQuery({ isEnabled: domains.length > 0 });
  const moveDomains = useMoveDomainsMutation(siteId);
  const [progress, setProgress] = useState<BatchProgress | null>(null);
  const targets = (sitesQuery.data ?? []).filter((site) => site.id !== siteId);
  const outcome = moveDomains.data;

  const handleClose = () => {
    if (moveDomains.isPending) {
      return;
    }
    moveDomains.reset();
    setProgress(null);
    form.resetFields();
    onClose();
  };

  const handleFinish = ({ targetSiteId }: { targetSiteId?: number }) => {
    if (targetSiteId === undefined) {
      return;
    }
    const target = targets.find((site) => site.id === targetSiteId);
    moveDomains.mutate(
      { targetSiteId, domains, onProgress: setProgress },
      {
        onSuccess: (result) => {
          if (result.error === undefined) {
            void message.success(
              t('domains.moved', { count: result.movedCount, site: target?.name ?? '' }),
            );
            moveDomains.reset();
            setProgress(null);
            form.resetFields();
            onMoved();
          }
        },
      },
    );
  };

  const title =
    domains.length === 1
      ? t('domains.moveTitle', { count: 1, domain: domains[0] })
      : t('domains.moveTitle', { count: domains.length });

  return (
    <Modal
      open={domains.length > 0}
      title={title}
      onCancel={handleClose}
      closable={!moveDomains.isPending}
      mask={{ closable: false }}
      destroyOnHidden
      footer={
        <Flex justify="flex-end" gap={8}>
          <Button onClick={handleClose} disabled={moveDomains.isPending}>
            {outcome?.error ? t('domains.close') : t('domains.cancel')}
          </Button>
          {outcome?.error ? null : (
            <Button
              type="primary"
              onClick={() => form.submit()}
              loading={moveDomains.isPending}
              disabled={targets.length === 0}
            >
              {t('domains.moveConfirm')}
            </Button>
          )}
        </Flex>
      }
    >
      <Flex vertical gap={16}>
        {outcome?.error ? (
          <>
            {outcome.movedCount > 0 ? (
              <Alert
                type="warning"
                showIcon
                title={t('domains.moveStopped', {
                  moved: outcome.movedCount,
                  total: domains.length,
                })}
              />
            ) : null}
            <ErrorAlert error={outcome.error} />
          </>
        ) : null}
        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
          disabled={moveDomains.isPending}
        >
          <Form.Item
            name="targetSiteId"
            label={t('domains.moveTarget')}
            rules={[{ required: true, message: t('domains.moveTargetRequired') }]}
            extra={sitesQuery.data && targets.length === 0 ? t('domains.noOtherSites') : undefined}
          >
            <Select<number>
              showSearch={{ optionFilterProp: 'searchText' }}
              loading={sitesQuery.isPending}
              placeholder={t('domains.moveTargetPlaceholder')}
              options={targets.map((site) => ({
                value: site.id,
                searchText: `${site.name} ${site.domains[0] ?? ''}`,
                label: (
                  <Flex justify="space-between" gap={16}>
                    <span>{site.name}</span>
                    <Typography.Text type="secondary" ellipsis>
                      {site.domains[0] ?? ''}
                    </Typography.Text>
                  </Flex>
                ),
              }))}
            />
          </Form.Item>
        </Form>
        <Typography.Paragraph type="secondary">{t('domains.moveDescription')}</Typography.Paragraph>
        {domains.length > MAX_DOMAINS_PER_REQUEST ? (
          <Typography.Paragraph type="secondary">{t('domains.moveBatches')}</Typography.Paragraph>
        ) : null}
        {progress && moveDomains.isPending ? (
          <Progress
            percent={
              progress.total === 0 ? 0 : Math.round((progress.completed / progress.total) * 100)
            }
            status="active"
            format={() =>
              t('domains.moveProgress', { completed: progress.completed, total: progress.total })
            }
          />
        ) : null}
      </Flex>
    </Modal>
  );
}
