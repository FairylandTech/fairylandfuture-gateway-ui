import { Card, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { Navigate, useSearchParams } from 'react-router';

import { LoginForm, useSession } from '@/features/auth';
import { ROUTE_PATHS } from '@/shared/config/route-paths';
import { useLocalizedNavigate } from '@/shared/i18n/use-localized-navigate';
import { useLocalizedPath } from '@/shared/i18n/use-localized-path';
import { isSafeRedirectPath } from '@/shared/lib/redirect';
import { LanguageSwitch } from '@/shared/ui/language-switch';
import { LogoMark } from '@/shared/ui/logo-mark';
import { ThemeSwitch } from '@/shared/ui/theme-switch';

import styles from './login-page.module.css';

/** 登录。也可以切换语言和主题 */
export function LoginPage() {
  const { t } = useTranslation(['auth', 'app']);
  const [searchParams] = useSearchParams();
  const navigate = useLocalizedNavigate();
  const localize = useLocalizedPath();
  const status = useSession((state) => state.status);
  const redirect = searchParams.get('redirect');
  // 回跳的地址只接受站内的相对路径
  const returnPath = isSafeRedirectPath(redirect) ? redirect : undefined;

  if (status === 'signed-in') {
    return <Navigate to={localize(returnPath ?? ROUTE_PATHS.overview)} replace />;
  }

  return (
    <Flex vertical align="center" className={styles.loginPage}>
      <Flex justify="flex-end" gap={8} wrap className={styles.toolbar}>
        <LanguageSwitch variant="segmented" />
        <ThemeSwitch variant="segmented" />
      </Flex>
      <main className={styles.main}>
        <Flex align="center" justify="center" gap={8} className={styles.brand}>
          <LogoMark size={32} />
          <span className={styles.wordmark}>
            <span className={styles.brandFirst}>{t('app:brand.first')}</span>{' '}
            {t('app:brand.second')}
          </span>
        </Flex>
        <Card className={styles.card}>
          <Typography.Title level={1} className={styles.title}>
            {t('auth:login.title')}
          </Typography.Title>
          <Typography.Paragraph type="secondary">{t('auth:login.subtitle')}</Typography.Paragraph>
          <LoginForm
            returnPath={returnPath}
            onSignedIn={() => navigate(returnPath ?? ROUTE_PATHS.overview, { replace: true })}
          />
        </Card>
      </main>
    </Flex>
  );
}
