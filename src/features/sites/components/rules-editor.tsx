import { DeleteOutlined, FileTextOutlined, PlusOutlined, SwapOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Col,
  Collapse,
  Flex,
  Grid,
  Form,
  Input,
  InputNumber,
  Row,
  Segmented,
  Select,
  Tooltip,
  Typography,
} from 'antd';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { useIsAdmin } from '@/features/auth';
import { InitialPluginsField } from '@/features/plugins';
import { UpstreamFormModal, useUpstreamsQuery } from '@/features/upstreams';
import { buildSitePath } from '@/shared/config/route-paths';
import { LocalizedLink } from '@/shared/i18n/localized-link';

import {
  findDuplicatePaths,
  isValidReadTimeout,
  MAX_READ_TIMEOUT,
  MIN_READ_TIMEOUT,
  validateRulePath,
} from '../model/rule-validation';
import { MAX_RULES, type RuleType } from '../model/site';
import { createEmptyRule, type RuleFormValues } from '../model/site-form';
import styles from './site-form.module.css';
import { SwitchField } from './switch-field';

export interface RulesEditorProps {
  /** 修改站点时传入,新建时没有 */
  siteId?: number;
  /** 站点的访问密钥数量。新建的站点是 0,还没有加载时为 undefined */
  accessKeyCount: number | undefined;
}

interface RuleCardProps extends RulesEditorProps {
  /** Form.List 里的序号 */
  name: number;
  index: number;
  canRemove: boolean;
  onRemove: () => void;
  onRegisterUpstream: (ruleName: number) => void;
}

function RuleCard({
  name,
  index,
  canRemove,
  onRemove,
  onRegisterUpstream,
  siteId,
  accessKeyCount,
}: RuleCardProps) {
  const { t } = useTranslation(['sites', 'status']);
  const form = Form.useFormInstance();
  const isAdmin = useIsAdmin();
  const upstreamsQuery = useUpstreamsQuery();
  const rule = Form.useWatch(['rules', name], form) as RuleFormValues | undefined;
  const ruleLabel = t('rules.rule', { index: index + 1 });
  const pathName = ['rules', name, 'path'];
  const type: RuleType = rule?.type ?? 'PROXY';
  const upstreams = upstreamsQuery.data ?? [];
  // 窄屏放不下两个选项,竖着排
  const isNarrow = Grid.useBreakpoint().sm === false;

  // 改了一条规则的路径后,重新检查其他出过错的路径,重复的提示随之消失
  const revalidateOtherPaths = () => {
    const rules = (form.getFieldValue('rules') as RuleFormValues[] | undefined) ?? [];
    const names = rules
      .map((_, ruleIndex) => ['rules', ruleIndex, 'path'])
      .filter((path) => path[1] !== name && form.getFieldError(path).length > 0);
    if (names.length > 0) {
      void form.validateFields(names);
    }
  };

  return (
    <Card
      size="small"
      className={styles.ruleCard}
      title={
        <Flex align="center" gap={12} wrap className={styles.ruleHeader}>
          <Typography.Text strong>{ruleLabel}</Typography.Text>
          <Form.Item
            name={[name, 'path']}
            noStyle
            validateFirst
            rules={[
              {
                validator: (_, value: string | undefined) => {
                  const path = (value ?? '').trim();
                  const problem = validateRulePath(path);
                  if (problem) {
                    return Promise.reject(new Error(t(`rules.pathProblems.${problem}`)));
                  }
                  const paths = (
                    (form.getFieldValue('rules') as RuleFormValues[] | undefined) ?? []
                  ).map((item) => item.path.trim());
                  if (findDuplicatePaths(paths).has(path)) {
                    return Promise.reject(new Error(t('rules.pathDuplicate')));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <Input
              prefix={<Typography.Text type="secondary">{t('rules.path')}</Typography.Text>}
              aria-label={`${ruleLabel} · ${t('rules.path')}`}
              spellCheck={false}
              onChange={revalidateOtherPaths}
              className={`${styles.pathInput} ${styles.mono}`}
            />
          </Form.Item>
          <Form.Item name={[name, 'type']} noStyle>
            <Segmented<RuleType>
              vertical={isNarrow}
              aria-label={`${ruleLabel} · ${t('rules.type')}`}
              options={[
                {
                  value: 'PROXY',
                  icon: <SwapOutlined aria-hidden />,
                  label: t('status:ruleProxy'),
                },
                {
                  value: 'STATIC',
                  icon: <FileTextOutlined aria-hidden />,
                  label: t('status:ruleStatic'),
                },
              ]}
            />
          </Form.Item>
        </Flex>
      }
      extra={
        <Tooltip title={t('rules.remove', { index: index + 1 })}>
          <Button
            type="text"
            icon={<DeleteOutlined aria-hidden />}
            aria-label={t('rules.remove', { index: index + 1 })}
            disabled={!canRemove}
            onClick={onRemove}
          />
        </Tooltip>
      }
    >
      {/* 编号不能修改,但要登记:Form.List 里没有登记的字段,提交时不会带上 */}
      <Form.Item name={[name, 'ruleId']} hidden>
        <Input />
      </Form.Item>
      {/* 路径的错误显示在卡片里,标题栏放不下 */}
      <Form.Item shouldUpdate noStyle>
        {() => {
          const errors = form.getFieldError(pathName);
          return errors.length > 0 ? (
            <Typography.Text type="danger" role="alert">
              {errors[0]}
            </Typography.Text>
          ) : null;
        }}
      </Form.Item>

      {type === 'PROXY' ? (
        <>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name={[name, 'upstream']}
                label={t('rules.upstream')}
                rules={[
                  { required: true, message: t('rules.upstreamRequired') },
                  {
                    validator: (_, value: string | undefined) =>
                      !value ||
                      !upstreamsQuery.data ||
                      upstreams.some((upstream) => upstream.name === value)
                        ? Promise.resolve()
                        : Promise.reject(new Error(t('rules.upstreamUnknown', { name: value }))),
                  },
                ]}
                extra={
                  isAdmin ? (
                    <Typography.Link onClick={() => onRegisterUpstream(name)}>
                      {t('rules.registerUpstream')}
                    </Typography.Link>
                  ) : upstreamsQuery.data && upstreams.length === 0 ? (
                    t('rules.noUpstreams')
                  ) : undefined
                }
              >
                <Select<string>
                  showSearch
                  loading={upstreamsQuery.isPending}
                  placeholder={t('rules.upstreamPlaceholder')}
                  aria-label={`${ruleLabel} · ${t('rules.upstream')}`}
                  options={upstreams.map((upstream) => ({
                    value: upstream.name,
                    label: `${upstream.name} — ${upstream.targets.join(', ')}`,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name={[name, 'readTimeout']}
                label={t('rules.readTimeout')}
                extra={
                  <>
                    <div>{t('rules.readTimeoutHelp')}</div>
                    {rule?.readTimeout !== null && rule?.readTimeout !== undefined ? (
                      <Typography.Text type="warning">
                        {t('rules.readTimeoutWarning')}
                      </Typography.Text>
                    ) : null}
                  </>
                }
                rules={[
                  {
                    validator: (_, value: number | null | undefined) =>
                      value === null || value === undefined || isValidReadTimeout(value)
                        ? Promise.resolve()
                        : Promise.reject(new Error(t('rules.readTimeoutInvalid'))),
                  },
                ]}
              >
                <InputNumber<number>
                  min={MIN_READ_TIMEOUT}
                  max={MAX_READ_TIMEOUT}
                  precision={0}
                  suffix={t('rules.seconds')}
                  aria-label={`${ruleLabel} · ${t('rules.readTimeout')}`}
                  className={styles.numberInput}
                />
              </Form.Item>
            </Col>
          </Row>
          <Flex gap={24} wrap className={styles.switches}>
            <SwitchField name={[name, 'websocket']} label={t('rules.websocket')} />
          </Flex>
        </>
      ) : (
        <Flex gap={24} wrap className={styles.switches}>
          <SwitchField
            name={[name, 'spaFallback']}
            label={t('rules.spaFallback')}
            help={t('rules.spaFallbackHelp')}
          />
          <SwitchField
            name={[name, 'stripPrefix']}
            label={t('rules.stripPrefix')}
            help={t('rules.stripPrefixHelp')}
          />
        </Flex>
      )}

      {rule ? (
        rule.ruleId === undefined ? (
          <InitialPluginsField
            target={{ level: 'RULE', ruleType: type }}
            name={[name, 'initialPlugins']}
            path={['rules', name, 'initialPlugins']}
            targetLabel={ruleLabel}
            accessKeyCount={accessKeyCount}
          />
        ) : siteId === undefined ? null : (
          <Typography.Text type="secondary">
            <Trans
              t={t}
              i18nKey="rules.pluginsLink"
              components={{
                a: (
                  <LocalizedLink
                    to={`${buildSitePath(siteId, 'plugins')}?rule=${String(rule.ruleId)}`}
                    aria-label={t('rules.pluginsLinkLabel', { index: index + 1 })}
                  />
                ),
              }}
            />
          </Typography.Text>
        )
      ) : null}
    </Card>
  );
}

/** 规则的数量,放在卡片右上角 */
export function RulesCount() {
  const { t } = useTranslation('sites');
  const rules = (Form.useWatch('rules') as RuleFormValues[] | undefined) ?? [];
  return (
    <Typography.Text type="secondary">
      {t('rules.count', { count: rules.length, max: MAX_RULES })}
    </Typography.Text>
  );
}

/**
 * 规则列表:新建站点和修改规则共用。必须放在 Form 里面,字段名是 rules。
 * 新增的规则可以一起设置插件;原有规则的插件在“插件”标签页里修改。
 */
export function RulesEditor({ siteId, accessKeyCount }: RulesEditorProps) {
  const { t } = useTranslation('sites');
  const form = Form.useFormInstance();
  const [registeringRule, setRegisteringRule] = useState<number | null>(null);

  return (
    <>
      <Typography.Paragraph type="secondary">{t('rules.description')}</Typography.Paragraph>
      <Form.List
        name="rules"
        rules={[
          {
            validator: (_, rules: RuleFormValues[] | undefined) =>
              rules && rules.length > 0
                ? Promise.resolve()
                : Promise.reject(new Error(t('rules.atLeastOne'))),
          },
        ]}
      >
        {(fields, { add, remove }, { errors }) => (
          <Flex vertical gap={16}>
            {fields.map((field, index) => (
              <RuleCard
                key={field.key}
                name={field.name}
                index={index}
                canRemove={fields.length > 1}
                onRemove={() => remove(field.name)}
                onRegisterUpstream={setRegisteringRule}
                siteId={siteId}
                accessKeyCount={accessKeyCount}
              />
            ))}
            <Form.ErrorList errors={errors} />
            <div>
              <Button
                icon={<PlusOutlined aria-hidden />}
                disabled={fields.length >= MAX_RULES}
                onClick={() => add(createEmptyRule(''))}
              >
                {t('rules.add')}
              </Button>
            </div>
          </Flex>
        )}
      </Form.List>
      <Collapse
        ghost
        className={styles.matching}
        items={[
          {
            key: 'matching',
            label: t('rules.matchingTitle'),
            children: (
              <ul className={styles.noteList}>
                <li>
                  <Trans
                    t={t}
                    i18nKey="rules.matchingExample"
                    components={{ code: <Typography.Text code /> }}
                  />
                </li>
                <li>{t('rules.matchingLongest')}</li>
                <li>{t('rules.matchingNoMatch')}</li>
                <li>{t('rules.matchingProxy')}</li>
                <li>{t('rules.matchingStatic')}</li>
              </ul>
            ),
          },
        ]}
      />
      <UpstreamFormModal
        isOpen={registeringRule !== null}
        onClose={() => setRegisteringRule(null)}
        onSaved={(upstream) => {
          if (registeringRule !== null) {
            form.setFieldValue(['rules', registeringRule, 'upstream'], upstream.name);
            void form.validateFields([['rules', registeringRule, 'upstream']]);
          }
        }}
      />
    </>
  );
}
