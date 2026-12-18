import { Button, DatePicker, Flex, Form, Input, Modal, Segmented, Typography } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { formatDate } from '@/shared/lib/format';
import { ErrorAlert } from '@/shared/ui/error-alert';

import { useCreateApiKeyMutation } from '../api/api-key-queries';
import {
  EXPIRY_CHOICES,
  isExpiryAllowed,
  MAX_API_KEY_NAME_LENGTH,
  resolveExpiry,
  type CreatedApiKey,
  type ExpiryChoice,
} from '../model/api-key';
import styles from './api-keys.module.css';

interface CreateApiKeyFormValues {
  name: string;
  expiry: ExpiryChoice;
  customDate?: Dayjs | null;
}

export interface CreateApiKeyModalProps {
  /** 为自己创建,或者为某个用户创建(管理员) */
  target: 'me' | number;
  /** 弹窗标题里的用户名,为自己创建时不传 */
  userName?: string;
  isOpen: boolean;
  /** 当前登录用的密钥的过期时间;null 表示不过期,undefined 表示还不知道 */
  expiryLimit: string | null | undefined;
  onClose: () => void;
  /** 创建成功。调用方显示完整的密钥,关闭后不再保留 */
  onCreated: (created: CreatedApiKey) => void;
}

/** 创建 API Key:名称和过期时间。过期时间不能晚于当前登录用的密钥 */
export function CreateApiKeyModal({
  target,
  userName,
  isOpen,
  expiryLimit,
  onClose,
  onCreated,
}: CreateApiKeyModalProps) {
  const { t } = useTranslation('api-keys');
  return (
    <Modal
      open={isOpen}
      title={userName ? t('create.titleForUser', { name: userName }) : t('create.title')}
      footer={null}
      onCancel={onClose}
      destroyOnHidden
    >
      {isOpen ? (
        <CreateApiKeyForm
          target={target}
          expiryLimit={expiryLimit}
          onClose={onClose}
          onCreated={onCreated}
        />
      ) : null}
    </Modal>
  );
}

function CreateApiKeyForm({
  target,
  expiryLimit,
  onClose,
  onCreated,
}: Pick<CreateApiKeyModalProps, 'target' | 'expiryLimit' | 'onClose' | 'onCreated'>) {
  const { t } = useTranslation('api-keys');
  const [form] = Form.useForm<CreateApiKeyFormValues>();
  const createKey = useCreateApiKeyMutation(target);
  const [now] = useState(() => Date.now());
  const limit = expiryLimit ? new Date(expiryLimit) : null;
  const expiry = Form.useWatch<ExpiryChoice | undefined>('expiry', form) ?? '90d';
  const customDate = Form.useWatch<Dayjs | null | undefined>('customDate', form);
  const resolved = resolveExpiry(expiry, customDate ? customDate.endOf('day').toDate() : null, now);

  const isChoiceAllowed = (choice: ExpiryChoice) =>
    choice === 'custom' || isExpiryAllowed(resolveExpiry(choice, null, now) ?? null, limit, now);
  // 默认 90 天;当前密钥更早过期时,选第一个可用的
  const initialExpiry: ExpiryChoice = isChoiceAllowed('90d')
    ? '90d'
    : (EXPIRY_CHOICES.find(isChoiceAllowed) ?? 'custom');

  const handleFinish = (values: CreateApiKeyFormValues) => {
    const expiresAt = resolveExpiry(
      values.expiry,
      values.customDate ? values.customDate.endOf('day').toDate() : null,
      now,
    );
    createKey.mutate(
      { name: values.name.trim(), expiresAt: expiresAt ? expiresAt.toISOString() : null },
      {
        onSuccess: (created) => {
          createKey.reset();
          onCreated(created);
        },
      },
    );
  };

  return (
    <Form<CreateApiKeyFormValues>
      form={form}
      layout="vertical"
      initialValues={{ name: '', expiry: initialExpiry, customDate: null }}
      onFinish={handleFinish}
      disabled={createKey.isPending}
      requiredMark
    >
      {createKey.error ? (
        <div className={styles.alert}>
          <ErrorAlert error={createKey.error} title={t('create.failed')} />
        </div>
      ) : null}
      <Form.Item
        name="name"
        label={t('create.name')}
        extra={t('create.nameHelp')}
        rules={[
          { required: true, whitespace: true, message: t('create.nameRequired') },
          { max: MAX_API_KEY_NAME_LENGTH, message: t('create.nameTooLong') },
        ]}
      >
        <Input autoComplete="off" maxLength={MAX_API_KEY_NAME_LENGTH} />
      </Form.Item>
      <Form.Item
        name="expiry"
        label={t('create.expires')}
        extra={
          <>
            {resolved instanceof Date ? (
              <div>{t('create.expiresOn', { date: formatDate(resolved) })}</div>
            ) : resolved === null ? (
              <div>{t('create.neverExpires')}</div>
            ) : null}
            {limit ? <div>{t('create.limit', { date: formatDate(limit) })}</div> : null}
          </>
        }
        rules={[
          {
            validator: () => {
              if (resolved === undefined) {
                return Promise.reject(new Error(t('create.dateRequired')));
              }
              return isExpiryAllowed(resolved, limit, now)
                ? Promise.resolve()
                : Promise.reject(
                    new Error(t('create.tooLate', { date: limit ? formatDate(limit) : '' })),
                  );
            },
          },
        ]}
        dependencies={['customDate']}
      >
        <Segmented<ExpiryChoice>
          aria-label={t('create.expires')}
          options={EXPIRY_CHOICES.map((choice) => ({
            value: choice,
            label: t(`create.choices.${choice}`),
            disabled: !isChoiceAllowed(choice),
          }))}
        />
      </Form.Item>
      {expiry === 'custom' ? (
        <Form.Item name="customDate" label={t('create.customDate')}>
          <DatePicker
            className={styles.datePicker}
            disabledDate={(date) =>
              !date.isAfter(dayjs(now), 'day') ||
              (limit !== null && date.isAfter(dayjs(limit), 'day'))
            }
          />
        </Form.Item>
      ) : null}
      <Typography.Paragraph type="secondary">{t('create.onceNote')}</Typography.Paragraph>
      <Flex justify="flex-end" gap={8}>
        <Button onClick={onClose} disabled={false}>
          {t('create.cancel')}
        </Button>
        <Button type="primary" htmlType="submit" loading={createKey.isPending}>
          {t('create.submit')}
        </Button>
      </Flex>
    </Form>
  );
}
