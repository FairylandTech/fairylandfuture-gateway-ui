/**
 * 证书按状态的数量。active、pending、failed、expired 相加等于域名数;
 * renewalFailing 包含在 active 里,waitingDns 包含在 pending 里。
 */
export interface CertificateTotals {
  active: number;
  pending: number;
  failed: number;
  expired: number;
  /** 证书有效,但最近一次续期失败 */
  renewalFailing: number;
  /** 域名还没有解析到网关 */
  waitingDns: number;
}

/** 管理员得到整个网关的,普通用户得到自己站点的。都不含管理域名 */
export interface Overview {
  sites: number;
  domains: number;
  /** 全部后端,不区分所有者 */
  upstreams: number;
  certificates: CertificateTotals;
}

/** 状态条上的四段,也是统计里的四个数字 */
export type CertificateSegment = 'active' | 'pending' | 'failed' | 'expired';

export const CERTIFICATE_SEGMENTS: readonly CertificateSegment[] = [
  'active',
  'pending',
  'failed',
  'expired',
];

/** 需要处理的证书:签发失败、已过期、续期失败、域名没有解析好。接口不返回总数,由这四项相加 */
export function countAttention(totals: CertificateTotals): number {
  return totals.failed + totals.expired + totals.renewalFailing + totals.waitingDns;
}

export function countCertificates(totals: CertificateTotals): number {
  return CERTIFICATE_SEGMENTS.reduce((sum, segment) => sum + totals[segment], 0);
}

/** 还没有站点时显示三步引导 */
export function isGatewayEmpty(overview: Overview): boolean {
  return overview.sites === 0;
}
