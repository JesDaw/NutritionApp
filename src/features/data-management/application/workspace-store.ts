import type { WorkspaceEnvelope } from '../../../core/workspace-envelope';
import { classifySnapshot, type SnapshotIdentity } from '../../../core/workspace-revisions';

export interface WorkspaceSnapshot extends SnapshotIdentity, Pick<WorkspaceEnvelope, 'format' | 'exportedAt'> {
  schemaVersion: number;
}

export interface WorkspaceStore {
  // The application supplies validated, normalized snapshots. Adapters compare
  // the last observed state and persist the replacement as one operation.
  readWorkspace(): Promise<WorkspaceSnapshot | null>;
  commitWorkspace(
    expected: WorkspaceSnapshot | null,
    next: WorkspaceSnapshot,
  ): Promise<void>;
}

export class WorkspaceConflictError extends Error {
  constructor() {
    super('The saved workspace has changed. Reload and review it before writing.');
    this.name = 'WorkspaceConflictError';
  }
}

export function requireExpectedWorkspace(
  current: WorkspaceSnapshot | null,
  expected: WorkspaceSnapshot | null,
): void {
  if (current === null && expected === null) return;
  if (current === null || expected === null ||
      current.schemaVersion !== expected.schemaVersion ||
      classifySnapshot(current, expected) !== 'identical') {
    throw new WorkspaceConflictError();
  }
}
