import { describe, expect, it } from 'vitest';

import { getSystemHealth, isStagingAcmeDirectory, type SystemStatus } from './system-status';

const HEALTHY: SystemStatus = {
  isKongReachable: true,
  isInSync: true,
  acme: { isEnabled: true, directory: 'acme://letsencrypt.org' },
  adminDomain: null,
};

describe('getSystemHealth', () => {
  it('Kong 无法连接优先于配置不一致', () => {
    expect(getSystemHealth(HEALTHY)).toBe('healthy');
    expect(getSystemHealth({ ...HEALTHY, isInSync: false })).toBe('outOfSync');
    expect(getSystemHealth({ ...HEALTHY, isKongReachable: false, isInSync: false })).toBe(
      'kongUnreachable',
    );
  });
});

describe('isStagingAcmeDirectory', () => {
  it.each([
    ['acme://letsencrypt.org/staging', true],
    ['https://acme-staging-v02.api.letsencrypt.org/directory', true],
    ['acme://letsencrypt.org', false],
    ['https://acme-v02.api.letsencrypt.org/directory', false],
  ])('%s → %s', (directory, expected) => {
    expect(isStagingAcmeDirectory(directory)).toBe(expected);
  });
});
