import { describe, expect, it } from 'vitest';

import { isValidIpOrCidr } from './ip-address';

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
