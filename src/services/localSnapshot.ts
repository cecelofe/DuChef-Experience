import { DemoStoreState } from '@/src/types/v4';
import { canonicalJson, sha256Hex } from '@/src/services/sha256';

export const SNAPSHOT_FORMAT = 'duchef-local-snapshot-v1';
const STORE_KEYS = [
  'families',
  'companies',
  'events',
  'teams',
  'campaigns',
  'giftCards',
  'loyalty',
  'inventory',
  'recipes',
  'cartOrders',
  'ticketMessages',
  'couriers',
  'deliveryAssignments',
  'exportHistory',
  'settingsVersions',
  'adminActions',
  'version',
] as const;

export interface LocalSnapshot {
  format: typeof SNAPSHOT_FORMAT;
  version: 4;
  exportedAt: string;
  checksum: string;
  store: DemoStoreState;
}

function pickStore(state: DemoStoreState): DemoStoreState {
  const picked: Record<string, unknown> = {};
  for (const key of STORE_KEYS) picked[key] = (state as unknown as Record<string, unknown>)[key];
  return picked as unknown as DemoStoreState;
}

function snapshotPayload(snapshot: Omit<LocalSnapshot, 'checksum'>): unknown {
  const { checksum: _checksum, ...payload } = snapshot as LocalSnapshot;
  return { ...payload, store: pickStore(payload.store) };
}

export function buildLocalSnapshot(state: DemoStoreState): LocalSnapshot {
  const base: Omit<LocalSnapshot, 'checksum'> = {
    format: SNAPSHOT_FORMAT,
    version: 4,
    exportedAt: new Date().toISOString(),
    store: pickStore(state),
  };
  return { ...base, checksum: sha256Hex(canonicalJson(snapshotPayload(base))) };
}

export function parseLocalSnapshot(raw: unknown): {
  ok: boolean;
  errors: string[];
  snapshot?: LocalSnapshot;
  counts: Record<string, number>;
} {
  const errors: string[] = [];
  let value: unknown = raw;
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw);
    } catch {
      return { ok: false, errors: ['JSON inválido'], counts: {} };
    }
  }
  if (!value || typeof value !== 'object') {
    return { ok: false, errors: ['Snapshot sem objeto raiz'], counts: {} };
  }
  const candidate = value as Partial<LocalSnapshot>;
  if (candidate.format !== SNAPSHOT_FORMAT) errors.push('Formato de snapshot desconhecido');
  if (candidate.version !== 4) errors.push('Versão de snapshot não suportada');
  if (!candidate.store || typeof candidate.store !== 'object') {
    errors.push('Store ausente');
  } else {
    for (const key of STORE_KEYS) {
      if (key === 'version') continue;
      if (!Array.isArray((candidate.store as unknown as Record<string, unknown>)[key])) {
        errors.push(`Coleção ${key} ausente ou inválida`);
      }
    }
  }
  if (errors.length === 0) {
    const expected = sha256Hex(canonicalJson(snapshotPayload(candidate as LocalSnapshot)));
    if (candidate.checksum !== expected) errors.push('Checksum SHA-256 do snapshot não confere');
  }
  const store = candidate.store as Partial<DemoStoreState> | undefined;
  const counts: Record<string, number> = {};
  if (store) {
    for (const key of STORE_KEYS) {
      const collection = (store as unknown as Record<string, unknown>)[key];
      if (Array.isArray(collection)) counts[key] = collection.length;
    }
  }
  return {
    ok: errors.length === 0,
    errors,
    snapshot: errors.length === 0 ? (candidate as LocalSnapshot) : undefined,
    counts,
  };
}
