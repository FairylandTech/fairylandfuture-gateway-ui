// 从本机运行的 manager 取得 OpenAPI 文档,保存为 openapi/gateway-api.json。
// 之后运行 pnpm api:generate 生成接口类型。打开文档不需要密钥。
import { writeFileSync } from 'node:fs';

const target = process.env.VITE_DEV_API_TARGET ?? 'http://127.0.0.1:8088';
const url = new URL('/ui/api-docs', target);
const output = new URL('../openapi/gateway-api.json', import.meta.url);

const response = await fetch(url);
if (!response.ok) {
  console.error(`无法取得 ${url.toString()}:HTTP ${String(response.status)}`);
  process.exit(1);
}
const document: unknown = await response.json();
writeFileSync(output, `${JSON.stringify(document, null, 2)}\n`);
console.log(`已保存 ${output.pathname}`);
