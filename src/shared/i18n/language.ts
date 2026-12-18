export const LANGUAGES = ['en', 'zh-CN'] as const;

export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'en';

/** 只有中文带前缀,英文在根路径 */
const LANGUAGE_PREFIXES: Record<Language, string> = {
  en: '',
  'zh-CN': '/zh-CN',
};

const ZH_CN_PREFIX_PATTERN = /^\/zh-CN(?=\/|$|\?|#)/i;

export function getLanguageFromPath(pathname: string): Language {
  return ZH_CN_PREFIX_PATTERN.test(pathname) ? 'zh-CN' : DEFAULT_LANGUAGE;
}

/** '/zh-CN/sites?q=a' → '/sites?q=a','/zh-CN' → '/' */
export function stripLanguagePrefix(path: string): string {
  const stripped = path.replace(ZH_CN_PREFIX_PATTERN, '');
  if (stripped === '' || stripped.startsWith('?') || stripped.startsWith('#')) {
    return `/${stripped}`;
  }
  return stripped;
}

/**
 * 给不带前缀的站内路径加上语言前缀。'/' 在中文下是 '/zh-CN',不带末尾的斜杠。
 */
export function addLanguagePrefix(path: string, language: Language): string {
  const prefix = LANGUAGE_PREFIXES[language];
  if (prefix === '') {
    return path;
  }
  if (path === '/' || path.startsWith('/?') || path.startsWith('/#')) {
    return `${prefix}${path.slice(1)}`;
  }
  return `${prefix}${path}`;
}

/** 切换语言就是替换地址的语言前缀,路径、查询参数和锚点保持不变 */
export function switchLanguageInPath(path: string, language: Language): string {
  return addLanguagePrefix(stripLanguagePrefix(path), language);
}

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}
