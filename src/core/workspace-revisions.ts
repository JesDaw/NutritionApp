export const WORKSPACE_ANCESTRY_LIMIT = 256;

export interface WorkspaceRevision {
  workspaceId: string;
  revisionId: string;
  parentRevisionId: string | null;
  ancestry: readonly string[];
}

export type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };

export interface SnapshotIdentity extends WorkspaceRevision {
  records: Json;
}

export type SnapshotRelationship =
  | 'identical'
  | 'descendant'
  | 'ancestor'
  | 'different-workspace'
  | 'content-conflict'
  | 'divergent'
  | 'unknown-ancestry';

function canonicalRecords(records: Json): string {
  return JSON.stringify(records, (_key, value: Json) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return value;
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
  });
}

// Compare validated records. Array order is significant; codecs normalize unordered
// collections before calling this policy.
export function classifySnapshot(
  current: SnapshotIdentity,
  incoming: SnapshotIdentity,
): SnapshotRelationship {
  if (current.workspaceId !== incoming.workspaceId) return 'different-workspace';
  if (current.revisionId === incoming.revisionId) {
    return canonicalRecords(current.records) === canonicalRecords(incoming.records)
      ? 'identical' : 'content-conflict';
  }
  if (incoming.ancestry.includes(current.revisionId)) return 'descendant';
  if (current.ancestry.includes(incoming.revisionId)) return 'ancestor';
  const previousHeads = new Set(current.ancestry);
  return incoming.ancestry.some((id) => previousHeads.has(id)) ? 'divergent' : 'unknown-ancestry';
}

export function advanceRevision(
  current: WorkspaceRevision,
  revisionId: string,
): WorkspaceRevision {
  return {
    workspaceId: current.workspaceId,
    revisionId,
    parentRevisionId: current.revisionId,
    ancestry: [current.revisionId, ...current.ancestry.slice(0, WORKSPACE_ANCESTRY_LIMIT - 1)],
  };
}
