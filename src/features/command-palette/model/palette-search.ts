/** 搜索词:去掉首尾空白,转成小写。不区分大小写,按包含匹配 */
export function normalizeQuery(query: string): string {
  return query.trim().toLowerCase();
}

/** 在前端匹配页面和操作,按包含匹配。normalizedQuery 已经是小写 */
export function matchByText<T>(
  items: readonly T[],
  getText: (item: T) => string,
  normalizedQuery: string,
): T[] {
  return items.filter((item) => getText(item).toLowerCase().includes(normalizedQuery));
}
