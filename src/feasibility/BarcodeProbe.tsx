import { useEffect, useRef, useState } from 'react';
import type { IScannerControls } from '@zxing/browser';

export function BarcodeProbe() {
  const video = useRef<HTMLVideoElement>(null);
  const session = useRef<AbortController | undefined>(undefined);
  const [running, setRunning] = useState(false);
  const [barcode, setBarcode] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => () => session.current?.abort(), []);

  async function scan() {
    if (!navigator.mediaDevices?.getUserMedia || !video.current) {
      setStatus('Camera unavailable. Enter the code manually.');
      return;
    }
    const preview = video.current;
    const controller = new AbortController();
    session.current = controller;
    setRunning(true);
    setStatus('Requesting camera access…');
    let controls: IScannerControls | undefined;
    controller.signal.addEventListener('abort', () => controls?.stop(), { once: true });
    function finish(message: string) {
      if (controller.signal.aborted) return;
      controller.abort();
      setRunning(false);
      setStatus(message);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false, video: { facingMode: { ideal: 'environment' } },
      });
      const stopTracks = () => stream.getTracks().forEach((track) => track.stop());
      if (controller.signal.aborted) {
        stopTracks();
        return;
      }
      controller.signal.addEventListener('abort', stopTracks, { once: true });
      const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
        import('@zxing/browser'), import('@zxing/library'),
      ]);
      if (controller.signal.aborted) return;
      const reader = new BrowserMultiFormatReader(new Map([
        [DecodeHintType.POSSIBLE_FORMATS, [
          // UPC-A has the same bars as its zero-prefixed EAN-13 representation.
          BarcodeFormat.UPC_E, BarcodeFormat.EAN_8, BarcodeFormat.EAN_13,
        ]],
      ]));
      controls = await reader.decodeFromStream(stream, preview, (result, _error, activeControls) => {
        if (controller.signal.aborted) {
          activeControls.stop();
        } else if (result) {
          setBarcode(result.getText());
          finish('Barcode read.');
        }
      });
      if (controller.signal.aborted) controls.stop();
      else setStatus('Point the camera at a UPC or EAN barcode.');
    } catch (error) {
      finish(error instanceof DOMException && error.name === 'NotAllowedError'
        ? 'Camera access denied. Enter the code manually.'
        : 'Camera unavailable. Enter the code manually.');
    }
  }

  return <section aria-labelledby="barcode">
    <h2 id="barcode">Barcode camera</h2>
    <div className="actions">
      <button type="button" disabled={running} onClick={() => void scan()}>Start camera</button>
      {running && <button type="button" onClick={() => {
        session.current?.abort();
        setRunning(false);
        setStatus('Camera stopped.');
      }}>Stop camera</button>}
    </div>
    <video ref={video} muted playsInline hidden={!running} />
    <p className="status" aria-live="polite">{status}</p>
    <label>Barcode <input value={barcode} inputMode="numeric" onChange={(event) => setBarcode(event.target.value)} /></label>
    <p>Open Food Facts lookup is unavailable pending a verified browser identification method.</p>
  </section>;
}
