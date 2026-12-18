import { App, Button, Flex, Form, Input, Modal, Typography } from 'antd';
import { Trans, useTranslation } from 'react-i18next';

import { ErrorAlert } from '@/shared/ui/error-alert';

import { useCreateUpstreamMutation, useUpdateUpstreamMutation } from '../api/upstream-queries';
import {
  isValidUpstreamName,
  MAX_TARGETS,
  MAX_UPSTREAM_NAME_LENGTH,
  parseTargetLines,
  type Upstream,
} from '../model/upstream';
import styles from './upstream-form-modal.module.css';

interface UpstreamFormValues {
  name: string;
  targetsText: string;
}

export interface UpstreamFormModalProps {
  isOpen: boolean;
  /** 修改时传入,不传时是登记新的后端 */
  upstream?: Upstream;
  onClose: () => void;
  onSaved?: (upstream: Upstream) => void;
}

/** 登记或修改后端。规则表单里管理员可以就地登记 */
export function UpstreamFormModal({ isOpen, upstream, onClose, onSaved }: UpstreamFormModalProps) {
  const { t } = useTranslation('upstreams');
  return (
    <Modal
      open={isOpen}
      title={upstream ? t('form.editTitle', { name: upstream.name }) : t('form.createTitle')}
      footer={null}
      onCancel={onClose}
      destroyOnHidden
    >
      {/* 每次打开都是新的表单,不残留上一次的内容和错误 */}
      {isOpen ? <UpstreamForm upstream={upstream} onClose={onClose} onSaved={onSaved} /> : null}
    </Modal>
  );
}

function UpstreamForm({ upstream, onClose, onSaved }: Omit<UpstreamFormModalProps, 'isOpen'>) {
  const { t } = useTranslation('upstreams');
  const { message } = App.useApp();
  const [form] = Form.useForm<UpstreamFormValues>();
  const createUpstream = useCreateUpstreamMutation();
  const updateUpstream = useUpdateUpstreamMutation();
  const mutation = upstream ? updateUpstream : createUpstream;
  const targetsText = (Form.useWatch('targetsText', form) as string | undefined) ?? '';
  const parsed = parseTargetLines(targetsText);

  const handleFinish = (values: UpstreamFormValues) => {
    const input = {
      name: values.name.trim(),
      targets: parseTargetLines(values.targetsText).targets,
    };
    const options = {
      onSuccess: (saved: Upstream) => {
        void message.success(
          upstream
            ? t('form.updated', { name: saved.name })
            : t('form.created', { name: saved.name }),
        );
        onSaved?.(saved);
        onClose();
      },
    };
    if (upstream) {
      updateUpstream.mutate({ id: upstream.id, input }, options);
    } else {
      createUpstream.mutate(input, options);
    }
  };

  return (
    <Form<UpstreamFormValues>
      form={form}
      layout="vertical"
      onFinish={handleFinish}
      disabled={mutation.isPending}
      initialValues={{
        name: upstream?.name ?? '',
        targetsText: upstream?.targets.join('\n') ?? '',
      }}
    >
      {mutation.error ? (
        <div className={styles.alert}>
          <ErrorAlert
            error={mutation.error}
            title={upstream ? t('form.saveFailed') : t('form.createFailed')}
          />
        </div>
      ) : null}
      <Form.Item
        name="name"
        label={t('form.name')}
        extra={t('form.nameHelp')}
        rules={[
          { required: true, whitespace: true, message: t('form.nameRequired') },
          {
            validator: (_, value: string) =>
              isValidUpstreamName(value.trim())
                ? Promise.resolve()
                : Promise.reject(new Error(t('form.nameInvalid'))),
          },
        ]}
      >
        <Input
          maxLength={MAX_UPSTREAM_NAME_LENGTH}
          autoComplete="off"
          spellCheck={false}
          className={styles.mono}
        />
      </Form.Item>
      <Form.Item
        name="targetsText"
        label={t('form.targets')}
        extra={
          <>
            <div>
              <Trans
                t={t}
                i18nKey="form.targetsHelp"
                components={{ code: <Typography.Text code /> }}
              />{' '}
              {t('form.targetsCount', { count: parsed.targets.length, max: MAX_TARGETS })}
            </div>
            {parsed.invalidLines.length > 0 ? (
              <Typography.Text type="danger">
                {t('form.targetsInvalid', {
                  count: parsed.invalidLines.length,
                  lines: parsed.invalidLines.slice(0, 3).join(', '),
                })}
              </Typography.Text>
            ) : null}
          </>
        }
        rules={[
          {
            validator: () => {
              if (parsed.targets.length === 0 && parsed.invalidLines.length === 0) {
                return Promise.reject(new Error(t('form.targetsRequired')));
              }
              if (parsed.invalidLines.length > 0) {
                return Promise.reject(new Error(t('form.targetsFix')));
              }
              if (parsed.targets.length > MAX_TARGETS) {
                return Promise.reject(new Error(t('form.targetsTooMany', { max: MAX_TARGETS })));
              }
              return Promise.resolve();
            },
          },
        ]}
      >
        <Input.TextArea
          autoSize={{ minRows: 3, maxRows: 8 }}
          spellCheck={false}
          className={styles.mono}
        />
      </Form.Item>
      <Typography.Paragraph type="secondary" className={styles.notes}>
        <Trans t={t} i18nKey="form.networkHint" components={{ code: <Typography.Text code /> }} />
        <br />
        {t('form.internalHint')}
      </Typography.Paragraph>
      <Flex justify="flex-end" gap={8} className={styles.footer}>
        <Button onClick={onClose} disabled={false}>
          {t('form.cancel')}
        </Button>
        <Button type="primary" htmlType="submit" loading={mutation.isPending}>
          {upstream ? t('form.save') : t('form.create')}
        </Button>
      </Flex>
    </Form>
  );
}
