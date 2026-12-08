import { apiProviders } from '@/src/providers/apiProviders';
import { demoProviders } from '@/src/providers/demoProviders';
import { ProviderBundle } from '@/src/providers/contracts';

export type ProviderMode = 'demo' | 'api';

/**
 * Default is always the functional demo stack. Real providers require an explicit
 * `EXPO_PUBLIC_DUCHEF_PROVIDER=api` build plus configured credentials.
 */
export function getProviderMode(): ProviderMode {
  const env = typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_DUCHEF_PROVIDER : undefined;
  return env === 'api' ? 'api' : 'demo';
}

export function getProviders(): ProviderBundle {
  return getProviderMode() === 'api' ? apiProviders : demoProviders;
}

export * from '@/src/providers/contracts';
export { demoProviders, apiProviders };
