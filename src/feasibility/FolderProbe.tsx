import { useEffect, useState } from 'react';
import { loadFolder, readFolderSample, rememberFolder, writeFolderSample } from './storage';

export function FolderProbe({ count }: { count: number }) {
  const [folder, setFolder] = useState<FileSystemDirectoryHandle>();
  const [status, setStatus] = useState('No probe folder selected.');
  const [busy, setBusy] = useState(true);
  const canChoose = typeof window.showDirectoryPicker === 'function';

  useEffect(() => {
    void loadFolder().then(async (saved) => {
      if (!saved) return;
      setFolder(saved);
      const permission = await saved.queryPermission({ mode: 'readwrite' });
      setStatus(permission === 'granted' ? 'Saved folder reconnected.' : 'Saved folder needs permission.');
    }).catch(() => setStatus('Could not restore the saved folder.')).finally(() => setBusy(false));
  }, []);

  async function run(operation: () => Promise<void>) {
    setBusy(true);
    try {
      await operation();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Folder operation failed.');
    } finally {
      setBusy(false);
    }
  }

  return <section aria-labelledby="folder">
    <h2 id="folder">Desktop folder</h2>
    {canChoose ? <>
      <p>Choose a dedicated empty test folder.</p>
      <div className="actions">
        <button type="button" disabled={busy} onClick={() => void run(async () => {
          const selected = await window.showDirectoryPicker({ mode: 'readwrite', id: 'nutrition-probe' });
          await rememberFolder(selected);
          setFolder(selected);
          setStatus('Folder connected.');
        })}>Choose folder</button>
        <button type="button" disabled={busy || !folder} onClick={() => folder && void run(async () => {
          const permission = await folder.requestPermission({ mode: 'readwrite' });
          setStatus(permission === 'granted' ? 'Folder reconnected.' : 'Folder permission unavailable.');
        })}>Reconnect</button>
        <button type="button" disabled={busy || !folder} onClick={() => folder && void run(async () => {
          await writeFolderSample(folder, count);
          setStatus('Probe file saved.');
        })}>Write sample to folder</button>
        <button type="button" disabled={busy || !folder} onClick={() => folder && void run(async () => {
          const sample = await readFolderSample(folder);
          setStatus(`Folder sample count: ${sample.count}.`);
        })}>Read sample from folder</button>
      </div>
      <p className="status" aria-live="polite">{status}</p>
    </> : <p>Directory selection is unavailable here. Use JSON export and import.</p>}
  </section>;
}
