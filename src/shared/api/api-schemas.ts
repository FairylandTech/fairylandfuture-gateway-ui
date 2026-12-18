import type { components } from './generated/gateway-api';

/**
 * 由 OpenAPI 生成的接口类型。只在各业务模块的 api 层使用,向上提供 model 里定义的类型。
 * OpenAPI 文档没有标注必填字段,生成的字段都是可选的,用 requireField 取出必有的字段。
 */
export type ApiSchemas = components['schemas'];
