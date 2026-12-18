import { InboxOutlined } from '@ant-design/icons';
import { Empty, Typography } from 'antd';
import type { ReactNode } from 'react';

import styles from './empty-state.module.css';

export interface EmptyStateProps {
  /** 描边图标,不用内置插画 */
  icon?: ReactNode;
  title: ReactNode;
  /** 说明这里放什么 */
  description?: ReactNode;
  /** 能把它填上的操作。筛选后没有结果时换成“清除筛选” */
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <Empty
      className={styles.emptyState}
      image={<span className={styles.icon}>{icon ?? <InboxOutlined aria-hidden />}</span>}
      description={
        <>
          <Typography.Text strong className={styles.title}>
            {title}
          </Typography.Text>
          {description ? (
            <Typography.Paragraph type="secondary" className={styles.description}>
              {description}
            </Typography.Paragraph>
          ) : null}
        </>
      }
    >
      {action}
    </Empty>
  );
}
