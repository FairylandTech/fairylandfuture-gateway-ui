import { Form, Radio, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import type { PluginField } from '../model/plugin';
import { ALLOW_MODE_FIELD, type AllowListMode } from '../model/plugin-form';
import { PluginFieldItem, type PluginFieldsProps } from './plugin-config-form';

const ALLOW_MODES: readonly AllowListMode[] = ['inherit', 'clear', 'list'];

/**
 * IP 黑白名单。白名单“没有填写”和“填写空名单”的意思不同,所以单独选择:继承、清空、指定名单。
 * 全局只能设置黑名单。
 */
export function IpRestrictionFields(props: PluginFieldsProps) {
  const { definition, level, namePath, absolutePath = namePath } = props;
  const { t } = useTranslation('plugins');
  const allowMode = Form.useWatch([...absolutePath, ALLOW_MODE_FIELD]) as AllowListMode | undefined;
  const findField = (name: string): PluginField | undefined =>
    definition.fields.find((field) => field.name === name);
  const allowField = findField('allow');
  const denyField = findField('deny');

  return (
    <>
      {level !== 'GLOBAL' && allowField ? (
        <>
          <Form.Item
            name={[...namePath, ALLOW_MODE_FIELD]}
            label={t('allowMode.label')}
            extra={t(`allowMode.${allowMode ?? 'inherit'}Help`)}
          >
            <Radio.Group
              optionType="button"
              options={ALLOW_MODES.map((mode) => ({ value: mode, label: t(`allowMode.${mode}`) }))}
            />
          </Form.Item>
          {allowMode === 'list' ? (
            <PluginFieldItem {...props} field={allowField} label={null} />
          ) : null}
        </>
      ) : null}
      {!denyField ? null : level === 'GLOBAL' ? (
        <PluginFieldItem
          {...props}
          field={{ ...denyField, isRequired: true }}
          help={t('global.denyHelp')}
        />
      ) : (
        <>
          <PluginFieldItem {...props} field={denyField} />
          <Typography.Paragraph type="secondary">{t('editor.ipOwnHelp')}</Typography.Paragraph>
        </>
      )}
    </>
  );
}
