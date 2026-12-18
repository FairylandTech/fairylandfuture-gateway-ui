import { Menu } from 'antd';
import { useTranslation } from 'react-i18next';

import styles from './app-navigation.module.css';
import { useNavItems } from './use-nav-items';

export interface AppNavigationProps {
  isCollapsed?: boolean;
  /** 在抽屉里点了导航项之后关闭抽屉 */
  onNavigate?: () => void;
}

export function AppNavigation({ isCollapsed = false, onNavigate }: AppNavigationProps) {
  const { t } = useTranslation('app');
  const { items, selectedKey } = useNavItems();
  return (
    <nav aria-label={t('nav.label')}>
      <Menu
        mode="inline"
        items={items}
        selectedKeys={selectedKey ? [selectedKey] : []}
        inlineCollapsed={isCollapsed}
        onClick={onNavigate}
        className={styles.menu}
      />
    </nav>
  );
}
