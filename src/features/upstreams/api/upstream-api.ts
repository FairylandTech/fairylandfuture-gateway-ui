import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest } from '@/shared/api/http-client';
import { requireField } from '@/shared/api/response-fields';

import type { Upstream, UpstreamInput } from '../model/upstream';

function toUpstream(response: ApiSchemas['UpstreamResponse']): Upstream {
  return {
    id: requireField(response.id, 'id'),
    name: requireField(response.name, 'name'),
    targets: response.targets ?? [],
  };
}

function toRequest(input: UpstreamInput): ApiSchemas['UpstreamRequest'] {
  return { name: input.name, targets: input.targets };
}

export async function listUpstreams(signal?: AbortSignal): Promise<Upstream[]> {
  const response = await apiRequest<ApiSchemas['UpstreamResponse'][]>('/upstreams', { signal });
  return response.map(toUpstream);
}

export async function getUpstream(id: number, signal?: AbortSignal): Promise<Upstream> {
  return toUpstream(
    await apiRequest<ApiSchemas['UpstreamResponse']>(`/upstreams/${String(id)}`, { signal }),
  );
}

export async function createUpstream(input: UpstreamInput): Promise<Upstream> {
  return toUpstream(
    await apiRequest<ApiSchemas['UpstreamResponse']>('/upstreams', {
      method: 'POST',
      body: toRequest(input),
    }),
  );
}

export async function updateUpstream(id: number, input: UpstreamInput): Promise<Upstream> {
  return toUpstream(
    await apiRequest<ApiSchemas['UpstreamResponse']>(`/upstreams/${String(id)}`, {
      method: 'PUT',
      body: toRequest(input),
    }),
  );
}

export async function deleteUpstream(id: number): Promise<void> {
  await apiRequest<undefined>(`/upstreams/${String(id)}`, { method: 'DELETE' });
}
