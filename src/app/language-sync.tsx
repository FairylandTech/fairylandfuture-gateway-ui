import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import { useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';

import type { Language } from '@/shared/i18n/language';

const DAYJS_LOCALES: Record<Language, string> = {
  en: 'en',
  'zh-CN': 'zh-cn',
};

export interface LanguageSyncProps {
  language: Language;
}

/** 地址决定语言。语言变化时一起切换 i18next、<html lang> 和日期库的 locale */
export function LanguageSync({ language }: LanguageSyncProps) {
  const { i18n } = useTranslation();
  useLayoutEffect(() => {
    if (i18n.language !== language) {
      void i18n.changeLanguage(language);
    }
    document.documentElement.lang = language;
    dayjs.locale(DAYJS_LOCALES[language]);
  }, [i18n, language]);
  return null;
}
