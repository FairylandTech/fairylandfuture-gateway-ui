import {
  CORS,
  IP_RESTRICTION,
  KEY_AUTH,
  RATE_LIMITING,
  REQUEST_SIZE_LIMITING,
  type PluginConfig,
} from './plugin';
import { readList, readNumber, readText } from './plugin-form';

/** 配置的一项,翻译成一行文字。kind 对应 plugins:summary 里的文案 */
export type SummaryItem =
  | { kind: 'second' | 'minute' | 'hour'; count: number }
  | { kind: 'keyRequired' | 'allowCleared' | 'credentials' }
  | {
      kind: 'allow' | 'deny' | 'origins' | 'methods' | 'headers' | 'exposedHeaders';
      items: string[];
    }
  | { kind: 'maxAge'; count: number }
  | { kind: 'megabytes' | 'kilobytes' | 'bytes'; count: number }
  | { kind: 'raw'; field: string; text: string };

const CORS_LISTS = ['origins', 'methods', 'headers', 'exposedHeaders'] as const;

function summarizeUnknown(config: PluginConfig): SummaryItem[] {
  return Object.entries(config).map(([field, value]) => ({
    kind: 'raw',
    field,
    text: typeof value === 'string' ? value : JSON.stringify(value),
  }));
}

/**
 * 把配置转换成可以显示的几项。
 * isEffective 为 true 时是最终结果:空的白名单表示没有限制,不显示;本层的设置里它表示清除上级的名单。
 */
export function summarizeConfig(
  plugin: string,
  config: PluginConfig,
  { isEffective = false }: { isEffective?: boolean } = {},
): SummaryItem[] {
  const items: SummaryItem[] = [];
  switch (plugin) {
    case KEY_AUTH:
      return [{ kind: 'keyRequired' }];
    case RATE_LIMITING:
      for (const window of ['second', 'minute', 'hour'] as const) {
        const count = readNumber(config[window]);
        if (count !== null) {
          items.push({ kind: window, count });
        }
      }
      return items;
    case IP_RESTRICTION: {
      const allow = readList(config.allow);
      const deny = readList(config.deny);
      if (allow.length > 0) {
        items.push({ kind: 'allow', items: allow });
      } else if (Array.isArray(config.allow) && !isEffective) {
        items.push({ kind: 'allowCleared' });
      }
      if (deny.length > 0) {
        items.push({ kind: 'deny', items: deny });
      }
      return items;
    }
    case CORS: {
      for (const kind of CORS_LISTS) {
        const values = readList(config[kind]);
        if (values.length > 0) {
          items.push({ kind, items: values });
        }
      }
      if (config.credentials === true) {
        items.push({ kind: 'credentials' });
      }
      const maxAge = readNumber(config.maxAge);
      if (maxAge !== null) {
        items.push({ kind: 'maxAge', count: maxAge });
      }
      return items;
    }
    case REQUEST_SIZE_LIMITING: {
      const count = readNumber(config.allowedPayloadSize);
      const unit = readText(config.sizeUnit);
      return count === null
        ? []
        : [{ kind: unit === 'kilobytes' || unit === 'bytes' ? unit : 'megabytes', count }];
    }
    default:
      return summarizeUnknown(config);
  }
}
