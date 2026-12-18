import { Flex, Spin } from 'antd';
import { useTranslation } from 'react-i18next';

import styles from './full-page-loading.module.css';

/** 打开页面时验证保存的密钥,完成之前显示 */
export function FullPageLoading() {
  const { t } = useTranslation();
  return (
    <Flex align="center" justify="center" className={styles.fullPageLoading}>
      <Spin size="large" description={t('state.loading')} />
    </Flex>
  );
}
