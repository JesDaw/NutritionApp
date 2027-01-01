import { useEffect, useState, type ChangeEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { BarcodeProbe } from './BarcodeProbe';
import { FolderProbe } from './FolderProbe';
import { WorkerProbe } from './WorkerProbe';
import { readSample, sampleFile } from './sample';
import { closeProbeStorage, loadCount, saveCount } from './storage';
import { applyUpdate, watchForUpdates } from './updates';
import './style.css';

function App() {
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(true);
  const [storage, setStorage] = useState('Opening IndexedDB…');
  const [offline, setOffline] = useState<'loading' | 'offline' | 'update' | 'error'>('loading');
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>();

  useEffect(() => {
    void loadCount().then((saved) => {
      setCount(saved);
      setStorage('IndexedDB ready.');
    }).catch(() => setStorage('IndexedDB unavailable.')).finally(() => setBusy(false));
    void watchForUpdates(setOffline).then(setRegistration);
  }, []);

  async function updateSample(value: () => Promise<number>) {
    setBusy(true);
    try {
      const next = await value();
      await saveCount(next);
      setCount(next);
      setStorage('Sample saved in IndexedDB.');
    } catch (error) {
      setStorage(error instanceof Error ? error.message : 'Could not save the sample.');
    } finally {
      setBusy(false);
    }
  }

  function download() {
    const url = URL.createObjectURL(sampleFile(count));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nutrition-feasibility.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    setStorage('Sample download started.');
  }

  async function share() {
    try {
      await navigator.share({ files: [sampleFile(count)] });
      setStorage('Share sheet completed.');
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setStorage('Sharing failed. Use the download button.');
      }
    }
  }

  function importSample(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void updateSample(async () => readSample(await file.text()).count);
  }

  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [sampleFile(count)] });

  return <main>
    <h1>Nutrition Manager</h1>
    <p>Platform feasibility · Build {import.meta.env.VITE_PROBE_BUILD ?? 'local'}</p>
    <p role="status">{{
      loading: import.meta.env.DEV ? 'Offline testing requires a production build.' : 'Preparing offline support…',
      offline: 'Ready for offline use.',
      update: 'Update available.',
      error: 'Offline support could not be installed.',
    }[offline]}</p>
    {offline === 'update' && registration &&
      <button type="button" disabled={busy} onClick={() => {
        closeProbeStorage();
        applyUpdate(registration);
      }}>Apply update</button>}
    <section aria-labelledby="storage">
      <h2 id="storage">Browser storage and transfer</h2>
      <p>Sample count: {count}</p>
      <div className="actions">
        <button type="button" disabled={busy || count === Number.MAX_SAFE_INTEGER} onClick={() => void updateSample(async () => count + 1)}>Save sample increment</button>
        <button type="button" disabled={busy} onClick={download}>Download sample JSON</button>
        {canShare && <button type="button" disabled={busy} onClick={() => void share()}>Share sample JSON</button>}
        {'persist' in navigator.storage && <button type="button" disabled={busy} onClick={() => {
          void navigator.storage.persist().then((granted) => setStorage(granted
            ? 'Persistent storage granted.'
            : 'Persistent storage was not granted.')).catch(() => setStorage('Could not request persistent storage.'));
        }}>Request persistent storage</button>}
      </div>
      <label>Import sample JSON <input type="file" accept=".json,application/json" disabled={busy} onChange={importSample} /></label>
      <p className="status" aria-live="polite">{storage}</p>
    </section>
    <FolderProbe count={count} />
    <BarcodeProbe />
    <WorkerProbe />
  </main>;
}

createRoot(document.getElementById('root')!).render(<App />);
