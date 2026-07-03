import { create } from 'zustand';

export type SyncState = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

interface SyncStore {
  state: SyncState;
  lastSyncedAt: number | null;
  set: (patch: Partial<Pick<SyncStore, 'state' | 'lastSyncedAt'>>) => void;
}

export const useSyncStore = create<SyncStore>((set) => ({
  state: 'idle',
  lastSyncedAt: null,
  set: (patch) => set(patch),
}));
