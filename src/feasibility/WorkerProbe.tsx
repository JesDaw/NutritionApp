import { useEffect, useRef, useState } from 'react';

export function WorkerProbe() {
  const cleanup = useRef<(() => void) | undefined>(undefined);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('Ready to test.');

  useEffect(() => () => cleanup.current?.(), []);

  function run(iterations: number) {
    if (cleanup.current) return;
    const worker = new Worker(new URL('./probe.worker.ts', import.meta.url), { type: 'module' });
    setRunning(true);
    setStatus('Loading Wasm…');
    let timeout: ReturnType<typeof setTimeout>;
    function finish(message: string) {
      cleanup.current?.();
      setRunning(false);
      setStatus(message);
    }
    cleanup.current = () => {
      clearTimeout(timeout);
      worker.terminate();
      cleanup.current = undefined;
    };
    timeout = setTimeout(() => finish('Wasm initialization timed out.'), 5000);
    worker.onerror = () => finish('Wasm worker unavailable.');
    worker.onmessage = ({ data }: MessageEvent<
      { kind: 'ready' | 'error' } | { kind: 'result'; value: number }
    >) => {
      if (data.kind === 'ready') {
        clearTimeout(timeout);
        timeout = setTimeout(() => finish('Wasm workload timed out.'), 5000);
        setStatus('Wasm workload running…');
        worker.postMessage(iterations);
      } else if (data.kind === 'result') finish(`Wasm result: ${data.value}.`);
      else finish('Wasm worker unavailable. Build the Wasm probe before serving.');
    };
    worker.postMessage(new URL(import.meta.env.BASE_URL + 'wasm/optimizer.js', location.origin).href);
  }

  return <section aria-labelledby="worker">
    <h2 id="worker">Rust Wasm worker</h2>
    <div className="actions">
      <button type="button" disabled={running} onClick={() => run(5)}>Run check</button>
      <button type="button" disabled={running} onClick={() => run(4_000_000_000)}>Run long check</button>
      <button type="button" disabled={!running} onClick={() => {
        cleanup.current?.();
        setRunning(false);
        setStatus('Wasm workload cancelled.');
      }}>Cancel check</button>
    </div>
    <p className="status" aria-live="polite">{status}</p>
  </section>;
}
