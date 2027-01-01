import Dexie, { type Table } from 'dexie';
import {
  requireExpectedWorkspace,
  type WorkspaceSnapshot,
  type WorkspaceStore,
} from '../../features/data-management/application/workspace-store';

interface StoredHead {
  id: 'current';
  value: Omit<WorkspaceSnapshot, 'records'>;
}

interface StoredRecords {
  id: 'current';
  value: WorkspaceSnapshot['records'];
}

export class DexieWorkspaceStore implements WorkspaceStore {
  private readonly database: Dexie;
  private readonly head: Table<StoredHead, 'current'>;
  private readonly records: Table<StoredRecords, 'current'>;

  constructor(databaseName: string) {
    this.database = new Dexie(databaseName);
    this.database.version(1).stores({ head: 'id', records: 'id' });
    this.head = this.database.table('head');
    this.records = this.database.table('records');
  }

  private async readWithinTransaction(): Promise<WorkspaceSnapshot | null> {
    const [head, records] = await Promise.all([
      this.head.get('current'),
      this.records.get('current'),
    ]);
    if (!head && !records) return null;
    if (!head || !records) throw new Error('Workspace storage is incomplete. Recovery is required.');
    return { ...head.value, records: records.value };
  }

  async readWorkspace(): Promise<WorkspaceSnapshot | null> {
    return this.database.transaction('r', this.head, this.records, () => this.readWithinTransaction());
  }

  async commitWorkspace(
    expected: WorkspaceSnapshot | null,
    next: WorkspaceSnapshot,
  ): Promise<void> {
    await this.database.transaction('rw', this.head, this.records, async () => {
      requireExpectedWorkspace(await this.readWithinTransaction(), expected);
      const { records, ...head } = next;
      await this.head.put({ id: 'current', value: head });
      await this.records.put({ id: 'current', value: records });
    });
  }

  close(): void {
    this.database.close();
  }
}
