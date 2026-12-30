import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  CloudUploadOutlined,
  ExclamationCircleFilled,
  LinkOutlined,
  SafetyCertificateOutlined,
  SyncOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Flex, Tabs, Tag, Typography } from 'antd';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

import { useIsAdmin } from '@/features/auth';
import {
  countCertificates,
  indexCertificates,
  useSiteCertificatesQuery,
} from '@/features/certificates';
import { buildSitePath, type SiteSection } from '@/shared/config/route-paths';
import { stripLanguagePrefix } from '@/shared/i18n/language';
import { LocalizedLink } from '@/shared/i18n/localized-link';
import { useLocalizedNavigate } from '@/shared/i18n/use-localized-navigate';
import { formatNumber } from '@/shared/lib/format';
import { useLanguage } from '@/shared/i18n/use-language';
import { MonoText } from '@/shared/ui/mono-text';

import type { Site } from '../model/site';
import styles from './site-header.module.css';

const SECTIONS: SiteSection[] = [
  'overview',
  'domains',
  'rules',
  'plugins',
  'releases',
  'keys',
  'settings',
];

function getActiveSection(pathname: string, siteId: number): SiteSection {
  const path = stripLanguagePrefix(pathname);
  return (
    SECTIONS.find((section) => section !== 'overview' && path === buildSitePath(siteId, section)) ??
    'overview'
  );
}

export interface SiteHeaderProps {
  site: Site;
}

/** 站点详情的页头:名称、需要处理的证书、所有者、域名和证书的数量、正在使用的版本,以及各个标签页 */
export function SiteHeader({ site }: SiteHeaderProps) {
  const { t } = useTranslation('sites');
  const isAdmin = useIsAdmin();
  const language = useLanguage();
  const navigate = useLocalizedNavigate();
  const { pathname } = useLocation();
  const certificatesQuery = useSiteCertificatesQuery(site.id);
  const counts = useMemo(
    () => countCertificates(site.domains, indexCertificates(certificatesQuery.data ?? [])),
    [site.domains, certificatesQuery.data],
  );
  const activeSection = getActiveSection(pathname, site.id);

  return (
    <header className={styles.siteHeader}>
      <Flex align="center" gap={12} wrap>
        <Typography.Title level={1} className={styles.title}>
          {site.name}
        </Typography.Title>
        {certificatesQuery.data && counts.attention > 0 ? (
          <LocalizedLink to={`${buildSitePath(site.id, 'domains')}?status=attention`}>
            <Tag variant="outlined" color="warning" icon={<ClockCircleOutlined aria-hidden />}>
              {t('detail.attention', { count: counts.attention })}
            </Tag>
          </LocalizedLink>
        ) : null}
      </Flex>
      <Flex gap={20} wrap className={styles.meta}>
        {isAdmin ? (
          <span>
            <UserOutlined aria-hidden /> {t('detail.owner')} <MonoText>{site.owner}</MonoText>
          </span>
        ) : null}
        <span>
          <LinkOutlined aria-hidden /> {t('detail.domains', { count: site.domains.length })}
        </span>
        {certificatesQuery.data ? (
          <Flex gap={12} wrap>
            <span>
              <SafetyCertificateOutlined aria-hidden /> {t('detail.certificates')}
            </span>
            <Typography.Text type="success">
              <CheckCircleOutlined aria-hidden />{' '}
              {t('detail.activeCount', { count: counts.active })}
            </Typography.Text>
            {counts.pending > 0 ? (
              <span className={styles.pending}>
                <SyncOutlined aria-hidden /> {t('detail.pendingCount', { count: counts.pending })}
              </span>
            ) : null}
            {counts.failed > 0 ? (
              <Typography.Text type="danger">
                <CloseCircleOutlined aria-hidden />{' '}
                {t('detail.failedCount', { count: counts.failed })}
              </Typography.Text>
            ) : null}
            {counts.expired > 0 ? (
              <Typography.Text type="danger">
                <ExclamationCircleFilled aria-hidden />{' '}
                {t('detail.expiredCount', { count: counts.expired })}
              </Typography.Text>
            ) : null}
          </Flex>
        ) : null}
        {site.currentRelease !== null ? (
          <span>
            <CloudUploadOutlined aria-hidden />{' '}
            {t('detail.releaseInUse', { number: site.currentRelease })}
          </span>
        ) : null}
      </Flex>
      <Tabs
        aria-label={t('detail.tabsLabel')}
        activeKey={activeSection}
        onChange={(key) => navigate(buildSitePath(site.id, key as SiteSection))}
        className={styles.tabs}
        items={SECTIONS.map((section) => ({
          key: section,
          label:
            section === 'domains' ? (
              <Flex align="center" gap={8}>
                {t('detail.tabs.domains')}
                <Tag variant="filled" className={styles.count}>
                  {formatNumber(site.domains.length, language)}
                </Tag>
              </Flex>
            ) : (
              t(`detail.tabs.${section}`)
            ),
        }))}
      />
    </header>
  );
}
