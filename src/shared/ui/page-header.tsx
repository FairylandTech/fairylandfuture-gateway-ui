import { Flex, Typography } from 'antd';
import type { ReactNode } from 'react';

import styles from './page-header.module.css';

export interface PageHeaderProps {
  title: ReactNode;
  /** 标题下面的一句说明 */
  description?: ReactNode;
  /** 右侧的操作 */
  extra?: ReactNode;
  /** 标题旁边的标签等 */
  tags?: ReactNode;
}

/** 每页一个的页头。标题是页面里唯一的 h1 */
export function PageHeader({ title, description, extra, tags }: PageHeaderProps) {
  return (
    <header className={styles.pageHeader}>
      <Flex justify="space-between" align="flex-start" gap={16} wrap>
        <div className={styles.heading}>
          <Flex align="center" gap={8} wrap>
            <Typography.Title level={1} className={styles.title}>
              {title}
            </Typography.Title>
            {tags}
          </Flex>
          {description ? (
            <Typography.Paragraph type="secondary" className={styles.description}>
              {description}
            </Typography.Paragraph>
          ) : null}
        </div>
        {extra ? (
          <Flex gap={8} wrap>
            {extra}
          </Flex>
        ) : null}
      </Flex>
    </header>
  );
}
