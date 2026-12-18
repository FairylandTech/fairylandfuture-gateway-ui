/** 搜索词:去掉首尾空白,转成小写。不区分大小写,按包含匹配 */
export function normalizeQuery(query: string): string {
  return query.trim().toLowerCase();
}

export interface LimitedMatches<T> {
  /** 前 limit 个匹配的 */
  items: T[];
  /** 全部匹配的个数 */
  total: number;
}

/**
 * 按包含匹配,任意一段文字包含搜索词即可。搜索词为空时全部匹配。
 * normalizedQuery 已经是小写;getTexts 返回的文字在这里转成小写。
 */
export function matchByText<T>(
  items: readonly T[],
  getTexts: (item: T) => readonly string[],
  normalizedQuery: string,
  limit: number,
): LimitedMatches<T> {
  const matched: T[] = [];
  let total = 0;
  for (const item of items) {
    const isMatch =
      normalizedQuery === '' ||
      getTexts(item).some((text) => text.toLowerCase().includes(normalizedQuery));
    if (isMatch) {
      total += 1;
      if (matched.length < limit) {
        matched.push(item);
      }
    }
  }
  return { items: matched, total };
}
