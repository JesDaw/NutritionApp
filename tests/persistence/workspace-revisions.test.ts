import { describe, expect, it } from 'vitest';
import {
  advanceRevision,
  classifySnapshot,
  type SnapshotIdentity,
} from '../../src/core/workspace-revisions';

const workspaceId = '80cddf8f-ce8c-4a0c-bcc6-83defb8da610';
const root = {
  workspaceId,
  revisionId: '6456281e-2c75-499a-b059-bb184d8ad2b1',
  parentRevisionId: null,
  ancestry: [],
  records: { preferences: { pantryName: 'Sample Pantry', zone: 'UTC' }, foods: [] },
} satisfies SnapshotIdentity;
const child = {
  ...root,
  revisionId: 'ca4a4bc9-486c-47ab-994e-c82a7933571c',
  parentRevisionId: root.revisionId,
  ancestry: [root.revisionId],
} satisfies SnapshotIdentity;

describe('portable workspace revision policy', () => {
  it('treats equal canonical records as identical despite export metadata and key order', () => {
    const exported = {
      ...root,
      exportedAt: '2027-01-01T12:00:00Z',
      records: { foods: [], preferences: { zone: 'UTC', pantryName: 'Sample Pantry' } },
    };
    expect(classifySnapshot(root, exported)).toBe('identical');
  });

  it('rejects an equal head whose records have been edited', () => {
    expect(classifySnapshot(root, { ...root, records: { foods: [] } })).toBe('content-conflict');
  });

  it('establishes both ancestry directions using saved revision IDs', () => {
    expect(classifySnapshot(root, child)).toBe('descendant');
    expect(classifySnapshot(child, root)).toBe('ancestor');
  });

  it('recognizes separate workspaces and divergent revisions with a shared ancestor', () => {
    const other = { ...child, workspaceId: 'd7108d4b-7e93-4385-a74d-c89b8f281c89' };
    const fork = { ...child, revisionId: other.workspaceId };
    expect(classifySnapshot(child, other)).toBe('different-workspace');
    expect(classifySnapshot(child, fork)).toBe('divergent');
  });

  it('leaves ancestry unverifiable outside the retained revision window', () => {
    const unrelated = {
      ...root,
      revisionId: 'd7108d4b-7e93-4385-a74d-c89b8f281c89',
      parentRevisionId: 'f57614a1-1f59-4810-bee1-0a401d1c3731',
      ancestry: ['f57614a1-1f59-4810-bee1-0a401d1c3731'],
    };
    expect(classifySnapshot(root, unrelated)).toBe('unknown-ancestry');
  });

  it('advances with exactly the latest 256 parent IDs, newest first', () => {
    const ancestry = Array.from({ length: 256 }, (_, index) => 'parent-' + index);
    const current = { ...child, ancestry, parentRevisionId: 'parent-0' };
    expect(advanceRevision(current, 'new-head')).toEqual({
      workspaceId, revisionId: 'new-head', parentRevisionId: child.revisionId,
      ancestry: [child.revisionId, ...ancestry.slice(0, 255)],
    });
    expect(current.ancestry).toHaveLength(256);
  });
});
