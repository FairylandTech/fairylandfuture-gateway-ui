import { PLUGIN_CATALOG } from '../../src/test/plugin-catalog';

/**
 * 假网关的插件部分:保存各层的设置,按 gateway 的 docs/api.md“继承”一节计算最终结果和预览。
 * 只检查层级和适用的规则类型,配置的内容不校验。
 */

type Mode = 'INHERIT' | 'OVERRIDE' | 'DISABLED';
type Level = 'GLOBAL' | 'SITE' | 'RULE';
type Config = Record<string, unknown>;

export interface MockPluginRequest {
  mode: Mode;
  config?: Config;
  enforced?: boolean;
}

interface MockSetting {
  mode: 'OVERRIDE' | 'DISABLED';
  config?: Config;
  enforced: boolean;
}

export interface MockPluginRule {
  ruleId: number;
  path: string;
  type: 'PROXY' | 'STATIC';
}

export interface MockPluginSite {
  id: number;
  name: string;
  forceHttps: boolean;
  rules: MockPluginRule[];
}

export type MockTarget =
  | { level: 'GLOBAL' }
  | { level: 'SITE'; siteId: number }
  | { level: 'RULE'; siteId: number; rule: MockPluginRule };

interface MockEffective {
  name: string;
  mode: Mode;
  enabled: boolean;
  source?: 'NONE' | Level;
  enforced?: boolean;
  config?: Config;
  sources?: { allow: 'NONE' | Level; deny: Level[] };
  enforcedFields?: string[];
  globalDenyCount?: number;
}

const IP_RESTRICTION = 'ip-restriction';

function levelKey(target: MockTarget): string {
  switch (target.level) {
    case 'GLOBAL':
      return 'global';
    case 'SITE':
      return `site-${String(target.siteId)}`;
    case 'RULE':
      return `rule-${String(target.rule.ruleId)}`;
  }
}

function readItems(config: Config | undefined, field: string): string[] {
  return (config?.[field] as string[] | undefined) ?? [];
}

export class MockPlugins {
  constructor(private readonly settings = new Map<string, Map<string, MockSetting>>()) {}

  private copy(): MockPlugins {
    return new MockPlugins(
      new Map([...this.settings].map(([key, items]) => [key, new Map(items)] as const)),
    );
  }

  find(target: MockTarget, name: string): MockSetting | undefined {
    return this.settings.get(levelKey(target))?.get(name);
  }

  /** 与请求的检查相同,不合法时返回 false */
  static isValid(target: MockTarget, name: string, request: MockPluginRequest): boolean {
    const definition = PLUGIN_CATALOG.find((item) => item.name === name);
    return (
      definition !== undefined &&
      definition.scopes.includes(target.level) &&
      (target.level !== 'RULE' || definition.ruleTypes.includes(target.rule.type)) &&
      (target.level !== 'GLOBAL' || request.mode !== 'DISABLED') &&
      (request.mode === 'OVERRIDE') === (request.config !== undefined)
    );
  }

  save(target: MockTarget, name: string, request: MockPluginRequest): void {
    const key = levelKey(target);
    const items = this.settings.get(key) ?? new Map<string, MockSetting>();
    this.settings.set(key, items);
    if (request.mode === 'INHERIT') {
      items.delete(name);
    } else {
      items.set(name, {
        mode: request.mode,
        ...(request.config ? { config: request.config } : {}),
        enforced: request.enforced ?? false,
      });
    }
  }

  /** 删除一条规则时,它的设置一起删除 */
  removeRule(ruleId: number): void {
    this.settings.delete(`rule-${String(ruleId)}`);
  }

  hasRuleSettings(ruleId: number): boolean {
    return (this.settings.get(`rule-${String(ruleId)}`)?.size ?? 0) > 0;
  }

  list(target: MockTarget) {
    return [...(this.settings.get(levelKey(target)) ?? [])].map(([name, setting]) => {
      const isEnforced = this.find({ level: 'GLOBAL' }, name)?.enforced ?? false;
      const isLower = target.level !== 'GLOBAL';
      return {
        name,
        scope: target.level,
        ...setting,
        overriddenByEnforced: isLower && isEnforced && name !== IP_RESTRICTION,
        ...(name === IP_RESTRICTION ? { globalDenyEnforced: isLower && isEnforced } : {}),
        updatedAt: '2026-12-18T06:32:00Z',
      };
    });
  }

  private resolve(siteId: number, rule: MockPluginRule, name: string, isAdmin: boolean) {
    const levels: MockTarget[] = [
      { level: 'RULE', siteId, rule },
      { level: 'SITE', siteId },
      { level: 'GLOBAL' },
    ];
    const settings = levels.map((target) => ({ target, setting: this.find(target, name) }));
    const mode: Mode = settings[0]?.setting?.mode ?? 'INHERIT';
    const global = settings[2]?.setting;
    if (name === IP_RESTRICTION) {
      return this.resolveIpLists(settings, mode, isAdmin);
    }
    const found = global?.enforced
      ? { level: 'GLOBAL' as const, setting: global }
      : settings
          .map(({ target, setting }) => ({ level: target.level, setting }))
          .find(({ setting }) => setting !== undefined);
    return {
      name,
      mode,
      enabled: found?.setting?.mode === 'OVERRIDE',
      source: found?.level ?? 'NONE',
      enforced: global?.enforced ?? false,
      ...(found?.setting?.config ? { config: found.setting.config } : {}),
    } satisfies MockEffective;
  }

  /** 白名单取最近一层填写的,黑名单从规则向上累加,都在遇到禁用时停止。全局黑名单强制时始终保留 */
  private resolveIpLists(
    settings: { target: MockTarget; setting: MockSetting | undefined }[],
    mode: Mode,
    isAdmin: boolean,
  ): MockEffective {
    let allow: string[] = [];
    let allowSource: 'NONE' | Level = 'NONE';
    const deny: { level: Level; items: string[] }[] = [];
    for (const { target, setting } of settings) {
      if (setting?.mode === 'DISABLED') {
        if (allowSource === 'NONE') {
          allowSource = target.level;
        }
        break;
      }
      if (setting?.config?.allow !== undefined && allowSource === 'NONE') {
        allow = readItems(setting.config, 'allow');
        allowSource = target.level;
      }
      const items = readItems(setting?.config, 'deny');
      if (items.length > 0) {
        deny.unshift({ level: target.level, items });
      }
    }
    const global = settings[2]?.setting;
    if (global?.enforced && !deny.some((item) => item.level === 'GLOBAL')) {
      deny.unshift({ level: 'GLOBAL', items: readItems(global.config, 'deny') });
    }
    const globalDenyCount = deny.find((item) => item.level === 'GLOBAL')?.items.length ?? 0;
    const visibleDeny = deny.filter((item) => isAdmin || item.level !== 'GLOBAL');
    const isEnabled = allow.length > 0 || deny.length > 0;
    return {
      name: IP_RESTRICTION,
      mode,
      enabled: isEnabled,
      ...(isEnabled
        ? { config: { allow, deny: [...new Set(visibleDeny.flatMap((item) => item.items))] } }
        : {}),
      sources: { allow: allowSource, deny: deny.map((item) => item.level) },
      enforcedFields: global?.enforced ? ['deny'] : [],
      globalDenyCount,
    };
  }

  effective(site: MockPluginSite, rule: MockPluginRule, isAdmin: boolean) {
    const plugins: MockEffective[] = PLUGIN_CATALOG.filter((definition) =>
      definition.ruleTypes.includes(rule.type),
    ).map((definition) => this.resolve(site.id, rule, definition.name, isAdmin));
    const isOn = (name: string) => plugins.some((item) => item.name === name && item.enabled);
    return {
      siteId: site.id,
      ruleId: rule.ruleId,
      path: rule.path,
      type: rule.type,
      plugins,
      rateLimitBy: isOn('rate-limiting') ? (isOn('key-auth') ? 'KEY' : 'IP') : null,
      httpRedirectStatus: site.forceHttps ? (isOn('key-auth') ? 426 : 308) : null,
    };
  }

  /** 关闭限制算放宽,跨域相反;限流比较次数;其他的变化不细分 */
  private static impact(before: MockEffective, after: MockEffective) {
    if (before.enabled !== after.enabled) {
      return before.enabled !== (before.name === 'cors') ? 'RELAXED' : 'TIGHTENED';
    }
    if (before.name === 'rate-limiting') {
      const isRelaxed = ['second', 'minute', 'hour'].some((window) => {
        const previous = before.config?.[window] as number | undefined;
        const next = after.config?.[window] as number | undefined;
        return previous !== undefined && (next === undefined || next > previous);
      });
      return isRelaxed ? 'RELAXED' : 'TIGHTENED';
    }
    return before.name === IP_RESTRICTION ? 'REVIEW' : 'CHANGED';
  }

  preview(
    sites: MockPluginSite[],
    target: MockTarget,
    name: string,
    request: MockPluginRequest,
    isAdmin: boolean,
  ) {
    const next = this.copy();
    next.save(target, name, request);
    const changes = sites
      .filter((site) => target.level === 'GLOBAL' || site.id === target.siteId)
      .flatMap((site) =>
        site.rules
          .filter((rule) => target.level !== 'RULE' || rule.ruleId === target.rule.ruleId)
          .flatMap((rule) => {
            const before = this.effective(site, rule, isAdmin);
            const after = next.effective(site, rule, isAdmin);
            const plugins = before.plugins.flatMap((previous, index) => {
              const current = after.plugins[index]!;
              const isSame =
                previous.enabled === current.enabled &&
                JSON.stringify(previous.config) === JSON.stringify(current.config);
              return isSame
                ? []
                : [
                    {
                      name: previous.name,
                      impact: MockPlugins.impact(previous, current),
                      before: previous,
                      after: current,
                    },
                  ];
            });
            return plugins.length === 0
              ? []
              : [
                  {
                    siteId: site.id,
                    siteName: site.name,
                    ruleId: rule.ruleId,
                    path: rule.path,
                    relaxed: plugins.some((item) => item.impact === 'RELAXED'),
                    review: plugins.some((item) => item.impact === 'REVIEW'),
                    plugins,
                    rateLimitByBefore: before.rateLimitBy,
                    rateLimitByAfter: after.rateLimitBy,
                    httpRedirectStatusBefore: before.httpRedirectStatus,
                    httpRedirectStatusAfter: after.httpRedirectStatus,
                  },
                ];
          }),
      );
    return {
      affectedSiteCount: new Set(changes.map((change) => change.siteId)).size,
      affectedRuleCount: changes.length,
      relaxedRuleCount: changes.filter((change) => change.relaxed).length,
      reviewRuleCount: changes.filter((change) => change.review).length,
      truncated: changes.length > 20,
      changes: changes.slice(0, 20),
    };
  }
}
