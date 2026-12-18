import { ArrowDownOutlined, BuildOutlined, EditOutlined, StopOutlined } from '@ant-design/icons';
import { Card, Col, Flex, Row, Tag, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { PageHeader } from '@/shared/ui/page-header';

import styles from './plugins-placeholder.module.css';

type InheritanceMode = 'inherit' | 'override' | 'disable';

const MODES: readonly InheritanceMode[] = ['inherit', 'override', 'disable'];

const MODE_ICONS: Record<InheritanceMode, ReactNode> = {
  inherit: <ArrowDownOutlined aria-hidden />,
  override: <EditOutlined aria-hidden />,
  disable: <StopOutlined aria-hidden />,
};

/**
 * 插件管理的预留页面:只说明以后会做什么。不调用接口,不提供配置。
 * 是否显示由 FEATURE_FLAGS.plugins 控制。
 */
export function PluginsPlaceholder() {
  const { t } = useTranslation('plugins');
  return (
    <>
      <PageHeader
        title={t('page.title')}
        tags={<Tag variant="outlined">{t('page.soon')}</Tag>}
        description={t('page.description')}
      />
      <Card>
        <Flex gap={16} align="flex-start">
          <BuildOutlined className={styles.icon} aria-hidden />
          <Flex vertical gap={16} className={styles.body}>
            <div>
              <Typography.Title level={2} className={styles.title}>
                {t('plan.title')}
              </Typography.Title>
              <Typography.Paragraph type="secondary" className={styles.description}>
                {t('plan.description')}
              </Typography.Paragraph>
            </div>
            <Row gutter={[16, 16]}>
              {MODES.map((mode) => (
                <Col key={mode} xs={24} md={8}>
                  <Card size="small" className={styles.mode}>
                    <Flex vertical gap={8}>
                      <Typography.Text strong>
                        {MODE_ICONS[mode]} {t(`modes.${mode}.title`)}
                      </Typography.Text>
                      <Typography.Text type="secondary">
                        {t(`modes.${mode}.description`)}
                      </Typography.Text>
                    </Flex>
                  </Card>
                </Col>
              ))}
            </Row>
          </Flex>
        </Flex>
      </Card>
    </>
  );
}
