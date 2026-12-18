import { describe, expect, it } from 'vitest';

import { countAttention, countCertificates, isGatewayEmpty, type Overview } from './overview';

const OVERVIEW: Overview = {
  sites: 3,
  domains: 1251,
  upstreams: 2,
  certificates: {
    active: 1242,
    pending: 5,
    failed: 3,
    expired: 1,
    renewalFailing: 1,
    waitingDns: 3,
  },
};

describe('overview', () => {
  it('四种状态相加等于证书数;需要处理的是失败、过期、续期失败、未解析之和', () => {
    expect(countCertificates(OVERVIEW.certificates)).toBe(1251);
    expect(countAttention(OVERVIEW.certificates)).toBe(8);
  });

  it('没有站点时是空网关', () => {
    expect(isGatewayEmpty(OVERVIEW)).toBe(false);
    expect(isGatewayEmpty({ ...OVERVIEW, sites: 0 })).toBe(true);
  });
});
