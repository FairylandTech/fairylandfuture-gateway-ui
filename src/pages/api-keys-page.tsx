import { MyApiKeys } from '@/features/api-keys';
import { useCreateIntent } from '@/shared/hooks/use-create-intent';

export function ApiKeysPage() {
  const shouldCreate = useCreateIntent();
  return <MyApiKeys shouldStartCreating={shouldCreate} />;
}
