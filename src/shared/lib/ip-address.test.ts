import { describe, expect, it } from 'vitest';

import { isValidIpOrCidr, parseIpLines } from './ip-address';

describe('isValidIpOrCidr', () => {
  it.each([
    '203.0.113.9',
    '203.0.113.0/24',
    '0.0.0.0/0',
    '10.0.0.1/32',
    '2001:db8::/32',
    '::1',
    '2001:db8::1',
    '::ffff:192.0.2.1',
  ])('接受 %s', (value) => {
    expect(isValidIpOrCidr(value)).toBe(true);
  });

  it.each([
    '',
    '256.0.0.1',
    '10.0.0',
    '10.0.0.1/33',
    '10.0.0.1/',
    '10.0.0.1/x',
    '10.0.0.1/24/1',
    '2001:db8::/129',
    '2001:db8:::1',
    'example.com',
    '[::1]',
  ])('拒绝 %s', (value) => {
    expect(isValidIpOrCidr(value)).toBe(false);
  });
});

describe('parseIpLines', () => {
  it('去掉空行和重复,列出格式不正确的行', () => {
    expect(parseIpLines('203.0.113.9\n\n203.0.113.9\nbad\n2001:db8::/32')).toEqual({
      entries: ['203.0.113.9', '2001:db8::/32'],
      invalidLines: ['bad'],
    });
  });
});
