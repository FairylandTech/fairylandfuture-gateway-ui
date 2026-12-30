import type { FormInstance } from 'antd';

import { hasErrorCode, isApiError, readDetailText } from '@/shared/api/api-error';

import { SiteRulesChangedError } from '../model/site';
import type { RuleFormValues } from '../model/site-form';

export interface SiteFieldErrorText {
  /** 冲突或格式不正确的域名 */
  domains: (domains: string) => string;
  /** 域名数量超过上限 */
  domainLimit: (message: string) => string;
  externalRefConflict: (siteId: string) => string;
  upstreamUnknown: (name: string) => string;
}

/**
 * 规则在打开表单之后被别人增加或删除过。保存前自己能发现;
 * 读取之后又被删除的,网关返回 VALIDATION_FAILED,details 里有那条规则的编号。
 */
export function isRulesChangedError(error: unknown): boolean {
  return (
    error instanceof SiteRulesChangedError ||
    (hasErrorCode(error, 'VALIDATION_FAILED') && readDetailText(error, 'ruleId') !== undefined)
  );
}

function asStringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

/**
 * 网关返回的错误能对应到字段时,标在字段上。返回 true 表示已经标出。
 * - DOMAIN_CONFLICT、DOMAIN_INVALID、DOMAIN_LIMIT_EXCEEDED:域名
 * - EXTERNAL_REF_CONFLICT:外部标识
 * - UPSTREAM_NOT_FOUND:使用这个后端的规则
 */
export function applySiteErrorToFields(
  form: FormInstance,
  error: unknown,
  text: SiteFieldErrorText,
  describedMessage: string,
  { hasDomainsField }: { hasDomainsField: boolean },
): boolean {
  if (!isApiError(error)) {
    return false;
  }
  const details = error.details ?? {};
  switch (error.errorCode) {
    case 'DOMAIN_CONFLICT':
    case 'DOMAIN_INVALID': {
      if (!hasDomainsField) {
        return false;
      }
      form.setFields([
        { name: 'domainsText', errors: [text.domains(asStringList(details.domains).join(', '))] },
      ]);
      return true;
    }
    case 'DOMAIN_LIMIT_EXCEEDED': {
      if (!hasDomainsField) {
        return false;
      }
      form.setFields([{ name: 'domainsText', errors: [text.domainLimit(describedMessage)] }]);
      return true;
    }
    case 'EXTERNAL_REF_CONFLICT': {
      form.setFields([
        {
          name: 'externalRef',
          errors: [text.externalRefConflict(readDetailText(error, 'siteId') ?? '')],
        },
      ]);
      return true;
    }
    case 'UPSTREAM_NOT_FOUND': {
      const upstream = typeof details.upstream === 'string' ? details.upstream : '';
      const rules = (form.getFieldValue('rules') as RuleFormValues[] | undefined) ?? [];
      const fields = rules
        .map((rule, index) => ({ rule, index }))
        .filter(({ rule }) => rule.type === 'PROXY' && rule.upstream === upstream)
        .map(({ index }) => ({
          name: ['rules', index, 'upstream'],
          errors: [text.upstreamUnknown(upstream)],
        }));
      if (fields.length === 0) {
        return false;
      }
      form.setFields(fields);
      return true;
    }
    default:
      return false;
  }
}
