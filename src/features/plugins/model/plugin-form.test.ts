import { describe, expect, it } from 'vitest';

import type { PluginDefinition, PluginField } from './plugin';
import { configToFormValues, createFormValues, formValuesToConfig } from './plugin-form';
import { findFieldProblem } from './plugin-validation';
import { summarizeConfig } from './plugin-summary';

function field(name: string, type: PluginField['type'], extra: Partial<PluginField> = {}) {
  return {
    name,
    type,
    description: '',
    isRequired: false,
    defaultValue: undefined,
    minimum: null,
    maximum: null,
    maxItems: null,
    options: [],
    ...extra,
  } satisfies PluginField;
}

function definition(name: string, fields: PluginField[]): PluginDefinition {
  return {
    name,
    title: name,
    description: '',
    levels: ['GLOBAL', 'SITE', 'RULE'],
    ruleTypes: ['PROXY', 'STATIC'],
    fields,
  };
}

const MAX_INT = 2147483647;
const LIMIT = { minimum: 1, maximum: MAX_INT };
const RATE = definition('rate-limiting', [
  field('second', 'INTEGER', LIMIT),
  field('minute', 'INTEGER', LIMIT),
  field('hour', 'INTEGER', LIMIT),
]);
const IP = definition('ip-restriction', [
  field('allow', 'STRING_LIST', { maxItems: 200 }),
  field('deny', 'STRING_LIST', { maxItems: 200 }),
]);
const METHODS = ['GET', 'POST', 'PUT'];
const CORS = definition('cors', [
  field('origins', 'STRING_LIST', { isRequired: true, maxItems: 50 }),
  field('methods', 'ENUM_LIST', { options: METHODS, defaultValue: METHODS }),
  field('headers', 'STRING_LIST', { maxItems: 50 }),
  field('credentials', 'BOOLEAN', { defaultValue: false }),
  field('maxAge', 'INTEGER', { minimum: 0, maximum: 86400 }),
]);
const SIZE = definition('request-size-limiting', [
  field('allowedPayloadSize', 'INTEGER', {
    isRequired: true,
    defaultValue: 128,
    minimum: 1,
    maximum: 1073741824,
  }),
  field('sizeUnit', 'ENUM', {
    defaultValue: 'megabytes',
    options: ['megabytes', 'kilobytes', 'bytes'],
  }),
]);
const KEY = definition('key-auth', []);

function problem(
  plugin: PluginDefinition,
  name: string,
  values: Record<string, unknown>,
  level: 'GLOBAL' | 'SITE' = 'SITE',
) {
  const target = plugin.fields.find((item) => item.name === name);
  return findFieldProblem(plugin, target!, { ...createFormValues(plugin), ...values }, level);
}

describe('表单 → 配置', () => {
  it('没有填写的可选字段不提交', () => {
    expect(formValuesToConfig(RATE, { second: 10, minute: null })).toEqual({ second: 10 });
    expect(
      formValuesToConfig(CORS, { ...createFormValues(CORS), origins: 'https://a.example.com' }),
    ).toEqual({ origins: ['https://a.example.com'] });
    expect(formValuesToConfig(KEY, {})).toEqual({});
  });

  it('跨域:来源按浏览器的写法去重,全选方法等于不限制', () => {
    expect(
      formValuesToConfig(CORS, {
        origins: 'https://App.example.com:443\nhttps://app.example.com\nhttp://b.test:8080\n',
        methods: ['PUT', 'GET', 'POST'],
        headers: 'X-API-Key\n\n',
        credentials: true,
        maxAge: 0,
      }),
    ).toEqual({
      origins: ['https://app.example.com', 'http://b.test:8080'],
      headers: ['X-API-Key'],
      credentials: true,
      maxAge: 0,
    });
    expect(formValuesToConfig(CORS, { origins: '*', methods: ['GET'] })).toEqual({
      origins: ['*'],
      methods: ['GET'],
    });
  });

  it('IP 白名单:继承时不提交,清空时提交 []', () => {
    const deny = '203.0.113.9';
    expect(formValuesToConfig(IP, { allowMode: 'inherit', allow: '10.0.0.1', deny })).toEqual({
      deny: [deny],
    });
    expect(formValuesToConfig(IP, { allowMode: 'clear', allow: '10.0.0.1', deny: '' })).toEqual({
      allow: [],
    });
    expect(formValuesToConfig(IP, { allowMode: 'list', allow: '10.0.0.0/8\n10.0.0.0/8' })).toEqual({
      allow: ['10.0.0.0/8'],
    });
  });
});

describe('配置 → 表单', () => {
  it('空表单填上默认值,可选的多选留空', () => {
    expect(createFormValues(SIZE)).toEqual({ allowedPayloadSize: 128, sizeUnit: 'megabytes' });
    expect(createFormValues(CORS)).toMatchObject({ origins: '', methods: [], credentials: false });
    expect(createFormValues(IP)).toEqual({ allowMode: 'inherit', allow: '', deny: '' });
  });

  it.each([
    [RATE, { minute: 300 }],
    [IP, { allow: [], deny: ['203.0.113.9'] }],
    [IP, { deny: ['203.0.113.9', '10.0.0.0/8'] }],
    [IP, { allow: ['10.0.0.0/8'] }],
    [CORS, { origins: ['*'], methods: ['GET'], maxAge: 600 }],
    [SIZE, { allowedPayloadSize: 5, sizeUnit: 'kilobytes' }],
    [KEY, {}],
  ])('原样打开再保存,内容不变 %#', (plugin, config) => {
    expect(formValuesToConfig(plugin, configToFormValues(plugin, config))).toEqual(config);
  });
});

describe('校验', () => {
  it('限流:至少一项,是正整数,较长时间的不能更小', () => {
    expect(problem(RATE, 'second', {})).toEqual({ code: 'limitRequired' });
    expect(problem(RATE, 'minute', {})).toBeNull();
    expect(problem(RATE, 'second', { second: 0 })).toEqual({ code: 'range', min: 1, max: MAX_INT });
    expect(problem(RATE, 'second', { second: 1.5 })).toEqual({ code: 'integer' });
    expect(problem(RATE, 'minute', { second: 10, minute: 9 })).toEqual({ code: 'limitOrder' });
    expect(problem(RATE, 'hour', { second: 10, hour: 9 })).toEqual({ code: 'limitOrder' });
    expect(problem(RATE, 'hour', { second: 10, minute: 10, hour: 10 })).toBeNull();
  });

  it('IP 名单:两个都没有填写时提示;全局只能填不为空的黑名单', () => {
    expect(problem(IP, 'deny', {})).toEqual({ code: 'ipRequired' });
    expect(problem(IP, 'deny', { allowMode: 'clear' })).toBeNull();
    expect(problem(IP, 'allow', { allowMode: 'list' })).toEqual({ code: 'allowRequired' });
    expect(problem(IP, 'allow', { allowMode: 'inherit', allow: 'bad' })).toBeNull();
    expect(problem(IP, 'deny', { deny: '10.0.0.0/33' })).toEqual({ code: 'invalidLines' });
    expect(problem(IP, 'deny', {}, 'GLOBAL')).toEqual({ code: 'denyRequired' });
    const many = Array.from(
      { length: 201 },
      (_, index) => `10.0.${String(index >> 8)}.${String(index & 255)}`,
    );
    expect(problem(IP, 'deny', { deny: many.join('\n') })).toEqual({ code: 'tooMany', max: 200 });
    expect(problem(IP, 'deny', { deny: many.slice(1).join('\n') })).toBeNull();
  });

  it.each([
    ['https://app.example.com', null],
    ['http://localhost:3000', null],
    ['*', null],
    ['', { code: 'required' }],
    ['https://*.example.com', { code: 'invalidLines' }],
    ['app.example.com', { code: 'invalidLines' }],
    ['https://app.example.com/', { code: 'invalidLines' }],
    ['https://app.example.com:70000', { code: 'invalidLines' }],
    ['*\nhttps://app.example.com', { code: 'anyOriginAlone' }],
  ])('跨域的来源 %j', (origins, expected) => {
    expect(problem(CORS, 'origins', { origins })).toEqual(expected);
  });

  it('允许凭据时来源不能是 *', () => {
    expect(problem(CORS, 'credentials', { origins: '*', credentials: true })).toEqual({
      code: 'anyOriginWithCredentials',
    });
    expect(problem(CORS, 'headers', { headers: 'X-Key: 1' })).toEqual({ code: 'invalidLines' });
  });

  it.each([
    [1024, 'megabytes', null],
    [1025, 'megabytes', { code: 'tooLarge', max: 1024 }],
    [1048577, 'kilobytes', { code: 'tooLarge', max: 1048576 }],
    [1073741824, 'bytes', null],
    [null, 'bytes', { code: 'required' }],
  ])('请求大小按单位换算 %s %s', (allowedPayloadSize, sizeUnit, expected) => {
    expect(problem(SIZE, 'allowedPayloadSize', { allowedPayloadSize, sizeUnit })).toEqual(expected);
  });

  it('不认识的插件只按字段的定义检查,可以提交', () => {
    const unknown = definition('new-plugin', [
      field('names', 'STRING_LIST', { isRequired: true, maxItems: 2 }),
      field('mode', 'ENUM', { options: ['a', 'b'] }),
    ]);
    expect(problem(unknown, 'names', { names: '' })).toEqual({ code: 'required' });
    expect(problem(unknown, 'names', { names: 'a\nb\nc' })).toEqual({ code: 'tooMany', max: 2 });
    expect(formValuesToConfig(unknown, { names: 'a\nb', mode: undefined })).toEqual({
      names: ['a', 'b'],
    });
  });
});

describe('配置的摘要', () => {
  it('空的白名单:本层的设置里表示清除,最终结果里表示没有限制', () => {
    const config = { allow: [], deny: ['203.0.113.9'] };
    expect(summarizeConfig('ip-restriction', config)).toEqual([
      { kind: 'allowCleared' },
      { kind: 'deny', items: ['203.0.113.9'] },
    ]);
    expect(summarizeConfig('ip-restriction', config, { isEffective: true })).toEqual([
      { kind: 'deny', items: ['203.0.113.9'] },
    ]);
  });

  it('没有写单位时是 MB;不认识的插件原样列出', () => {
    expect(summarizeConfig('request-size-limiting', { allowedPayloadSize: 8 })).toEqual([
      { kind: 'megabytes', count: 8 },
    ]);
    expect(summarizeConfig('new-plugin', { a: 1, b: ['x'], c: 'y' })).toEqual([
      { kind: 'raw', field: 'a', text: '1' },
      { kind: 'raw', field: 'b', text: '["x"]' },
      { kind: 'raw', field: 'c', text: 'y' },
    ]);
  });
});
