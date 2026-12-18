# 设计稿

Fairyland Gateway 管理前端的设计:主题变量、设计规范,以及全部页面的画面。组件体系是 Ant Design,配色方案选定 **B · Iris(鸢尾紫)**。

这个目录只是参考资料,不参与构建、检查、测试和镜像。

## 从哪里看起

1. 用浏览器打开 [`screens/index.html`](screens/index.html),可以看到全部 141 张画面。点开任意一张都可以操作,见下面的“画面可以操作”。请用 Chrome、Safari 这类普通浏览器:Claude 桌面应用的预览面板不加载内嵌的本地页面,索引里的缩略图会是空白。
2. 读 [`spec/`](spec/) 里的四份规范。
3. 实现主题时用 [`tokens/`](tokens/) 里的两份 JSON。

## 目录

| 路径 | 内容 |
|---|---|
| `tokens/iris.light.json`、`tokens/iris.dark.json` | 选定方案的 Ant Design 主题变量,亮色和暗色 |
| `tokens/extra.json` | 主题变量表达不了的颜色:“已过期”“无法连接”两个实心标签的底色 |
| `tokens/alternatives/` | 没有选用的另外两套方案(Evergreen、Graphite),只作存档 |
| `spec/foundations.md` | 字体、层级、间距、圆角、阴影、图标、焦点、标志、断点 |
| `spec/status-tags.md` | 每个状态的文案、颜色和图标 |
| `spec/patterns.md` | 表格、表单、空/加载/出错、确认、只显示一次的密钥 |
| `spec/annotations.md` | 管理员可见范围、每个画面用到的组件、与 Ant Design 默认样式的差别、术语 |
| `screens/` | 每张画板一个页面,可以点击和操作。整个目录由脚本生成,不要手改 |
| `screens/js/` | 画面用的脚本:`runtime.js` 和每个组件一个文件(`c/`),也是生成的 |
| `canvas/` | 设计画布的源文件(`*.dc.html`、`gw.css`、`canvas.json`) |
| `assets/` | 标志图形和 favicon 的 SVG |
| `tools/render-screens.mjs` | 由 `canvas/` 生成 `screens/` 的脚本 |
| `tools/runtime.js` | 画面用的小型运行时的源文件:渲染模板,响应点击和输入 |

## 画面和路由的对应

| 路由 | 画面 |
|---|---|
| `/login` | `Login.html` |
| `/` | `Main.html`(总览) |
| `/sites` | `Sites.html` |
| `/sites/new` | `NewSite.html` |
| `/sites/:siteId` | `SiteOverview.html` |
| `/sites/:siteId/domains` | `SiteDomains.html` |
| `/sites/:siteId/rules` | `SiteRules.html` |
| `/sites/:siteId/releases` | `SiteReleases.html` |
| `/sites/:siteId/keys` | `SiteKeys.html` |
| `/sites/:siteId/settings` | `SiteSettings.html` |
| `/upstreams` | `Upstreams.html` |
| `/api-keys` | `ApiKeys.html` |
| `/users`、`/users/:userId` | `Users.html`、`UserDetail.html` |
| `/audit-logs` | `AuditLogs.html` |
| `/system` | `SystemStatus.html` |
| `/plugins` | `Plugins.html` |
| 不存在的地址 | `Status.html` |
| 没有权限 | `Status-403.html` |

其余文件是这些页面的变体,按文件名区分:

| 文件名 | 是什么 |
|---|---|
| `…-loading`、`…-empty`、`…-error` | 页面的加载、空、出错状态,按 1280 宽绘制 |
| `Login-…`、`New-site-…`、`Domains-…`、`Releases-…`、`Api-key-…`、`Access-key-…`、`Site-delete`、`Rules-…`、`Upstream-new`、`User-…`、`System-…`、`Overview-kong-down` | 对话框、流程的中间状态和系统出问题时的样子 |
| `Overview-user`、`Upstreams-user` | 普通用户看到的样子 |
| `Overview-search` | 全局搜索(命令面板) |
| `Dark-…` | 暗色主题 |
| `ZH-…` | 简体中文 |
| `N768-…`、`N390-…` | 768 和 390 宽 |
| `Sider`、`Topbar`、`SiteHeader`、`RulesForm`、`KeyOnce` | 多个页面共用的部件 |
| `SpecFoundations`、`SpecStatus`、`SpecPatterns`、`SpecNotes` | 规范的画板,内容与 `spec/` 相同(英文) |
| `Palette`、`A-Evergreen-…`、`B-Iris-…`、`C-Graphite-…` | 三套配色方案的色板和对比画面 |

## 画面可以操作

打开任意一张画面,脚本会接管页面。能用的有:

- 按钮、开关、下拉菜单、标签页,以及页面之间的链接;
- 表单的输入和校验,包括新建站点时网关返回的域名冲突;
- 对话框。按 Esc 可以关闭有“关闭”或“取消”的对话框;“只显示一次”的密钥对话框关不掉,只能点 “I’ve saved it”;
- 全局搜索:点顶栏的搜索框,或者按 `⌘K` / `Ctrl K`。上下键选择,回车进入;
- 主题和语言切换。选择会跟着链接带到下一个画面;
- 对话框、菜单和提示出现时有进场动效。系统开启“减少动态效果”时没有。

九个流程从这些画面开始:

| 流程 | 从哪张画面开始 | 怎么走 |
|---|---|---|
| 登录 | `Login.html` | 直接点登录会报错。输入 `gwk_demo12345` 这样的密钥后登录,进入总览 |
| 新建站点 | `NewSite.html` | 点创建 → 修正名称和域名 → 再点,出现域名冲突 → 删掉 `www.example.com` → 创建 |
| 批量增加域名 | `SiteDomains.html` | Add domains → 提交 → 逐行结果 |
| 发布和回滚 | `SiteReleases.html` | 点上传区域 → 进度 → #8 生效 → 在 #7 上点 Switch to this release |
| 创建密钥 | `ApiKeys.html`、`SiteKeys.html` | Create → 填名称 → 只显示一次的对话框 |
| 证书重试 | `SiteDomains.html` | 在失败的一行点 Retry,按钮变为不可用并显示可以重试的时间 |
| 删除站点 | `SiteSettings.html` | Delete site → 输入 `Customer portals` |
| 全局搜索 | 任意带顶栏的画面 | `⌘K`,输入 `port` 或 `key` |
| 切换语言和主题 | 任意带顶栏的画面 | 顶栏的地球和太阳按钮 |

需要知道的限制:

- 数据都在内存里,刷新页面就复原。
- 列表和搜索结果里的每个站点都打开同一个详情(Customer portals)。
- 登录接受任何 `gwk_` 加 8 位以上字母数字的密钥。
- 中文只画了五个画面(登录、总览、新建站点、域名与证书、导航和顶栏)。其他画面切到中文时只有外框变化。
- `Dark-…`、`ZH-…` 这些画板固定了主题或语言;加载、空、出错的画板固定了状态。
- 索引页的缩略图不运行脚本。

## 哪个说了算

| 问题 | 以什么为准 |
|---|---|
| 颜色 | `tokens/` 里的 JSON |
| 状态的文案、颜色、图标 | `spec/status-tags.md` |
| 布局、层级、英文文案 | `screens/` 里的画面 |
| 行为、路由、校验、权限 | 需求文档 `../fairylandfuture-gateway/docs/prompts/03-admin-ui-frontend.md` |
| 接口和字段 | `../fairylandfuture-gateway/docs/api.md` |

设计稿与需求或接口文档不一致时,以需求和接口为准,并把不一致的地方提出来。设计稿里的站点、域名、用户、日志都是示例数据。

## 主题变量怎么用

两份 JSON 的结构是 `{ "token": …, "components": … }`,加上算法后直接传给 `ConfigProvider` 的 `theme`:

- 亮色:`iris.light.json` 配合 `theme.defaultAlgorithm`。
- 暗色:`iris.dark.json` 配合 `theme.darkAlgorithm`。

需要知道的三件事:

- 暗色算法会把种子色与 `#141414` 按 85% 混合。所以暗色下实际显示的主色是 `#A09BDC`,不是 JSON 里的 `#B9B3FF`。设计稿按实际显示的颜色绘制,不要为了对上 JSON 去改种子色。
- 各语义色的 `Bg` 和 `Border` 是手工指定的,不要删掉让算法推导。种子色为了对比度取得偏深,推导出的浅底色会发灰,对比度也不够。
- 变量名按 Ant Design 6.7.4 核对过。实施时版本不同的话,以官方文档为准。

## `gw.css` 和画面里的脚本不是实现的参考

`canvas/gw.css` 和 `screens/gw.css` 是为了画设计稿而写的,用普通 CSS 模拟 Ant Design 组件的外观。实现时不要复制里面的样式和类名:用 Ant Design 的组件,颜色、间距、圆角取自主题变量。与默认样式不同的地方都列在 `spec/annotations.md` 里。

`tools/runtime.js` 和 `screens/js/` 同样只是为了让设计稿能操作。它们不是 React,也不调用接口,不要搬进 `src/`。

静态画面里的图标写成 `<use href="#组件名">`,例如 `#CheckCircleOutlined`,对应 `@ant-design/icons` 里同名的组件。

## 修改设计

设计在 Claude 的设计画布里修改:<https://claude.ai/artifact/Ebf2zM7BKHDQG66u1cCV1r>。画布是私有的,只有所有者能打开。

`canvas/` 是画布文件的副本。画布改动之后:

1. 把画布里的文件同步到 `canvas/`;
2. 重新生成静态画面:

```bash
node design/tools/render-screens.mjs
```

每张画面的 HTML 里有一份初始状态的静态内容,不开脚本也能看。
