import { useParams } from 'react-router';

/** 地址里的数字编号。不是正整数时返回 null,页面按“不存在”处理 */
export function useNumericParam(name: string): number | null {
  const value = useParams()[name];
  if (value === undefined || !/^[1-9]\d{0,15}$/.test(value)) {
    return null;
  }
  return Number(value);
}
