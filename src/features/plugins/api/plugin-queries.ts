import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { PluginPreviewInput, PluginScope, PluginSetting } from '../model/plugin';
import {
  deletePluginSetting,
  getEffectivePlugins,
  listPluginDefinitions,
  listPluginSettings,
  previewPluginChange,
  updatePluginSetting,
} from './plugin-api';

export const PLUGIN_QUERY_KEYS = {
  all: ['plugins'] as const,
  catalog: ['plugins', 'catalog'] as const,
  global: ['plugins', 'global'] as const,
  /** 一个站点和它的全部规则 */
  site: (siteId: number) => ['plugins', 'site', siteId] as const,
  siteSettings: (siteId: number) => ['plugins', 'site', siteId, 'settings'] as const,
  ruleSettings: (siteId: number, ruleId: number) =>
    ['plugins', 'site', siteId, 'rule', ruleId, 'settings'] as const,
  ruleEffective: (siteId: number, ruleId: number) =>
    ['plugins', 'site', siteId, 'rule', ruleId, 'effective'] as const,
};

function settingsKey(scope: PluginScope) {
  switch (scope.level) {
    case 'GLOBAL':
      return PLUGIN_QUERY_KEYS.global;
    case 'SITE':
      return PLUGIN_QUERY_KEYS.siteSettings(scope.siteId);
    case 'RULE':
      return PLUGIN_QUERY_KEYS.ruleSettings(scope.siteId, scope.ruleId);
  }
}

/** 插件的目录和字段定义。只随网关的版本变化 */
export function usePluginDefinitionsQuery() {
  return useQuery({
    queryKey: PLUGIN_QUERY_KEYS.catalog,
    queryFn: ({ signal }) => listPluginDefinitions(signal),
    staleTime: Infinity,
  });
}

/** 一层的显式设置。全局的只有管理员能读取,普通用户传 isEnabled: false */
export function usePluginSettingsQuery(
  scope: PluginScope,
  { isEnabled = true }: { isEnabled?: boolean } = {},
) {
  return useQuery({
    queryKey: settingsKey(scope),
    queryFn: ({ signal }) => listPluginSettings(scope, signal),
    enabled: isEnabled,
  });
}

/** 读取几条规则各自的设置,不使用缓存。删除规则前用来说明会丢掉什么 */
export function useReadRulePluginSettings(
  siteId: number,
): (ruleId: number) => Promise<PluginSetting[]> {
  const queryClient = useQueryClient();
  return (ruleId) =>
    queryClient.query({
      queryKey: PLUGIN_QUERY_KEYS.ruleSettings(siteId, ruleId),
      queryFn: ({ signal }) => listPluginSettings({ level: 'RULE', siteId, ruleId }, signal),
      staleTime: 0,
    });
}

export function useEffectivePluginsQuery(siteId: number, ruleId: number) {
  return useQuery({
    queryKey: PLUGIN_QUERY_KEYS.ruleEffective(siteId, ruleId),
    queryFn: ({ signal }) => getEffectivePlugins(siteId, ruleId, signal),
  });
}

export interface PluginChangeVariables {
  scope: PluginScope;
  name: string;
  /** mode 为 INHERIT 时删除这一层的设置 */
  input: PluginPreviewInput;
}

/** 覆盖、禁用或恢复继承。上级的变化会影响下级的最终结果,所以把下级一起标为过期 */
export function useChangePluginMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ scope, name, input }: PluginChangeVariables): Promise<void> => {
      if (input.mode === 'INHERIT') {
        await deletePluginSetting(scope, name);
      } else {
        await updatePluginSetting(scope, name, input);
      }
    },
    onSuccess: (_data, { scope }) =>
      queryClient.invalidateQueries({
        queryKey:
          scope.level === 'GLOBAL' ? PLUGIN_QUERY_KEYS.all : PLUGIN_QUERY_KEYS.site(scope.siteId),
      }),
  });
}

/** 预览影响。它是一次请求,不是可以随时重复的查询,所以由点击触发 */
export function usePreviewPluginMutation() {
  return useMutation({
    mutationFn: ({ scope, name, input }: PluginChangeVariables) =>
      previewPluginChange(scope, name, input),
  });
}
