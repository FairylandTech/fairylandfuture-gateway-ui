/**
 * 域名的校验与后端一致:不支持泛域名;国际化域名转成 punycode;统一小写;
 * 每段 1 到 63 个字母、数字、连字符,不以连字符开头或结尾;至少两段;不以点结尾;总长不超过 253;
 * 最后一段不能全是数字。
 */
const MAX_DOMAIN_LENGTH = 253;
const MAX_LABEL_LENGTH = 63;
const LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
// 这些字符会让 URL 解析出别的东西(端口、路径、账号),不是域名的一部分
const FORBIDDEN_CHARACTERS = /[\s/\\:?#@[\]%*]/;

/** 规范化后的域名。格式不正确时返回 null */
export function normalizeDomain(input: string): string | null {
  const value = input.trim();
  if (value === '' || FORBIDDEN_CHARACTERS.test(value)) {
    return null;
  }
  let ascii: string;
  try {
    // URL 按 IDNA 把国际化域名转成 punycode
    ascii = new URL(`http://${value}`).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (ascii.length > MAX_DOMAIN_LENGTH || !ascii.includes('.') || ascii.endsWith('.')) {
    return null;
  }
  const labels = ascii.split('.');
  const isEveryLabelValid = labels.every(
    (label) => label.length <= MAX_LABEL_LENGTH && LABEL_PATTERN.test(label),
  );
  const lastLabel = labels[labels.length - 1] ?? '';
  if (!isEveryLabelValid || /^\d+$/.test(lastLabel)) {
    return null;
  }
  return ascii;
}

export interface ParsedDomainLines {
  /** 规范化、去掉重复后的域名,保持输入的顺序 */
  domains: string[];
  /** 格式不正确的行,原样保留 */
  invalidLines: string[];
  /** 重复的行数(规范化后相同的算重复) */
  duplicateCount: number;
}

/** 多行文本,一行一个域名。空行忽略 */
export function parseDomainLines(text: string): ParsedDomainLines {
  const domains: string[] = [];
  const invalidLines: string[] = [];
  const seen = new Set<string>();
  let duplicateCount = 0;
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (trimmed === '') {
      continue;
    }
    const domain = normalizeDomain(trimmed);
    if (domain === null) {
      invalidLines.push(trimmed);
    } else if (seen.has(domain)) {
      duplicateCount += 1;
    } else {
      seen.add(domain);
      domains.push(domain);
    }
  }
  return { domains, invalidLines, duplicateCount };
}

/** 非空的行数,不检查格式 */
export function countNonEmptyLines(text: string): number {
  let count = 0;
  for (const line of text.split('\n')) {
    if (line.trim() !== '') {
      count += 1;
    }
  }
  return count;
}
