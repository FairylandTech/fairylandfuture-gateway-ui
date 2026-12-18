import { Result } from 'antd';
import type { ReactNode } from 'react';

import styles from './status-result.module.css';

export interface StatusResultProps {
  /** 描边图标,不用内置插画 */
  icon: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** 整页的结果(404、没有权限)标题是页面的 h1 */
  isPageHeading?: boolean;
  tone?: 'neutral' | 'error';
}

/** 404、没有权限、页面出错这类结果页 */
export function StatusResult({
  icon,
  title,
  description,
  actions,
  isPageHeading = true,
  tone = 'neutral',
}: StatusResultProps) {
  return (
    <Result
      className={styles.statusResult}
      icon={<span className={tone === 'error' ? styles.errorIcon : styles.icon}>{icon}</span>}
      title={isPageHeading ? <h1 className={styles.title}>{title}</h1> : title}
      subTitle={description}
      extra={actions}
    />
  );
}
