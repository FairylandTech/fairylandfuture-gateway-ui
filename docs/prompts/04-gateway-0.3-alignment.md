# 提示词四:管理前端对齐 gateway 0.3.0

前端完成之后,gateway 又增加了规则编号、插件继承、全局搜索和排队超时。本文列出前端还差什么,以及按什么顺序补上。

- **依据**:2026-12-29 从本机网关 `/ui/api-docs` 取得的 OpenAPI、`../fairylandfuture-gateway` 的 `docs/api.md` 和源码(`d1b0915`),与本仓库 `8ab0c6b` 的代码逐项对照。
- **与[提示词三](03-admin-ui-frontend.md)的关系**:提示词三已经按 0.3.0 更新过,功能要求以它为准。本文只写差距、做法和容易做错的地方。
- 接口的字段以 OpenAPI 为准,行为以 `docs/api.md` 为准。
- **端到端测试已经去掉**:完成对齐之后决定不再做端到端测试,`e2e/` 和 `pnpm test:e2e` 已经删除。下文提到它们的地方是当时的记录。

## 1. 还差什么

接口从 38 个增加到 54 个。原有的 38 个都还在,路径没有变。新增的 16 个是 15 个插件接口和 1 个搜索接口,前端都还没有调用。

| 编号 | 缺口 | 现在的样子 | 影响 | 阶段 |
|---|---|---|---|---|
| G1 | 修改站点时不带 `ruleId` | `site-api.ts` 的 `toRule` 丢掉响应里的 `ruleId`,`toRuleRequest` 也不提交 | **会丢失保护**。见下文 | 1 |
| G2 | 错误码 `CHANGE_QUEUE_TIMEOUT` | 没有登记,没有翻译 | 只显示通用说明,用户不知道修改没有执行、可以重试 | 1 |
| G3 | 后端网络的名称过期 | 界面写 `fairyland-gateway-net`,实际是 `fairylandfuture-gateway-net` | 用户照着做,容器加入不了网络 | 1 |
| G4 | 全局搜索没有用搜索接口 | 打开面板就加载全部站点、域名、后端和用户,在浏览器里匹配 | 站点多时打开慢、占内存 | 2 |
| G5 | 站点和规则的插件 | 没有“插件”标签页 | 不能设置跨域、请求大小、规则级 IP 名单,不能禁用或恢复继承 | 3、4 |
| G6 | 新建站点和新增规则时的插件 | 用旧字段 `ipAllow`、`requireKey`、`rateLimit` | 不能一起设置跨域和请求大小,也不能在新建时禁用继承 | 5 |
| G7 | 修改站点仍用旧字段 | 没有传 `preservePlugins: true` | 与 `initialPlugins` 不能混用,所以 G6 依赖它 | 5 |
| G8 | 全局插件 | `/plugins` 是占位页,导航带“即将推出” | 管理员不能设置全局默认值和强制策略 | 6 |
| G9 | 访问控制的显示不准 | 概览、访问密钥页、站点列表读旧字段,只反映本层的覆盖 | 继承来的访问密钥会显示成“不需要密钥”,跨域等完全看不到 | 7 |
| G10 | 产品名 | 标题是 `Fairyland Gateway`,提示词三要求 `FairylandFuture Gateway` | 名称不一致 | 1 |
| G11 | README 的部署命令 | `./deploy/install.sh`,现在是 `./deploy/dev/install.sh` | 照着做会找不到脚本 | 1 |

### G1 为什么最急

现在的页面修改一条规则的路径时,请求里没有 `ruleId`。后端按路径对应不上,就把它当作“删除旧规则、新增一条规则”,旧规则的插件设置随之删除。

- 访问密钥和限流的覆盖会由旧字段重新保存,不会丢。
- 规则上的 **IP 名单、跨域、请求大小限制,以及所有“禁用”记录会丢失,没有任何提示**。限流计数也会清零。
- 后端的 409 保护(`removedRuleIds`、`newPaths`)只在传了 `preservePlugins: true` 时生效,现在的页面得不到它。

在页面里还不能设置这些插件,所以目前只影响通过 API 或 Swagger 设置过的站点。插件页面上线之前必须先修好。

## 2. 需要先决定的事

下面几项提示词三没有写到。没有另外说明时按“默认做法”实施。

| 编号 | 问题 | 默认做法 |
|---|---|---|
| D1 | 插件页面没有设计稿。`design/screens/Plugins.html` 只是占位页 | 按第 3 节各阶段描述的布局做,只用现有的组件和主题变量。做完阶段 4 先看一次再继续 |
| D2 | 站点的“插件”标签页放在哪个地址 | 新增 `/sites/:siteId/plugins`,排在“规则”后面。当前展开的规则写进地址:`?rule=<ruleId>` |
| D3 | “规则与访问控制”标签页改成什么 | 改名为“规则”,去掉访问控制卡片,以及已有规则的访问密钥和限流开关。它们移到“插件”标签页 |
| D4 | 站点列表的“访问控制”列只能知道本层的设置 | 保留,列名和筛选改为“本站点的访问控制”,加一句说明:不包括从全局继承的、规则上的 IP 名单、跨域和请求大小 |
| D5 | 站点和规则的修改要不要预览。提示词三只要求全局必须预览 | “禁用”和“恢复继承”先预览再确认,因为它们可能放宽限制。覆盖直接保存 |
| D6 | 产品名 | 按提示词三改为 `FairylandFuture Gateway`。gateway 的 README 和 `pom.xml` 也是这个名称 |

## 3. 实施阶段

**进度**:阶段 1 到 7 已经完成。也与真实的网关联调过,结果见第 7 节。站点列表的接口看不到继承来的设置,仍然读旧字段,列名和说明已经写明范围(D4)。

每个阶段单独提交。每个阶段结束时 `pnpm check` 和 `pnpm test:e2e` 都要通过。

阶段 1、2 可以各自先发布。**阶段 4 和 5 要一起发布**:只有阶段 4 时,规则表单还在用旧字段,打开表单之后在“插件”标签页设置的访问密钥和限流,会被保存规则的请求清掉。

### 阶段 1:对齐接口,修复会丢设置的问题(G1、G2、G3、G10、G11)

1. 运行 `pnpm api:fetch`、`pnpm api:generate`,提交更新后的 `openapi/gateway-api.json` 和生成的类型。
   已在临时副本里试过:只有 `use-api-error-text.ts` 一处类型错误和 `describe-api-error.test.ts` 一个失败的测试,都是缺少 `CHANGE_QUEUE_TIMEOUT` 引起的。
2. `CHANGE_QUEUE_TIMEOUT`:加进 `KNOWN_ERROR_CODES` 和两种语言的 `errors.json`。说明要讲清三点:前面排队的修改太多;**这次修改没有执行**;可以稍后重试。`details.maxWaitSeconds` 是等待的上限。
3. `ruleId`:
   - `model/site.ts` 的规则类型分成两种用途:读取的规则 `ruleId: number`,提交的规则 `ruleId?: number`。
   - `toRule` 用 `requireField` 取出,`toRuleRequest` 有值时提交。新建站点时不能带。
   - `RuleFormValues` 增加 `ruleId?: number`,`ruleToFormValues` 和 `formValuesToRule` 保留它,`createEmptyRule` 不设置。
   - `rules-editor.tsx` 里**登记一个隐藏字段**:`<Form.Item name={[name, 'ruleId']} hidden>`。Ant Design 6 的 `onFinish` 不返回 `Form.List` 里没有登记的字段,已实测:不登记时 `ruleId` 会被静默丢掉,类型检查发现不了。
   - `site-overview.tsx` 规则表的 `rowKey` 从 `path` 改为 `ruleId`。
   - 这一步**仍然用旧字段**,不传 `preservePlugins`。旧字段可以和 `ruleId` 一起使用,所以改动很小,可以先发布。
4. 保存时的冲突。`useUpdateSiteMutation` 保存前会重新读取站点,在这里比较规则编号:
   - 最新的站点里有打开表单时没有的规则:停止保存,提示“这个站点的规则已被修改,请重新加载”。否则别人新增的规则会连同插件一起被删除。
   - 表单里的 `ruleId` 已经不存在:同样提示。后端对这种情况返回 `VALIDATION_FAILED`,`details` 里有 `ruleId`。
5. 文案:`upstreams` 的两种语言各两处网络名;`APP_NAME`、`common.json`、`index.html` 和 `document-title.tsx` 注释里的产品名,以及 `app.test.tsx` 的断言;README 的脚本路径。
6. 在 `AGENTS.md` 的“先读什么”里加上本文。

**完成的标准**:组件测试证明改路径后提交的请求带着原来的 `ruleId`;新增的规则不带;两条规则交换路径后编号跟着规则走。

### 阶段 2:全局搜索改用搜索接口(G4)

`command-palette` 模块增加 `api/search-api.ts` 和 `api/search-queries.ts`,以及 `model/search.ts` 里的类型。

- `useSearchQuery(q)`:`q` 去掉首尾空格后为空,或超过 253 个字符时不请求。停顿 200 毫秒后再请求,防抖放在 `shared/hooks/use-debounced-value.ts`。`signal` 传给 `apiRequest`,查询 key 变化时旧请求自动取消。
- 不要用 `keepPreviousData`:它会把上一个关键字的结果显示在新的关键字下面。请求中显示加载提示,页面和操作仍在前端匹配,立即显示。
- `limit` 对每个类别都有效,统一用 8。
- 普通用户的 `users` 是 `null`,不是空数组。
- 结果已经排好序,前端不再排序,也不再过滤。
- 选择站点时:名称或外部标识包含关键字,进入概览;只有域名匹配,进入 `domains?q=<matchedDomain>`。右侧显示 `matchedDomain`,`matchedDomainCount` 大于 1 时加上“等 N 个”。
- `hasMore` 为 `true` 时在这一类末尾显示“查看全部”,不带数量,因为接口不返回总数。站点列表已经支持 `?q=`;**后端列表和用户列表还不支持,要各加一个搜索框**,条件写进地址,在前端过滤。
- 最近访问现在靠全部列表查出名称。改为面板打开、没有输入时,用 `GET /sites/{id}`、`GET /upstreams/{id}`、`GET /users/{id}` 逐个读取,最多 5 个。404 的不显示。普通用户不请求用户。不要把名称存进 `localStorage`:改名后会过期,换人登录也会看到。
- 删掉 `indexSites`、`matchSite` 在 `sites/index.ts` 的导出和注释里“后端没有搜索接口”的说法。站点列表自己仍然使用这两个函数。

**完成的标准**:打开面板和输入时,都不请求 `/sites`、`/upstreams`、`/users` 列表。快速输入只显示最后一次的结果。搜索失败时页面和操作仍然可用。

### 阶段 3:`plugins` 模块的基础(G5、G6、G8 共用)

依赖方向:`sites` 引用 `plugins`,**`plugins` 不能引用 `sites`**,否则成环。规则列表、访问密钥的数量由页面层传入。

```text
src/features/plugins/
├── api/
│   ├── plugin-api.ts        插件接口,不需要 `/schema`
│   └── plugin-queries.ts    查询 key、useXxxQuery、useXxxMutation
├── model/
│   ├── plugin.ts            类型
│   ├── plugin-form.ts       表单值 ↔ config
│   ├── plugin-validation.ts 各插件的跨字段校验
│   └── plugin-summary.ts    把 config 转成可以显示的片段
└── components/
    ├── plugin-config-form.tsx      按字段定义生成表单
    ├── ip-restriction-fields.tsx   IP 名单的专用编辑器
    ├── plugin-setting-drawer.tsx   编辑一层的一个插件
    ├── plugin-preview-modal.tsx    预览的结果
    ├── site-plugins-panel.tsx      阶段 4
    ├── initial-plugins-field.tsx   阶段 5
    └── global-plugins.tsx          阶段 6
```

类型的要点:

```ts
export type PluginMode = 'INHERIT' | 'OVERRIDE' | 'DISABLED';
export type PluginSource = 'NONE' | 'GLOBAL' | 'SITE' | 'RULE';

export type PluginScope =
  | { type: 'GLOBAL' }
  | { type: 'SITE'; siteId: number }
  | { type: 'RULE'; siteId: number; ruleId: number };

/** 最终结果的来源。ip-restriction 的两个名单分别有来源,其他插件只有一个 */
export type EffectiveOrigin =
  | { kind: 'single'; source: PluginSource; isEnforced: boolean }
  | {
      kind: 'ipLists';
      allow: PluginSource;
      deny: PluginSource[];
      isDenyEnforced: boolean;
      globalDenyCount: number;
    };
```

- 接口路径只在一个函数里由 `PluginScope` 拼出。插件名放进路径前用 `encodeURIComponent`。
- **`ip-restriction` 的生效结果没有 `source` 和 `enforced`**,要读 `sources`、`enforcedFields` 和 `globalDenyCount`。对它用 `requireField(response.source)` 会报错。OpenAPI 没有说明这一点。
- 设置和生效结果里没有值的字段会省略,而 `rateLimitBy`、`httpRedirectStatus` 会返回 `null`。两种都按“没有”处理。

查询缓存:

| 查询 key | 内容 |
|---|---|
| `['plugins', 'catalog']` | 插件目录。很少变化,`staleTime` 可以设为 `Infinity` |
| `['plugins', 'global']` | 全局的设置。普通用户没有权限,不要请求 |
| `['plugins', 'site', siteId, 'settings']` | 站点这一层的设置 |
| `['plugins', 'site', siteId, 'rule', ruleId, 'settings']` | 规则这一层的设置 |
| `['plugins', 'site', siteId, 'rule', ruleId, 'effective']` | 规则的最终结果 |

- 修改站点或规则的插件后,失效 `['plugins', 'site', siteId]`。站点响应里的旧字段也会变,由页面层再失效 `SITE_QUERY_KEYS`。
- 修改全局插件后,失效整个 `['plugins']`。
- 保存站点后(规则、类型可能变了),`sites` 模块失效这个站点的插件缓存。

#### 表单的生成

`GET /plugins` 已经返回字段定义,不需要再逐个请求 `/schema`。

| 字段类型 | 控件 |
|---|---|
| `INTEGER` | `InputNumber`,`precision={0}`,用 `minimum`、`maximum` |
| `BOOLEAN` | `Switch` |
| `ENUM` | `Select` |
| `ENUM_LIST` | 多选的 `Select` |
| `STRING_LIST` | 多行文本,一行一个。显示数量和格式不正确的行,与现在的 IP 名单相同 |

- 插件和字段的 `title`、`description` 只有中文。五个已知插件的名称、字段名、说明都放进语言文件;不认识的插件和字段显示后端的原文,仍然能用通用表单编辑。
- `defaultValue` 只用来填写空表单,不表示已经启用。
- **没有填写的可选字段不要提交。** 显式的 `null` 返回 422;`methods`、`headers`、`exposedHeaders` 传 `[]` 也返回 422。
- `cors.methods` 的默认值是全部方法。用户选了全部时不提交这个字段,效果相同。

跨字段的校验,与后端源码一致:

| 插件 | 规则 |
|---|---|
| `rate-limiting` | 至少填一项;1 到 2147483647 的整数;较长时间的次数不能小于较短时间的 |
| `ip-restriction` | `allow` 和 `deny` 至少填写一个(`allow: []` 算填写了);每个名单去重前最多 200 项;IP 或网段的格式。全局只能填不为空的 `deny` |
| `cors` | `origins` 必填,最多 50 项;完整的来源,只能是 `http` 或 `https`,不支持通配;`*` 只能单独出现;`credentials` 为 `true` 时不能是 `*`;请求头名称最长 100 个字符,最多 50 项;`maxAge` 0 到 86400 |
| `request-size-limiting` | 换算后不超过 1 GiB:1024 MB、1048576 KB 或 1073741824 B。字段定义里的 `maximum` 只对 `bytes` 正确,**要按单位换算** |
| `key-auth` | 没有字段,但仍要提交 `config: {}` |

限流的大小关系和 IP 的格式出错时,后端**不返回** `details.field`,无法定位到字段,所以必须在前端先检查出来。`ip-address.ts` 和 `rule-validation.ts` 里的校验已经可用:`parseIpLines` 移到 `shared/lib`,`validateRateLimit` 移到 `plugins/model`。

#### 错误

| 错误 | `details` | 处理 |
|---|---|---|
| `VALIDATION_FAILED` | `plugin`、`field` | 标到字段上;没有 `field` 时显示在表单顶部 |
| `CONFLICT` | `ruleId`、`plugin` | 规则改了类型,这个插件不再适用。标到规则的类型上,给出“插件”标签页的链接 |
| `CONFLICT` | `removedRuleIds`、`newPaths` | 会丢失插件设置。正常情况下不会出现,出现时提示重新加载 |
| `NOT_FOUND` | 无 | 规则已被删除。提示并重新读取站点 |

两种 `CONFLICT` 按 `details` 里有哪些字段区分,不匹配 `message`。

**完成的标准**:`model` 的单元测试覆盖上面每一条校验和每一种不提交的情况;传入一个不认识的插件时,通用表单仍能渲染和提交。

### 阶段 4:站点的“插件”标签页(G5)

`pages/site-plugins-page.tsx` 组合 `SitePluginsPanel`,传入站点编号、规则(编号、路径、类型)和访问密钥的数量。

布局:

- 上方一张卡片是**整个站点**:每个插件一行,列出本层的选择、配置摘要和操作。
- 下方每条规则一个折叠面板,标题是路径和类型。展开后每个适用的插件一行:本层的选择、最终结果、来源、操作。`effective` 里没有的插件表示不适用,不显示。
- 编辑用抽屉。上方只读地显示现在的最终结果,下方是本层的表单。

行为:

- **继承时不要把上级的值填进表单**,否则保存后继承会变成覆盖。
- “禁用”和“恢复继承”是两个独立的操作,各自说明后果:禁用后不再使用上级的设置;恢复继承后按上级的设置,可能重新启用,也可能放宽。
- 站点这一层没有“最终结果”的接口,只能显示本层的选择。继承时写“使用全局设置”,不要写“未启用”。管理员可以再读全局的设置来显示内容;普通用户读不到,只在规则里看结果。
- 被全局强制覆盖的设置(`overriddenByEnforced`)照常可以编辑,标明“现在不起作用,解除强制后恢复”。
- IP 白名单有三种选择:继承(不提交 `allow`)、清空(`[]`)、指定名单。黑名单是追加,不是替换。全局黑名单参与计算时显示 `globalDenyCount`;普通用户看不到地址,只写条数。
- `globalDenyEnforced` 为 `true` 时,在“禁用”旁边说明:全局黑名单仍然有效。
- 在站点或规则上启用访问密钥,而站点还没有密钥时,保存前提示:所有请求都会返回 401,直到创建密钥。给出访问密钥页的链接,但不阻止保存。
- 没有签发证书的域名接受 HTTP,密钥会以明文传输。这条提示保留。
- 限流和 IP 名单都提示不适合放在 CDN 后面。限流按 `rateLimitBy` 说明按密钥还是按 IP 计数。
- 跨域提示:预检请求不检查访问密钥和 IP 名单。
- 配置较长时截断,但能看到完整内容并复制。

有几条规则就要请求几次 `effective`,最多 50 次。只在展开时请求,结果进缓存。

**完成的标准**:覆盖、禁用、恢复继承三种操作各有组件测试;继承时表单为空;普通用户看不到全局黑名单的地址。

### 阶段 5:新建站点和新增规则(G6、G7)

`InitialPluginsField` 由 `plugins` 导出,`sites` 的表单使用。每个插件选择“继承”“覆盖”或“禁用”,默认是继承,不提交。

**新建站点**:去掉旧字段,站点和每条规则各有一个 `initialPlugins`,与站点一次提交。

**修改站点**:所有 `PUT`(保存规则、保存设置、转交所有者)都改成:

```json
{
  "name": "订单接口",
  "domains": ["api.example.com"],
  "forceHttps": true,
  "preservePlugins": true,
  "rules": [
    { "ruleId": 1, "path": "/api/", "type": "PROXY", "upstream": "order-api", "websocket": false },
    { "path": "/new/", "type": "PROXY", "upstream": "order-api", "websocket": false, "initialPlugins": {} }
  ]
}
```

- **旧字段要完全不出现。** 后端按“有没有传”判断,`ipAllow: []` 和 `requireKey: false` 也算用了旧字段,返回 422。请求体的测试要断言这四个 key 不存在。
- 新增的规则总是带 `initialPlugins`,没有选择插件时传 `{}`。不传的话,同时删除了有插件的规则时返回 409。
- 已有的规则不能带 `initialPlugins`,站点上也不能带。
- 不要先保存规则再补插件:新路径会有一段时间没有保护。
- 删除规则会一起删除它的插件设置。规则有设置时,保存前列出来并确认。
- 有 `key-auth` 设置的规则不能改为 `STATIC`,会返回 409。以前的旧字段会自动清掉它,现在要先到“插件”标签页恢复继承。
- 从 `Site`、`SiteInput` 和 `SiteRule` 里删掉只有旧字段用到的写入代码。读取的部分留给阶段 7。

**完成的标准**:只改站点名称后,站点和规则的插件设置都不变;新增受保护的规则只发一次请求。

### 阶段 6:全局插件页(G8)

`/plugins` 只有管理员能访问。用 `GlobalPlugins` 替换 `PluginsPlaceholder`,去掉导航的“即将推出”标记、`FEATURE_FLAGS.plugins` 和占位页的文案。没有其他开关时,删掉 `feature-flags.ts`。

- 列出目录里的全部插件。每个显示全局设置的摘要、是否强制、修改时间和操作:设置、强制或解除强制、取消。
- `key-auth` 的 `scopes` 里没有 `GLOBAL`:显示“只能在站点和规则上设置”,没有操作。按 `scopes` 判断,不要写死插件名。
- 全局只能覆盖或取消,没有“禁用”。
- `PUT` 是完整替换。只切换强制时,也要把现在的 `config` 一起提交。

**每个操作都先预览,再确认:**

1. 用将要保存的请求体调用 `preview`。取消全局设置时传 `{"mode":"INHERIT"}`,不能带 `config` 和 `enforced`。
2. 显示受影响的站点数、规则数。`relaxedRuleCount` 或 `reviewRuleCount` 大于 0 时用警告样式突出,确认按钮用危险样式。**按这两个总数判断,不要数明细**,明细最多 20 条。
3. 明细逐条显示站点、路径、每个插件变化前后的结果,以及 `impact`。`rateLimitBy` 或 `httpRedirectStatus` 变了也要显示。`truncated` 为 `true` 时说明没有列全。
4. 确认后提交**同一个请求体**。返回修改后,之前的预览作废。

- 只在点击时预览,不要边输入边预览:预览是 `POST`,每次都会写进操作日志。
- 强制时说明:会替换下级的设置,**包括原来更严格的**。`ip-restriction` 例外,只强制全局黑名单,下级仍然可以追加。
- 全局限流提示:也作用于静态规则,单页应用首屏一次加载很多文件,设置过低会返回 429。
- 全局跨域提示:会允许这些来源访问全部业务站点。
- 预览不加锁,保存时会重新校验。保存失败时照常显示错误。

**完成的标准**:没有预览就不能保存;放宽的规则不在前 20 条时仍然有警告。

### 阶段 7:访问控制的显示和收尾(G9)

- **概览的访问控制卡片**:用每条规则的 `effective` 汇总,显示几条规则需要密钥、几条限流、有没有 IP 名单,以及设置来自哪一层。链接指向“插件”标签页。规则表的“选项”列不再显示访问密钥和限流。
- **访问密钥页**:`keyRequiredPaths` 改为按 `effective` 里 `key-auth` 的 `enabled` 计算,包括从站点继承的。文案里的“可以在‘规则与访问控制’里开启”改为“插件”。
- **站点列表**:按 D4 改列名、筛选和说明。
- `STATUS_TAG_PRESETS` 增加插件的标签,`design/spec/status-tags.md` 同步补上。选择和来源是类别,不是健康状态,用中性色或主色浅底;“强制”用主色浅底;“放宽”用 `warning`,“需要核对”用 `warning` 加不同的图标。每个都有图标和文字。
- **操作日志**:路径以 `/preview` 结尾的是预览,没有修改配置,加一个标注。
- 文档:`AGENTS.md` 的“现在的状态”、`README.md` 的页面列表和目录结构、提示词三的路由表(补上 `/sites/:siteId/plugins`,改“规则”的名称)。

## 4. 测试

| 层次 | 要覆盖的 |
|---|---|
| 单元 | 站点请求体(没有旧字段、有 `ruleId`、新增规则有 `initialPlugins`);各插件的校验边界;`EffectiveOrigin` 的转换,包括 `ip-restriction` 没有 `source`;搜索结果的转换,包括 `users: null` |
| 组件 | 规则表单改路径后保留 `ruleId`;别人新增了规则时停止保存;插件抽屉的三种选择;预览的警告按总数判断;搜索的防抖和取消 |
| 端到端 | 见下 |

端到端新增的场景:

1. 改规则的路径并保存,规则的插件还在。
2. 在站点上设置限流,规则显示来源是站点;在规则上禁用,再恢复继承。
3. 新建站点时给规则设置访问密钥,请求里一次提交。
4. 管理员设置强制的全局限流:先看到预览和警告,确认后站点里标明被强制覆盖。
5. 普通用户打不开 `/plugins`,在自己的站点里能设置插件,看不到全局黑名单的地址。
6. 搜索:按域名找到站点并跳转;`hasMore` 时查看全部。

至少第 3 项再跑一遍中文。`accessibility.spec.ts` 加上插件标签页、全局插件页、抽屉和预览对话框。

`e2e/support/mock-gateway.ts` 要跟着改:规则有 `ruleId` 并按它对应;旧字段与新字段混用返回 422;插件的保存、继承计算和预览;`/search`。继承的计算照 `docs/api.md` 的“继承”一节写,`ip-restriction` 单独处理。

**假网关只能证明前端按约定工作。** 与真实网关的联调要另外做,会创建站点和修改 Kong 的配置,开始前先问用户。

## 5. 告诉后端的事

都不阻塞前端,按 `AGENTS.md` 的约定只反馈,不在前端绕过。

| 问题 | 建议 |
|---|---|
| 生效结果只能逐条规则查询,50 条规则的站点要请求 50 次 | 增加 `GET /sites/{siteId}/plugins/effective`,一次返回全部规则 |
| 站点列表看不出继承来的访问控制、跨域、请求大小和禁用 | 每个站点返回一个生效插件的摘要,列表的列和筛选才能准确 |
| 限流的大小关系、IP 格式出错时没有 `details`。`docs/api.md` 只举了不认识的字段和 `null` 的例子,插件设计文档要求标明插件和字段 | 补上 `plugin` 和 `field` |
| `ip-restriction` 的生效结果没有 `source` 和 `enforced`,OpenAPI 没有说明 | 在字段的说明里写明 |
| 预览会写进操作日志 | 确认是否有意为之 |

提示词三原来有一处前后不一致:第 10 节“整体框架”写着 Plugins 带“Soon”标记,而同一节的“插件”要求完整实现。阶段 6 去掉了标记,提示词三也已更正。

## 6. 验收清单

- [x] `openapi/gateway-api.json` 与运行中的网关一致,`pnpm check` 和 `pnpm test:e2e` 通过
- [x] 改路径、调顺序、改名称、转交所有者之后,站点和规则的插件设置都不变
- [x] 站点的请求体里不再出现 `ipAllow`、`ipDeny`、`requireKey`、`rateLimit`
- [x] 16 个新接口里,除了 `/plugins/{name}/schema`(目录已经包含同样的内容),都有页面用到
- [x] 继承来的访问密钥在概览和访问密钥页显示为需要密钥
- [x] 全局的修改没有预览就不能提交
- [x] 打开全局搜索时不请求任何完整的列表
- [x] 两种语言的 key 一致,五个插件的名称、字段和说明都有英文
- [x] 界面、README 里没有旧的网络名、产品名和脚本路径
- [x] 经用户同意后,与真实网关联调过一遍,并记录结果(见第 7 节)

## 7. 联调记录

2026-12-29,对接测试服务器上的 gateway 0.3.0(通过 SSH 隧道访问管理 API)。

**接口部分已经通过。** 用前端实际的请求函数、表单转换和校验,对真实的网关执行:

- 插件目录与测试夹具完全一致。
- 新建站点时一次提交站点和规则的插件;改路径、调顺序、改名称、转交所有者之后,编号和插件都不变。
- 四种错误的 `details` 与前端的判断一致:类型冲突(`ruleId`、`plugin`)、编号不存在(`ruleId`)、会丢插件(`removedRuleIds`、`newPaths`)、复用刚删除的路径(`ruleId`、`index`)。
- 覆盖、禁用、恢复继承、全局强制和解除;`ip-restriction` 确实没有 `source`;预览对放宽和限流计数方式的判断。
- 16 组配置,前端的校验与网关接受或拒绝的结果全部相同。限流的大小关系和 IP 格式出错时,网关确实没有返回 `details`(见第 5 节)。
- 搜索、总览、增加和移除域名、访问密钥、上传和切换版本。
- 操作日志里插件的预览没有说明文字;访问密钥只记录开头几位。

测试内容已经全部删除,只有操作日志不能删除。

**页面部分也已经通过。** 在浏览器里用真实的页面操作同一个网关(英文,访问密钥页和搜索用中文):

- 登记后端;新建站点时给整个站点、两条规则分别添加插件,只发了一次 `POST`;填错 IP 时没有提交。
- 在整个站点上设置限流,规则继承并显示来源;在规则上禁用、再恢复继承,预览的判断正确。
- 改规则的路径后,编号和访问密钥都还在;把有访问密钥的规则改为静态文件时,说明了原因。
- 全局限流的强制、解除和删除;强制期间站点里标明不起作用。
- 概览和访问密钥页按最终结果显示;全局搜索只发一次请求;操作日志标出了预览;删除站点和后端。

过程中发现并修复了三个前端的问题:

- 长表单保存失败时,提示在表单最上面,在最下面点保存的人看不到。现在会滚动到提示。
- 操作日志里插件的路径很长,把时间和用户两列挤得断行。现在固定列宽,长路径截断。
- 英文的删除站点说明没有区分单复数。

**Kong 的实际效果也已经验证。** 用前端的代码建临时站点,再像访客一样请求 Kong:

| 设置 | 结果 |
|---|---|
| 访问密钥 | 没带或带错返回 401;带对后放行到后端;删除密钥后立即返回 401 |
| 限流 | 站点设为每分钟 3 次,第 4 次返回 429;规则上禁用后恢复 |
| IP 名单 | 命中黑名单、不在白名单里都返回 403;规则上禁用或清空白名单后恢复 |
| 请求大小 | 超过上限返回 413,没有超过的不受影响 |
| 跨域 | 预检返回 200,不需要密钥。其他来源得到的仍是允许的那一个来源,浏览器会拒绝 |
| 全局强制 | 强制的黑名单在规则上禁用不掉;强制的限流覆盖规则自己的“禁用”;删除后恢复 |
| 改路径、新增受保护的规则 | 修改期间并发请求 457 次,新路径只出现过修改前的 200 和之后的 401,没有不受保护的瞬间 |
| 删除站点 | 域名立即返回 404 |

同一条规则既有访问密钥又有 IP 黑名单时,Kong 先检查密钥:被封的 IP 没带密钥得到 401,带了密钥才得到 403。

测试内容都已经全部删除,只有操作日志不能删除。

**还没有验证的:** 普通用户的视角,需要临时创建一个用户和密钥;有证书的域名(测试服务器没有启用证书签发),包括用 HTTP 访问需要密钥的规则时返回 426。
