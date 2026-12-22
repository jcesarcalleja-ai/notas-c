export function registrarSw(hayNueva: (aplicar: () => void) => void) {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const contenedor = navigator.serviceWorker;
  let pedida = false;
  contenedor.addEventListener('controllerchange', () => {
    if (pedida) location.reload();
  });
  const ofrecer = (sw: ServiceWorker) =>
    hayNueva(() => {
      pedida = true;
      sw.postMessage('activar');
    });
  void contenedor.register(`${import.meta.env.BASE_URL}sw.js`).then((registro) => {
    // It is an update only if a version was already active. The page's controller is not a
    // reliable sign: WebKit can claim the page before reporting the first install.
    const vigilar = () => {
      const sw = registro.installing;
      if (!sw || !registro.active) return;
      sw.addEventListener('statechange', () => {
        if (sw.state === 'installed') ofrecer(sw);
      });
    };
    if (registro.waiting && registro.active) ofrecer(registro.waiting);
    vigilar();
    registro.addEventListener('updatefound', vigilar);
    // An installed app can stay alive for days: look for updates when it comes back.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) registro.update().catch(() => undefined);
    });
  });
}
