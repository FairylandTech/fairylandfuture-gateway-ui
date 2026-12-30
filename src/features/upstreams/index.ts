import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

export {
  getUpstreamQueryOptions,
  UPSTREAM_QUERY_KEYS,
  useCreateUpstreamMutation,
  useDeleteUpstreamMutation,
  useUpdateUpstreamMutation,
  useUpstreamsQuery,
} from './api/upstream-queries';
export { UpstreamFormModal } from './components/upstream-form-modal';
export { UpstreamsList } from './components/upstreams-list';
export { type Upstream } from './model/upstream';

export const UPSTREAMS_LOCALES = { en, 'zh-CN': zhCN };
