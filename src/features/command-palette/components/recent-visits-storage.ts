import { addRecentVisit, parseRecentVisits, type RecentVisit } from '../model/recent-visits';

/** 只记页面的名称和对象的编号,不记搜索词 */
const STORAGE_KEY = 'fairyland-gateway:recent-visits';

export function readRecentVisits(): RecentVisit[] {
  try {
    return parseRecentVisits(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    // 浏览器禁用了存储时没有最近访问
    return [];
  }
}

export function recordRecentVisit(visit: RecentVisit): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(addRecentVisit(readRecentVisits(), visit)),
    );
  } catch {
    // 存不下时不记,不影响使用
  }
}
