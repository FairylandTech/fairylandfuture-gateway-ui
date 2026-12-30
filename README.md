# FairylandFuture Gateway 管理前端

[FairylandFuture Gateway](https://github.com/FairylandTech/fairylandfuture-gateway) 的管理页面:一个 React 单页应用,打包成 Docker 镜像,作为 gateway 的 `admin-web` 容器与网关一起部署。它只是管理 API 的界面,没有自己的后端。

> [!WARNING]
> 功能已经全部完成,也与真实的网关联调过接口和页面,还没有发布过版本。

页面:总览、站点(列表、新建,以及详情里的域名与证书、规则、插件、版本、访问密钥、设置)、后端、我的 API Key,以及管理员才有的用户、操作日志、全局插件和系统状态。`⌘K` / `Ctrl K` 打开全局搜索。

- 英文在根路径,中文加 `/zh-CN` 前缀,例如 `/sites` 和 `/zh-CN/sites`。
- 访问密钥、限流、IP 黑白名单、跨域和请求大小限制都是插件,可以设置在全局、站点和规则上,下级继承上级。会放宽限制的修改先预览影响,再确认。需要 gateway 0.3.0 或更新的版本。
- 亮色、暗色、跟随系统,选择保存在浏览器里。
- 只用 API Key 登录。默认只在当前标签页有效,勾选“记住我”后保存在这台设备上,直到退出登录。

## 与 gateway 一起部署

镜像是 `ghcr.io/fairylandtech/fairylandfuture/fairylandfuture-gateway-ui`。gateway 的 `deploy/dev/docker-compose.yml` 和 `deploy/prod/docker-compose.yml` 已经定义了 `admin-web` 服务,默认不启动。在 gateway 的 `.env` 中设置后,再运行一次安装或启动脚本(`./deploy/dev/install.sh` 或 `start.sh`):

```text
COMPOSE_PROFILES=web
GATEWAY_WEB_URL=http://admin-web:8080
# 不填时使用 latest,也可以指定版本,如 v0.1.0
WEB_VERSION=
```

设置了[管理域名](https://github.com/FairylandTech/fairylandfuture-gateway/blob/main/docs/operations.md#管理域名)后,打开 `https://管理域名/` 使用管理页面。详细步骤、更新和回退见 gateway 的[单独部署的管理前端](https://github.com/FairylandTech/fairylandfuture-gateway/blob/main/docs/operations.md#单独部署的管理前端)。

### 通过 SSH 隧道打开

容器也监听服务器本机的 8089 端口(gateway `.env` 的 `WEB_PORT`)。在自己的电脑上建立隧道,再打开 `http://127.0.0.1:8089/`:

```text
ssh -L 8089:127.0.0.1:8089 用户@服务器
```

这样访问不经过 Kong,镜像自己把 `/api/` 和 API 文档转发给 manager,所以同样可以登录和操作。操作日志里的 IP 是前端容器的。

### 镜像的环境变量

| 变量          | 默认值                | 作用                                                              |
| ------------- | --------------------- | ----------------------------------------------------------------- |
| `MANAGER_URL` | `http://manager:8080` | `/api/`、`/ui/docs`、`/ui/api-docs`、`/ui/swagger-ui/` 转发到这里 |

- 容器内监听 8080,只用 HTTP,以 nginx 的非 root 用户(UID 101)运行。
- manager 连不上时容器照常启动并提供页面,`/api/` 返回 502。每次请求时解析 manager 的地址,manager 重建换了 IP 后 10 秒内跟上。
- `/healthz` 返回 200,供健康检查使用。
- 转发 `/api/` 时不限制、不缓冲请求体(上传的 zip 由 manager 判断大小),超时 600 秒。
- `/assets/` 下带哈希的文件缓存一年;其他路径返回 `index.html`,不缓存。

### 内容安全策略

页面带有严格的内容安全策略:脚本、请求、图片只允许同源,不允许被其他网站嵌入,`base-uri` 和 `form-action` 为 `'none'`。`index.html` 里没有内联脚本,主题在第一次绘制前由 `public/boot.js` 设置。

`style-src` 放开了 `'unsafe-inline'`:Ant Design 在运行时生成样式并插入 `<style>`,做不到只允许同源的样式文件。脚本仍然只允许同源,不受影响。策略写在 `deploy/nginx/security-headers.conf`,`vite preview` 使用同一份(`scripts/security-headers.ts`),端到端测试会发现违反策略的写法。

## 本机开发

需要 Node 26(版本写在 `.nvmrc`)。pnpm 的版本由 `package.json` 的 `packageManager` 固定,用 corepack 启用。Node 25 起不再自带 corepack,要先安装:

```bash
npm install --global corepack@latest && corepack enable pnpm
```

```bash
pnpm install
```

```bash
pnpm dev
```

开发服务器在 `http://127.0.0.1:5173`,把 `/api/` 和 API 文档转发到本机的 manager。地址由 `VITE_DEV_API_TARGET` 指定,默认 `http://127.0.0.1:8088`,可以复制 `.env.example` 为 `.env.local` 后修改。连接服务器上的网关时,先建立隧道:`ssh -L 8088:127.0.0.1:8088 用户@服务器`。

### 接口类型

接口的类型由 manager 的 OpenAPI 文档生成,不手改生成的文件。文档的快照在 `openapi/gateway-api.json`,gateway 的接口有变化时更新:

```bash
pnpm api:fetch
```

```bash
pnpm api:generate
```

`api:fetch` 从 `VITE_DEV_API_TARGET` 的 `/ui/api-docs` 取得文档,`api:generate` 生成 `src/shared/api/generated/gateway-api.ts`。

## 目录结构

```text
├── .github/workflows/        发布镜像的工作流
├── deploy/nginx/             镜像里的 nginx 配置模板
├── design/                   设计稿,只是参考,不参与构建
├── docs/prompts/             设计和实现的需求文档
├── e2e/                      端到端测试
├── openapi/                  manager 的 OpenAPI 文档快照
├── scripts/                  语言文件检查、镜像冒烟检查等脚本
├── public/
├── src/
│   ├── app/                  装配:入口、Provider、路由表、路由守卫、整体布局、全局错误边界
│   ├── pages/                路由对应的页面。只负责组合
│   ├── features/             业务模块,一个业务一个目录
│   ├── shared/               与业务无关的部分:api、ui、hooks、lib、i18n、theme、config
│   └── test/                 测试的公共代码:MSW、渲染整个应用
└── Dockerfile
```

依赖方向只能自上而下:`app → pages → features → shared`。业务模块之间只能引用对方的 `index.ts`;模块内部 `components` 可以用 `api` 和 `model`,`api` 可以用 `model`,`model` 只依赖 `shared/lib`。组件不直接调用请求封装,OpenAPI 生成的类型只在 `api` 层使用。这些约定由 ESLint 的 `boundaries/dependencies` 规则检查,违反时 CI 失败。

命名的要点:目录和文件用 kebab-case,业务模块用复数名词;组件用 PascalCase,一个文件一个对外组件;查询的 hook 叫 `useXxxQuery`,修改的叫 `useXxxMutation`;只用具名导出;界面文案全部放进语言文件,翻译的 key 以模块名为命名空间。分层、命名规范和提交规范的完整说明见 [AGENTS.md](AGENTS.md)。

## 检查和测试

| 命令                | 内容                                                                                               |
| ------------------- | -------------------------------------------------------------------------------------------------- |
| `pnpm lint`         | ESLint:TypeScript、React Hooks、无障碍、分层边界、写死的文案                                       |
| `pnpm format:check` | Prettier                                                                                           |
| `pnpm typecheck`    | TypeScript                                                                                         |
| `pnpm i18n:check`   | 两种语言的 key 完全一致                                                                            |
| `pnpm test`         | 单元和组件测试(Vitest、Testing Library,接口用 MSW 模拟)                                            |
| `pnpm test:e2e`     | 端到端测试(Playwright),先运行 `pnpm build`。接口用模拟数据,不需要网关。包括用 axe 检查 WCAG 2.1 AA |
| `pnpm smoke:image`  | 构建镜像,在没有 manager 的情况下启动容器并检查。需要 Docker                                        |
| `pnpm check`        | 依次运行以上除端到端测试和镜像以外的检查,以及构建                                                  |

第一次运行端到端测试前安装浏览器:`pnpm exec playwright install chromium`。

端到端测试覆盖登录和“记住我”、权限、新建站点、增加域名、上传和切换版本、创建 API Key、切换语言和主题、401 后重新登录、全局搜索,以及插件的继承、禁用、强制和预览,登录和新建站点各有一遍中文。无障碍测试用 axe 检查全部页面和主要的对话框,包括亮色、暗色、中文和 390 宽的窄屏,并检查键盘操作。

## 构建和发布镜像

```bash
docker build -t fairylandfuture-gateway-ui .
```

GitHub Actions 的工作流 `.github/workflows/web-image.yml` 与 gateway 的 manager 镜像使用相同的触发条件和标签规则:

| 触发条件                               | 更新的标签                 |
| -------------------------------------- | -------------------------- |
| 推送到 `main`,或向 `main` 提交 PR      | `latest`                   |
| 推送版本标签,如 `v0.1.0`、`v1.0.0-rc1` | 同名标签,同时更新 `latest` |

- 先检查,再发布:代码检查、类型检查、语言文件检查、单元和组件测试、构建、端到端测试、镜像冒烟检查都通过后,才构建 `linux/amd64` 和 `linux/arm64` 的镜像并推送。
- 来自 fork 的 PR 只构建,不推送。
- ghcr 的新镜像默认不公开。第一次推送后,在 GitHub 的包设置里把它设为公开,否则服务器上要先 `docker login ghcr.io`。

## 许可证

[Apache License 2.0](LICENSE)
