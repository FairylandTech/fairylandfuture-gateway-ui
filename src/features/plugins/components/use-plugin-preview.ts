import { useState } from 'react';

import { usePreviewPluginMutation } from '../api/plugin-queries';
import type { PendingPluginChange } from './plugin-preview-modal';

/**
 * 先预览再修改。点击时预览一次,确认时提交的就是预览过的内容;
 * 回去修改后要重新预览,之前的结果作废。
 */
export function usePluginPreview() {
  const [change, setChange] = useState<PendingPluginChange | null>(null);
  const preview = usePreviewPluginMutation();

  const openPreview = (next: PendingPluginChange) => {
    preview.reset();
    setChange(next);
    preview.mutate({ scope: next.scope, name: next.definition.name, input: next.input });
  };

  return { change, preview, openPreview, closePreview: () => setChange(null) };
}
