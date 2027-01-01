export async function watchForUpdates(onState: (state: 'offline' | 'update' | 'error') => void) {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js', {
      updateViaCache: 'none',
    });

    const inspect = () => {
      if (registration.waiting && navigator.serviceWorker.controller) onState('update');
      else if (registration.active) onState('offline');
    };
    const watchInstallation = () => registration.installing?.addEventListener('statechange', inspect);
    registration.addEventListener('updatefound', watchInstallation);
    navigator.serviceWorker.addEventListener('controllerchange', inspect);
    watchInstallation();
    inspect();

    const check = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void registration.update().catch(() => undefined);
      }
    };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('online', check);
    check();
    return registration;
  } catch {
    onState('error');
  }
}

export function applyUpdate(registration: ServiceWorkerRegistration) {
  if (!registration.waiting) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  registration.waiting.postMessage({ type: 'SKIP_WAITING' });
}
