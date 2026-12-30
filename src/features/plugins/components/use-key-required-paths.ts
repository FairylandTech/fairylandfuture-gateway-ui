import { useSiteEffectivePlugins } from '../api/plugin-queries';
import { getKeyRequiredPaths } from '../model/plugin-coverage';

/**
 * 最终需要访问密钥的规则的路径,包括从站点继承的。
 * 还在读取时 paths 是 undefined;读取失败时 hasError 为 true。
 */
export function useKeyRequiredPaths(
  siteId: number,
  ruleIds: readonly number[],
): { paths: string[] | undefined; hasError: boolean } {
  const { rules, error } = useSiteEffectivePlugins(siteId, ruleIds);
  return {
    paths: rules ? getKeyRequiredPaths(rules) : undefined,
    hasError: !rules && error !== null,
  };
}
