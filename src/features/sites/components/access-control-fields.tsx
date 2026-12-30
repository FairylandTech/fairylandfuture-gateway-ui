import { Alert, Col, Form, Input, Row, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { parseIpLines } from '@/shared/lib/ip-address';
import { MAX_IP_ENTRIES } from '../model/site';
import styles from './site-form.module.css';

const LISTED_INVALID_LINES = 3;

function IpListField({ name, label }: { name: 'ipAllowText' | 'ipDenyText'; label: string }) {
  const { t } = useTranslation('sites');
  const text = (Form.useWatch(name) as string | undefined) ?? '';
  const parsed = parseIpLines(text);
  return (
    <Form.Item
      name={name}
      label={label}
      extra={
        <>
          <div>{t('access.count', { count: parsed.entries.length, max: MAX_IP_ENTRIES })}</div>
          {parsed.invalidLines.length > 0 ? (
            <Typography.Text type="danger">
              {t('access.invalid', {
                count: parsed.invalidLines.length,
                lines: parsed.invalidLines.slice(0, LISTED_INVALID_LINES).join(', '),
              })}
            </Typography.Text>
          ) : null}
        </>
      }
      rules={[
        {
          validator: (_, value: string | undefined) => {
            const result = parseIpLines(value ?? '');
            if (result.invalidLines.length > 0) {
              return Promise.reject(new Error(t('access.fix')));
            }
            if (result.entries.length > MAX_IP_ENTRIES) {
              return Promise.reject(new Error(t('access.tooMany', { max: MAX_IP_ENTRIES })));
            }
            return Promise.resolve();
          },
        },
      ]}
    >
      <Input.TextArea
        autoSize={{ minRows: 4, maxRows: 12 }}
        spellCheck={false}
        className={styles.mono}
      />
    </Form.Item>
  );
}

/** 访问控制:IP 白名单、IP 黑名单 */
export function AccessControlFields() {
  const { t } = useTranslation('sites');
  return (
    <>
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <IpListField name="ipAllowText" label={t('access.allowlist')} />
        </Col>
        <Col xs={24} md={12}>
          <IpListField name="ipDenyText" label={t('access.blocklist')} />
        </Col>
      </Row>
      <Alert
        type="info"
        showIcon
        title={
          <ul className={styles.noteList}>
            <li>{t('access.noteAllowlist')}</li>
            <li>{t('access.noteBoth')}</li>
            <li>{t('access.noteCdn')}</li>
          </ul>
        }
      />
    </>
  );
}
