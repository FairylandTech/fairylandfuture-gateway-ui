import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Dropdown,
  Flex,
  Form,
  Input,
  Radio,
  Skeleton,
  Tooltip,
  Typography,
} from 'antd';
import { useTranslation } from 'react-i18next';

import { ErrorAlert } from '@/shared/ui/error-alert';

import { usePluginDefinitionsQuery } from '../api/plugin-queries';
import {
  createInitialPluginEntry,
  isApplicable,
  readInitialPluginEntries,
  type InitialPluginEntry,
  type InitialPluginTarget,
} from '../model/initial-plugins';
import { KEY_AUTH, type PluginDefinition } from '../model/plugin';
import { PluginConfigForm } from './plugin-config-form';
import styles from './plugins.module.css';
import { usePluginText } from './use-plugin-text';

type FormPath = (string | number)[];

export interface InitialPluginsFieldProps {
  target: InitialPluginTarget;
  /** 在所处的 Form.List 里的位置。不在 Form.List 里时与 path 相同 */
  name: FormPath;
  /** 在整个表单里的位置 */
  path: FormPath;
  /** 设置在哪里,例如“规则 2”。多条规则都有同样的字段,读屏软件靠它区分 */
  targetLabel: string;
  /** 站点的访问密钥数量。新建的站点是 0,还没有加载时为 undefined */
  accessKeyCount: number | undefined;
}

/**
 * 新建站点或新增规则时一起设置的插件。没有添加的插件继承上级。
 * 必须放在 Form 里面,提交前用 useInitialPluginsBuilder 转换。
 */
export function InitialPluginsField({
  target,
  name,
  path,
  targetLabel,
  accessKeyCount,
}: InitialPluginsFieldProps) {
  const { t } = useTranslation('plugins');
  const { getTitle } = usePluginText();
  const definitionsQuery = usePluginDefinitionsQuery();
  const form = Form.useFormInstance();
  // 刚添加的插件还没有登记,默认的监听看不到它
  const entries = readInitialPluginEntries(Form.useWatch(path, { form, preserve: true }));

  if (definitionsQuery.isPending) {
    return <Skeleton active title={false} paragraph={{ rows: 1 }} />;
  }
  if (definitionsQuery.isError) {
    return (
      <Flex vertical gap={8} align="flex-start">
        <ErrorAlert error={definitionsQuery.error} title={t('site.errorTitle')} />
        <Button onClick={() => void definitionsQuery.refetch()}>{t('preview.retry')}</Button>
      </Flex>
    );
  }
  const definitions = definitionsQuery.data;
  const addable = definitions.filter(
    (definition) =>
      isApplicable(definition, target) && !entries.some((entry) => entry.name === definition.name),
  );

  return (
    <Form.List name={name}>
      {(fields, { add, remove }) => (
        <Flex vertical gap={12} align="stretch">
          {fields.map((field) => {
            const definition = definitions.find((item) => item.name === entries[field.name]?.name);
            return definition ? (
              <InitialPlugin
                key={field.key}
                definition={definition}
                entry={entries[field.name]}
                target={target}
                name={[field.name]}
                path={[...path, field.name]}
                targetLabel={targetLabel}
                accessKeyCount={accessKeyCount}
                onRemove={() => remove(field.name)}
              />
            ) : null;
          })}
          <Flex align="center" gap={12} wrap>
            <Dropdown
              trigger={['click']}
              destroyOnHidden
              disabled={addable.length === 0}
              menu={{
                items: addable.map((definition) => ({
                  key: definition.name,
                  label: getTitle(definition),
                  onClick: () => add(createInitialPluginEntry(definition)),
                })),
              }}
            >
              <Button
                size="small"
                icon={<PlusOutlined aria-hidden />}
                aria-label={t('initial.addTo', { target: targetLabel })}
              >
                {t('initial.add')}
              </Button>
            </Dropdown>
            <Typography.Text type="secondary">
              {target.level === 'SITE' ? t('initial.siteHelp') : t('initial.ruleHelp')}
            </Typography.Text>
          </Flex>
        </Flex>
      )}
    </Form.List>
  );
}

interface InitialPluginProps extends InitialPluginsFieldProps {
  definition: PluginDefinition;
  entry: InitialPluginEntry | undefined;
  onRemove: () => void;
}

function InitialPlugin({
  definition,
  entry,
  target,
  name,
  path,
  targetLabel,
  accessKeyCount,
  onRemove,
}: InitialPluginProps) {
  const { t } = useTranslation('plugins');
  const { getTitle, getDescription, getNote } = usePluginText();
  const title = getTitle(definition);
  const note = getNote(definition);
  const isUsed = isApplicable(definition, target);
  const isOverride = entry?.mode !== 'DISABLED';
  const removeLabel = t('initial.remove', { plugin: title });

  return (
    <div
      role="group"
      aria-label={t('initial.groupLabel', { target: targetLabel, plugin: title })}
      className={styles.initialPlugin}
    >
      {/* 要登记:Form.List 里没有登记的字段,提交时不会带上 */}
      <Form.Item name={[...name, 'name']} hidden>
        <Input />
      </Form.Item>
      <Flex align="center" gap={12} wrap>
        <Typography.Text strong>{title}</Typography.Text>
        {isUsed ? (
          <Form.Item name={[...name, 'mode']} noStyle>
            <Radio.Group
              size="small"
              optionType="button"
              aria-label={title}
              options={[
                { value: 'OVERRIDE', label: t('initial.override') },
                { value: 'DISABLED', label: t('initial.disable') },
              ]}
            />
          </Form.Item>
        ) : null}
        <Tooltip title={removeLabel}>
          <Button
            type="text"
            size="small"
            icon={<DeleteOutlined aria-hidden />}
            aria-label={removeLabel}
            onClick={onRemove}
            className={styles.initialRemove}
          />
        </Tooltip>
      </Flex>
      {!isUsed ? (
        <Typography.Text type="secondary">{t('initial.notApplicable')}</Typography.Text>
      ) : !isOverride ? (
        <Typography.Text type="secondary">
          {target.level === 'SITE' ? t('initial.disabledSite') : t('initial.disabledRule')}
        </Typography.Text>
      ) : (
        <>
          <Typography.Paragraph type="secondary">{getDescription(definition)}</Typography.Paragraph>
          {definition.name === KEY_AUTH && accessKeyCount === 0 ? (
            <Alert
              type="warning"
              showIcon
              title={t('editor.noKeysTitle')}
              description={t('initial.noKeysDescription')}
              className={styles.alert}
            />
          ) : null}
          {note ? <Alert type="info" showIcon title={note} className={styles.alert} /> : null}
          <PluginConfigForm
            definition={definition}
            level={target.level}
            namePath={[...name, 'config']}
            absolutePath={[...path, 'config']}
          />
        </>
      )}
    </div>
  );
}
