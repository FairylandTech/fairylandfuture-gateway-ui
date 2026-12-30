import { useTranslation } from 'react-i18next';

import {
  CORS,
  IP_RESTRICTION,
  KEY_AUTH,
  RATE_LIMITING,
  REQUEST_SIZE_LIMITING,
  type PluginDefinition,
  type PluginField,
} from '../model/plugin';

/** 有翻译的插件 */
const PLUGIN_KEYS = {
  [IP_RESTRICTION]: 'ipRestriction',
  [KEY_AUTH]: 'keyAuth',
  [RATE_LIMITING]: 'rateLimiting',
  [CORS]: 'cors',
  [REQUEST_SIZE_LIMITING]: 'requestSize',
} as const;

/** 有翻译的字段 */
const FIELD_KEYS = [
  'ipRestriction.allow',
  'ipRestriction.deny',
  'rateLimiting.second',
  'rateLimiting.minute',
  'rateLimiting.hour',
  'cors.origins',
  'cors.methods',
  'cors.headers',
  'cors.exposedHeaders',
  'cors.credentials',
  'cors.maxAge',
  'requestSize.allowedPayloadSize',
  'requestSize.sizeUnit',
] as const;

const OPTION_KEYS = ['megabytes', 'kilobytes', 'bytes'] as const;

function getPluginKey(name: string) {
  return Object.hasOwn(PLUGIN_KEYS, name)
    ? PLUGIN_KEYS[name as keyof typeof PLUGIN_KEYS]
    : undefined;
}

/**
 * 插件和字段的文字。后端的名称和说明只有中文,认识的插件用语言文件里的;
 * 网关以后增加的插件显示后端的原文,仍然可以设置。
 */
export function usePluginText() {
  const { t } = useTranslation('plugins');

  const getTitle = (definition: Pick<PluginDefinition, 'name' | 'title'>): string => {
    const key = getPluginKey(definition.name);
    return key ? t(`catalog.${key}.title`) : definition.title;
  };

  const getDescription = (definition: PluginDefinition): string => {
    const key = getPluginKey(definition.name);
    return key ? t(`catalog.${key}.description`) : definition.description;
  };

  /** 使用前要知道的限制。不认识的插件没有 */
  const getNote = (definition: PluginDefinition): string | undefined => {
    const key = getPluginKey(definition.name);
    return key ? t(`catalog.${key}.note`) : undefined;
  };

  /** 设置在全局上时要特别注意的。只有部分插件有 */
  const getGlobalNote = ({ name }: PluginDefinition): string | undefined => {
    switch (name) {
      case RATE_LIMITING:
        return t('global.rateLimitingNote');
      case CORS:
        return t('global.corsNote');
      default:
        return undefined;
    }
  };

  const getField = (plugin: string, field: PluginField): { label: string; help: string } => {
    const key = FIELD_KEYS.find((item) => item === `${getPluginKey(plugin) ?? ''}.${field.name}`);
    return key
      ? { label: t(`fields.${key}.label`), help: t(`fields.${key}.help`) }
      : { label: field.name, help: field.description };
  };

  const getOption = (option: string): string => {
    const key = OPTION_KEYS.find((item) => item === option);
    return key ? t(`options.${key}`) : option;
  };

  return { getTitle, getDescription, getNote, getGlobalNote, getField, getOption };
}
