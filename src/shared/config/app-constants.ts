export const APP_NAME = 'FairylandFuture Gateway';

/** 管理 API 的地址前缀,与页面同源 */
export const API_BASE_PATH = '/api/v1';

/** manager 的 API 文档,在新标签页打开 */
export const API_DOCS_URL = '/ui/docs';

/** 这些前缀在管理域名上转给 manager,或者是静态资源,页面不能使用 */
export const RESERVED_PATH_PREFIXES = ['/api/', '/ui/', '/.well-known/', '/assets/', '/healthz'];
