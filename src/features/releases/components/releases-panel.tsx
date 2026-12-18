import {
  CloudUploadOutlined,
  FileZipOutlined,
  InboxOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  Flex,
  Progress,
  Skeleton,
  Table,
  Typography,
  Upload,
} from 'antd';
import { useRef, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { hasErrorCode, isAbortError } from '@/shared/api/api-error';
import { buildSitePath } from '@/shared/config/route-paths';
import { useApiErrorText } from '@/shared/hooks/use-api-error-text';
import { useLanguage } from '@/shared/i18n/use-language';
import { formatBytes, formatNumber } from '@/shared/lib/format';
import { ButtonLink } from '@/shared/ui/button-link';
import { CopyButton } from '@/shared/ui/copy-button';
import { DateTime } from '@/shared/ui/date-time';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorAlert } from '@/shared/ui/error-alert';
import { ErrorState } from '@/shared/ui/error-state';
import { StatusTag } from '@/shared/ui/status-tag';

import {
  useActivateReleaseMutation,
  useReleasesQuery,
  useUploadReleaseMutation,
} from '../api/release-queries';
import {
  DEFAULT_KEPT_RELEASES,
  isZipFile,
  shortenHash,
  type PublishResult,
  type Release,
} from '../model/release';
import styles from './releases-panel.module.css';

interface UploadState {
  fileName: string;
  file: File;
  percent: number;
}

export interface ReleasesPanelProps {
  siteId: number;
  /** 站点没有 STATIC 规则时不能上传,界面上提前判断 */
  hasStaticRule: boolean;
  domainCount: number;
}

/** 发布版本:上传 zip(显示进度,可以取消)、版本列表、切换到任一版本 */
export function ReleasesPanel({ siteId, hasStaticRule, domainCount }: ReleasesPanelProps) {
  const { t } = useTranslation('releases');
  const { modal, message } = App.useApp();
  const describeError = useApiErrorText();
  const language = useLanguage();
  const releasesQuery = useReleasesQuery(siteId);
  const upload = useUploadReleaseMutation(siteId);
  const activate = useActivateReleaseMutation(siteId);
  const [uploadState, setUploadState] = useState<UploadState | null>(null);
  const [result, setResult] = useState<(PublishResult & { fileName: string }) | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const startUpload = (file: File) => {
    if (!isZipFile(file)) {
      void message.error(t('upload.notZip'));
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setResult(null);
    upload.reset();
    setUploadState({ fileName: file.name, file, percent: 0 });
    upload.mutate(
      {
        file,
        signal: controller.signal,
        onProgress: (loaded, total) =>
          setUploadState((state) =>
            state
              ? { ...state, percent: total > 0 ? Math.round((loaded / total) * 100) : 0 }
              : state,
          ),
      },
      {
        onSuccess: (published) => {
          setResult({ ...published, fileName: file.name });
          setUploadState(null);
        },
        onError: (error) => {
          if (isAbortError(error)) {
            setUploadState(null);
            upload.reset();
            void message.info(t('upload.canceled'));
          }
        },
        onSettled: () => {
          abortRef.current = null;
        },
      },
    );
  };

  const confirmActivate = (release: Release, current: Release | undefined) => {
    modal.confirm({
      title: t('switch.title', { number: release.number }),
      content: current
        ? t('switch.description', { number: release.number, current: current.number })
        : t('switch.descriptionNoCurrent', { number: release.number }),
      okText: t('switch.confirm'),
      cancelText: t('switch.cancel'),
      onOk: () =>
        activate
          .mutateAsync(release.number)
          .then(() => {
            void message.success(t('switch.done', { number: release.number }));
          })
          .catch((error: unknown) => {
            void message.error(describeError(error).message);
          }),
    });
  };

  const isUploading = upload.isPending && uploadState !== null;
  const uploadError = upload.error && !isAbortError(upload.error) ? upload.error : null;

  const uploader = (
    <Card
      title={t('upload.title')}
      extra={<Typography.Text type="secondary">{t('upload.limit')}</Typography.Text>}
    >
      {!hasStaticRule ? (
        <Alert
          type="info"
          showIcon
          title={t('upload.noRuleTitle')}
          description={t('upload.noRuleDescription')}
          action={
            <ButtonLink to={buildSitePath(siteId, 'rules')} size="small">
              {t('upload.addRule')}
            </ButtonLink>
          }
        />
      ) : isUploading ? (
        <Flex vertical gap={12} className={styles.uploading}>
          <Flex align="center" gap={8}>
            <FileZipOutlined aria-hidden />
            <Typography.Text strong>{uploadState.fileName}</Typography.Text>
          </Flex>
          <Progress percent={uploadState.percent} status="active" />
          <Flex justify="space-between" align="center" gap={16} wrap>
            <Typography.Text type="secondary">{t('upload.uploading')}</Typography.Text>
            <Button onClick={() => abortRef.current?.abort()}>{t('upload.cancel')}</Button>
          </Flex>
        </Flex>
      ) : (
        <Flex vertical gap={16}>
          {result ? (
            result.isNew ? (
              <Alert
                type="success"
                showIcon
                title={t('upload.liveTitle', { number: result.release.number })}
                description={t('upload.liveDescription', {
                  file: result.fileName,
                  count: domainCount,
                })}
              />
            ) : (
              <Alert
                type="info"
                showIcon
                title={t('upload.sameTitle')}
                description={t('upload.sameDescription', { number: result.release.number })}
              />
            )
          ) : null}
          {uploadError ? (
            <>
              <ErrorAlert
                error={uploadError}
                title={
                  hasErrorCode(uploadError, 'STATIC_RULE_REQUIRED')
                    ? t('upload.noRuleTitle')
                    : t('upload.failed')
                }
              />
              {uploadState ? (
                <div>
                  <Button
                    icon={<ReloadOutlined aria-hidden />}
                    onClick={() => startUpload(uploadState.file)}
                  >
                    {t('upload.retry', { file: uploadState.fileName })}
                  </Button>
                </div>
              ) : null}
            </>
          ) : null}
          <Upload.Dragger
            accept=".zip,application/zip"
            multiple={false}
            showUploadList={false}
            beforeUpload={(file) => {
              startUpload(file);
              return false;
            }}
          >
            <p className={styles.dropIcon}>
              <InboxOutlined aria-hidden />
            </p>
            <p className={styles.dropTitle}>
              {result || uploadError ? t('upload.another') : t('upload.drop')}
            </p>
            <p className={styles.dropHint}>
              <Trans
                t={t}
                i18nKey="upload.hint"
                components={{ strong: <strong />, code: <Typography.Text code /> }}
              />
            </p>
          </Upload.Dragger>
        </Flex>
      )}
    </Card>
  );

  const releases = releasesQuery.data ?? [];
  const current = releases.find((release) => release.isCurrent);

  return (
    <Flex vertical gap={16}>
      {uploader}
      <Card
        title={t('list.title')}
        extra={
          <Typography.Text type="secondary">
            {t('list.kept', { count: DEFAULT_KEPT_RELEASES })}
          </Typography.Text>
        }
        styles={{ body: releasesQuery.data && releases.length > 0 ? { padding: 0 } : undefined }}
      >
        {releasesQuery.isPending ? (
          <Skeleton active paragraph={{ rows: 4 }} />
        ) : releasesQuery.isError ? (
          <ErrorState
            title={t('list.errorTitle')}
            error={releasesQuery.error}
            onRetry={() => void releasesQuery.refetch()}
            isRetrying={releasesQuery.isFetching}
          />
        ) : releases.length === 0 ? (
          <EmptyState
            icon={<CloudUploadOutlined aria-hidden />}
            title={t('list.emptyTitle')}
            description={t('list.emptyDescription')}
          />
        ) : (
          <Table<Release>
            size="middle"
            rowKey="number"
            pagination={false}
            dataSource={releases}
            scroll={{ x: 860 }}
            columns={[
              {
                key: 'number',
                title: t('list.columns.release'),
                render: (_, release) => (
                  <Flex align="center" gap={8}>
                    <Typography.Text strong>#{release.number}</Typography.Text>
                    {release.isCurrent ? <StatusTag status="releaseInUse" /> : null}
                  </Flex>
                ),
              },
              {
                key: 'size',
                title: t('list.columns.size'),
                render: (_, release) => formatBytes(release.size, language),
              },
              {
                key: 'files',
                title: t('list.columns.files'),
                render: (_, release) => formatNumber(release.fileCount, language),
              },
              {
                key: 'sha256',
                title: t('list.columns.sha256'),
                render: (_, release) => (
                  <Flex align="center" gap={4}>
                    <Typography.Text className={styles.mono} title={release.sha256}>
                      {shortenHash(release.sha256)}
                    </Typography.Text>
                    <CopyButton value={release.sha256} label={t('list.copySha')} />
                  </Flex>
                ),
              },
              {
                key: 'published',
                title: t('list.columns.published'),
                render: (_, release) => <DateTime value={release.createdAt} />,
              },
              {
                key: 'actions',
                title: t('list.columns.actions'),
                align: 'right',
                render: (_, release) =>
                  release.isCurrent ? null : (
                    <Button
                      type="link"
                      size="small"
                      onClick={() => confirmActivate(release, current)}
                      aria-label={t('list.switchTo', { number: release.number })}
                    >
                      {t('list.switch')}
                    </Button>
                  ),
              },
            ]}
          />
        )}
      </Card>
    </Flex>
  );
}
