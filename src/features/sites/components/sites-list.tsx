import { GlobalOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import {
  Card,
  Flex,
  Grid,
  Input,
  List,
  Select,
  Skeleton,
  Table,
  Typography,
  type TableProps,
} from 'antd';
import { useDeferredValue, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { useIsAdmin } from '@/features/auth';
import { buildSitePath, ROUTE_PATHS } from '@/shared/config/route-paths';
import { LocalizedLink } from '@/shared/i18n/localized-link';
import { ButtonLink } from '@/shared/ui/button-link';
import { DateTime } from '@/shared/ui/date-time';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { MonoText } from '@/shared/ui/mono-text';

import { useSitesQuery } from '../api/site-queries';
import {
  DEFAULT_SITE_FILTERS,
  filterSites,
  indexSites,
  isFiltered,
  parseSiteFilters,
  serializeSiteFilters,
  type AccessFilter,
  type RuleTypeFilter,
  type SiteFilters,
  type SiteMatch,
} from '../model/site-filters';
import { AccessControlTags, RuleCountTags } from './rule-tags';
import styles from './sites-list.module.css';

/** 列表里每个站点最多显示的域名 */
const LISTED_DOMAINS = 2;
/** 超过这么多行时使用虚拟滚动 */
const VIRTUAL_THRESHOLD = 100;
const VIRTUAL_HEIGHT = 640;

function SiteDomains({ match }: { match: SiteMatch }) {
  const { t } = useTranslation(['sites', 'status', 'common']);
  const { site, matchedDomains, matchedDomainCount } = match;
  if (site.domains.length === 0) {
    return <Typography.Text type="secondary">{t('list.noDomains')}</Typography.Text>;
  }
  // 按域名搜索到时,显示匹配到的域名
  const isDomainMatch = matchedDomainCount > 0;
  const shown = isDomainMatch ? matchedDomains : site.domains.slice(0, LISTED_DOMAINS);
  return (
    <Flex vertical gap={2}>
      {shown.map((domain) => (
        <MonoText key={domain} isEllipsis>
          {domain}
        </MonoText>
      ))}
      {isDomainMatch ? (
        matchedDomainCount > shown.length || site.domains.length > shown.length ? (
          <Typography.Text type="secondary">
            {t('list.matchedDomains', { count: matchedDomainCount })}
          </Typography.Text>
        ) : null
      ) : site.domains.length > shown.length ? (
        <Typography.Text type="secondary">
          {t('list.moreDomains', { count: site.domains.length - shown.length })}
        </Typography.Text>
      ) : null}
    </Flex>
  );
}

function SiteName({ match }: { match: SiteMatch }) {
  return (
    <Flex vertical gap={2}>
      <LocalizedLink to={buildSitePath(match.site.id)}>{match.site.name}</LocalizedLink>
      {match.site.externalRef ? (
        <MonoText type="secondary" isEllipsis>
          {match.site.externalRef}
        </MonoText>
      ) : null}
    </Flex>
  );
}

/**
 * 站点列表。GET /api/v1/sites 一次返回全部站点和它们的全部域名,搜索、筛选和排序都在前端完成。
 * 筛选条件写在地址里,刷新和分享链接后不丢。
 */
export function SitesList() {
  const { t } = useTranslation(['sites', 'status', 'common']);
  const isAdmin = useIsAdmin();
  const screens = Grid.useBreakpoint();
  const isCardLayout = screens.sm === false;
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseSiteFilters(searchParams);
  // 域名上万个时,输入不卡顿:先更新输入框,筛选稍后跟上
  const deferredQuery = useDeferredValue(filters.query);
  const sitesQuery = useSitesQuery();
  const sites = sitesQuery.data;

  const index = useMemo(() => indexSites(sites ?? []), [sites]);
  const { ruleType, access, owner, sort } = filters;
  const matches = useMemo(
    () => filterSites(index, { query: deferredQuery, ruleType, access, owner, sort }),
    [index, deferredQuery, ruleType, access, owner, sort],
  );
  const owners = useMemo(
    () =>
      [...new Set((sites ?? []).map((site) => site.owner))].sort((left, right) =>
        left.localeCompare(right),
      ),
    [sites],
  );

  const updateFilters = (changes: Partial<SiteFilters>) => {
    setSearchParams(serializeSiteFilters({ ...filters, ...changes }), { replace: true });
  };

  const columns: TableProps<SiteMatch>['columns'] = [
    {
      key: 'name',
      title: t('list.columns.name'),
      width: 240,
      sorter: true,
      sortOrder: filters.sort === 'name' ? 'ascend' : null,
      sortDirections: ['ascend'],
      render: (_, match) => <SiteName match={match} />,
    },
    {
      key: 'domains',
      title: t('list.columns.domains'),
      width: 300,
      render: (_, match) => <SiteDomains match={match} />,
    },
    {
      key: 'rules',
      title: t('list.columns.rules'),
      width: 150,
      render: (_, match) => <RuleCountTags rules={match.site.rules} />,
    },
    {
      key: 'access',
      title: t('list.columns.access'),
      width: 170,
      render: (_, match) => <AccessControlTags site={match.site} />,
    },
    ...(isAdmin
      ? [
          {
            key: 'owner',
            title: t('list.columns.owner'),
            width: 120,
            render: (_: unknown, match: SiteMatch) => <MonoText>{match.site.owner}</MonoText>,
          },
        ]
      : []),
    {
      key: 'modified',
      title: t('list.columns.modified'),
      width: 160,
      sorter: true,
      sortOrder: filters.sort === 'modified' ? 'descend' : null,
      sortDirections: ['descend'],
      render: (_, match) => <DateTime value={match.site.updatedAt} />,
    },
  ];

  const handleTableChange: TableProps<SiteMatch>['onChange'] = (_pagination, _filters, sorter) => {
    const order = Array.isArray(sorter) ? sorter[0] : sorter;
    updateFilters({ sort: order?.columnKey === 'modified' && order.order ? 'modified' : 'name' });
  };

  const toolbar = (
    <Flex gap={12} wrap className={styles.toolbar}>
      <Input
        allowClear
        prefix={<SearchOutlined aria-hidden />}
        placeholder={t('list.searchPlaceholder')}
        aria-label={t('list.searchPlaceholder')}
        value={filters.query}
        onChange={(event) => updateFilters({ query: event.target.value })}
        className={styles.search}
      />
      <Select<RuleTypeFilter>
        aria-label={t('list.ruleTypeLabel')}
        value={filters.ruleType}
        onChange={(ruleType) => updateFilters({ ruleType })}
        options={[
          { value: 'all', label: t('list.ruleTypeAll') },
          { value: 'PROXY', label: t('status:ruleProxy') },
          { value: 'STATIC', label: t('status:ruleStatic') },
        ]}
        className={styles.filter}
      />
      <Select<AccessFilter>
        aria-label={t('list.accessLabel')}
        value={filters.access}
        onChange={(access) => updateFilters({ access })}
        options={[
          { value: 'all', label: t('list.accessAll') },
          { value: 'with', label: t('list.accessWith') },
          { value: 'without', label: t('list.accessWithout') },
        ]}
        className={styles.filter}
      />
      {isAdmin ? (
        <Select<string>
          aria-label={t('list.ownerLabel')}
          value={filters.owner ?? ''}
          onChange={(owner) => updateFilters({ owner: owner === '' ? null : owner })}
          options={[
            { value: '', label: t('list.ownerAll') },
            ...owners.map((owner) => ({ value: owner, label: owner })),
          ]}
          showSearch
          className={styles.filter}
        />
      ) : null}
    </Flex>
  );

  if (sitesQuery.isPending) {
    return (
      <>
        {toolbar}
        <Card>
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      </>
    );
  }
  if (sitesQuery.isError) {
    return (
      <Card>
        <ErrorState
          title={t('list.errorTitle')}
          error={sitesQuery.error}
          onRetry={() => void sitesQuery.refetch()}
          isRetrying={sitesQuery.isFetching}
        />
      </Card>
    );
  }
  if (sitesQuery.data.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<GlobalOutlined aria-hidden />}
          title={t('list.emptyTitle')}
          description={t('list.emptyDescription')}
          action={
            <ButtonLink to={ROUTE_PATHS.newSite} type="primary" icon={<PlusOutlined aria-hidden />}>
              {t('list.newSite')}
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  const total = sitesQuery.data.length;
  const countText = isFiltered(filters)
    ? t('list.filteredCount', { count: matches.length, total })
    : t('list.count', { count: total });
  const footer = (
    <Flex justify="space-between" gap={16} wrap>
      <Typography.Text type="secondary">{countText}</Typography.Text>
      <Typography.Text type="secondary">{t('list.accessNote')}</Typography.Text>
    </Flex>
  );
  const noMatch = (
    <EmptyState
      icon={<SearchOutlined aria-hidden />}
      title={t('list.noMatchTitle')}
      description={t('list.noMatchDescription')}
      action={
        <Typography.Link
          onClick={() =>
            setSearchParams(serializeSiteFilters(DEFAULT_SITE_FILTERS), { replace: true })
          }
        >
          {t('common:actions.clearFilters')}
        </Typography.Link>
      }
    />
  );

  return (
    <>
      {toolbar}
      {isCardLayout ? (
        <List
          dataSource={matches}
          rowKey={(match) => match.site.id}
          locale={{ emptyText: noMatch }}
          footer={footer}
          renderItem={(match) => (
            <List.Item className={styles.cardItem}>
              <Card size="small" className={styles.card}>
                <Flex vertical gap={8}>
                  <Flex justify="space-between" gap={8}>
                    <SiteName match={match} />
                    {isAdmin ? <MonoText type="secondary">{match.site.owner}</MonoText> : null}
                  </Flex>
                  <SiteDomains match={match} />
                  <Flex gap={8} wrap>
                    <RuleCountTags rules={match.site.rules} />
                    <AccessControlTags site={match.site} />
                  </Flex>
                  <Typography.Text type="secondary">
                    <DateTime value={match.site.updatedAt} />
                  </Typography.Text>
                </Flex>
              </Card>
            </List.Item>
          )}
        />
      ) : (
        <Table<SiteMatch>
          size="middle"
          rowKey={(match) => match.site.id}
          columns={columns}
          dataSource={matches}
          pagination={false}
          onChange={handleTableChange}
          virtual={matches.length > VIRTUAL_THRESHOLD}
          scroll={matches.length > VIRTUAL_THRESHOLD ? { x: 1100, y: VIRTUAL_HEIGHT } : { x: 1100 }}
          locale={{ emptyText: noMatch }}
          footer={() => footer}
          className={styles.table}
        />
      )}
    </>
  );
}
