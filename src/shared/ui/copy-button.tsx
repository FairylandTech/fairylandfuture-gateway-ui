import { CheckOutlined, CopyOutlined } from '@ant-design/icons';
import { App, Button, Tooltip, type ButtonProps } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

/** 复制成功的标记保留多久 */
const COPIED_FEEDBACK_MS = 2000;

export interface CopyButtonProps {
  /** 要复制的内容 */
  value: string;
  /** 按钮的可访问名称和悬停提示,默认是“复制” */
  label?: string;
  size?: ButtonProps['size'];
  type?: ButtonProps['type'];
  /** 显示文字,而不只是图标 */
  isTextVisible?: boolean;
}

export function CopyButton({
  value,
  label,
  size = 'small',
  type = 'text',
  isTextVisible = false,
}: CopyButtonProps) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [isCopied, setIsCopied] = useState(false);
  const accessibleLabel = label ?? t('actions.copy');

  useEffect(() => {
    if (!isCopied) {
      return undefined;
    }
    const timer = window.setTimeout(() => setIsCopied(false), COPIED_FEEDBACK_MS);
    return () => window.clearTimeout(timer);
  }, [isCopied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setIsCopied(true);
    } catch {
      void message.error(t('actions.copyFailed'));
    }
  };

  const icon = isCopied ? <CheckOutlined aria-hidden /> : <CopyOutlined aria-hidden />;
  const text = isCopied ? t('actions.copied') : accessibleLabel;
  return (
    <Tooltip title={isTextVisible ? undefined : text}>
      <Button
        size={size}
        type={type}
        icon={icon}
        aria-label={isTextVisible ? undefined : accessibleLabel}
        onClick={() => void handleCopy()}
      >
        {isTextVisible ? text : null}
      </Button>
    </Tooltip>
  );
}
