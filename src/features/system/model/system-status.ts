export type CertificateState = 'PENDING' | 'ACTIVE' | 'FAILED' | 'EXPIRED';

export interface AdminCertificate {
  domain: string;
  state: CertificateState;
  expiresAt: string | null;
  nextAttemptAt: string | null;
  lastError: string | null;
}

export interface AdminDomain {
  domain: string;
  /** 为空时不限制来源 IP */
  allow: string[];
  /** 还没有开始申请时为 null */
  certificate: AdminCertificate | null;
}

export interface SystemStatus {
  isKongReachable: boolean;
  isInSync: boolean;
  acme: {
    isEnabled: boolean;
    directory: string;
  };
  /** 没有设置管理域名时为 null */
  adminDomain: AdminDomain | null;
}

/** 顶栏的健康指示:Kong 无法连接最严重,其次是配置不一致 */
export type SystemHealth = 'healthy' | 'kongUnreachable' | 'outOfSync';

export function getSystemHealth(status: SystemStatus): SystemHealth {
  if (!status.isKongReachable) {
    return 'kongUnreachable';
  }
  if (!status.isInSync) {
    return 'outOfSync';
  }
  return 'healthy';
}

/** Let's Encrypt 的测试环境地址带 staging,其他测试用的证书机构(如 Pebble)也按测试环境处理 */
export function isStagingAcmeDirectory(directory: string): boolean {
  return /staging|pebble|test/i.test(directory);
}
