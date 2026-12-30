import { describe, expect, it } from 'vitest';

import { hasRuleSetChanged, type Site } from './site';
import {
  buildNewSiteInput,
  buildRulesUpdateInput,
  buildSettingsUpdateInput,
  buildTransferInput,
  createEmptyRule,
  createNewSiteFormValues,
  findReusedPaths,
  siteToRulesFormValues,
  type BuildInitialPlugins,
} from './site-form';

const SITE: Site = {
  id: 1,
  name: 'Customer portals',
  owner: 'admin',
  domains: ['acme.portal.example.net', 'globex.portal.example.net'],
  forceHttps: true,
  ipAllow: [],
  ipDeny: ['198.51.100.0/24'],
  rules: [
    {
      ruleId: 11,
      type: 'STATIC',
      path: '/',
      spaFallback: true,
      stripPrefix: false,
      rateLimit: null,
    },
    {
      ruleId: 12,
      type: 'PROXY',
      path: '/api/',
      upstream: 'order-api',
      websocket: false,
      requireKey: true,
      readTimeout: 360,
      rateLimit: { second: 10, minute: 300, hour: null },
    },
  ],
  currentRelease: 7,
  externalRef: 'crm-4412',
  createdAt: '2026-10-08T11:02:00Z',
  updatedAt: '2026-12-18T14:32:00Z',
};

/** 插件的转换由插件模块负责,这里只记下收到的内容 */
const buildInitialPlugins: BuildInitialPlugins = (value, ruleType) =>
  value === undefined ? {} : { [ruleType ?? 'site']: { mode: 'OVERRIDE', config: { value } } };

describe('新建站点的请求', () => {
  it('去掉首尾空格,域名去重,只取当前类型用得到的字段', () => {
    const values = {
      ...createNewSiteFormValues('admin'),
      name: '  Order API ',
      externalRef: ' orders-01 ',
      owner: 'alice',
      domainsText: 'api.example.com\nAPI.example.com\n',
      initialPlugins: 'site plugins',
      rules: [
        {
          ...createEmptyRule(),
          upstream: 'order-api',
          spaFallback: true,
          initialPlugins: 'rule plugins',
        },
      ],
    };

    expect(buildNewSiteInput(values, { canChooseOwner: true, buildInitialPlugins })).toEqual({
      name: 'Order API',
      domains: ['api.example.com'],
      forceHttps: true,
      initialPlugins: { site: { mode: 'OVERRIDE', config: { value: 'site plugins' } } },
      owner: 'alice',
      externalRef: 'orders-01',
      rules: [
        {
          type: 'PROXY',
          path: '/',
          upstream: 'order-api',
          websocket: false,
          readTimeout: null,
          initialPlugins: { PROXY: { mode: 'OVERRIDE', config: { value: 'rule plugins' } } },
        },
      ],
    });
  });

  it('普通用户不传所有者,外部标识为空时不传', () => {
    const input = buildNewSiteInput(
      { ...createNewSiteFormValues(), name: 'x', owner: 'alice', domainsText: 'a.example.com' },
      { canChooseOwner: false, buildInitialPlugins },
    );
    expect(input.owner).toBeUndefined();
    expect(input.externalRef).toBeUndefined();
  });
});

describe('修改站点要提交全部内容', () => {
  const latest: Site = { ...SITE, domains: [...SITE.domains, 'new.example.com'] };
  /** 只读的访问控制字段不能提交,与新的方式混用时网关会拒绝 */
  const RULES = [
    { ruleId: 11, type: 'STATIC', path: '/', spaFallback: true, stripPrefix: false },
    {
      ruleId: 12,
      type: 'PROXY',
      path: '/api/',
      upstream: 'order-api',
      websocket: false,
      readTimeout: 360,
    },
  ];

  it('保存规则:域名用保存前重新读取的值,保留读超时和去掉前缀的设置,不改所有者和外部标识', () => {
    const input = buildRulesUpdateInput(latest, siteToRulesFormValues(SITE), buildInitialPlugins);

    expect(input.domains).toEqual(latest.domains);
    expect(input.rules).toEqual(RULES);
    expect(input).not.toHaveProperty('ipAllow');
    expect(input).not.toHaveProperty('ipDeny');
    expect(input.name).toBe('Customer portals');
    expect(input.forceHttps).toBe(true);
    expect(input).not.toHaveProperty('owner');
    expect(input).not.toHaveProperty('externalRef');
  });

  it('新增的规则总是带 initialPlugins,没有选择插件时是空的;原有的规则不带', () => {
    const { rules } = siteToRulesFormValues(SITE);
    const input = buildRulesUpdateInput(
      latest,
      { rules: [...rules, { ...createEmptyRule('/new'), type: 'STATIC' }] },
      buildInitialPlugins,
    );
    expect(input.rules[2]).toEqual({
      type: 'STATIC',
      path: '/new',
      spaFallback: false,
      stripPrefix: true,
      initialPlugins: {},
    });
    expect(input.rules[0]).not.toHaveProperty('initialPlugins');
  });

  it('找出新增的规则里用了刚删除的路径的', () => {
    const { rules } = siteToRulesFormValues(SITE);
    const [first] = rules;
    expect(findReusedPaths([first!, createEmptyRule(' /api/ ')], SITE.rules)).toEqual([1]);
    expect(findReusedPaths([first!, createEmptyRule('/api')], SITE.rules)).toEqual([]);
    // 改了路径但还在的规则不算删除
    const moved = rules.map((rule) => ({ ...rule, path: `${rule.path}moved` }));
    expect(findReusedPaths([...moved, createEmptyRule('/')], SITE.rules)).toEqual([]);
  });

  it('保存设置:规则原样带上,外部标识为空字符串表示取消', () => {
    const input = buildSettingsUpdateInput(latest, {
      name: ' Portals ',
      externalRef: '',
      forceHttps: false,
    });
    expect(input).toMatchObject({
      name: 'Portals',
      externalRef: '',
      forceHttps: false,
      domains: latest.domains,
    });
    expect(input.rules).toEqual(RULES);
  });

  it('规则的增减按编号判断,改路径和调顺序不算', () => {
    const [first, second] = SITE.rules;
    expect(hasRuleSetChanged([second!, { ...first!, path: '/moved' }], [11, 12])).toBe(false);
    expect(hasRuleSetChanged([first!], [11, 12])).toBe(true);
    expect(hasRuleSetChanged([first!, second!, { ...first!, ruleId: 13 }], [11, 12])).toBe(true);
    expect(hasRuleSetChanged([first!, { ...second!, ruleId: 13 }], [11, 12])).toBe(true);
  });

  it('转交所有者', () => {
    expect(buildTransferInput(latest, 'alice')).toMatchObject({
      owner: 'alice',
      rules: RULES,
      domains: latest.domains,
    });
  });
});
