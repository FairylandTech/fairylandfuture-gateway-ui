import { isValidIpOrCidr } from '@/shared/lib/ip-address';
import { parseUniqueLines, type ParsedLines } from '@/shared/lib/lines';

import {
  CORS,
  IP_RESTRICTION,
  type PluginConfig,
  type PluginDefinition,
  type PluginField,
} from './plugin';

/** 白名单的三种选择:沿用上级(不提交)、清除上级的名单(提交 [])、使用指定的名单 */
export type AllowListMode = 'inherit' | 'clear' | 'list';

/** ip-restriction 表单里白名单的选择。它不是插件的字段,不提交 */
export const ALLOW_MODE_FIELD = 'allowMode';

/** 表单的值:名单是多行文本,数字没有填写时为 null */
export type PluginFormValues = Record<string, unknown>;

/** 只接受完整的来源,不支持通配和正则。与后端的 CorsConfig 相同 */
const ORIGIN_PATTERN =
  /^(https?):\/\/([a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*)(?::([0-9]{1,5}))?$/;
const HEADER_PATTERN = /^[A-Za-z0-9!#$%&'*+.^_`|~-]{1,100}$/;
const MAX_PORT = 65535;
export const ANY_ORIGIN = '*';

function isValidOrigin(line: string): boolean {
  if (line === ANY_ORIGIN) {
    return true;
  }
  const match = ORIGIN_PATTERN.exec(line.toLowerCase());
  if (!match) {
    return false;
  }
  const port = match[3];
  return port === undefined || (Number(port) >= 1 && Number(port) <= MAX_PORT);
}

/** 与后端保存的写法一致:小写,不带默认端口 */
function normalizeOrigin(line: string): string {
  const origin = line.toLowerCase();
  const match = ORIGIN_PATTERN.exec(origin);
  if (match?.[3] === undefined) {
    return origin;
  }
  const port = Number(match[3]);
  const host = `${match[1] ?? ''}://${match[2] ?? ''}`;
  return port === (match[1] === 'https' ? 443 : 80) ? host : `${host}:${String(port)}`;
}

/** 多行文本按字段的格式解析。不认识的字段不检查格式 */
export function parseFieldLines(plugin: string, field: string, text: string): ParsedLines {
  if (plugin === IP_RESTRICTION) {
    return parseUniqueLines(text, isValidIpOrCidr);
  }
  if (plugin === CORS) {
    return field === 'origins'
      ? parseUniqueLines(text, isValidOrigin, normalizeOrigin)
      : parseUniqueLines(text, (line) => HEADER_PATTERN.test(line));
  }
  return parseUniqueLines(text, () => true);
}

export function readText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function readNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function readList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

export function readAllowMode(values: PluginFormValues): AllowListMode {
  const mode = values[ALLOW_MODE_FIELD];
  return mode === 'clear' || mode === 'list' ? mode : 'inherit';
}

/** 一个字段在表单里的值。value 为 undefined 表示配置里没有这个字段 */
function toFormValue(field: PluginField, value: unknown): unknown {
  switch (field.type) {
    case 'STRING_LIST':
      return readList(value).join('\n');
    case 'ENUM_LIST':
      return readList(value);
    case 'INTEGER':
      return readNumber(value);
    case 'BOOLEAN':
      return value === true;
    case 'ENUM':
      return typeof value === 'string' ? value : undefined;
  }
}

/** 空表单。必填的和单选的字段填上默认值;可选的多选留空,表示不限制 */
export function createFormValues(definition: PluginDefinition): PluginFormValues {
  const values: PluginFormValues = {};
  for (const field of definition.fields) {
    const canUseDefault = field.isRequired || field.type !== 'ENUM_LIST';
    values[field.name] = toFormValue(field, canUseDefault ? field.defaultValue : undefined);
  }
  if (definition.name === IP_RESTRICTION) {
    values[ALLOW_MODE_FIELD] = 'inherit' satisfies AllowListMode;
  }
  return values;
}

/** 本层已有的配置。上级的配置不能填进来:保存后继承就变成覆盖了 */
export function configToFormValues(
  definition: PluginDefinition,
  config: PluginConfig,
): PluginFormValues {
  const values: PluginFormValues = {};
  for (const field of definition.fields) {
    const value = config[field.name];
    // 没有写单位等可选的单选时,后端按默认值处理
    values[field.name] = toFormValue(
      field,
      value === undefined && field.type === 'ENUM' ? field.defaultValue : value,
    );
  }
  if (definition.name === IP_RESTRICTION) {
    const allow = config.allow;
    values[ALLOW_MODE_FIELD] = (
      Array.isArray(allow) ? (allow.length > 0 ? 'list' : 'clear') : 'inherit'
    ) satisfies AllowListMode;
  }
  return values;
}

function toConfigValue(definition: PluginDefinition, field: PluginField, value: unknown): unknown {
  switch (field.type) {
    case 'STRING_LIST': {
      const { entries } = parseFieldLines(definition.name, field.name, readText(value));
      return entries.length > 0 ? entries : undefined;
    }
    case 'ENUM_LIST': {
      const selected = readList(value);
      // 全选与不填写的效果相同:允许全部方法
      const isUnrestricted =
        definition.name === CORS && field.options.every((option) => selected.includes(option));
      return selected.length > 0 && !isUnrestricted ? selected : undefined;
    }
    case 'INTEGER':
      return readNumber(value) ?? undefined;
    case 'BOOLEAN':
      return value === true || field.isRequired || field.defaultValue === true
        ? value === true
        : undefined;
    case 'ENUM':
      return typeof value === 'string' && value !== '' ? value : undefined;
  }
}

/**
 * 表单 → 提交的配置。没有填写的可选字段不出现:显式的 null、空的请求头和方法列表都会被后端拒绝。
 */
export function formValuesToConfig(
  definition: PluginDefinition,
  values: PluginFormValues,
): PluginConfig {
  const config: PluginConfig = {};
  for (const field of definition.fields) {
    const value = toConfigValue(definition, field, values[field.name]);
    if (value !== undefined) {
      config[field.name] = value;
    }
  }
  if (definition.name === IP_RESTRICTION) {
    const mode = readAllowMode(values);
    if (mode === 'clear') {
      config.allow = [];
    } else if (mode === 'inherit') {
      delete config.allow;
    }
  }
  return config;
}
