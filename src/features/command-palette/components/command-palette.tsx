import { SearchOutlined } from '@ant-design/icons';
import { Flex, Input, Menu, Modal, Spin, Typography, type InputRef, type MenuProps } from 'antd';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { MAX_SEARCH_LENGTH } from '../model/search';
import styles from './command-palette.module.css';
import { usePaletteGroups, type PaletteEntry } from './use-palette-groups';

type MenuItem = NonNullable<MenuProps['items']>[number];

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

/** 全局搜索:无标题、无页脚的对话框里放无边框的输入框和分组的菜单 */
export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const { t } = useTranslation('command-palette');
  const inputRef = useRef<InputRef>(null);
  return (
    <Modal
      open={isOpen}
      onCancel={onClose}
      // 标题只给读屏用,画面上不显示
      title={t('title')}
      footer={null}
      closable={false}
      width={640}
      style={{ top: 80 }}
      destroyOnHidden
      afterOpenChange={(open) => {
        if (open) {
          inputRef.current?.focus();
        }
      }}
      styles={{
        container: { padding: 0, overflow: 'hidden' },
        header: { display: 'none' },
        body: { padding: 0 },
      }}
    >
      {isOpen ? <PalettePanel inputRef={inputRef} onClose={onClose} /> : null}
    </Modal>
  );
}

function PalettePanel({
  inputRef,
  onClose,
}: {
  inputRef: React.RefObject<InputRef | null>;
  onClose: () => void;
}) {
  const { t } = useTranslation('command-palette');
  const listId = useId();
  const [query, setQuery] = useState('');
  const { groups, isLoading, hasError } = usePaletteGroups(query);
  const selectable = groups.flatMap((group) => group.entries);
  // 记当前项的 key,不记序号:搜索结果晚到时会插进列表中间,选中的项不能跟着变
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const activeIndex = Math.max(
    0,
    selectable.findIndex((entry) => entry.key === activeKey),
  );
  const active = selectable[activeIndex];
  const optionId = (key: string) => `${listId}-${key}`;
  const activeOptionId = active ? optionId(active.key) : undefined;

  // 打开时光标就在输入框里。对话框的动画结束后还会再聚焦一次(afterOpenChange)
  useEffect(() => {
    inputRef.current?.focus();
  }, [inputRef]);

  useEffect(() => {
    if (activeOptionId !== undefined) {
      document.getElementById(activeOptionId)?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeOptionId]);

  const run = (entry: PaletteEntry | undefined) => {
    if (!entry) {
      return;
    }
    onClose();
    entry.onSelect();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // 输入法正在组字时,回车和方向键属于输入法
    if (event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveKey(selectable[Math.min(selectable.length - 1, activeIndex + 1)]?.key ?? null);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveKey(selectable[Math.max(0, activeIndex - 1)]?.key ?? null);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(active);
    }
  };

  const items: MenuItem[] = groups.map((group) => ({
    type: 'group',
    key: group.key,
    label: group.label,
    children: group.entries.map(
      (entry) =>
        ({
          key: entry.key,
          // 输入框用 aria-activedescendant 指向当前项
          id: optionId(entry.key),
          icon: entry.icon,
          label: entry.label,
          extra: entry.detail,
          onMouseEnter: () => setActiveKey(entry.key),
        }) as MenuItem,
    ),
  }));

  const trimmedQuery = query.trim();
  const hasNoResults = trimmedQuery !== '' && selectable.length === 0 && !isLoading && !hasError;

  return (
    <div className={styles.panel}>
      <Input
        ref={inputRef}
        size="large"
        variant="borderless"
        prefix={<SearchOutlined aria-hidden className={styles.searchIcon} />}
        suffix={<kbd className={styles.kbd}>{t('keys.esc')}</kbd>}
        placeholder={t('placeholder')}
        value={query}
        maxLength={MAX_SEARCH_LENGTH}
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveKey(null);
        }}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-label={t('placeholder')}
        aria-expanded
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeOptionId}
        className={styles.input}
      />
      <div id={listId} className={styles.results}>
        {hasNoResults ? (
          <Typography.Paragraph type="secondary" className={styles.empty}>
            {t('noResults', { query: trimmedQuery })}
          </Typography.Paragraph>
        ) : (
          <Menu
            mode="vertical"
            selectable
            selectedKeys={active ? [active.key] : []}
            items={items}
            onClick={({ key }) => run(selectable.find((entry) => entry.key === key))}
            className={styles.menu}
            // 菜单默认带右边框,放在面板里不需要
            style={{ borderInlineEnd: 0 }}
          />
        )}
        {isLoading ? (
          <Flex align="center" gap={8} className={styles.status} role="status">
            <Spin size="small" />
            <Typography.Text type="secondary">{t('loading')}</Typography.Text>
          </Flex>
        ) : hasError ? (
          <Typography.Paragraph type="secondary" className={styles.status} role="status">
            {t('loadFailed')}
          </Typography.Paragraph>
        ) : null}
      </div>
      <Flex align="center" gap={16} wrap className={styles.footer} aria-hidden="true">
        <span>
          <kbd className={styles.kbd}>↑</kbd> <kbd className={styles.kbd}>↓</kbd>{' '}
          {t('keys.navigate')}
        </span>
        <span>
          <kbd className={styles.kbd}>↵</kbd> {t('keys.open')}
        </span>
        <span>
          <kbd className={styles.kbd}>{t('keys.esc')}</kbd> {t('keys.close')}
        </span>
      </Flex>
    </div>
  );
}
