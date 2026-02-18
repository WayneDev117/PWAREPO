/* eslint-disable no-restricted-globals */
/**
 * Service Worker para PWA Task Manager
 * Implementa estrategias de cache para funcionalidad offline
 */

const CACHE_NAME = "pwa-cache-v1";
const APP_SHELL = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/icons/pwa-192.svg",
  "/icons/pwa-512.svg"
];

/**
 * INSTALL - Precachea el App Shell
 * Se ejecuta cuando el Service Worker se instala por primera vez
 */
self.addEventListener("install", (event) => {
  console.log("[SW] Install event");
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[SW] Caching app shell");
      return cache.addAll(APP_SHELL);
    })
  );
  // Forzar activación inmediata
  self.skipWaiting();
});

/**
 * ACTIVATE - Limpia caches antiguos
 * Se ejecuta cuando el Service Worker toma control
 */
self.addEventListener("activate", (event) => {
  console.log("[SW] Activate event");
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log("[SW] Deleting old cache:", cacheName);
            return caches.delete(cacheName);
          }
          return Promise.resolve();
        })
      );
    })
  );
  // Tomar control de todas las páginas inmediatamente
  self.clients.claim();
});

/**
 * FETCH - Intercepta requests y aplica estrategias de cache
 * Actúa como proxy de red entre la app y el servidor
 */
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Solo interceptar requests del mismo origen
  if (url.origin !== self.location.origin) {
    return;
  }

  /**
   * ESTRATEGIA: Network First para navegación
   * Ideal para HTML: intenta red primero, fallback a cache si offline
   */
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((response) => {
          // Cachear la respuesta para uso offline
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(req, responseClone);
          });
          return response;
        })
        .catch(() => {
          // Si no hay red, responder desde cache
          return caches.match("/") || caches.match("/index.html");
        })
    );
    return;
  }

  /**
   * ESTRATEGIA: Cache First para assets estáticos
   * CSS, JS, imágenes: respuesta inmediata desde cache
   */
  event.respondWith(
    caches.match(req).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      // Si no está en cache, ir a red y cachear
      return fetch(req).then((response) => {
        // No cachear si no es una respuesta válida
        if (!response || response.status !== 200 || response.type === "error") {
          return response;
        }

        const responseClone = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(req, responseClone);
        });

        return response;
      });
    })
  );
});
