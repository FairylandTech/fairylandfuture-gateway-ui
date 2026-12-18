import { describe, expect, it } from 'vitest';

import {
  countCertificates,
  getCertificateStatus,
  getStatusSeverity,
  indexCertificates,
  type Certificate,
} from './certificate';

function certificate(
  domain: string,
  state: Certificate['state'],
  lastError: string | null = null,
): Certificate {
  return { domain, state, expiresAt: null, nextAttemptAt: null, lastError };
}

describe('getCertificateStatus', () => {
  it('带失败原因的 ACTIVE 是续期失败,带失败原因的 PENDING 是域名未解析', () => {
    expect(getCertificateStatus(certificate('a', 'ACTIVE'))).toBe('active');
    expect(getCertificateStatus(certificate('a', 'ACTIVE', 'renew failed'))).toBe('renewalFailed');
    expect(getCertificateStatus(certificate('a', 'PENDING'))).toBe('pending');
    expect(getCertificateStatus(certificate('a', 'PENDING', 'dns'))).toBe('dnsNotReady');
    expect(getCertificateStatus(certificate('a', 'FAILED', 'x'))).toBe('failed');
    expect(getCertificateStatus(certificate('a', 'EXPIRED'))).toBe('expired');
  });

  it('还没有证书记录的域名按等待签发处理', () => {
    expect(getCertificateStatus(undefined)).toBe('pending');
  });

  it('已过期最严重', () => {
    expect(getStatusSeverity('expired')).toBeLessThan(getStatusSeverity('failed'));
    expect(getStatusSeverity('failed')).toBeLessThan(getStatusSeverity('active'));
  });
});

describe('countCertificates', () => {
  it('四种状态相加等于域名数,续期失败包含在有效里,域名未解析包含在等待里', () => {
    const certificates = indexCertificates([
      certificate('a.example.com', 'ACTIVE'),
      certificate('b.example.com', 'ACTIVE', 'renew failed'),
      certificate('c.example.com', 'PENDING', 'dns'),
      certificate('d.example.com', 'FAILED', 'x'),
      certificate('e.example.com', 'EXPIRED', 'y'),
    ]);
    const counts = countCertificates(
      [
        'a.example.com',
        'b.example.com',
        'c.example.com',
        'd.example.com',
        'e.example.com',
        'new.example.com',
      ],
      certificates,
    );
    expect(counts).toEqual({
      total: 6,
      active: 2,
      pending: 2,
      failed: 1,
      expired: 1,
      renewalFailing: 1,
      waitingDns: 1,
      attention: 4,
      retryable: 4,
    });
    expect(counts.active + counts.pending + counts.failed + counts.expired).toBe(counts.total);
  });
});
