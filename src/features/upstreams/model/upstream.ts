export interface Upstream {
  id: number;
  name: string;
  /** 主机:端口 */
  targets: string[];
}

export interface UpstreamInput {
  name: string;
  targets: string[];
}

export const MAX_UPSTREAM_NAME_LENGTH = 63;
export const MAX_TARGETS = 32;

const NAME_PATTERN = /^[a-z0-9][a-z0-9-]{0,62}$/;
// 与后端相同:主机只能是小写字母、数字、_ . -,端口 1 到 65535
const TARGET_PATTERN = /^([a-z0-9](?:[a-z0-9_.-]{0,251}[a-z0-9])?):([0-9]{1,5})$/;
const MAX_PORT = 65535;

/** 小写字母、数字和连字符,最长 63 个字符 */
export function isValidUpstreamName(name: string): boolean {
  return NAME_PATTERN.test(name);
}

export function isValidTarget(target: string): boolean {
  const match = TARGET_PATTERN.exec(target);
  if (!match) {
    return false;
  }
  const port = Number(match[2]);
  return port >= 1 && port <= MAX_PORT;
}

export interface ParsedTargets {
  /** 去掉空行和重复后的地址 */
  targets: string[];
  invalidLines: string[];
  duplicateCount: number;
}

/** 多行文本,一行一个地址 */
export function parseTargetLines(text: string): ParsedTargets {
  const targets: string[] = [];
  const invalidLines: string[] = [];
  const seen = new Set<string>();
  let duplicateCount = 0;
  for (const line of text.split('\n')) {
    const target = line.trim();
    if (target === '') {
      continue;
    }
    if (!isValidTarget(target)) {
      invalidLines.push(target);
    } else if (seen.has(target)) {
      duplicateCount += 1;
    } else {
      seen.add(target);
      targets.push(target);
    }
  }
  return { targets, invalidLines, duplicateCount };
}

/** 名称或任意一个地址包含关键字。不区分大小写,与全局搜索相同 */
export function filterUpstreams(upstreams: readonly Upstream[], query: string): Upstream[] {
  const text = query.trim().toLowerCase();
  return upstreams.filter((upstream) =>
    [upstream.name, ...upstream.targets].some((item) => item.toLowerCase().includes(text)),
  );
}
