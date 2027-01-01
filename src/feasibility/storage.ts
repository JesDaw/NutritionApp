import Dexie, { type EntityTable } from 'dexie';
import { readSample, sampleFile } from './sample';

interface ProbeSettings {
  id: string;
  count?: number;
  folder?: FileSystemDirectoryHandle;
}

const database = new Dexie('nutrition-manager-feasibility') as Dexie & {
  settings: EntityTable<ProbeSettings, 'id'>;
};
database.version(1).stores({ settings: 'id' });

export async function loadCount() {
  return (await database.settings.get('sample'))?.count ?? 0;
}

export function saveCount(count: number) {
  return database.settings.put({ id: 'sample', count });
}

export async function loadFolder() {
  return (await database.settings.get('folder'))?.folder;
}

export function rememberFolder(folder: FileSystemDirectoryHandle) {
  return database.settings.put({ id: 'folder', folder });
}

export async function readFolderSample(folder: FileSystemDirectoryHandle) {
  const file = await folder.getFileHandle('nutrition-feasibility.json');
  return readSample(await (await file.getFile()).text());
}

export async function writeFolderSample(folder: FileSystemDirectoryHandle, count: number) {
  // The probe uses a separate file. Never replace a file with an unrecognized format.
  try {
    await readFolderSample(folder);
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'NotFoundError')) throw error;
  }
  const file = await folder.getFileHandle('nutrition-feasibility.json', { create: true });
  const stream = await file.createWritable();
  try {
    await stream.write(sampleFile(count));
    await stream.close();
  } catch (error) {
    await stream.abort().catch(() => undefined);
    throw error;
  }
}

export function closeProbeStorage() {
  database.close({ disableAutoOpen: false });
}
