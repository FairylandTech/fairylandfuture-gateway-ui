# 实现标注

三件事:哪些内容只有管理员能看到,每个画面由哪些 Ant Design 组件组成,哪些地方和 Ant Design 的默认样式不同。

## 只有管理员可见

| 位置 | 管理员看到 | 普通用户看到 |
|---|---|---|
| 侧边栏 | “Administration / 系统管理”分组:用户、操作日志、插件、系统状态 | 分组隐藏。直接输入地址时显示“没有权限”的页面 |
| 顶栏 | 系统健康指示 | 隐藏 |
| 总览 | 范围是“整个网关”;系统健康、最近操作、登记后端 | 范围是“我的站点”;这三项隐藏 |
| 站点列表 | 所有者一列,以及按所有者筛选 | 都隐藏,只列出自己的站点 |
| 新建站点、站点设置 | 所有者字段;转交所有者 | 隐藏,站点属于当前用户 |
| 规则表单 | 后端选择框旁边的“登记新的后端”链接 | 只有选择框 |
| 后端 | 登记、修改、删除 | 只读列表,加一句说明 |
| 全局搜索 | 用户分组;登记后端;管理员的页面 | 这些结果不出现 |

## 每个画面用到的组件

| 画面 | 组件 |
|---|---|
| 整体框架 | `Layout`、`Layout.Sider`(可收起)、`Menu`(inline,带分组)、`Breadcrumb`、`Dropdown`、`Avatar`、`Tag`、`Button`;宽度小于 992 时菜单放进 `Drawer` |
| 全局搜索 | `Modal`(无标题、无页脚,距顶部 80)里放 `Input`(无边框,大号)和带分组的 `Menu`。不自己实现控件 |
| 登录 | `Card`、`Form`、`Input.Password`、`Checkbox`、`Button`、`Alert`、`Segmented` |
| 总览 | `Card`、`Statistic`、分段的状态条(四个 `div` 的 `Flex`)、`Table`、`List`、`Tag`、`Steps`(纵向,空网关时)、`Result`、`Skeleton` |
| 站点列表 | `Input`(搜索)、`Select`、`Table`、`Tag`;宽度小于 576 时改为 `Card` 列表 |
| 新建站点、规则 | `Form`(vertical)、`Input`、`Input.TextArea`、带后缀的 `InputNumber`、`Select`、`Switch`、`Segmented`、`Form.List`(每条规则一张卡片)、`Collapse`(ghost)、`Alert` |
| 域名与证书 | `Table`(虚拟滚动、固定表头、行选择、右侧固定的操作列)、`Tag`、`Input`、`Select`、`Modal`、`Radio.Group`、`message`、`Typography` 的省略 |
| 发布版本 | `Upload.Dragger`、`Progress`、`Alert`、`Table`、`Modal.confirm`、`Typography` 的复制 |
| 密钥 | `Table`、`Modal`、`Form`、`Segmented`、`DatePicker`、`Alert`。只显示一次的对话框是 `closable=false`、`maskClosable=false`、`keyboard=false` 的 `Modal` |
| 用户、操作日志 | `Table`、`Tag`、`Avatar`、`Select`、`Radio.Group`、`Switch`、`Modal`;操作日志用“加载更多”按钮,不用 `Pagination` |
| 系统状态、插件 | `Card`、`Descriptions`、`Tag`、`Alert`、`Button` |
| 页面状态 | `Skeleton`、`Empty`(`image` 换成描边图标)、`Result`(设置 `icon`)、`Alert`、`message` |

## 与 Ant Design 默认样式不同的地方

变量名按 Ant Design 6.7.4 核对过。实施时版本不同的话,以官方文档为准。

“做法”一栏写着 JSON 的,已经包含在 [`../tokens/`](../tokens/) 的主题变量里,不用再做。

| 位置 | 与默认的差别 | 做法 |
|---|---|---|
| 控件边框 | 加深,与底色的对比度达到 3:1 | JSON:`colorBorder`。分隔线仍用 `colorBorderSecondary` |
| 说明文字、占位文字 | 加深,对比度达到 4.5:1 | JSON:`colorTextTertiary`、`colorTextPlaceholder` |
| 语义色的浅底和边框 | 手工指定 | JSON:`colorSuccessBg`、`colorSuccessBorder` 等 |
| 顶栏和侧边栏 | 底色与卡片相同。顶栏高 56,左右内边距 24 | JSON:`Layout` |
| 侧边栏尺寸 | 宽 232,收起后 64。宽度小于 992 时改为抽屉 | `Layout.Sider` 的 `width`、`collapsedWidth`;抽屉用 `Drawer` |
| 菜单选中项 | 字重 500 | 样式覆盖。底色、文字颜色、圆角用默认值 |
| 表格 | 中等行高,单元格左右内边距 16。不分页 | `size="middle"`;JSON:`Table`;`pagination={false}` |
| 控件高度 | 默认 32。表格里的操作按钮用小号 24,登录页用大号 40 | `size="small"`、`size="large"` |
| 开关的关闭态 | 轨道加深,对比度达到 3:1 | JSON:`Switch` |
| 暗色主题的主按钮 | 深色文字 | JSON:`Button.primaryColor` |
| 状态标签 | 浅底加边框 | `Tag` 用 `variant="outlined"`。6.x 默认是 `filled`,没有边框 |
| “已过期”“无法连接”标签 | 实心红底,白字 | `Tag` 用 `variant="solid"`,`color` 传上面的色值。暗色下文字保持白色,靠 JSON 里的 `Tag.solidTextColor` |
| 主色浅底标签 | `Tag` 没有这个预设 | 用 `colorPrimaryBg`、`colorPrimaryBorder`、`colorPrimary` 设置样式。不要把色值传给 `color`:它按固定亮度计算底色,暗色下不对 |
| 焦点环 | 2px,主色,向外偏移 2px | 全局 `:focus-visible` 样式。默认的焦点环太浅 |
| 空状态和结果页 | 用描边图标,不用内置插画 | `Empty` 的 `image`、`Result` 的 `icon` |
| 命令面板 | 没有现成的组件 | `Modal`(无标题、无页脚)里放无边框的 `Input` 和分组的 `Menu`。不从零实现控件 |

## 设计稿与实现的差别

设计稿是可以操作的示意,下面这些地方以需求为准,不要照搬设计稿:

- **示例数据是编的。** 站点、域名、用户、日志、时间都只是示例。字段和接口以 `../fairylandfuture-gateway/docs/api.md` 为准。
- **中文只画了五个画面**:登录、总览、新建站点、域名与证书、导航和顶栏。其他画面的中文文案由实现时补全,术语见下表。
- **画面里的数据都在内存里。** 刷新后复原,所有站点都打开同一个详情。
- **主题和语言在画面之间靠链接上的参数传递。** 实现时不这样做:主题存在浏览器里,语言由地址的前缀决定。
- **全局搜索的快捷键只在 `screens/` 的画面里可用**,画布里要点搜索框。实现时两种方式都要有。
- **API Key 剩余多少天算“即将过期”没有规定。** 实现前要先问清楚。

## 术语

| 英文 | 中文 |
|---|---|
| Overview | 总览 |
| Site | 站点 |
| Domain | 域名 |
| Rule | 规则 |
| Upstream | 后端 |
| Target | 地址 |
| Release | 发布版本 |
| Certificate | 证书 |
| Access key | 访问密钥 |
| API key | API Key |
| Audit log | 操作日志 |
| System status | 系统状态 |
| Plugin | 插件 |
