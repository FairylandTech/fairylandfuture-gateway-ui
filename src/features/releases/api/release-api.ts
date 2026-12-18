import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest, uploadApiFile } from '@/shared/api/http-client';
import { requireField } from '@/shared/api/response-fields';

import type { PublishResult, Release } from '../model/release';

const CREATED = 201;

function toRelease(response: ApiSchemas['ReleaseResponse']): Release {
  return {
    number: requireField(response.number, 'number'),
    size: requireField(response.size, 'size'),
    fileCount: requireField(response.fileCount, 'fileCount'),
    sha256: requireField(response.sha256, 'sha256'),
    isCurrent: response.current ?? false,
    createdAt: requireField(response.createdAt, 'createdAt'),
  };
}

function releasesPath(siteId: number): string {
  return `/sites/${String(siteId)}/releases`;
}

export async function listReleases(siteId: number, signal?: AbortSignal): Promise<Release[]> {
  const response = await apiRequest<ApiSchemas['ReleaseResponse'][]>(releasesPath(siteId), {
    signal,
  });
  return response.map(toRelease);
}

/**
 * 上传 zip 并发布。请求体就是文件本身。201 表示新建了版本并已生效,
 * 200 表示内容与正在使用的版本相同、没有新建。超时后可以直接重试。
 */
export async function uploadRelease(
  siteId: number,
  file: Blob,
  options: { signal?: AbortSignal; onProgress?: (loaded: number, total: number) => void },
): Promise<PublishResult> {
  const { data, status } = await uploadApiFile<ApiSchemas['ReleaseResponse']>(
    releasesPath(siteId),
    file,
    {
      contentType: 'application/zip',
      signal: options.signal,
      onProgress: options.onProgress,
    },
  );
  return { release: toRelease(data), isNew: status === CREATED };
}

export async function activateRelease(siteId: number, number: number): Promise<Release> {
  return toRelease(
    await apiRequest<ApiSchemas['ReleaseResponse']>(
      `${releasesPath(siteId)}/${String(number)}/activate`,
      {
        method: 'POST',
      },
    ),
  );
}
