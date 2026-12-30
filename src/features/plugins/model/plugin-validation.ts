import {
  CORS,
  IP_RESTRICTION,
  RATE_LIMITING,
  REQUEST_SIZE_LIMITING,
  type PluginDefinition,
  type PluginField,
  type PluginLevel,
} from './plugin';
import {
  ANY_ORIGIN,
  parseFieldLines,
  readAllowMode,
  readList,
  readNumber,
  readText,
  type PluginFormValues,
} from './plugin-form';

/** 字段的问题。code 对应 plugins:problems 里的文案 */
export type PluginProblem =
  | { code: 'required' }
  | { code: 'integer' }
  | { code: 'range'; min: number; max: number }
  | { code: 'tooMany'; max: number }
  | { code: 'invalidLines' }
  | { code: 'limitRequired' }
  | { code: 'limitOrder' }
  | { code: 'ipRequired' }
  | { code: 'allowRequired' }
  | { code: 'denyRequired' }
  | { code: 'anyOriginAlone' }
  | { code: 'anyOriginWithCredentials' }
  | { code: 'tooLarge'; max: number };

const LIMIT_FIELDS = ['second', 'minute', 'hour'] as const;

const MAX_REQUEST_BYTES = 1024 * 1024 * 1024;
const BYTES_PER_UNIT: Record<string, number> = {
  megabytes: 1024 * 1024,
  kilobytes: 1024,
  bytes: 1,
};

function validateInteger(field: PluginField, value: unknown): PluginProblem | null {
  const number = readNumber(value);
  if (number === null) {
    return field.isRequired ? { code: 'required' } : null;
  }
  if (!Number.isInteger(number)) {
    return { code: 'integer' };
  }
  const min = field.minimum ?? Number.MIN_SAFE_INTEGER;
  const max = field.maximum ?? Number.MAX_SAFE_INTEGER;
  return number < min || number > max ? { code: 'range', min, max } : null;
}

function validateLines(plugin: string, field: PluginField, value: unknown): PluginProblem | null {
  const { entries, invalidLines } = parseFieldLines(plugin, field.name, readText(value));
  if (invalidLines.length > 0) {
    return { code: 'invalidLines' };
  }
  if (field.maxItems !== null && entries.length > field.maxItems) {
    return { code: 'tooMany', max: field.maxItems };
  }
  return field.isRequired && entries.length === 0 ? { code: 'required' } : null;
}

/** 字段本身的限制,来自插件的定义 */
function validateByDefinition(
  plugin: string,
  field: PluginField,
  value: unknown,
): PluginProblem | null {
  switch (field.type) {
    case 'INTEGER':
      return validateInteger(field, value);
    case 'STRING_LIST':
      return validateLines(plugin, field, value);
    case 'ENUM':
      return field.isRequired && readText(value) === '' ? { code: 'required' } : null;
    case 'ENUM_LIST':
      return field.isRequired && readList(value).length === 0 ? { code: 'required' } : null;
    case 'BOOLEAN':
      return null;
  }
}

/** 至少填写一个;较长时间的次数不能小于较短时间的。后端出错时不说明是哪个字段,所以要在这里发现 */
function validateLimits(field: string, values: PluginFormValues): PluginProblem | null {
  const limits = LIMIT_FIELDS.map((name) => readNumber(values[name]));
  if (limits.every((limit) => limit === null)) {
    return field === LIMIT_FIELDS[0] ? { code: 'limitRequired' } : null;
  }
  const index = LIMIT_FIELDS.indexOf(field as (typeof LIMIT_FIELDS)[number]);
  const limit = limits[index] ?? null;
  const isOutOfOrder =
    limit !== null && limits.slice(0, index).some((shorter) => shorter !== null && shorter > limit);
  return isOutOfOrder ? { code: 'limitOrder' } : null;
}

function validateIpLists(
  field: string,
  values: PluginFormValues,
  level: PluginLevel,
): PluginProblem | null {
  const hasDeny = readText(values.deny).trim() !== '';
  if (level === 'GLOBAL') {
    return field === 'deny' && !hasDeny ? { code: 'denyRequired' } : null;
  }
  const allowMode = readAllowMode(values);
  if (field === 'allow') {
    return allowMode === 'list' && readText(values.allow).trim() === ''
      ? { code: 'allowRequired' }
      : null;
  }
  return allowMode === 'inherit' && !hasDeny ? { code: 'ipRequired' } : null;
}

function validateCors(field: string, values: PluginFormValues): PluginProblem | null {
  const origins = parseFieldLines(CORS, 'origins', readText(values.origins)).entries;
  if (!origins.includes(ANY_ORIGIN)) {
    return null;
  }
  if (field === 'origins' && origins.length > 1) {
    return { code: 'anyOriginAlone' };
  }
  return field === 'credentials' && values.credentials === true
    ? { code: 'anyOriginWithCredentials' }
    : null;
}

/** 上限是 1 GiB,字段定义里的最大值只对字节正确,要按单位换算 */
function validateRequestSize(field: string, values: PluginFormValues): PluginProblem | null {
  const size = readNumber(values.allowedPayloadSize);
  const bytesPerUnit = BYTES_PER_UNIT[readText(values.sizeUnit)] ?? BYTES_PER_UNIT.megabytes ?? 1;
  return field === 'allowedPayloadSize' && size !== null && size * bytesPerUnit > MAX_REQUEST_BYTES
    ? { code: 'tooLarge', max: MAX_REQUEST_BYTES / bytesPerUnit }
    : null;
}

function validateAcrossFields(
  plugin: string,
  field: string,
  values: PluginFormValues,
  level: PluginLevel,
): PluginProblem | null {
  switch (plugin) {
    case RATE_LIMITING:
      return validateLimits(field, values);
    case IP_RESTRICTION:
      return validateIpLists(field, values, level);
    case CORS:
      return validateCors(field, values);
    case REQUEST_SIZE_LIMITING:
      return validateRequestSize(field, values);
    default:
      return null;
  }
}

/** 一个字段的问题,没有时返回 null。与后端的校验一致,最终以后端的结果为准 */
export function findFieldProblem(
  definition: PluginDefinition,
  field: PluginField,
  values: PluginFormValues,
  level: PluginLevel,
): PluginProblem | null {
  // 没有选择“指定名单”时,输入框是隐藏的,里面的内容不提交
  const isIgnored =
    definition.name === IP_RESTRICTION &&
    field.name === 'allow' &&
    readAllowMode(values) !== 'list';
  if (isIgnored) {
    return null;
  }
  // 换算后太大比“超过最大值”更准确,先检查
  const isSizeField =
    definition.name === REQUEST_SIZE_LIMITING && field.name === 'allowedPayloadSize';
  const crossProblem = validateAcrossFields(definition.name, field.name, values, level);
  if (isSizeField && crossProblem) {
    return crossProblem;
  }
  return validateByDefinition(definition.name, field, values[field.name]) ?? crossProblem;
}

/** 这个字段变化后要重新检查的其他字段 */
export function getDependentFields(plugin: string, field: string): string[] {
  switch (plugin) {
    case RATE_LIMITING:
      return LIMIT_FIELDS.filter((name) => name !== field);
    case IP_RESTRICTION:
      return field === 'deny' ? ['allow', 'allowMode'] : ['allowMode'];
    case CORS:
      return field === 'credentials' ? ['origins'] : [];
    case REQUEST_SIZE_LIMITING:
      return field === 'allowedPayloadSize' ? ['sizeUnit'] : [];
    default:
      return [];
  }
}
