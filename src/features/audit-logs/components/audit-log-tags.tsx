import { CodeTag } from '@/shared/ui/code-tag';

import { getStatusClass, type StatusClass } from '../model/audit-log';

const STATUS_TONES: Record<StatusClass, 'success' | 'warning' | 'error'> = {
  '2xx': 'success',
  '4xx': 'warning',
  '5xx': 'error',
};

export function MethodTag({ method }: { method: string }) {
  // 请求方法是类别,不借用状态色;DELETE 例外
  return (
    <CodeTag
      tone={
        method === 'DELETE'
          ? 'error'
          : method === 'POST' || method === 'PUT'
            ? 'primarySoft'
            : 'default'
      }
    >
      {method}
    </CodeTag>
  );
}

export function StatusCodeTag({ status }: { status: number }) {
  const statusClass = getStatusClass(status);
  return <CodeTag tone={statusClass ? STATUS_TONES[statusClass] : 'default'}>{status}</CodeTag>;
}
