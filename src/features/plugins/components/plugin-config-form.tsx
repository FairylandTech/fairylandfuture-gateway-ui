import { Form, Input, InputNumber, Select, Switch, Typography } from 'antd';
import type { Rule } from 'antd/es/form';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import {
  IP_RESTRICTION,
  type PluginDefinition,
  type PluginField,
  type PluginLevel,
} from '../model/plugin';
import { parseFieldLines, readText, type PluginFormValues } from '../model/plugin-form';
import { findFieldProblem, getDependentFields } from '../model/plugin-validation';
import { IpRestrictionFields } from './ip-restriction-fields';
import styles from './plugins.module.css';
import { usePluginText } from './use-plugin-text';

/** 提示里最多列出的格式不正确的行 */
const LISTED_INVALID_LINES = 3;

export interface PluginFieldsProps {
  definition: PluginDefinition;
  level: PluginLevel;
  /** 配置在所处的 Form.List 里的位置,例如 ['config'] */
  namePath: (string | number)[];
  /** 配置在整个表单里的位置。不在 Form.List 里时与 namePath 相同,可以不传 */
  absolutePath?: (string | number)[];
}

export interface PluginFieldItemProps extends PluginFieldsProps {
  field: PluginField;
  /** 代替默认的标签,null 表示不显示 */
  label?: ReactNode;
  /** 代替默认的说明 */
  help?: string;
}

function useFieldRule({
  definition,
  level,
  namePath,
  absolutePath = namePath,
  field,
}: PluginFieldItemProps): Rule {
  const { t } = useTranslation('plugins');
  return (form) => ({
    validator: () => {
      const values = (form.getFieldValue(absolutePath) as PluginFormValues | undefined) ?? {};
      const problem = findFieldProblem(definition, field, values, level);
      if (!problem) {
        return Promise.resolve();
      }
      const { code, ...details } = problem;
      return Promise.reject(new Error(t(`problems.${code}`, details)));
    },
  });
}

/** 名单下面的数量,以及格式不正确的行 */
function LinesNote({ plugin, field, text }: { plugin: string; field: PluginField; text: string }) {
  const { t } = useTranslation('plugins');
  const { entries, invalidLines } = parseFieldLines(plugin, field.name, text);
  return (
    <>
      <div>
        {field.maxItems === null
          ? t('lines.countOnly', { count: entries.length })
          : t('lines.count', { count: entries.length, max: field.maxItems })}
      </div>
      {invalidLines.length > 0 ? (
        <Typography.Text type="danger">
          {t('lines.invalid', {
            count: invalidLines.length,
            lines: invalidLines.slice(0, LISTED_INVALID_LINES).join(', '),
          })}
        </Typography.Text>
      ) : null}
    </>
  );
}

/** 按字段的类型显示一个输入控件 */
export function PluginFieldItem(props: PluginFieldItemProps) {
  const { definition, namePath, absolutePath = namePath, field, label, help } = props;
  const { t } = useTranslation('plugins');
  const pluginText = usePluginText();
  const rule = useFieldRule(props);
  const text = pluginText.getField(definition.name, field);
  // 名称是相对于 Form.List 的,监听和依赖要用完整的位置
  const value: unknown = Form.useWatch([...absolutePath, field.name]);

  return (
    <Form.Item
      name={[...namePath, field.name]}
      required={field.isRequired}
      valuePropName={field.type === 'BOOLEAN' ? 'checked' : 'value'}
      label={
        label === undefined ? (
          <>
            {text.label}
            {field.isRequired || field.type === 'BOOLEAN' ? null : (
              <Typography.Text type="secondary" className={styles.optional}>
                {t('editor.optional')}
              </Typography.Text>
            )}
          </>
        ) : (
          label
        )
      }
      dependencies={getDependentFields(definition.name, field.name).map((item) => [
        ...absolutePath,
        item,
      ])}
      rules={[rule]}
      extra={
        <>
          <div>{help ?? text.help}</div>
          {field.type === 'STRING_LIST' ? (
            <LinesNote plugin={definition.name} field={field} text={readText(value)} />
          ) : null}
        </>
      }
    >
      <FieldControl field={field} label={text.label} />
    </Form.Item>
  );
}

function FieldControl({
  field,
  label,
  ...control
}: {
  field: PluginField;
  label: string;
  // Form.Item 注入
  id?: string;
}) {
  const { getOption } = usePluginText();
  switch (field.type) {
    case 'BOOLEAN':
      return <Switch {...control} aria-label={label} />;
    case 'INTEGER':
      return (
        <InputNumber<number>
          {...control}
          min={field.minimum ?? undefined}
          max={field.maximum ?? undefined}
          precision={0}
          aria-label={label}
          className={styles.number}
        />
      );
    case 'ENUM':
    case 'ENUM_LIST':
      return (
        <Select
          {...control}
          mode={field.type === 'ENUM_LIST' ? 'multiple' : undefined}
          allowClear={!field.isRequired && field.type === 'ENUM_LIST'}
          aria-label={label}
          options={field.options.map((option) => ({ value: option, label: getOption(option) }))}
        />
      );
    case 'STRING_LIST':
      return (
        <Input.TextArea
          {...control}
          autoSize={{ minRows: 3, maxRows: 12 }}
          spellCheck={false}
          aria-label={label}
          className={styles.mono}
        />
      );
  }
}

/** 按插件的定义生成表单。必须放在 Form 里面 */
export function PluginConfigForm(props: PluginFieldsProps) {
  const { definition } = props;
  if (definition.name === IP_RESTRICTION) {
    return <IpRestrictionFields {...props} />;
  }
  return definition.fields.map((field) => (
    <PluginFieldItem key={field.name} {...props} field={field} />
  ));
}
