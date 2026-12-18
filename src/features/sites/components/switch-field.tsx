import { Form, Switch, Typography } from 'antd';

import styles from './site-form.module.css';

export interface SwitchFieldProps {
  /** 表单字段名,Form.List 里是 [序号, 字段] */
  name: string | (string | number)[];
  label: string;
  help?: string;
}

/** 开关和它的文字。点文字也能切换,读屏软件读出文字 */
export function SwitchField({ name, label, help }: SwitchFieldProps) {
  return (
    <div className={styles.switchField}>
      <label className={styles.switchLabel}>
        <Form.Item name={name} valuePropName="checked" noStyle>
          <Switch />
        </Form.Item>
        <span>{label}</span>
      </label>
      {help ? (
        <Typography.Text type="secondary" className={styles.switchHelp}>
          {help}
        </Typography.Text>
      ) : null}
    </div>
  );
}
