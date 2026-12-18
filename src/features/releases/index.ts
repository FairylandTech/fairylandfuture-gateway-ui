import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

export { RELEASE_QUERY_KEYS, useReleasesQuery } from './api/release-queries';
export { CurrentReleaseCard } from './components/current-release-card';
export { ReleasesPanel } from './components/releases-panel';
export { type Release } from './model/release';

export const RELEASES_LOCALES = { en, 'zh-CN': zhCN };
