export interface SiteKey {
  id: number;
  name: string;
  /** 密钥的开头几位,只用来辨认 */
  prefix: string;
  createdAt: string;
}

/** 刚创建的访问密钥。key 是完整的密钥,只在创建时返回这一次,不要保存 */
export interface CreatedSiteKey {
  id: number;
  name: string;
  key: string;
}

export const MAX_SITE_KEY_NAME_LENGTH = 100;

/** 访问密钥的使用示例 */
export function buildSiteKeyExample(
  key: string,
  domain: string | undefined,
  path: string | undefined,
): string {
  const host = domain ?? 'your-site.example.com';
  return `curl -H "X-API-Key: ${key}" \\\n  https://${host}${path ?? '/'}`;
}
