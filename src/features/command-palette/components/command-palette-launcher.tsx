import { SearchOutlined } from '@ant-design/icons';
import { Button, Tooltip } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { CommandPalette } from './command-palette';
import styles from './command-palette-launcher.module.css';

function isApplePlatform(): boolean {
  return /Mac|iPhone|iPad/.test(navigator.userAgent);
}

export interface CommandPaletteLauncherProps {
  /** 窄屏时只显示图标 */
  isCompact?: boolean;
}

/** 顶栏的搜索入口。⌘K / Ctrl K 在任何页面打开或关闭 */
export function CommandPaletteLauncher({ isCompact = false }: CommandPaletteLauncherProps) {
  const { t } = useTranslation('command-palette');
  const [isOpen, setIsOpen] = useState(false);
  const [shortcut] = useState(() => (isApplePlatform() ? '⌘K' : 'Ctrl K'));

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault();
        setIsOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const label = t('trigger.label', { shortcut });
  return (
    <>
      {isCompact ? (
        <Tooltip title={label}>
          <Button
            type="text"
            icon={<SearchOutlined aria-hidden />}
            aria-label={label}
            aria-keyshortcuts="Meta+K Control+K"
            onClick={() => setIsOpen(true)}
          />
        </Tooltip>
      ) : (
        <Button
          className={styles.trigger}
          icon={<SearchOutlined aria-hidden />}
          aria-keyshortcuts="Meta+K Control+K"
          onClick={() => setIsOpen(true)}
        >
          <span className={styles.text}>{t('trigger.text')}</span>
          {/* 名称就是“搜索”,快捷键由 aria-keyshortcuts 说明 */}
          <kbd className={styles.kbd} aria-hidden>
            {shortcut}
          </kbd>
        </Button>
      )}
      <CommandPalette isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
