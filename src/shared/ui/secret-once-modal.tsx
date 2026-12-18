import { WarningFilled } from '@ant-design/icons';
import { Alert, Button, Flex, Input, Modal, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { CopyButton } from './copy-button';
import styles from './secret-once-modal.module.css';

export interface SecretOnceModalProps {
  /** 完整的密钥。为 null 时对话框关闭 */
  secret: string | null;
  title: string;
  /** 密钥的名称,例如 API Key、访问密钥 */
  secretLabel: string;
  /** 使用示例,例如 curl 命令 */
  example: string;
  /** 点“我已保存”后调用。调用方要清除保存的完整密钥 */
  onClose: () => void;
}

/**
 * 只显示一次的密钥:API Key 和访问密钥共用。不能点空白处或按 Esc 关闭,必须点“我已保存”。
 */
export function SecretOnceModal({
  secret,
  title,
  secretLabel,
  example,
  onClose,
}: SecretOnceModalProps) {
  const { t } = useTranslation();
  return (
    <Modal
      open={secret !== null}
      title={title}
      closable={false}
      mask={{ closable: false }}
      keyboard={false}
      destroyOnHidden
      footer={
        <Button type="primary" onClick={onClose}>
          {t('secret.saved')}
        </Button>
      }
    >
      <Flex vertical gap={16}>
        <Alert
          type="warning"
          showIcon
          icon={<WarningFilled aria-hidden />}
          title={t('secret.onlyOnce')}
          description={t('secret.onlyOnceDescription')}
        />
        <div>
          <Typography.Text strong>{secretLabel}</Typography.Text>
          <Flex gap={8} className={styles.secretRow}>
            <Input readOnly value={secret ?? ''} className={styles.mono} aria-label={secretLabel} />
            <CopyButton
              value={secret ?? ''}
              label={t('secret.copyKey')}
              type="default"
              size="middle"
              isTextVisible
            />
          </Flex>
        </div>
        <div>
          <Flex justify="space-between" align="center">
            <Typography.Text strong>{t('secret.example')}</Typography.Text>
            <CopyButton value={example} />
          </Flex>
          <pre className={styles.example}>{example}</pre>
        </div>
      </Flex>
    </Modal>
  );
}
