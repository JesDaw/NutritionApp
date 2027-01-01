import {
  requireExpectedWorkspace,
  type WorkspaceSnapshot,
  type WorkspaceStore,
} from '../../features/data-management/application/workspace-store';

export class MemoryWorkspaceStore implements WorkspaceStore {
  private snapshot: WorkspaceSnapshot | null = null;

  async readWorkspace(): Promise<WorkspaceSnapshot | null> {
    return structuredClone(this.snapshot);
  }

  async commitWorkspace(
    expected: WorkspaceSnapshot | null,
    next: WorkspaceSnapshot,
  ): Promise<void> {
    requireExpectedWorkspace(this.snapshot, expected);
    this.snapshot = structuredClone(next);
  }
}
