# 状态标签

状态标签都用 `Tag` 加 `icon`。每个状态的颜色、图标、文案都不同。“颜色”一栏是 `Tag` 的 `color`;“实心红”和“主色浅底”的做法见 [`annotations.md`](annotations.md) 的“与 Ant Design 默认样式不同的地方”。

| 对象 | 状态 | 英文 | 中文 | 颜色 | 图标 |
|---|---|---|---|---|---|
| 证书 | `ACTIVE` | Active | 有效 | `success` | `CheckCircleOutlined` |
| 证书 | `ACTIVE`,带失败原因 | Active · renewal failed | 有效 · 续期失败 | `warning` | `ExclamationCircleOutlined` |
| 证书 | `PENDING` | Pending | 等待签发 | `processing` | `SyncOutlined`,旋转 |
| 证书 | `PENDING`,带失败原因 | Pending · DNS not ready | 等待签发 · 域名未解析 | `warning` | `ClockCircleOutlined` |
| 证书 | `FAILED` | Failed | 签发失败 | `error` | `CloseCircleOutlined` |
| 证书 | `EXPIRED` | Expired | 已过期 | 实心红 | `ExclamationCircleFilled` |
| 系统 | Kong 正常 | Healthy | 正常 | `success` | `CheckCircleOutlined` |
| 系统 | Kong 无法连接 | Unreachable | 无法连接 | 实心红 | `DisconnectOutlined` |
| 系统 | 配置与数据库一致 | In sync | 与数据库一致 | `success` | `CheckCircleOutlined` |
| 系统 | 配置不一致 | Out of sync | 不一致 | `warning` | `SyncOutlined` |
| 系统 | 证书签发已启用 | Enabled | 已启用 | `success` | `CheckCircleOutlined` |
| 系统 | 证书签发未启用 | Disabled | 未启用 | `default` | `StopOutlined` |
| 系统 | 证书机构是正式环境 | Production | 正式环境 | `default` | `SafetyCertificateOutlined` |
| 系统 | 证书机构是测试环境 | Staging | 测试环境 | `warning` | `ExperimentOutlined` |
| 用户 | 启用 | Enabled | 启用 | `success` | `CheckCircleOutlined` |
| 用户 | 停用 | Disabled | 停用 | `default` | `StopOutlined` |
| 用户 | 管理员 | Admin | 管理员 | 主色浅底 | `SafetyCertificateOutlined` |
| 用户 | 普通用户 | User | 普通用户 | `default` | `UserOutlined` |
| API Key | 有效 | Active | 有效 | `success` | `CheckCircleOutlined` |
| API Key | 即将过期 | Expires in N days | N 天后过期 | `warning` | `ClockCircleOutlined` |
| API Key | 已过期 | Expired | 已过期 | `error` | `CloseCircleOutlined` |
| API Key | 从未使用 | Never used | 从未使用 | `default` | `MinusCircleOutlined` |
| API Key | 当前登录用的密钥 | This session | 当前登录 | 主色浅底 | `LoginOutlined` |
| 发布版本 | 正在使用 | In use | 正在使用 | 主色浅底 | `CheckOutlined` |
| 规则类型 | `PROXY` | Proxy to upstream | 转发到后端 | `default` | `SwapOutlined` |
| 规则类型 | `STATIC` | Static files | 静态文件 | `default` | `FileTextOutlined` |
| 访问控制 | IP 白名单 | IP allowlist | IP 白名单 | `default` | `SafetyOutlined` |
| 访问控制 | IP 黑名单 | IP blocklist | IP 黑名单 | `default` | `StopOutlined` |
| 访问控制 | 访问密钥 | Access key | 访问密钥 | `default` | `KeyOutlined` |
| 访问控制 | 限流 | Rate limit | 限流 | `default` | `ThunderboltOutlined` |
| 插件的选择 | 继承 | Inherit | 继承 | `default` | `ArrowDownOutlined` |
| 插件的选择 | 覆盖 | Override | 覆盖 | 主色浅底 | `EditOutlined` |
| 插件的选择 | 禁用 | Disabled | 禁用 | `default` | `StopOutlined` |
| 插件 | 全局强制 | Enforced | 强制 | 主色浅底 | `LockOutlined` |
| 插件的最终结果 | 启用 | On | 启用 | `success` | `CheckCircleOutlined` |
| 插件的最终结果 | 不启用 | Off | 不启用 | `default` | `MinusCircleOutlined` |
| 插件的变更预览 | `RELAXED` | Relaxed | 放宽 | `warning` | `UnlockOutlined` |
| 插件的变更预览 | `REVIEW` | Needs review | 需要核对 | `warning` | `QuestionCircleOutlined` |
| 插件的变更预览 | `TIGHTENED` | Tightened | 收紧 | `default` | `SafetyOutlined` |
| 插件的变更预览 | `CHANGED` | Changed | 有变化 | `default` | `SwapOutlined` |
| 操作日志 | 方法 `POST`、`PUT` | 原样显示 | 原样显示 | 主色浅底 | 无,等宽字体 |
| 操作日志 | 方法 `DELETE` | 原样显示 | 原样显示 | `error` | 无,等宽字体 |
| 操作日志 | 状态码 2xx | 原样显示 | 原样显示 | `success` | 无,等宽字体 |
| 操作日志 | 状态码 4xx | 原样显示 | 原样显示 | `warning` | 无,等宽字体 |
| 操作日志 | 状态码 5xx | 原样显示 | 原样显示 | `error` | 无,等宽字体 |

- 带失败原因的 `ACTIVE` 证书不算故障,旧证书还在用。`EXPIRED` 最严重,在列表里排在最前。
- 插件的标签是实现时补充的,画面里没有。选择和是否强制是类别,不是健康状态。
- 规则类型、访问控制、请求方法是类别,不是健康状态,用中性色或主色浅底,不借用成功、警告、错误的颜色。`DELETE` 和 4xx、5xx 除外。
- 顶栏的系统健康指示用同样的三种颜色,图标用实心的:正常是 `CheckCircleFilled` 和 “Healthy / 运行正常”;Kong 无法连接时整块变为错误色浅底,`CloseCircleFilled`,“Kong unreachable / Kong 无法连接”;配置不一致时整块变为警告色浅底,`ExclamationCircleFilled`,“Config out of sync / 配置不一致”。
- API Key 剩余多少天算“即将过期”,设计稿没有规定。实现前问我。

画面见 `screens/SpecStatus.html`。
