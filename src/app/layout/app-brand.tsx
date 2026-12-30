import { useTranslation } from 'react-i18next';

import { ROUTE_PATHS } from '@/shared/config/route-paths';
import { LocalizedLink } from '@/shared/i18n/localized-link';
import { LogoMark } from '@/shared/ui/logo-mark';

import styles from './app-brand.module.css';

export interface AppBrandProps {
  /** 侧边栏收起后只显示图形 */
  isCompact?: boolean;
}

/** 文字标志:“FairylandFuture”字重 600,“Gateway”字重 400 */
export function AppBrand({ isCompact = false }: AppBrandProps) {
  const { t } = useTranslation('app');
  return (
    <LocalizedLink
      to={ROUTE_PATHS.overview}
      className={styles.appBrand}
      aria-label={isCompact ? `${t('brand.first')} ${t('brand.second')}` : undefined}
    >
      <LogoMark />
      {isCompact ? null : (
        <span>
          <span className={styles.first}>{t('brand.first')}</span> {t('brand.second')}
        </span>
      )}
    </LocalizedLink>
  );
}
