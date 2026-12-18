import i18next, { type i18n as I18n, type Resource } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_LANGUAGE, LANGUAGES, type Language } from './language';

export type LocaleBundle = Record<Language, Record<string, unknown>>;

/**
 * 把各模块的语言文件合并成 i18next 的资源。每个模块一个命名空间,命名空间就是模块名。
 */
export function mergeLocaleBundles(bundles: Record<string, LocaleBundle>): Resource {
  const resources: Resource = {};
  for (const language of LANGUAGES) {
    resources[language] = {};
  }
  for (const [namespace, bundle] of Object.entries(bundles)) {
    for (const language of LANGUAGES) {
      const target = resources[language];
      if (target) {
        target[namespace] = bundle[language];
      }
    }
  }
  return resources;
}

/**
 * 语言只由地址决定,所以不使用语言检测插件。资源随代码一起打包,同步初始化,第一次渲染就有文案。
 */
export function createI18n(resources: Resource, language: Language): I18n {
  const instance = i18next.createInstance();
  void instance.use(initReactI18next).init({
    resources,
    lng: language,
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: LANGUAGES,
    ns: Object.keys(resources[DEFAULT_LANGUAGE] ?? {}),
    defaultNS: 'common',
    initAsync: false,
    interpolation: {
      // React 会转义文本
      escapeValue: false,
    },
    returnNull: false,
  });
  return instance;
}
