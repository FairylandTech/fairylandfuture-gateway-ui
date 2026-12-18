import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  MinusCircleOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Button,
  Flex,
  Form,
  Input,
  Modal,
  Progress,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd';
import { useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/shared/i18n/use-language';
import { formatNumber } from '@/shared/lib/format';
import { ErrorAlert } from '@/shared/ui/error-alert';
import { MonoText } from '@/shared/ui/mono-text';

import { useAddDomainsMutation, type AddDomainsOutcome } from '../api/site-queries';
import {
  countBindResults,
  DOMAIN_BIND_STATUSES,
  type BatchProgress,
  type DomainBindResult,
  type DomainBindStatus,
} from '../model/domain-bind';
import styles from './site-domains.module.css';

const RESULT_TAGS: Record<DomainBindStatus, { color: string; icon: ReactNode }> = {
  added: { color: 'success', icon: <CheckCircleOutlined aria-hidden /> },
  exists: { color: 'default', icon: <MinusCircleOutlined aria-hidden /> },
  conflict: { color: 'warning', icon: <ExclamationCircleOutlined aria-hidden /> },
  invalid: { color: 'error', icon: <CloseCircleOutlined aria-hidden /> },
};

/** 结果多时用虚拟滚动 */
const RESULTS_VIRTUAL_THRESHOLD = 50;

/** 去掉首尾空格和空行;完全相同的行只提交一次。格式由网关逐个判断 */
function readLines(text: string): string[] {
  return [
    ...new Set(
      text
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== ''),
    ),
  ];
}

function ResultsView({ outcome, total }: { outcome: AddDomainsOutcome; total: number }) {
  const { t } = useTranslation('sites');
  const language = useLanguage();
  const counts = useMemo(() => countBindResults(outcome.results), [outcome.results]);
  return (
    <Flex vertical gap={16}>
      {outcome.error ? (
        <>
          <Alert
            type="warning"
            showIcon
            title={t('domains.resultsStopped', { processed: outcome.results.length, total })}
          />
          <ErrorAlert error={outcome.error} />
        </>
      ) : (
        <Alert
          type="info"
          showIcon
          title={t('domains.resultsSummary', { added: counts.added, total })}
        />
      )}
      <Flex gap={32} wrap>
        {DOMAIN_BIND_STATUSES.map((status) => (
          <Statistic
            key={status}
            title={t(`domains.resultStatus.${status}`)}
            value={formatNumber(counts[status], language)}
          />
        ))}
      </Flex>
      <Table<DomainBindResult & { key: number }>
        size="small"
        pagination={false}
        dataSource={outcome.results.map((result, index) => ({ ...result, key: index }))}
        virtual={outcome.results.length > RESULTS_VIRTUAL_THRESHOLD}
        scroll={{ y: 320 }}
        columns={[
          {
            key: 'domain',
            title: t('domains.resultColumns.domain'),
            render: (_, result) => <MonoText isEllipsis>{result.domain ?? result.input}</MonoText>,
          },
          {
            key: 'result',
            title: t('domains.resultColumns.result'),
            width: 190,
            render: (_, result) => (
              <Tag
                variant="outlined"
                color={RESULT_TAGS[result.status].color}
                icon={RESULT_TAGS[result.status].icon}
              >
                {t(`domains.resultStatus.${result.status}`)}
              </Tag>
            ),
          },
          {
            key: 'detail',
            title: t('domains.resultColumns.detail'),
            render: (_, result) => (
              <Typography.Text type="secondary">
                {t(`domains.resultDetail.${result.status}`)}
              </Typography.Text>
            ),
          },
        ]}
      />
    </Flex>
  );
}

export interface AddDomainsModalProps {
  siteId: number;
  isOpen: boolean;
  onClose: () => void;
}

/** 增加域名:粘贴多行,超过 1000 个时分批提交,显示逐个结果。部分成功是正常情况 */
export function AddDomainsModal({ siteId, isOpen, onClose }: AddDomainsModalProps) {
  const { t } = useTranslation('sites');
  const [form] = Form.useForm<{ domainsText: string }>();
  const addDomains = useAddDomainsMutation(siteId);
  const [progress, setProgress] = useState<BatchProgress | null>(null);
  const [submittedCount, setSubmittedCount] = useState(0);
  // 打开前表单还没有值
  const text = (Form.useWatch('domainsText', form) as string | undefined) ?? '';
  const lineCount = useMemo(() => readLines(text).length, [text]);
  const outcome = addDomains.data;

  const handleClose = () => {
    if (addDomains.isPending) {
      return;
    }
    addDomains.reset();
    setProgress(null);
    form.resetFields();
    onClose();
  };

  const handleAddMore = () => {
    addDomains.reset();
    setProgress(null);
    form.resetFields();
  };

  const handleSubmit = ({ domainsText }: { domainsText: string }) => {
    const domains = readLines(domainsText);
    setSubmittedCount(domains.length);
    addDomains.mutate({ domains, onProgress: setProgress });
  };

  let footer: ReactNode;
  if (outcome) {
    footer = (
      <Flex justify="flex-end" gap={8}>
        <Button onClick={handleAddMore}>{t('domains.addMore')}</Button>
        <Button type="primary" onClick={handleClose}>
          {t('domains.done')}
        </Button>
      </Flex>
    );
  } else {
    footer = (
      <Flex justify="flex-end" gap={8}>
        <Button onClick={handleClose} disabled={addDomains.isPending}>
          {t('domains.cancel')}
        </Button>
        <Button
          type="primary"
          onClick={() => form.submit()}
          loading={addDomains.isPending}
          disabled={lineCount === 0}
        >
          {t('domains.addSubmit')}
        </Button>
      </Flex>
    );
  }

  return (
    <Modal
      open={isOpen}
      title={outcome ? t('domains.resultsTitle') : t('domains.addTitle')}
      width={720}
      onCancel={handleClose}
      closable={!addDomains.isPending}
      mask={{ closable: false }}
      keyboard={!addDomains.isPending}
      footer={footer}
      destroyOnHidden
    >
      {outcome ? (
        <ResultsView outcome={outcome} total={submittedCount} />
      ) : (
        <Form form={form} layout="vertical" onFinish={handleSubmit} disabled={addDomains.isPending}>
          <Form.Item
            name="domainsText"
            label={t('domains.addLabel')}
            extra={
              <Flex justify="space-between" gap={16}>
                <span>{t('domains.addHelp')}</span>
                <span>{t('domains.addLines', { count: lineCount })}</span>
              </Flex>
            }
          >
            <Input.TextArea
              autoSize={{ minRows: 8, maxRows: 16 }}
              spellCheck={false}
              className={styles.mono}
            />
          </Form.Item>
          {progress && addDomains.isPending ? (
            <Progress
              percent={
                progress.total === 0 ? 0 : Math.round((progress.completed / progress.total) * 100)
              }
              status="active"
              format={() =>
                t('domains.addProgress', { completed: progress.completed, total: progress.total })
              }
            />
          ) : null}
        </Form>
      )}
    </Modal>
  );
}
