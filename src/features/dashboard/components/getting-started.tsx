import { PlusOutlined } from '@ant-design/icons';
import { Card, Flex, Steps, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { ROUTE_PATHS } from '@/shared/config/route-paths';
import { CREATE_INTENT_STATE } from '@/shared/hooks/use-create-intent';
import { ButtonLink } from '@/shared/ui/button-link';

import styles from './getting-started.module.css';

export interface GettingStartedProps {
  /** 已经登记了后端时,第一步算完成 */
  hasUpstreams: boolean;
  isAdmin: boolean;
}

function StepBody({ text, action }: { text: string; action: ReactNode }) {
  return (
    <Flex vertical gap={12} align="flex-start" className={styles.stepBody}>
      <span>{text}</span>
      {action}
    </Flex>
  );
}

/** 还没有站点时的三步引导:登记后端、新建站点并绑定域名、启用证书签发 */
export function GettingStarted({ hasUpstreams, isAdmin }: GettingStartedProps) {
  const { t } = useTranslation('dashboard');
  const current = hasUpstreams ? 1 : 0;
  return (
    <Card>
      <Typography.Title level={2} className={styles.title}>
        {t('setup.title')}
      </Typography.Title>
      <Typography.Paragraph type="secondary">{t('setup.description')}</Typography.Paragraph>
      <Steps
        orientation="vertical"
        current={current}
        items={[
          {
            title: t('setup.upstreamTitle'),
            content: (
              <StepBody
                text={t('setup.upstreamDescription')}
                action={
                  isAdmin ? (
                    <ButtonLink
                      to={ROUTE_PATHS.upstreams}
                      state={CREATE_INTENT_STATE}
                      type={current === 0 ? 'primary' : 'default'}
                      icon={<PlusOutlined aria-hidden />}
                    >
                      {t('actions.registerUpstream')}
                    </ButtonLink>
                  ) : (
                    <Typography.Text type="secondary">{t('setup.adminsOnly')}</Typography.Text>
                  )
                }
              />
            ),
          },
          {
            title: t('setup.siteTitle'),
            content: (
              <StepBody
                text={t('setup.siteDescription')}
                action={
                  <ButtonLink
                    to={ROUTE_PATHS.newSite}
                    type={current === 1 ? 'primary' : 'default'}
                    icon={<PlusOutlined aria-hidden />}
                  >
                    {t('actions.newSite')}
                  </ButtonLink>
                }
              />
            ),
          },
          {
            title: t('setup.certificateTitle'),
            content: (
              <StepBody
                text={t('setup.certificateDescription')}
                action={
                  isAdmin ? (
                    <ButtonLink to={ROUTE_PATHS.system}>{t('setup.checkSystem')}</ButtonLink>
                  ) : null
                }
              />
            ),
          },
        ]}
      />
    </Card>
  );
}
