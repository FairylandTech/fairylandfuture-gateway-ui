import { DeleteOutlined } from '@ant-design/icons';
import { App, Button, Card, Flex, Input, Modal, Typography } from 'antd';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { buildSitePath, ROUTE_PATHS } from '@/shared/config/route-paths';
import { LocalizedLink } from '@/shared/i18n/localized-link';
import { useLocalizedNavigate } from '@/shared/i18n/use-localized-navigate';
import { ErrorAlert } from '@/shared/ui/error-alert';

import { useDeleteUserMutation } from '../api/user-queries';
import { isBuiltInAdmin, type User } from '../model/user';
import styles from './users.module.css';

export interface OwnedSite {
  id: number;
  name: string;
}

export interface UserDangerZoneProps {
  user: User;
  /** 名下的站点。还有站点时不能删除;还没有加载时为 undefined */
  ownedSites: OwnedSite[] | undefined;
}

/** 删除用户:内置管理员和名下还有站点的用户不能删除;删除前要输入用户名确认 */
export function UserDangerZone({ user, ownedSites }: UserDangerZoneProps) {
  const { t } = useTranslation('users');
  const { message } = App.useApp();
  const navigate = useLocalizedNavigate();
  const deleteUser = useDeleteUserMutation(user.id);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const isBuiltIn = isBuiltInAdmin(user);
  const hasOwnedSites = ownedSites !== undefined && ownedSites.length > 0;
  const isConfirmed = confirmation === user.name;

  let explanation;
  if (isBuiltIn) {
    explanation = t('delete.builtIn');
  } else if (hasOwnedSites) {
    explanation = (
      <>
        {t('delete.ownsSites', { name: user.name, count: ownedSites.length })}{' '}
        {ownedSites.slice(0, 5).map((site, index) => (
          <span key={site.id}>
            {index > 0 ? ', ' : ''}
            <LocalizedLink to={buildSitePath(site.id)}>{site.name}</LocalizedLink>
          </span>
        ))}
        {ownedSites.length > 5 ? '…' : ''}
      </>
    );
  } else {
    explanation = t('delete.description');
  }

  const handleClose = () => {
    if (deleteUser.isPending) {
      return;
    }
    setIsDeleting(false);
    setConfirmation('');
    deleteUser.reset();
  };

  const handleDelete = () => {
    deleteUser.mutate(undefined, {
      onSuccess: () => {
        void message.success(t('delete.done', { name: user.name }));
        navigate(ROUTE_PATHS.users, { replace: true });
      },
    });
  };

  return (
    <Card
      title={<span className={styles.dangerTitle}>{t('delete.zone')}</span>}
      className={styles.dangerCard}
    >
      <Flex justify="space-between" align="center" gap={24} wrap>
        <div className={styles.dangerText}>
          <Typography.Text strong>{t('delete.title')}</Typography.Text>
          <Typography.Paragraph type="secondary" className={styles.dangerParagraph}>
            {explanation}
          </Typography.Paragraph>
        </div>
        <Button
          danger
          icon={<DeleteOutlined aria-hidden />}
          disabled={isBuiltIn || hasOwnedSites || ownedSites === undefined}
          onClick={() => setIsDeleting(true)}
        >
          {t('delete.button')}
        </Button>
      </Flex>
      <Modal
        open={isDeleting}
        title={t('delete.confirmTitle', { name: user.name })}
        okText={t('delete.confirm')}
        okButtonProps={{ danger: true, disabled: !isConfirmed }}
        cancelText={t('create.cancel')}
        confirmLoading={deleteUser.isPending}
        onOk={handleDelete}
        onCancel={handleClose}
        mask={{ closable: false }}
        destroyOnHidden
      >
        <Typography.Paragraph>{t('delete.consequences')}</Typography.Paragraph>
        {deleteUser.error ? (
          <ErrorAlert error={deleteUser.error} title={t('delete.failed')} />
        ) : null}
        <div className={styles.confirmLabel}>
          <label htmlFor="delete-user-confirmation">
            <Trans
              t={t}
              i18nKey="delete.confirmLabel"
              values={{ name: user.name }}
              components={{ strong: <strong /> }}
            />
          </label>
          <Input
            id="delete-user-confirmation"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      </Modal>
    </Card>
  );
}
