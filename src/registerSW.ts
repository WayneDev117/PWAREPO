/**
 * Registra el Service Worker para habilitar funcionalidad offline
 * El SW solo funciona en HTTPS o localhost
 */
export function registerServiceWorker(): void {
  // Verificar si el navegador soporta Service Workers
  if (!("serviceWorker" in navigator)) {
    console.warn("Service Workers no soportados en este navegador");
    return;
  }

  // Registrar después de que la página cargue completamente
  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      console.log("✅ Service Worker registrado:", registration.scope);

      // Detectar actualizaciones del SW
      registration.addEventListener("updatefound", () => {
        const newWorker = registration.installing;
        if (newWorker) {
          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              console.log("🔄 Nueva versión del Service Worker disponible");
            }
          });
        }
      });
    } catch (error) {
      console.error("❌ Error al registrar Service Worker:", error);
    }
  });
}
