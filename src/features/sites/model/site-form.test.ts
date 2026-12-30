import { describe, expect, it } from 'vitest';

import { hasRuleSetChanged, type Site } from './site';
import {
  buildNewSiteInput,
  buildRulesUpdateInput,
  buildSettingsUpdateInput,
  buildTransferInput,
  createEmptyRule,
  createNewSiteFormValues,
  siteToRulesFormValues,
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

describe('新建站点的请求', () => {
  it('去掉首尾空格,域名去重,只取当前类型用得到的字段', () => {
    const values = {
      ...createNewSiteFormValues('admin'),
      name: '  Order API ',
      externalRef: ' orders-01 ',
      owner: 'alice',
      domainsText: 'api.example.com\nAPI.example.com\n',
      ipAllowText: '203.0.113.0/24\n\n',
      rules: [{ ...createEmptyRule(), upstream: 'order-api', spaFallback: true }],
    };

    expect(buildNewSiteInput(values, { canChooseOwner: true })).toEqual({
      name: 'Order API',
      domains: ['api.example.com'],
      forceHttps: true,
      ipAllow: ['203.0.113.0/24'],
      ipDeny: [],
      owner: 'alice',
      externalRef: 'orders-01',
      rules: [
        {
          type: 'PROXY',
          path: '/',
          upstream: 'order-api',
          websocket: false,
          requireKey: false,
          readTimeout: null,
          rateLimit: null,
        },
      ],
    });
  });

  it('普通用户不传所有者,外部标识为空时不传', () => {
    const input = buildNewSiteInput(
      { ...createNewSiteFormValues(), name: 'x', owner: 'alice', domainsText: 'a.example.com' },
      { canChooseOwner: false },
    );
    expect(input.owner).toBeUndefined();
    expect(input.externalRef).toBeUndefined();
  });
});

describe('修改站点要提交全部内容', () => {
  const latest: Site = { ...SITE, domains: [...SITE.domains, 'new.example.com'] };

  it('保存规则:域名用保存前重新读取的值,保留读超时、限流和去掉前缀的设置,不改所有者和外部标识', () => {
    const values = siteToRulesFormValues(SITE);
    const input = buildRulesUpdateInput(latest, { ...values, ipAllowText: '10.0.0.0/8' });

    expect(input.domains).toEqual(latest.domains);
    expect(input.rules).toEqual(SITE.rules);
    expect(input.ipAllow).toEqual(['10.0.0.0/8']);
    expect(input.ipDeny).toEqual(['198.51.100.0/24']);
    expect(input.name).toBe('Customer portals');
    expect(input.forceHttps).toBe(true);
    expect(input).not.toHaveProperty('owner');
    expect(input).not.toHaveProperty('externalRef');
  });

  it('保存设置:规则和访问控制原样带上,外部标识为空字符串表示取消', () => {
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
      rules: SITE.rules,
      ipDeny: SITE.ipDeny,
    });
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
      rules: SITE.rules,
      domains: latest.domains,
    });
  });
});
