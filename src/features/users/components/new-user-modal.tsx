import { Button, Flex, Form, Input, Modal, Radio, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { hasErrorCode } from '@/shared/api/api-error';
import { buildUserPath } from '@/shared/config/route-paths';
import { useLocalizedNavigate } from '@/shared/i18n/use-localized-navigate';
import { ErrorAlert } from '@/shared/ui/error-alert';

import { useCreateUserMutation } from '../api/user-queries';
import { isValidUserName, type UserInput, type UserRole } from '../model/user';
import styles from './users.module.css';

export interface NewUserModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** 进入用户详情时一起传过去:直接打开为他创建密钥的对话框 */
export interface UserDetailLocationState {
  shouldCreateKey?: boolean;
}

/** 新建用户。新用户没有密钥,创建后进入详情为他创建 */
export function NewUserModal({ isOpen, onClose }: NewUserModalProps) {
  const { t } = useTranslation('users');
  return (
    <Modal open={isOpen} title={t('create.title')} footer={null} onCancel={onClose} destroyOnHidden>
      {isOpen ? <NewUserForm onClose={onClose} /> : null}
    </Modal>
  );
}

function NewUserForm({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('users');
  const [form] = Form.useForm<UserInput>();
  const navigate = useLocalizedNavigate();
  const createUser = useCreateUserMutation();

  const handleFinish = (values: UserInput) => {
    createUser.mutate(
      { name: values.name.trim(), role: values.role },
      {
        onSuccess: (user) => {
          onClose();
          navigate(buildUserPath(user.id), {
            state: { shouldCreateKey: true } satisfies UserDetailLocationState,
          });
        },
        onError: (error) => {
          // 用户名重复没有单独的错误码,是通用的 CONFLICT
          if (hasErrorCode(error, 'CONFLICT')) {
            form.setFields([{ name: 'name', errors: [t('create.nameTaken')] }]);
          }
        },
      },
    );
  };

  const roleOptions: { value: UserRole; label: string; description: string }[] = [
    { value: 'USER', label: t('roles.USER'), description: t('create.userDescription') },
    { value: 'ADMIN', label: t('roles.ADMIN'), description: t('create.adminDescription') },
  ];

  return (
    <Form<UserInput>
      form={form}
      layout="vertical"
      initialValues={{ name: '', role: 'USER' }}
      onFinish={handleFinish}
      onValuesChange={() => {
        if (createUser.isError) {
          createUser.reset();
        }
      }}
      disabled={createUser.isPending}
    >
      {createUser.error && !hasErrorCode(createUser.error, 'CONFLICT') ? (
        <div className={styles.alert}>
          <ErrorAlert error={createUser.error} title={t('create.failed')} />
        </div>
      ) : null}
      <Form.Item
        name="name"
        label={t('create.name')}
        extra={t('create.nameHelp')}
        validateFirst
        rules={[
          { required: true, whitespace: true, message: t('create.nameRequired') },
          {
            validator: (_, value: string) =>
              isValidUserName(value.trim())
                ? Promise.resolve()
                : Promise.reject(new Error(t('create.nameInvalid'))),
          },
        ]}
      >
        <Input autoComplete="off" spellCheck={false} maxLength={63} className={styles.mono} />
      </Form.Item>
      <Form.Item name="role" label={t('create.role')}>
        <Radio.Group className={styles.roleGroup}>
          <Flex vertical gap={8}>
            {roleOptions.map((option) => (
              <Radio key={option.value} value={option.value} className={styles.roleOption}>
                <Typography.Text strong>{option.label}</Typography.Text>
                <Typography.Paragraph type="secondary" className={styles.roleDescription}>
                  {option.description}
                </Typography.Paragraph>
              </Radio>
            ))}
          </Flex>
        </Radio.Group>
      </Form.Item>
      <Typography.Paragraph type="secondary">{t('create.keyNote')}</Typography.Paragraph>
      <Flex justify="flex-end" gap={8}>
        <Button onClick={onClose} disabled={false}>
          {t('create.cancel')}
        </Button>
        <Button type="primary" htmlType="submit" loading={createUser.isPending}>
          {t('create.submit')}
        </Button>
      </Flex>
    </Form>
  );
}
