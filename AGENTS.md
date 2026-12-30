# AGENTS.md

FairylandFuture Gateway 的管理前端:一个 React 单页应用,打包成 Docker 镜像,作为 gateway 的 `admin-web` 容器与网关一起部署。它只是管理 API 的界面,没有自己的后端。

## 现在的状态

- **设计已经完成**,在 [`design/`](design/README.md)。
- **骨架已经搭好**:工程和工具链、分层和边界检查、主题、带语言前缀的路由、整体框架、请求封装、登录和会话、Dockerfile 和 nginx、发布工作流,以及各类测试的例子。全部页面已经完成:总览、站点、后端、我的 API Key、用户、操作日志、系统状态、全局搜索,以及全局、站点和规则三层的插件。接口与 gateway 0.3.0 对齐,过程见 [`docs/prompts/04-gateway-0.3-alignment.md`](docs/prompts/04-gateway-0.3-alignment.md)。端到端测试覆盖需求文档第 14 节的全部场景和插件的主要流程,并用 axe 检查 WCAG 2.1 AA。已经与真实的网关联调过接口、页面和 Kong 的实际拦截,结果见提示词四第 7 节;普通用户的视角和有证书的域名还没有验证。还没有发布过版本。
- 完整的实现需求在 [`docs/prompts/03-admin-ui-frontend.md`](docs/prompts/03-admin-ui-frontend.md)。本文只摘录需要长期遵守的约定。两者不一致时以需求文档为准,并告诉用户。

## 先读什么

gateway 仓库在同级目录 `../fairylandfuture-gateway`。**它是只读的**,不要修改里面的任何文件。读不到时先问用户。

| 文件 | 看什么 |
|---|---|
| `docs/prompts/03-admin-ui-frontend.md` | 实现需求的全文 |
| `docs/prompts/04-gateway-0.3-alignment.md` | 对齐 gateway 0.3.0 的差距、做法和实施阶段 |
| `../fairylandfuture-gateway/docs/api.md` | 全部接口、返回格式、错误码、权限、各种上限。**接口以它为准** |
| `../fairylandfuture-gateway/docs/operations.md` | 前端怎么被接入和访问 |
| `../fairylandfuture-gateway/README.md` | 产品功能、架构、安全约定 |
| `design/README.md` | 设计稿怎么看,以及出现分歧时以什么为准 |

## 设计稿

- 主题变量用 `design/tokens/iris.light.json` 和 `design/tokens/iris.dark.json`,放进 `src/shared/theme`。换配色时只改这一处。
- 状态的文案、颜色、图标照 `design/spec/status-tags.md`,集中定义,各处复用同一个状态标签组件。
- 与 Ant Design 默认样式不同的地方照 `design/spec/annotations.md`。
- 画面看 `design/screens/index.html`。每张画面都可以点击和操作,流程的走法见 `design/README.md`。画面里的站点、域名、用户都是示例数据。
- **不要复制 `gw.css` 里的样式和类名。** 它是为了画设计稿而模拟 Ant Design 的外观。实现时用 Ant Design 的组件和主题变量。
- **不要把 `design/tools/runtime.js` 和 `design/screens/js/` 当作实现的参考。** 它们只是为了让设计稿能操作,不是 React,也不调用接口。
- `design/` 只是参考资料:不参与构建、代码检查和测试,`.dockerignore` 不放行它。
- `design/screens/` 由脚本生成,不要手改。

## 技术栈

| 用途 | 选择 |
|---|---|
| 语言 | TypeScript,开启 `strict` |
| 框架和构建 | React、Vite |
| UI 组件库 | Ant Design |
| 路由 | React Router |
| 服务端数据 | TanStack Query。所有来自接口的数据都由它管理 |
| 客户端状态 | 只有会话、主题、语言。用 Zustand 或 React Context |
| 国际化 | react-i18next。英文(默认)和简体中文 |
| 表单 | Ant Design 的 Form |
| 请求 | 基于 `fetch` 的薄封装。上传用 `XMLHttpRequest` |
| 接口类型 | 由 OpenAPI 文档生成,不手改生成的文件 |
| 测试 | Vitest、Testing Library、MSW;端到端用 Playwright |
| 代码检查 | ESLint、Prettier |
| 包管理 | pnpm,通过 corepack 固定版本 |

- 依赖用实施时的最新稳定版。用法以官方文档为准,不要凭记忆写,尤其是 Ant Design 和 React Router 的大版本差异。
- 运行时依赖尽量少。上表以外要新增运行时依赖时,先说明理由。
- 不引入第二套组件库,不引入 Tailwind。自定义样式用 CSS Modules。颜色、间距、圆角一律取自 Ant Design 的主题变量,不写死色值。

## 目录结构和分层

```text
├── .github/workflows/        发布镜像的工作流
├── deploy/nginx/             镜像里的 nginx 配置模板
├── design/                   设计稿(只是参考,不参与构建)
├── docs/prompts/             设计和实现的需求文档
├── e2e/                      端到端测试
├── scripts/                  镜像冒烟检查等脚本
├── public/
├── src/
│   ├── app/                  装配:入口、Provider、路由表、路由守卫、整体布局、全局错误边界
│   ├── pages/                路由对应的页面。只负责组合,不写业务逻辑,不直接发请求
│   ├── features/             业务模块,一个业务一个目录
│   └── shared/               与业务无关、可以复用的部分:api、ui、hooks、lib、i18n、theme、config
└── Dockerfile
```

业务模块:`auth`、`dashboard`、`sites`、`certificates`、`releases`、`site-keys`、`upstreams`、`api-keys`、`users`、`audit-logs`、`system`、`plugins`、`command-palette`。每个模块内部:

```text
features/sites/
├── api/          请求函数,以及查询 key 和 TanStack Query 的 hooks
├── model/        类型和纯函数:校验、转换、由数据推导出的状态。不依赖 React
├── components/   这个业务的组件
├── locales/      en.json、zh-CN.json
└── index.ts      对外公开的内容。模块外只能从这里引用
```

**依赖方向只能自上而下:`app → pages → features → shared`。**

- `shared` 不能引用 `features`、`pages`、`app`。
- 一个业务模块引用另一个时,只能引用对方的 `index.ts`,并且不能互相引用成环。
- 模块内部:`components` 可以用 `api` 和 `model`;`api` 可以用 `model`;`model` 只依赖 `shared/lib`。
- 组件不直接调用请求封装,只通过本模块 `api` 里的 hooks。
- OpenAPI 生成的类型只在 `api` 层使用,向上提供 `model` 里定义的类型。

这些约定用 ESLint 规则检查,违反时 CI 失败。

## 命名规范

| 对象 | 规则 | 例子 |
|---|---|---|
| 目录 | kebab-case。业务模块用复数名词 | `features/audit-logs/` |
| 文件 | kebab-case,用后缀表明内容 | `site-form.tsx`、`site-api.ts`、`site-queries.ts`、`site-form.module.css` |
| 测试文件 | 与被测文件同目录,加 `.test`。端到端测试在 `e2e/` 下,加 `.spec` | `site-rules.test.ts`、`e2e/login.spec.ts` |
| 组件 | PascalCase 的名词。一个文件一个对外组件 | `SiteForm` 在 `site-form.tsx` |
| 组件的 props 类型 | 组件名加 `Props` | `SiteFormProps` |
| Hook | `use` 开头。查询用 `useXxxQuery`,修改用 `useXxxMutation` | `useSitesQuery`、`useCreateSiteMutation` |
| 请求函数 | 动词加资源 | `listSites`、`activateRelease`、`retryCertificate` |
| 其他函数 | camelCase,动词开头。返回布尔值的用 `is`、`has`、`can` 开头 | `formatBytes`、`isValidCidr` |
| 事件 | props 用 `onXxx`,处理函数用 `handleXxx` | `onSubmit`、`handleSubmit` |
| 变量 | camelCase。布尔值用 `is`、`has`、`can`、`should` 开头,集合用复数 | `isLoading`、`selectedDomains` |
| 常量 | 模块级的不可变值用 UPPER_SNAKE_CASE | `MAX_DOMAINS_PER_REQUEST` |
| 类型和接口 | PascalCase,不加 `I`、`T` 前缀 | `Site`、`CertificateState` |
| 路由路径 | kebab-case,资源用复数 | `/audit-logs` |
| 翻译的 key | 命名空间是模块名,key 用 camelCase 分层 | `sites:form.nameLabel` |
| CSS Modules 的类名 | camelCase | `styles.ruleList` |
| 环境变量 | 构建时用 `VITE_` 开头,容器里的用 UPPER_SNAKE_CASE | `VITE_DEV_API_TARGET`、`MANAGER_URL` |

- 不用缩写,`id`、`url`、`ip`、`api` 这类通用的除外。
- 只用具名导出,不用默认导出(路由懒加载确实需要时除外)。
- 除了业务模块的 `index.ts`,不写只做转发的 `index.ts`。
- 界面文案不写在组件里,全部放进语言文件。两种语言的 key 必须完全一致。
- 注释用中文,只在需要解释“为什么”的地方写。

## 容易做错的地方

需求文档的第 6 到 9 节和第 13 节有完整说明。最容易出错的几条:

- **地址是语言的唯一依据。** 英文在根路径,中文加 `/zh-CN` 前缀。不根据浏览器语言自动跳转。业务代码不手写语言前缀。
- **密钥只出现在 `Authorization` 请求头里。** 不放进地址、查询 key、日志和错误信息。
- **后端返回的 `message` 只有中文。** 错误提示按 `errorCode` 在前端翻译。证书的失败原因这类后端生成的文字原样显示,不翻译。
- **`PUT /api/v1/sites/{id}` 要提交全部内容。** 增加、移除、移动域名只用专门的接口。原有的规则要带 `ruleId`,否则改路径会丢掉插件设置;传 `preservePlugins: true`,不带旧的访问控制字段。
- **访问控制以最终结果为准。** 站点响应里的 `ipAllow`、`requireKey` 等只反映一层的覆盖,看不到继承来的。判断规则是否需要密钥、是否限流,用 `plugins` 模块的 `effective`。
- **`plugins` 模块不能引用 `sites`**,否则成环。规则列表和访问密钥的数量由页面传入。
- Ant Design 的 `Form.List` 里没有登记的字段,提交时会被静默丢掉。不显示的字段(例如 `ruleId`)要登记成隐藏字段。
- 来自接口的内容一律按文本显示,不使用 `dangerouslySetInnerHTML`。
- 不加载任何第三方的脚本、字体、统计和错误上报。`index.html` 里没有内联脚本。
- `/api/`、`/ui/`、`/.well-known/`、`/assets/`、`/healthz` 不能用作页面的路径。

## 提交规范

- 提交信息用中文,写清楚做了什么。
- **不写 `Co-Authored-By`。**
- 一个提交只做一件事。
- 不要直接推送。推送和发布版本标签由用户决定。

## 工作方式

- 有不明确的地方直接问用户,不要猜测。需求文档没有写到、又会影响结构或行为的事情,先问再做。
- 每一步结束时,代码检查、类型检查、测试和构建都要通过。没有运行的检查要明说,不要说成通过。
- 发现后端接口有问题或不够用时,告诉用户。不要在前端绕过,也不要修改 gateway 仓库。
- 需要连接真实的网关联调,或者要改动 `../fairylandfuture-gateway` 的 `.env`、启动或停止它的容器时,先问用户。
- 不做范围以外的事情:不加监控图表,不做多套网关的管理,不提供直接编辑 Kong 配置的入口。

## 常用命令

需要 Node 26(`.nvmrc`)。Node 25 起不再自带 corepack,先运行 `npm install --global corepack@latest && corepack enable pnpm`。

```bash
pnpm install                 # 安装依赖
pnpm dev                     # 开发服务器,/api/ 转发到 VITE_DEV_API_TARGET(默认 http://127.0.0.1:8088)
pnpm lint                    # ESLint,含分层边界和写死文案的检查
pnpm format:check            # Prettier。pnpm format 直接改写
pnpm typecheck               # TypeScript
pnpm i18n:check              # 两种语言的 key 一致
pnpm test                    # 单元和组件测试
pnpm build                   # 构建到 dist/
pnpm test:e2e                # 端到端测试,先 pnpm build;第一次先 pnpm exec playwright install chromium
pnpm check                   # 以上除端到端测试以外的全部检查和构建
pnpm smoke:image             # 构建镜像并做冒烟检查,需要 Docker
pnpm api:fetch               # 从本机运行的 manager 取得 OpenAPI 文档,保存到 openapi/
pnpm api:generate            # 由 openapi/gateway-api.json 生成 src/shared/api/generated/
node design/tools/render-screens.mjs    # 由 design/canvas/ 重新生成 design/screens/
```
