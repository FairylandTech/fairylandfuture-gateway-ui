import {
  CloudServerOutlined,
  GlobalOutlined,
  LinkOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { Card, Col, Flex, Row, Statistic, theme, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/shared/i18n/use-language';
import { formatNumber } from '@/shared/lib/format';
import { useThemeExtras } from '@/shared/theme/use-theme-extras';
import { STATUS_TAG_PRESETS, type StatusTagName } from '@/shared/ui/status-tag-presets';

import {
  CERTIFICATE_SEGMENTS,
  countCertificates,
  type CertificateSegment,
  type Overview,
} from '../model/overview';
import styles from './overview-stats.module.css';

const SEGMENT_TAGS: Record<CertificateSegment, StatusTagName> = {
  active: 'certificateActive',
  pending: 'certificatePending',
  failed: 'certificateFailed',
  expired: 'certificateExpired',
};

function StatCard({ icon, title, value }: { icon: ReactNode; title: string; value: number }) {
  const language = useLanguage();
  return (
    <Card className={styles.card}>
      <Statistic
        title={
          <Flex align="center" gap={6}>
            {icon}
            {title}
          </Flex>
        }
        value={value}
        formatter={(count) => formatNumber(Number(count), language)}
      />
    </Card>
  );
}

function CertificatesCard({ overview }: { overview: Overview }) {
  const { t } = useTranslation(['dashboard', 'status']);
  const language = useLanguage();
  const { token } = theme.useToken();
  const extras = useThemeExtras();
  const totals = overview.certificates;
  const total = countCertificates(totals);
  // 文字的颜色;状态条上“已过期”用实心标签的颜色,与“签发失败”区分
  const colors: Record<CertificateSegment, string> = {
    active: token.colorSuccess,
    pending: token.colorInfo,
    failed: token.colorError,
    expired: token.colorError,
  };
  const barColors: Record<CertificateSegment, string> = { ...colors, expired: extras.errorSolid };

  return (
    <Card className={styles.card}>
      <Flex vertical gap={12}>
        <Flex justify="space-between" align="flex-end" gap={16} wrap>
          <Statistic
            title={
              <Flex align="center" gap={6}>
                <SafetyCertificateOutlined aria-hidden />
                {t('stats.certificates')}
              </Flex>
            }
            value={total}
            formatter={(count) => formatNumber(Number(count), language)}
          />
          <ul className={styles.counts}>
            {CERTIFICATE_SEGMENTS.map((segment) => {
              const Icon = STATUS_TAG_PRESETS[SEGMENT_TAGS[segment]].icon;
              return (
                <li key={segment} style={{ color: colors[segment] }}>
                  <Icon aria-hidden />
                  <span>{t(`status:${SEGMENT_TAGS[segment]}`)}</span>
                  <Typography.Text strong className={styles.count}>
                    {formatNumber(totals[segment], language)}
                  </Typography.Text>
                </li>
              );
            })}
          </ul>
        </Flex>
        {/* 数量已经用文字列出,状态条只是辅助,读屏时跳过 */}
        <div className={styles.bar} aria-hidden="true">
          {CERTIFICATE_SEGMENTS.filter((segment) => totals[segment] > 0).map((segment) => (
            <span
              key={segment}
              className={styles.segment}
              style={{ flexGrow: totals[segment], background: barColors[segment] }}
            />
          ))}
        </div>
      </Flex>
    </Card>
  );
}

export interface OverviewStatsProps {
  overview: Overview;
}

/** 站点、域名、后端的数量,以及证书按状态的数量 */
export function OverviewStats({ overview }: OverviewStatsProps) {
  const { t } = useTranslation('dashboard');
  return (
    <Row gutter={[16, 16]}>
      <Col xs={12} sm={8} xl={4}>
        <StatCard
          icon={<GlobalOutlined aria-hidden />}
          title={t('stats.sites')}
          value={overview.sites}
        />
      </Col>
      <Col xs={12} sm={8} xl={4}>
        <StatCard
          icon={<LinkOutlined aria-hidden />}
          title={t('stats.domains')}
          value={overview.domains}
        />
      </Col>
      <Col xs={24} sm={8} xl={4}>
        <StatCard
          icon={<CloudServerOutlined aria-hidden />}
          title={t('stats.upstreams')}
          value={overview.upstreams}
        />
      </Col>
      <Col xs={24} xl={12}>
        <CertificatesCard overview={overview} />
      </Col>
    </Row>
  );
}
