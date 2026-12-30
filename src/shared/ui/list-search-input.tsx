import { SearchOutlined } from '@ant-design/icons';
import { Input } from 'antd';

import styles from './list-search-input.module.css';

export interface ListSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  /** 占位文字,也是读屏软件读出的名称 */
  label: string;
}

/** 列表上方的搜索框 */
export function ListSearchInput({ value, onChange, label }: ListSearchInputProps) {
  return (
    <Input
      allowClear
      prefix={<SearchOutlined aria-hidden />}
      placeholder={label}
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={styles.listSearchInput}
    />
  );
}
