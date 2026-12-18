import { GlobalOutlined } from '@ant-design/icons';
import { Button, Dropdown, Segmented, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';

import { LANGUAGES, switchLanguageInPath, type Language } from '@/shared/i18n/language';
import { useLanguage } from '@/shared/i18n/use-language';

export interface LanguageSwitchProps {
  /** 顶栏用图标按钮加菜单,登录页用分段控件 */
  variant?: 'menu' | 'segmented';
  /** 窄屏的顶栏只显示图标 */
  isCompact?: boolean;
}

/** 切换语言就是替换地址的语言前缀,路径、查询参数和页面状态保持不变 */
export function LanguageSwitch({ variant = 'menu', isCompact = false }: LanguageSwitchProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const handleChange = (next: Language) => {
    if (next !== language) {
      const current = `${location.pathname}${location.search}${location.hash}`;
      void navigate(switchLanguageInPath(current, next));
    }
  };

  if (variant === 'segmented') {
    return (
      <Segmented<Language>
        aria-label={t('language.label')}
        value={language}
        options={LANGUAGES.map((value) => ({ value, label: t(`language.${value}`) }))}
        onChange={handleChange}
      />
    );
  }

  return (
    <Dropdown
      trigger={['click']}
      menu={{
        selectable: true,
        selectedKeys: [language],
        items: LANGUAGES.map((value) => ({
          key: value,
          label: t(`language.${value}`),
          lang: value,
        })),
        onClick: ({ key }) => handleChange(key as Language),
      }}
    >
      <Tooltip title={t('language.label')}>
        <Button
          type="text"
          icon={<GlobalOutlined aria-hidden />}
          // 读屏的名称要包含画面上的文字(当前语言)
          aria-label={t('language.current', { language: t(`language.${language}`) })}
        >
          {isCompact ? null : t(`language.${language}`)}
        </Button>
      </Tooltip>
    </Dropdown>
  );
}
