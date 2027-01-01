import { WORKSPACE_ANCESTRY_LIMIT, type WorkspaceRevision } from './workspace-revisions';

export const WORKSPACE_FORMAT = 'personal-nutrition-manager';
export const WORKSPACE_SCHEMA_VERSION = 1;

export interface WorkspaceEnvelope extends WorkspaceRevision {
  format: typeof WORKSPACE_FORMAT;
  schemaVersion: typeof WORKSPACE_SCHEMA_VERSION;
  exportedAt: string;
  records: Record<string, unknown>;
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const instant = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && value.length === 36 && uuid.test(value);
}

function isIsoInstant(value: unknown): value is string {
  if (typeof value !== 'string' || value.trim() !== value ||
      !instant.test(value) || !Number.isFinite(Date.parse(value))) return false;
  const calendarDate = value.slice(0, 10);
  const startOfDate = new Date(calendarDate + 'T00:00:00Z');
  return startOfDate.toISOString().startsWith(calendarDate + 'T');
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readAncestry(value: unknown, revisionId: string, parentRevisionId: string | null): string[] {
  if (!Array.isArray(value) || value.length > WORKSPACE_ANCESTRY_LIMIT || !value.every(isUuid)) {
    throw new Error('Workspace ancestry is invalid.');
  }
  const normalized = value.map((id) => id.toLowerCase());
  if ((normalized[0] ?? null) !== (parentRevisionId?.toLowerCase() ?? null) ||
      new Set(normalized).size !== normalized.length || normalized.includes(revisionId.toLowerCase())) {
    throw new Error('Workspace ancestry must begin with the parent and contain unique previous revisions.');
  }
  return value;
}

// This validates the portable header. Module codecs must validate all record
// collections and relationships before an imported snapshot can be committed.
export function readWorkspaceEnvelope(text: string): WorkspaceEnvelope {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('Workspace file must contain valid JSON.');
  }
  if (!isObject(value)) throw new Error('Workspace file must contain an object.');
  const { format, schemaVersion, workspaceId, revisionId, parentRevisionId, exportedAt, records } = value;
  if (format !== WORKSPACE_FORMAT) throw new Error('Unrecognized workspace format.');
  if (schemaVersion !== WORKSPACE_SCHEMA_VERSION) throw new Error('Unsupported workspace schema version.');
  if (!isUuid(workspaceId)) throw new Error('Workspace ID must be a UUID.');
  if (!isUuid(revisionId) || (parentRevisionId !== null && !isUuid(parentRevisionId))) {
    throw new Error('Workspace revision and parent revision must be UUIDs when present.');
  }
  if (!isIsoInstant(exportedAt)) throw new Error('Workspace export timestamp must be a valid ISO instant.');
  if (!isObject(records)) throw new Error('Workspace records must be a collection object.');
  const ancestry = readAncestry(value.ancestry, revisionId, parentRevisionId);
  return { format, schemaVersion, workspaceId, revisionId, parentRevisionId, ancestry, exportedAt, records };
}
