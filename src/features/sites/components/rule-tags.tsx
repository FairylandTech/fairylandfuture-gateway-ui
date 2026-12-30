import { Flex, Tag, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { StatusTag } from '@/shared/ui/status-tag';

import { summarizeRules, type Site, type SiteRule } from '../model/site';

export interface RuleCountTagsProps {
  rules: readonly SiteRule[];
}

/** 列表里的规则:“静态 · 1”“转发 · 2” */
export function RuleCountTags({ rules }: RuleCountTagsProps) {
  const { t } = useTranslation('sites');
  const summary = summarizeRules(rules);
  return (
    <Flex vertical gap={4} align="flex-start">
      {summary.staticCount > 0 ? (
        <StatusTag
          status="ruleStatic"
          label={t('list.staticRules', { count: summary.staticCount })}
        />
      ) : null}
      {summary.proxyCount > 0 ? (
        <StatusTag status="ruleProxy" label={t('list.proxyRules', { count: summary.proxyCount })} />
      ) : null}
    </Flex>
  );
}

export interface AccessControlTagsProps {
  site: Pick<Site, 'ipAllow' | 'ipDeny' | 'rules'>;
}

/**
 * 列表里的访问控制:站点的 IP 名单,规则各自的访问密钥和限流。
 * 站点列表的接口只给出这些,看不到继承来的和其他插件,表格下面有说明。
 */
export function AccessControlTags({ site }: AccessControlTagsProps) {
  const { t } = useTranslation('sites');
  const summary = summarizeRules(site.rules);
  const tags = [
    site.ipAllow.length > 0 ? <StatusTag key="allow" status="accessIpAllowlist" /> : null,
    site.ipDeny.length > 0 ? <StatusTag key="deny" status="accessIpBlocklist" /> : null,
    summary.keyRequiredCount > 0 ? <StatusTag key="key" status="accessKey" /> : null,
    summary.rateLimitedCount > 0 ? <StatusTag key="rate" status="accessRateLimit" /> : null,
  ].filter(Boolean);
  if (tags.length === 0) {
    return <Typography.Text type="secondary">{t('list.accessNone')}</Typography.Text>;
  }
  return (
    <Flex vertical gap={4} align="flex-start">
      {tags}
    </Flex>
  );
}

export interface RuleOptionTagsProps {
  rule: SiteRule;
}

/** 概览里一条规则自己的选项。插件不在这里,它们可能来自站点或全局 */
export function RuleOptionTags({ rule }: RuleOptionTagsProps) {
  const { t } = useTranslation('sites');
  const tags: string[] = [];
  if (rule.type === 'STATIC') {
    if (rule.spaFallback) {
      tags.push(t('ruleOptions.spaFallback'));
    }
    if (rule.stripPrefix && rule.path !== '/') {
      tags.push(t('ruleOptions.stripPrefix'));
    }
  } else {
    if (rule.websocket) {
      tags.push(t('ruleOptions.websocket'));
    }
    if (rule.readTimeout !== null) {
      tags.push(t('ruleOptions.readTimeout', { seconds: rule.readTimeout }));
    }
  }
  return (
    <Flex gap={4} wrap>
      {tags.map((tag) => (
        <Tag key={tag} variant="outlined">
          {tag}
        </Tag>
      ))}
    </Flex>
  );
}
