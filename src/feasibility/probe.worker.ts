interface Bindings {
  default: () => Promise<unknown>;
  sum_squares: (iterations: number) => number;
}

// The page supplies the deployment-base URL. wasm-pack owns both files in public/wasm.
self.addEventListener('message', ({ data: bindingsUrl }: MessageEvent<string>) => {
  const bindings: Promise<Bindings> = import(/* @vite-ignore */ bindingsUrl);
  void bindings.then(async (module) => {
    await module.default();
    self.addEventListener('message', ({ data }: MessageEvent<number>) => {
      self.postMessage({ kind: 'result', value: module.sum_squares(data) });
    });
    self.postMessage({ kind: 'ready' });
  }).catch(() => self.postMessage({ kind: 'error' }));
}, { once: true });
