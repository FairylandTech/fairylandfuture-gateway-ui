import { Tag } from 'antd';

import styles from './code-tag.module.css';
import type { StatusTagTone } from './status-tag-presets';
import { useToneProps } from './use-tone-props';

export interface CodeTagProps {
  tone: Exclude<StatusTagTone, 'errorSolid'>;
  /** 原样显示的内容,例如请求方法和状态码 */
  children: string | number;
}

/** 没有图标、等宽字体的标签:操作日志的请求方法和状态码 */
export function CodeTag({ tone, children }: CodeTagProps) {
  const toneProps = useToneProps(tone);
  return (
    <Tag {...toneProps} className={styles.codeTag}>
      {children}
    </Tag>
  );
}
