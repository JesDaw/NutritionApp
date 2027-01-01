import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { advanceRevision } from '../../src/core/workspace-revisions';
import {
  WorkspaceConflictError, type WorkspaceSnapshot, type WorkspaceStore,
} from '../../src/features/data-management/application/workspace-store';
import { DexieWorkspaceStore } from '../../src/infrastructure/indexeddb/dexie-workspace-store';
import { MemoryWorkspaceStore } from '../../src/infrastructure/memory/memory-workspace-store';

const initial = {
  format: 'personal-nutrition-manager',
  schemaVersion: 1,
  exportedAt: '2027-01-01T12:00:00.000Z',
  workspaceId: '80cddf8f-ce8c-4a0c-bcc6-83defb8da610',
  revisionId: '6456281e-2c75-499a-b059-bb184d8ad2b1',
  parentRevisionId: null,
  ancestry: [],
  records: { consumption: [], pantry: [{ foodId: 'sample-food', currentQuantity: 5 }] },
} satisfies WorkspaceSnapshot;
const next = {
  ...initial,
  ...advanceRevision(initial, 'ca4a4bc9-486c-47ab-994e-c82a7933571c'),
  records: {
    consumption: [{ foodId: 'sample-food', quantity: 2 }],
    pantry: [{ foodId: 'sample-food', currentQuantity: 3 }],
  },
} satisfies WorkspaceSnapshot;
const alternate = {
  ...initial,
  ...advanceRevision(initial, 'd7108d4b-7e93-4385-a74d-c89b8f281c89'),
  records: {
    consumption: [{ foodId: 'sample-food', quantity: 1 }],
    pantry: [{ foodId: 'sample-food', currentQuantity: 4 }],
  },
} satisfies WorkspaceSnapshot;

interface TestStores {
  first: WorkspaceStore;
  second: WorkspaceStore;
  reopen(): Promise<WorkspaceStore>;
  dispose(): Promise<void>;
}

const memory = (): TestStores => {
  const store = new MemoryWorkspaceStore();
  return { first: store, second: store, reopen: async () => store, dispose: async () => {} };
};

const indexedDb = (): TestStores => {
  const name = 'nutrition-contract-' + crypto.randomUUID();
  const stores: DexieWorkspaceStore[] = [];
  const open = () => {
    const store = new DexieWorkspaceStore(name);
    stores.push(store);
    return store;
  };
  return {
    first: open(),
    second: open(),
    reopen: async () => {
      for (const store of stores) store.close();
      return open();
    },
    dispose: async () => {
      for (const store of stores) store.close();
      await Dexie.delete(name);
    },
  };
};

describe.each([['memory', memory], ['Dexie', indexedDb]] as const)('%s workspace store contract', (_name, setup) => {
  let stores: TestStores;
  beforeEach(() => { stores = setup(); });
  afterEach(() => stores.dispose());

  it('commits related record changes and their head together', async () => {
    expect(await stores.first.readWorkspace()).toBeNull();
    await stores.first.commitWorkspace(null, initial);
    await stores.first.commitWorkspace(initial, next);
    expect(await stores.second.readWorkspace()).toEqual(next);
    expect(await (await stores.reopen()).readWorkspace()).toEqual(next);
  });

  it('does not acknowledge duplicate initialization or a stale change', async () => {
    await stores.first.commitWorkspace(null, initial);
    await expect(stores.second.commitWorkspace(null, alternate)).rejects.toBeInstanceOf(WorkspaceConflictError);
    await stores.first.commitWorkspace(initial, next);
    await expect(stores.second.commitWorkspace(initial, alternate)).rejects.toBeInstanceOf(WorkspaceConflictError);
    expect(await stores.second.readWorkspace()).toEqual(next);
  });

  it('allows one writer when two operations share an expected head', async () => {
    await stores.first.commitWorkspace(null, initial);
    const outcomes = await Promise.allSettled([
      stores.first.commitWorkspace(initial, next),
      stores.second.commitWorkspace(initial, alternate),
    ]);
    expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
    const rejected = outcomes.find((outcome) => outcome.status === 'rejected');
    expect(rejected?.reason).toBeInstanceOf(WorkspaceConflictError);
    expect(await stores.first.readWorkspace()).toEqual(
      outcomes[0]?.status === 'fulfilled' ? next : alternate,
    );
  });

  it('rejects a head with matching ID but different expected records or schema', async () => {
    await stores.first.commitWorkspace(null, initial);
    for (const expected of [{ ...initial, records: {} }, { ...initial, schemaVersion: 2 }]) {
      await expect(stores.second.commitWorkspace(expected, next)).rejects.toBeInstanceOf(WorkspaceConflictError);
    }
    expect(await stores.first.readWorkspace()).toEqual(initial);
  });

  it('accepts export metadata and object ordering differences in equivalent expected records', async () => {
    await stores.first.commitWorkspace(null, initial);
    await stores.first.commitWorkspace({
      ...initial,
      exportedAt: '2027-01-01T13:00:00.000Z',
      records: { pantry: initial.records.pantry, consumption: initial.records.consumption },
    }, next);
    expect(await stores.first.readWorkspace()).toEqual(next);
  });

  it('leaves committed state unchanged on a failed write', async () => {
    await stores.first.commitWorkspace(null, initial);
    const uncloneable = { ...next, records: { invalid: () => 0 } } as unknown as WorkspaceSnapshot;
    await expect(stores.first.commitWorkspace(initial, uncloneable)).rejects.toThrow();
    expect(await stores.second.readWorkspace()).toEqual(initial);
  });
});
