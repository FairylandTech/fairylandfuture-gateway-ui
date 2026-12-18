export interface Release {
  /** 版本号 */
  number: number;
  /** 解压后的总字节数 */
  size: number;
  fileCount: number;
  /** 上传的 zip 的 SHA-256 */
  sha256: string;
  isCurrent: boolean;
  createdAt: string;
}

export interface PublishResult {
  release: Release;
  /** false 表示内容与正在使用的版本相同,没有新建版本(200) */
  isNew: boolean;
}

/** 上传的 zip 默认最大 200 MB,网关可以调整(RELEASE_MAX_UPLOAD),前端不知道实际的值 */
export const DEFAULT_MAX_UPLOAD_BYTES = 200 * 1024 * 1024;
/** 默认保留的版本数,网关可以调整(RELEASE_KEEP) */
export const DEFAULT_KEPT_RELEASES = 5;

export function isZipFile(file: { name: string; type: string }): boolean {
  return (
    file.name.toLowerCase().endsWith('.zip') ||
    file.type === 'application/zip' ||
    file.type === 'application/x-zip-compressed'
  );
}

/** 显示用的短哈希:开头和结尾各几位 */
export function shortenHash(hash: string, visible = 4): string {
  return hash.length <= visible * 2 + 1
    ? hash
    : `${hash.slice(0, visible)}…${hash.slice(-visible)}`;
}
