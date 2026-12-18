/**
 * 集中的功能开关。插件管理还没有实现,只有占位页,关闭后导航、路由和搜索都不再出现。
 */
export interface FeatureFlags {
  /** 插件管理的预留页面 */
  plugins: boolean;
}

export const FEATURE_FLAGS: Readonly<FeatureFlags> = {
  plugins: true,
};
