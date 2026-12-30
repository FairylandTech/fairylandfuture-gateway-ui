import { parseUniqueLines, type ParsedLines } from './lines';

/**
 * IP 或网段,与后端一致:IPv4 用点分十进制,网段前缀 0 到 32;IPv6 网段前缀 0 到 128。
 */
const IPV4_PATTERN = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?!$)|$)){4}$/;
const PREFIX_PATTERN = /^\d{1,3}$/;
const MAX_IPV4_PREFIX = 32;
const MAX_IPV6_PREFIX = 128;

function isValidIpv6(address: string): boolean {
  if (address.includes('[') || address.includes(']') || address.includes('%')) {
    return false;
  }
  try {
    // 只解析文本,不发出请求
    new URL(`http://[${address}]/`);
    return true;
  } catch {
    return false;
  }
}

export function isValidIpOrCidr(value: string): boolean {
  const parts = value.split('/');
  if (parts.length > 2) {
    return false;
  }
  const [address = '', prefixText] = parts;
  const isIpv6 = address.includes(':');
  if (isIpv6 ? !isValidIpv6(address) : !IPV4_PATTERN.test(address)) {
    return false;
  }
  if (prefixText === undefined) {
    return true;
  }
  if (!PREFIX_PATTERN.test(prefixText)) {
    return false;
  }
  return Number(prefixText) <= (isIpv6 ? MAX_IPV6_PREFIX : MAX_IPV4_PREFIX);
}

/** 多行文本,一行一个 IP 或网段 */
export function parseIpLines(text: string): ParsedLines {
  return parseUniqueLines(text, isValidIpOrCidr);
}
