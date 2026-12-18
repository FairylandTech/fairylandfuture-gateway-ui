import { describe, expect, it } from 'vitest';

import { normalizeDomain, parseDomainLines } from './domain-name';

describe('normalizeDomain', () => {
  it.each([
    ['api.example.com', 'api.example.com'],
    ['  WWW.Example.COM ', 'www.example.com'],
    ['例子.测试', 'xn--fsqu00a.xn--0zwm56d'],
    ['a-b.example.com', 'a-b.example.com'],
    ['xn--fsqu00a.xn--0zwm56d', 'xn--fsqu00a.xn--0zwm56d'],
  ])('接受 %s → %s', (input, expected) => {
    expect(normalizeDomain(input)).toBe(expected);
  });

  it.each([
    ['', '空'],
    ['*.example.com', '泛域名'],
    ['localhost', '只有一段'],
    ['example.com.', '以点结尾'],
    ['example..com', '空的段'],
    ['-api.example.com', '以连字符开头'],
    ['api-.example.com', '以连字符结尾'],
    ['bad_name.example.com', '下划线'],
    ['portal example net', '空格'],
    ['example.com:8080', '端口'],
    ['https://example.com', '协议'],
    ['example.com/path', '路径'],
    ['10.0.0.1', 'IP'],
    ['example.123', '最后一段是数字'],
    [`${'a'.repeat(64)}.com`, '一段超过 63 个字符'],
    [`${'a.'.repeat(126)}com`, '超过 253 个字符'],
  ])('拒绝 %s(%s)', (input) => {
    expect(normalizeDomain(input)).toBeNull();
  });
});

describe('parseDomainLines', () => {
  it('一行一个,规范化后去重,统计重复和格式不正确的行', () => {
    const parsed = parseDomainLines(
      'acme.portal.example.net\nglobex.portal.example.net\n\nACME.portal.example.net\nportal example net\nwww.example.com\n',
    );
    expect(parsed).toEqual({
      domains: ['acme.portal.example.net', 'globex.portal.example.net', 'www.example.com'],
      invalidLines: ['portal example net'],
      duplicateCount: 1,
    });
  });

  it('上万行时足够快', () => {
    const text = Array.from(
      { length: 16_000 },
      (_, index) => `site-${String(index)}.example.com`,
    ).join('\n');
    const started = performance.now();
    const parsed = parseDomainLines(text);
    expect(parsed.domains).toHaveLength(16_000);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});
