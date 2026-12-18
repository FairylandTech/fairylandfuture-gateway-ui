export type CertificateState = 'PENDING' | 'ACTIVE' | 'FAILED' | 'EXPIRED';

/** 一个域名的证书。还没有开始申请的域名没有这一条,按 PENDING 处理 */
export interface Certificate {
  domain: string;
  state: CertificateState;
  expiresAt: string | null;
  nextAttemptAt: string | null;
  /** 最近一次失败的原因,由后端生成,原样显示 */
  lastError: string | null;
}

/**
 * 界面上区分的六种证书状态。带失败原因的 ACTIVE 是续期失败(旧证书还在用),
 * 带失败原因的 PENDING 是域名还没有解析到网关。
 */
export type CertificateStatus =
  'active' | 'renewalFailed' | 'pending' | 'dnsNotReady' | 'failed' | 'expired';

export const CERTIFICATE_STATUSES: readonly CertificateStatus[] = [
  'expired',
  'failed',
  'dnsNotReady',
  'renewalFailed',
  'pending',
  'active',
];

/** 手动重试的间隔,每个域名单独计算 */
export const RETRY_COOLDOWN_MS = 15 * 60 * 1000;

export function getCertificateStatus(
  certificate: Pick<Certificate, 'state' | 'lastError'> | undefined,
): CertificateStatus {
  if (!certificate) {
    return 'pending';
  }
  const hasError = certificate.lastError !== null && certificate.lastError !== '';
  switch (certificate.state) {
    case 'ACTIVE':
      return hasError ? 'renewalFailed' : 'active';
    case 'PENDING':
      return hasError ? 'dnsNotReady' : 'pending';
    case 'FAILED':
      return 'failed';
    case 'EXPIRED':
      return 'expired';
  }
}

/** 严重程度:数字越小越严重。EXPIRED 最严重,在列表里排在最前 */
export function getStatusSeverity(status: CertificateStatus): number {
  return CERTIFICATE_STATUSES.indexOf(status);
}

/** 需要处理:签发失败、已过期、域名没有解析好、续期失败 */
export function isAttentionStatus(status: CertificateStatus): boolean {
  return (
    status === 'expired' ||
    status === 'failed' ||
    status === 'dnsNotReady' ||
    status === 'renewalFailed'
  );
}

/** 有失败原因的证书可以手动重试(后端只重试 lastError 有值的) */
export function canRetryCertificate(certificate: Certificate | undefined): boolean {
  return (
    certificate !== undefined && certificate.lastError !== null && certificate.lastError !== ''
  );
}

export interface CertificateCounts {
  total: number;
  active: number;
  pending: number;
  failed: number;
  expired: number;
  renewalFailing: number;
  waitingDns: number;
  /** 需要处理的数量 */
  attention: number;
  /** 可以重试的数量(有失败原因) */
  retryable: number;
}

/**
 * 按域名统计证书状态。没有证书记录的域名算作等待签发,所以四种状态相加等于域名数。
 */
export function countCertificates(
  domains: readonly string[],
  certificates: ReadonlyMap<string, Certificate>,
): CertificateCounts {
  const counts: CertificateCounts = {
    total: domains.length,
    active: 0,
    pending: 0,
    failed: 0,
    expired: 0,
    renewalFailing: 0,
    waitingDns: 0,
    attention: 0,
    retryable: 0,
  };
  for (const domain of domains) {
    const certificate = certificates.get(domain);
    const status = getCertificateStatus(certificate);
    switch (status) {
      case 'active':
        counts.active += 1;
        break;
      case 'renewalFailed':
        counts.active += 1;
        counts.renewalFailing += 1;
        break;
      case 'pending':
        counts.pending += 1;
        break;
      case 'dnsNotReady':
        counts.pending += 1;
        counts.waitingDns += 1;
        break;
      case 'failed':
        counts.failed += 1;
        break;
      case 'expired':
        counts.expired += 1;
        break;
    }
    if (isAttentionStatus(status)) {
      counts.attention += 1;
    }
    if (canRetryCertificate(certificate)) {
      counts.retryable += 1;
    }
  }
  return counts;
}

export function indexCertificates(certificates: readonly Certificate[]): Map<string, Certificate> {
  return new Map(certificates.map((certificate) => [certificate.domain, certificate]));
}
