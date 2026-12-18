import { ApiError } from './api-error';

/**
 * OpenAPI 文档没有标注必填字段,生成的类型里全部可选。接口实际总会返回的字段用它取出,
 * 缺少时说明接口与前端不一致,按无法识别的响应处理。
 */
export function requireField<T>(value: T | null | undefined, field: string): T {
  if (value === undefined || value === null) {
    throw new ApiError({ kind: 'invalid-response', details: { field } });
  }
  return value;
}
