import { ToolOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/shared/ui/empty-state';

/**
 * 骨架阶段的占位页:路由、导航和权限已经接好,页面内容在后续步骤里实现。实现后删除。
 */
export function PendingPage() {
  const { t } = useTranslation('app');
  return (
    <EmptyState
      icon={<ToolOutlined />}
      title={t('pending.title')}
      description={t('pending.description')}
    />
  );
}
