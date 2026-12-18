import { Alert, Button, Checkbox, Flex, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { isApiError } from '@/shared/api/api-error';
import { ErrorAlert } from '@/shared/ui/error-alert';

import { useSignInMutation } from '../api/auth-queries';
import { isValidApiKeyFormat, normalizeApiKey } from '../model/session';
import styles from './login-form.module.css';
import { useSession } from './session-hooks';

interface LoginFormValues {
  apiKey: string;
  isRemembered: boolean;
}

export interface LoginFormProps {
  /** 登录前所在的页面,不带语言前缀。登录失效时用来说明会回到哪里 */
  returnPath?: string;
  onSignedIn: () => void;
}

export function LoginForm({ returnPath, onSignedIn }: LoginFormProps) {
  const { t } = useTranslation('auth');
  const [form] = Form.useForm<LoginFormValues>();
  const signIn = useSession((state) => state.signIn);
  const endReason = useSession((state) => state.endReason);
  const clearEndReason = useSession((state) => state.clearEndReason);
  const signInMutation = useSignInMutation();
  const [isExpiredNoticeVisible] = useState(endReason === 'expired');

  const handleFinish = (values: LoginFormValues) => {
    const apiKey = normalizeApiKey(values.apiKey);
    signInMutation.mutate(apiKey, {
      onSuccess: (user) => {
        signIn(apiKey, user, values.isRemembered);
        form.resetFields();
        onSignedIn();
      },
    });
  };

  const handleValuesChange = () => {
    if (endReason) {
      clearEndReason();
    }
    if (signInMutation.isError) {
      signInMutation.reset();
    }
  };

  const error = signInMutation.error;
  const isBadKey = isApiError(error) && error.status === 401;
  const isOffline = isApiError(error) && error.kind === 'network';

  return (
    <Form<LoginFormValues>
      form={form}
      layout="vertical"
      size="large"
      requiredMark={false}
      initialValues={{ apiKey: '', isRemembered: false }}
      onFinish={handleFinish}
      onValuesChange={handleValuesChange}
      disabled={signInMutation.isPending}
    >
      <Flex vertical gap={16} className={styles.alerts}>
        {isExpiredNoticeVisible && !error ? (
          <Alert
            type="warning"
            showIcon
            title={
              returnPath ? (
                <Trans
                  t={t}
                  i18nKey="login.expiredWithPath"
                  values={{ path: returnPath }}
                  components={{ code: <Typography.Text code /> }}
                />
              ) : (
                t('login.expired')
              )
            }
          />
        ) : null}
        {isBadKey ? (
          <Alert
            type="error"
            showIcon
            role="alert"
            title={t('login.badKeyTitle')}
            description={t('login.badKeyDescription')}
          />
        ) : null}
        {isOffline ? (
          <Alert
            type="error"
            showIcon
            role="alert"
            title={t('login.offlineTitle')}
            description={t('login.offlineDescription')}
          />
        ) : null}
        {error && !isBadKey && !isOffline ? (
          <ErrorAlert error={error} title={t('login.failedTitle')} />
        ) : null}
      </Flex>

      <Form.Item
        name="apiKey"
        label={t('login.apiKeyLabel')}
        validateFirst
        rules={[
          { required: true, whitespace: true, message: t('login.apiKeyRequired') },
          {
            validator: (_, value: string) =>
              isValidApiKeyFormat(normalizeApiKey(value))
                ? Promise.resolve()
                : Promise.reject(new Error(t('login.apiKeyInvalid'))),
          },
        ]}
        validateStatus={isBadKey ? 'error' : undefined}
      >
        <Input.Password
          autoComplete="current-password"
          spellCheck={false}
          className={styles.apiKeyInput}
        />
      </Form.Item>

      <Form.Item name="isRemembered" valuePropName="checked" extra={t('login.rememberHelp')}>
        <Checkbox>{t('login.remember')}</Checkbox>
      </Form.Item>

      <Form.Item>
        <Button type="primary" htmlType="submit" block loading={signInMutation.isPending}>
          {signInMutation.isPending ? t('login.submitting') : t('login.submit')}
        </Button>
      </Form.Item>

      <Typography.Paragraph type="secondary" className={styles.help}>
        <Trans t={t} i18nKey="login.help" components={{ code: <Typography.Text code /> }} />
      </Typography.Paragraph>
    </Form>
  );
}
