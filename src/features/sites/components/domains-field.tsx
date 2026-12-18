import { CloseCircleOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { Flex, Form, Input, Typography } from 'antd';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { parseDomainLines } from '../model/domain-name';
import styles from './site-form.module.css';

/** 格式不正确的行最多列出几个 */
const LISTED_INVALID_LINES = 3;

/** 新建站点的域名:多行文本,一行一个,实时显示数量、重复和格式不正确的行 */
export function DomainsField() {
  const { t } = useTranslation('sites');
  const form = Form.useFormInstance();
  const text = (Form.useWatch('domainsText', form) as string | undefined) ?? '';
  const parsed = useMemo(() => parseDomainLines(text), [text]);

  return (
    <Form.Item
      name="domainsText"
      label={t('form.domainsLabel')}
      required
      extra={
        <Flex gap={16} wrap className={styles.fieldNotes}>
          <span>{t('form.domainsHelp')}</span>
          {parsed.duplicateCount > 0 ? (
            <Typography.Text type="warning">
              <ExclamationCircleOutlined aria-hidden />{' '}
              {t('form.domainsDuplicates', { count: parsed.duplicateCount })}
            </Typography.Text>
          ) : null}
          {parsed.invalidLines.length > 0 ? (
            <Typography.Text type="danger">
              <CloseCircleOutlined aria-hidden />{' '}
              {t('form.domainsInvalid', {
                count: parsed.invalidLines.length,
                lines: parsed.invalidLines.slice(0, LISTED_INVALID_LINES).join(', '),
              })}
            </Typography.Text>
          ) : null}
        </Flex>
      }
      rules={[
        {
          validator: (_, value: string | undefined) => {
            const result = parseDomainLines(value ?? '');
            if (result.invalidLines.length > 0) {
              return Promise.reject(new Error(t('form.domainsFix')));
            }
            if (result.domains.length === 0) {
              return Promise.reject(new Error(t('form.domainsRequired')));
            }
            return Promise.resolve();
          },
        },
      ]}
    >
      <Input.TextArea
        autoSize={{ minRows: 5, maxRows: 16 }}
        spellCheck={false}
        className={styles.mono}
      />
    </Form.Item>
  );
}

/** 卡片右上角的数量 */
export function DomainsCount() {
  const { t } = useTranslation('sites');
  const text = (Form.useWatch('domainsText') as string | undefined) ?? '';
  const count = useMemo(() => parseDomainLines(text).domains.length, [text]);
  return <Typography.Text type="secondary">{t('form.domainsCount', { count })}</Typography.Text>;
}
