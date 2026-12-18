import { Typography } from 'antd';
import type { ReactNode } from 'react';

import styles from './mono-text.module.css';

export interface MonoTextProps {
  children: ReactNode;
  /** 超出宽度时截断,悬停可以看到完整内容 */
  isEllipsis?: boolean;
  /** 显示复制按钮 */
  isCopyable?: boolean;
  type?: 'secondary';
}

/** 等宽字体:域名、路径、密钥、哈希、IP */
export function MonoText({
  children,
  isEllipsis = false,
  isCopyable = false,
  type,
}: MonoTextProps) {
  return (
    <Typography.Text
      className={styles.monoText}
      type={type}
      ellipsis={isEllipsis ? { tooltip: children } : false}
      copyable={isCopyable}
    >
      {children}
    </Typography.Text>
  );
}
