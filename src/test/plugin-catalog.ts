/**
 * GET /api/v1/plugins 的返回内容(管理员),取自 gateway 0.3.0。组件测试和端到端测试的假网关共用。
 * 普通用户得到的 scopes 里没有 GLOBAL。
 */
export const PLUGIN_CATALOG = [
  {
    name: 'ip-restriction',
    title: 'IP 黑白名单',
    description:
      'allow 不为空时,只有名单里的 IP 可以访问;同时在两个名单里的 IP 不能访问。allow 取最近一层填写的,deny 把全局、站点、规则的名单合并。全局只能设置 deny',
    scopes: ['GLOBAL', 'SITE', 'RULE'],
    ruleTypes: ['PROXY', 'STATIC'],
    fields: [
      {
        name: 'allow',
        type: 'STRING_LIST',
        description: '白名单,IP 或网段。不填写时沿用上级的白名单,填写 [] 清除上级的白名单',
        required: false,
        maxItems: 200,
      },
      {
        name: 'deny',
        type: 'STRING_LIST',
        description: '黑名单,IP 或网段,追加到上级的黑名单后面',
        required: false,
        maxItems: 200,
      },
    ],
  },
  {
    name: 'key-auth',
    title: '访问密钥',
    description:
      '访问时必须用请求头 X-API-Key 带上站点的访问密钥,只接受本站点的密钥。只能设置在站点和规则上:全局启用会让还没有密钥的站点全部返回 401',
    scopes: ['SITE', 'RULE'],
    ruleTypes: ['PROXY'],
    fields: [],
  },
  {
    name: 'rate-limiting',
    title: '限流',
    description:
      '每条规则单独计数,同一条规则的多个域名共用计数。需要访问密钥的规则按密钥计数,其他规则按访客 IP 计数。计数保存在 Kong 的内存里,重启 Kong 后清零',
    scopes: ['GLOBAL', 'SITE', 'RULE'],
    ruleTypes: ['PROXY', 'STATIC'],
    fields: [
      {
        name: 'second',
        type: 'INTEGER',
        description: '每秒最多的请求数',
        required: false,
        minimum: 1,
        maximum: 2147483647,
      },
      {
        name: 'minute',
        type: 'INTEGER',
        description: '每分钟最多的请求数,不能小于 second',
        required: false,
        minimum: 1,
        maximum: 2147483647,
      },
      {
        name: 'hour',
        type: 'INTEGER',
        description: '每小时最多的请求数,不能小于 second 和 minute',
        required: false,
        minimum: 1,
        maximum: 2147483647,
      },
    ],
  },
  {
    name: 'cors',
    title: '跨域访问(CORS)',
    description:
      '允许指定来源的网页跨域访问。预检请求由网关直接应答,不转给后端,也不检查访问密钥;不在 IP 白名单里的访客发出的预检请求同样会得到应答,之后的实际请求仍被拒绝',
    scopes: ['GLOBAL', 'SITE', 'RULE'],
    ruleTypes: ['PROXY', 'STATIC'],
    fields: [
      {
        name: 'origins',
        type: 'STRING_LIST',
        description: '允许的来源,如 https://app.example.com。允许全部来源时只填写 *',
        required: true,
        maxItems: 50,
      },
      {
        name: 'methods',
        type: 'ENUM_LIST',
        description: '允许的方法,不填写时允许全部方法',
        required: false,
        defaultValue: [
          'GET',
          'HEAD',
          'PUT',
          'PATCH',
          'POST',
          'DELETE',
          'OPTIONS',
          'TRACE',
          'CONNECT',
        ],
        maxItems: 9,
        options: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS', 'TRACE', 'CONNECT'],
      },
      {
        name: 'headers',
        type: 'STRING_LIST',
        description: '允许的请求头,不填写时允许预检请求里列出的全部请求头',
        required: false,
        maxItems: 50,
      },
      {
        name: 'exposedHeaders',
        type: 'STRING_LIST',
        description: '允许网页读取的响应头',
        required: false,
        maxItems: 50,
      },
      {
        name: 'credentials',
        type: 'BOOLEAN',
        description: '是否允许带上 cookie 等凭据。为 true 时 origins 不能是 *',
        required: false,
        defaultValue: false,
      },
      {
        name: 'maxAge',
        type: 'INTEGER',
        description: '浏览器缓存预检结果的秒数',
        required: false,
        minimum: 0,
        maximum: 86400,
      },
    ],
  },
  {
    name: 'request-size-limiting',
    title: '请求大小限制',
    description: '请求体超过上限时返回 413。最大 1024 MB,不影响管理 API 上传 zip',
    scopes: ['GLOBAL', 'SITE', 'RULE'],
    ruleTypes: ['PROXY', 'STATIC'],
    fields: [
      {
        name: 'allowedPayloadSize',
        type: 'INTEGER',
        description: '请求体的大小上限',
        required: true,
        defaultValue: 128,
        minimum: 1,
        maximum: 1073741824,
      },
      {
        name: 'sizeUnit',
        type: 'ENUM',
        description: 'allowedPayloadSize 的单位',
        required: false,
        defaultValue: 'megabytes',
        options: ['megabytes', 'kilobytes', 'bytes'],
      },
    ],
  },
];
