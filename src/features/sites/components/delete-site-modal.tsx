import { App, Input, Modal } from 'antd';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { ROUTE_PATHS } from '@/shared/config/route-paths';
import { useLocalizedNavigate } from '@/shared/i18n/use-localized-navigate';
import { ErrorAlert } from '@/shared/ui/error-alert';

import { useDeleteSiteMutation } from '../api/site-queries';
import type { Site } from '../model/site';
import styles from './site-settings.module.css';

export interface DeleteSiteModalProps {
  site: Site;
  isOpen: boolean;
  onClose: () => void;
  /** 访问密钥和已发布版本的数量,还没有加载时为 undefined */
  accessKeyCount: number | undefined;
  releaseCount: number | undefined;
}

/** 删除站点:列出全部后果,输入站点名称之前删除按钮不可用 */
export function DeleteSiteModal({
  site,
  isOpen,
  onClose,
  accessKeyCount,
  releaseCount,
}: DeleteSiteModalProps) {
  const { t } = useTranslation('sites');
  const { message } = App.useApp();
  const navigate = useLocalizedNavigate();
  const deleteSite = useDeleteSiteMutation(site.id);
  const [confirmation, setConfirmation] = useState('');
  const isConfirmed = confirmation === site.name;

  const handleClose = () => {
    if (deleteSite.isPending) {
      return;
    }
    setConfirmation('');
    deleteSite.reset();
    onClose();
  };

  const handleDelete = () => {
    deleteSite.mutate(undefined, {
      onSuccess: () => {
        void message.success(t('delete.deleted', { name: site.name }));
        navigate(ROUTE_PATHS.sites, { replace: true });
      },
    });
  };

  return (
    <Modal
      open={isOpen}
      title={t('delete.title', { name: site.name })}
      okText={t('delete.confirm')}
      okButtonProps={{ danger: true, disabled: !isConfirmed }}
      cancelText={t('domains.cancel')}
      confirmLoading={deleteSite.isPending}
      onOk={handleDelete}
      onCancel={handleClose}
      mask={{ closable: false }}
      destroyOnHidden
    >
      <ul className={styles.consequences}>
        <li>{t('delete.domains', { count: site.domains.length })}</li>
        <li>
          {accessKeyCount === undefined || releaseCount === undefined
            ? t('delete.keysAndReleasesUnknown')
            : t('delete.keysAndReleases', {
                keys: t('delete.keysCount', { count: accessKeyCount }),
                releases: t('delete.releasesCount', { count: releaseCount }),
              })}
        </li>
        <li>{t('delete.certificates')}</li>
      </ul>
      {deleteSite.error ? <ErrorAlert error={deleteSite.error} title={t('delete.failed')} /> : null}
      <div className={styles.confirmLabel}>
        <label htmlFor="delete-site-confirmation">
          <Trans
            t={t}
            i18nKey="delete.confirmLabel"
            values={{ name: site.name }}
            components={{ strong: <strong /> }}
          />
        </label>
        <Input
          id="delete-site-confirmation"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          autoComplete="off"
          spellCheck={false}
          onPressEnter={() => {
            if (isConfirmed) {
              handleDelete();
            }
          }}
        />
      </div>
    </Modal>
  );
}
