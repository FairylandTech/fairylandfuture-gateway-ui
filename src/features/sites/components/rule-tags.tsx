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

/** 列表里的访问控制:IP 白名单、IP 黑名单、访问密钥、限流 */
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

/** 概览里一条规则的选项 */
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
    if (rule.requireKey) {
      tags.push(t('ruleOptions.requireKey'));
    }
    if (rule.websocket) {
      tags.push(t('ruleOptions.websocket'));
    }
    if (rule.readTimeout !== null) {
      tags.push(t('ruleOptions.readTimeout', { seconds: rule.readTimeout }));
    }
  }
  if (rule.rateLimit) {
    const parts = [
      rule.rateLimit.second !== null
        ? t('ruleOptions.rateSecond', { count: rule.rateLimit.second })
        : null,
      rule.rateLimit.minute !== null
        ? t('ruleOptions.rateMinute', { count: rule.rateLimit.minute })
        : null,
      rule.rateLimit.hour !== null
        ? t('ruleOptions.rateHour', { count: rule.rateLimit.hour })
        : null,
    ].filter((part): part is string => part !== null);
    tags.push(parts.join(' · '));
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
