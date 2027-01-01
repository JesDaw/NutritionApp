import { describe, expect, it } from 'vitest';
import { readWorkspaceEnvelope } from '../../src/core/workspace-envelope';

const rootId = '6456281e-2c75-499a-b059-bb184d8ad2b1';
const headId = 'ca4a4bc9-486c-47ab-994e-c82a7933571c';
const workspaceId = '80cddf8f-ce8c-4a0c-bcc6-83defb8da610';
const envelope = {
  format: 'personal-nutrition-manager',
  schemaVersion: 1,
  exportedAt: '2027-01-01T12:00:00.000Z',
  workspaceId,
  revisionId: headId,
  parentRevisionId: rootId,
  ancestry: [rootId],
  records: { foods: [], preferences: { pantryName: 'Synthetic Pantry' } },
};
const read = (source: unknown) => readWorkspaceEnvelope(JSON.stringify(source));

describe('portable workspace envelope', () => {
  it('keeps dates, identity, ancestry and collection payloads intact', () => {
    expect(read(envelope)).toEqual(envelope);
    const genesis = { ...envelope, revisionId: rootId, parentRevisionId: null, ancestry: [] };
    expect(read(genesis)).toEqual(genesis);
  });

  it('rejects malformed JSON and unrelated file formats', () => {
    expect(() => readWorkspaceEnvelope('{')).toThrow(/JSON/i);
    expect(() => read({ ...envelope, format: 'nutrition-feasibility' })).toThrow(/format/i);
    expect(() => read(null)).toThrow(/workspace/i);
  });

  it.each([0, 2, 1.1, '1', null])('rejects unsupported schema version %j', (schemaVersion) => {
    expect(() => read({ ...envelope, schemaVersion })).toThrow(/schema version/i);
  });

  it.each([
    '2027-01-01', '2027-02-29T08:00:00Z', '2027-04-31T10:00:00Z',
    '2027-01-01T24:00:00Z', 'not a date', null,
  ])('rejects invalid export timestamp %j', (exportedAt) => {
    expect(() => read({ ...envelope, exportedAt })).toThrow(/export timestamp/i);
  });

  it('accepts a real leap-day timestamp with an explicit offset without rewriting it', () => {
    expect(read({ ...envelope, exportedAt: '2028-02-29T18:30:00+05:30' }).exportedAt)
      .toBe('2028-02-29T18:30:00+05:30');
  });

  it.each([
    { workspaceId: 'workspace' }, { revisionId: null }, { parentRevisionId: 'other' },
    { parentRevisionId: null }, { ancestry: [] }, { ancestry: [headId, rootId] },
    { ancestry: [rootId, rootId.toUpperCase()] }, { ancestry: [rootId, headId] },
    { ancestry: [rootId, 'not-a-revision'] }, { ancestry: 'parent' },
  ])('rejects an invalid identity or ancestry (%j)', (changes) => {
    expect(() => read({ ...envelope, ...changes })).toThrow(/workspace ID|revision|ancestry/i);
  });

  it('accepts a full ancestry window and rejects a 257th parent', () => {
    const ids = Array.from({ length: 256 }, (_, i) =>
      '6456281e-2c75-499a-b059-' + String(i).padStart(12, '0'));
    expect(read({ ...envelope, ancestry: [rootId, ...ids.slice(0, 255)] }).ancestry).toHaveLength(256);
    expect(() => read({ ...envelope, ancestry: [rootId, ...ids] })).toThrow(/ancestry/i);
  });

  it.each([null, [[]], 'records'])('requires a collection object for records (%j)', (records) => {
    expect(() => read({ ...envelope, records })).toThrow(/records/i);
  });
});
