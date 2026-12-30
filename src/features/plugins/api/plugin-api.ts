import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest } from '@/shared/api/http-client';
import { requireField } from '@/shared/api/response-fields';

import type {
  EffectiveOrigin,
  EffectivePlugin,
  EffectivePlugins,
  PluginDefinition,
  PluginField,
  PluginPreview,
  PluginPreviewInput,
  PluginScope,
  PluginSetting,
  PluginSettingInput,
  RuleChange,
} from '../model/plugin';

function toField(response: ApiSchemas['FieldResponse']): PluginField {
  return {
    name: requireField(response.name, 'fields.name'),
    type: requireField(response.type, 'fields.type'),
    description: response.description ?? '',
    isRequired: response.required ?? false,
    defaultValue: response.defaultValue,
    minimum: response.minimum ?? null,
    maximum: response.maximum ?? null,
    maxItems: response.maxItems ?? null,
    options: response.options ?? [],
  };
}

function toDefinition(response: ApiSchemas['PluginDefinitionResponse']): PluginDefinition {
  const name = requireField(response.name, 'name');
  return {
    name,
    title: response.title ?? name,
    description: response.description ?? '',
    levels: response.scopes ?? [],
    ruleTypes: response.ruleTypes ?? [],
    fields: (response.fields ?? []).map(toField),
  };
}

function toSetting(response: ApiSchemas['PluginConfigResponse']): PluginSetting {
  return {
    name: requireField(response.name, 'name'),
    mode: requireField(response.mode, 'mode') === 'DISABLED' ? 'DISABLED' : 'OVERRIDE',
    config: response.config ?? null,
    isEnforced: response.enforced ?? false,
    isOverriddenByEnforced: response.overriddenByEnforced ?? false,
    isGlobalDenyEnforced: response.globalDenyEnforced ?? false,
    updatedAt: response.updatedAt ?? null,
  };
}

/** ip-restriction 没有 source 和 enforced,两个名单的来源在 sources 里;其他插件相反 */
function toOrigin(response: ApiSchemas['EffectivePluginResponse']): EffectiveOrigin {
  if (response.sources) {
    return {
      kind: 'ipLists',
      allow: response.sources.allow ?? 'NONE',
      deny: response.sources.deny ?? [],
      isDenyEnforced: response.enforcedFields?.includes('deny') ?? false,
      globalDenyCount: response.globalDenyCount ?? 0,
    };
  }
  return {
    kind: 'single',
    source: response.source ?? 'NONE',
    isEnforced: response.enforced ?? false,
  };
}

function toEffectivePlugin(response: ApiSchemas['EffectivePluginResponse']): EffectivePlugin {
  return {
    name: requireField(response.name, 'plugins.name'),
    mode: response.mode ?? 'INHERIT',
    isEnabled: response.enabled ?? false,
    config: response.config ?? null,
    origin: toOrigin(response),
  };
}

function toRuleChange(response: ApiSchemas['RuleChangeResponse']): RuleChange {
  return {
    siteId: requireField(response.siteId, 'changes.siteId'),
    siteName: response.siteName ?? '',
    ruleId: requireField(response.ruleId, 'changes.ruleId'),
    path: requireField(response.path, 'changes.path'),
    plugins: (response.plugins ?? []).map((change) => ({
      name: requireField(change.name, 'changes.plugins.name'),
      impact: change.impact ?? 'CHANGED',
      before: toEffectivePlugin(requireField(change.before, 'changes.plugins.before')),
      after: toEffectivePlugin(requireField(change.after, 'changes.plugins.after')),
    })),
    rateLimitByBefore: response.rateLimitByBefore ?? null,
    rateLimitByAfter: response.rateLimitByAfter ?? null,
    httpRedirectStatusBefore: response.httpRedirectStatusBefore ?? null,
    httpRedirectStatusAfter: response.httpRedirectStatusAfter ?? null,
  };
}

function toRequest(input: PluginPreviewInput): ApiSchemas['PluginRequest'] {
  if (input.mode !== 'OVERRIDE') {
    // 禁用和恢复继承都不能带 config
    return { mode: input.mode };
  }
  return input.isEnforced === undefined
    ? { mode: 'OVERRIDE', config: input.config }
    : { mode: 'OVERRIDE', config: input.config, enforced: input.isEnforced };
}

function pluginsPath(scope: PluginScope): string {
  switch (scope.level) {
    case 'GLOBAL':
      return '/global/plugins';
    case 'SITE':
      return `/sites/${String(scope.siteId)}/plugins`;
    case 'RULE':
      return `/sites/${String(scope.siteId)}/rules/${String(scope.ruleId)}/plugins`;
  }
}

function pluginPath(scope: PluginScope, name: string): string {
  return `${pluginsPath(scope)}/${encodeURIComponent(name)}`;
}

/** 当前用户可以使用的插件,已经包括字段的定义 */
export async function listPluginDefinitions(signal?: AbortSignal): Promise<PluginDefinition[]> {
  const response = await apiRequest<ApiSchemas['PluginDefinitionResponse'][]>('/plugins', {
    signal,
  });
  return response.map(toDefinition);
}

/** 这一层的显式设置,不包括继承来的 */
export async function listPluginSettings(
  scope: PluginScope,
  signal?: AbortSignal,
): Promise<PluginSetting[]> {
  const response = await apiRequest<ApiSchemas['PluginConfigResponse'][]>(pluginsPath(scope), {
    signal,
  });
  return response.map(toSetting);
}

/** 规则最终生效的插件和来源。按数据库里的设置计算,不代表 Kong 的实时状态 */
export async function getEffectivePlugins(
  siteId: number,
  ruleId: number,
  signal?: AbortSignal,
): Promise<EffectivePlugins> {
  const response = await apiRequest<ApiSchemas['EffectivePluginsResponse']>(
    `${pluginsPath({ level: 'RULE', siteId, ruleId })}/effective`,
    { signal },
  );
  return {
    ruleId: requireField(response.ruleId, 'ruleId'),
    path: requireField(response.path, 'path'),
    type: requireField(response.type, 'type'),
    plugins: (response.plugins ?? []).map(toEffectivePlugin),
    rateLimitBy: response.rateLimitBy ?? null,
  };
}

/** 完整替换这一层的一个插件 */
export async function updatePluginSetting(
  scope: PluginScope,
  name: string,
  input: PluginSettingInput,
): Promise<PluginSetting> {
  return toSetting(
    await apiRequest<ApiSchemas['PluginConfigResponse']>(pluginPath(scope, name), {
      method: 'PUT',
      body: toRequest(input),
    }),
  );
}

/** 删除这一层的设置,恢复继承。没有设置时也成功 */
export async function deletePluginSetting(scope: PluginScope, name: string): Promise<void> {
  await apiRequest<undefined>(pluginPath(scope, name), { method: 'DELETE' });
}

/** 预览影响,不保存。每次调用都会写进操作日志,只在用户点击时调用 */
export async function previewPluginChange(
  scope: PluginScope,
  name: string,
  input: PluginPreviewInput,
): Promise<PluginPreview> {
  const response = await apiRequest<ApiSchemas['PluginPreviewResponse']>(
    `${pluginPath(scope, name)}/preview`,
    { method: 'POST', body: toRequest(input) },
  );
  return {
    affectedSiteCount: response.affectedSiteCount ?? 0,
    affectedRuleCount: response.affectedRuleCount ?? 0,
    relaxedRuleCount: response.relaxedRuleCount ?? 0,
    reviewRuleCount: response.reviewRuleCount ?? 0,
    isTruncated: response.truncated ?? false,
    changes: (response.changes ?? []).map(toRuleChange),
  };
}
