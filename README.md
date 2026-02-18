# PWA Test IONOS - React + Vite + TypeScript + Docker + Nginx

**Materia:** Desarrollo Web Profesional
**Institución:** Universidad Tecnológica de Tijuana
**Docente:** Mike Cardona (@mikecardona076)

---

## Objetivo

Comprender la arquitectura técnica de las Aplicaciones Web Progresivas (PWA) y desplegar un proyecto funcional utilizando Docker en un servidor de IONOS, garantizando la seguridad mediante certificados SSL.

---

## Parte 1: Investigación Teórica

### 1. Web App Manifest (manifest.webmanifest)

El **Web App Manifest** es un archivo JSON que describe cómo el navegador debe presentar la aplicación web cuando se instala como PWA. Permite transformar una aplicación web en una experiencia similar a una aplicación nativa.

#### Propiedades Clave:

**`theme_color`**
Define el color principal de la interfaz del sistema operativo cuando la app está abierta. Afecta la barra de estado, barra de navegación y otros elementos UI del navegador/OS. En Android, colorea la barra superior; en iOS y desktop, puede influir en la ventana de la aplicación.

```json
"theme_color": "#0b1220"
```

**`background_color`**
Especifica el color de fondo que se muestra en la pantalla de inicio (splash screen) mientras la aplicación carga por primera vez. Mejora la percepción de velocidad al evitar pantallas blancas durante la inicialización.

```json
"background_color": "#0b1220"
```

**`display`**Controla el modo de visualización de la aplicación:

- **`standalone`**: La aplicación se ejecuta en su propia ventana, sin elementos del navegador (barra de URL, botones de navegación). Ofrece la experiencia más cercana a una app nativa. **Recomendado para PWAs.**
- **`browser`**: La aplicación se abre como una pestaña normal del navegador, con todos los controles visibles. Útil para sitios que requieren navegación web tradicional.
- **`fullscreen`**: Ocupa toda la pantalla sin elementos de UI del sistema (ideal para juegos, multimedia).
- **`minimal-ui`**: Variante intermedia con controles mínimos del navegador.

```json
"display": "standalone"
```

**`icons[]` (Array de Íconos)**Es uno de los requisitos **más críticos** para la instalabilidad. Define los íconos que el sistema operativo utilizará en:

- Pantalla de inicio / escritorio
- Menú de aplicaciones
- Splash screen
- Barra de tareas

**Tamaños requeridos:**

- `192x192`: tamaño mínimo (Android, Chrome)
- `512x512`: tamaño recomendado (splash screens, alta resolución)

**Purpose:**

- `any`: icono estándar
- `maskable`: permite al OS aplicar máscaras (Android Adaptive Icons)

```json
"icons": [
  {
    "src": "/icons/pwa-192.png",
    "sizes": "192x192",
    "type": "image/png",
    "purpose": "any maskable"
  },
  {
    "src": "/icons/pwa-512.png",
    "sizes": "512x512",
    "type": "image/png",
    "purpose": "any maskable"
  }
]
```

Sin íconos válidos, el navegador rechazará la instalación de la PWA.

---

### 2. Service Workers

Un **Service Worker (SW)** es un script que el navegador ejecuta en segundo plano, separado de la página web, y actúa como un **proxy programable entre la aplicación, el navegador y la red**. Es el núcleo que habilita capacidades offline, notificaciones push, sincronización en segundo plano, y estrategias avanzadas de caching.

#### 2.1 Proceso de Registro

El Service Worker se registra desde el código JavaScript del cliente:

```typescript
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js")
    .then((registration) => {
      console.log("SW registrado:", registration.scope);
    })
    .catch((error) => {
      console.error("Error al registrar SW:", error);
    });
}
```

**Importante:**

- Solo funciona en **HTTPS** (o `localhost` para desarrollo)
- El archivo SW (`sw.js`) debe estar en la raíz del sitio para controlar todo el scope
- Se ejecuta en un contexto separado (no tiene acceso al DOM)

#### 2.2 Ciclo de Vida del Service Worker

El SW pasa por tres fases principales:

**Fase 1: Installation (Instalación)**

Se dispara cuando el navegador detecta un nuevo Service Worker por primera vez.

```javascript
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll([
        "/",
        "/index.html",
        "/manifest.webmanifest",
        "/icons/pwa-192.png"
      ]);
    })
  );
  self.skipWaiting(); // Forzar activación inmediata
});
```

**Propósito:**

- Precachear el **App Shell** (archivos críticos para que la app funcione offline)
- Descargar recursos esenciales antes de tomar control

**2️⃣ Activation (Activación)**

Se ejecuta después de la instalación, cuando el SW toma el control de las páginas.

```javascript
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache); // Limpiar caches antiguas
          }
        })
      );
    })
  );
  self.clients.claim(); // Tomar control inmediato
});
```

**Propósito:**

- Limpiar versiones antiguas de cache
- Actualizar el Service Worker sin esperar a que el usuario cierre todas las pestañas

**3️⃣ Fetching (Interceptación de Requests)**

El evento más importante: intercepta **todas las peticiones HTTP** que hace la aplicación.

```javascript
self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      return cachedResponse || fetch(event.request);
    })
  );
});
```

**Propósito:**

- Decidir si responder desde cache, red, o una combinación
- Implementar estrategias de caching personalizadas
- Habilitar funcionalidad offline

#### 2.3 ¿Cómo actúan como un Proxy de Red?

El Service Worker **se interpone entre la aplicación web y el servidor**, interceptando **cada request HTTP** antes de que llegue a la red.

**Flujo sin Service Worker:**

```
App → Navegador → Red → Servidor
```

**Flujo con Service Worker:**

```
App → Service Worker → [ Decisión: Cache o Red ] → Respuesta
```

**Ventajas del Proxy:**

1. **Control total sobre requests:** puede modificar, bloquear o redirigir peticiones
2. **Offline-first:** responder desde cache sin necesidad de conexión
3. **Optimización de ancho de banda:** reducir requests al servidor
4. **Experiencia resiliente:** funcionar incluso con conexión inestable

**Ejemplo práctico:**

```javascript
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  
  // Navegación: Network First (datos frescos)
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .catch(() => caches.match("/index.html")) // Fallback offline
    );
  }
  
  // Assets: Cache First (velocidad)
  else {
    event.respondWith(
      caches.match(event.request)
        .then((cached) => cached || fetch(event.request))
    );
  }
});
```

---

### 3. Estrategias de Almacenamiento (Caching)

Las estrategias de caching definen **cómo y cuándo** el Service Worker debe responder con datos desde cache vs. red. La elección correcta impacta directamente en rendimiento, frescura de datos y experiencia offline.

#### Comparativa Técnica

| Estrategia                       | Prioridad                                      | Ventajas                                                                | Desventajas                                                                         | Casos de Uso Ideales                                           |
| -------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| **Cache First**            | Cache → Red (fallback)                        | Velocidad máxima`<br>`Funciona offline`<br>`Reduce ancho de banda  | Datos potencialmente obsoletos`<br>`Requiere actualización manual                | Assets estáticos (CSS, JS, fonts, imágenes con hash)         |
| **Network First**          | Red → Cache (fallback)                        | Datos siempre frescos`<br>`Soporte offline como respaldo              | Requiere conexión para datos frescos`<br>`Más lento si hay latencia             | APIs dinámicas, contenido actualizado frecuentemente          |
| **Stale-While-Revalidate** | Cache inmediato + Actualización en background | Rapidez de Cache First`<br>`Frescura de Network First`<br>`Mejor UX | Usuario puede ver datos temporalmente obsoletos`<br>`Más complejo de implementar | Feeds sociales, dashboards, contenido que cambia moderadamente |

#### Estrategia 1: Cache First (Cache, falling back to Network)

```javascript
self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse; // Respuesta instantánea desde cache
      }
      return fetch(event.request).then((networkResponse) => {
        // Cachear para próximas visitas
        return caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, networkResponse.clone());
          return networkResponse;
        });
      });
    })
  );
});
```

**Flujo:**

1. Buscar en cache
2. Si existe → responder inmediatamente
3. Si no existe → ir a red y cachear el resultado

**Ideal para:** Archivos que no cambian (bundle JS con hash, imágenes optimizadas, fonts).

#### Estrategia 2: Network First (Network, falling back to Cache)

```javascript
self.addEventListener("fetch", (event) => {
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // Actualizar cache con respuesta fresca
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, networkResponse.clone());
        });
        return networkResponse;
      })
      .catch(() => {
        // Fallback a cache si no hay red
        return caches.match(event.request);
      })
  );
});
```

**Flujo:**

1. Intentar obtener de red primero
2. Si hay respuesta → cachear y retornar
3. Si falla (offline) → responder desde cache

**Ideal para:** HTML de navegación, APIs que cambian frecuentemente.

#### Estrategia 3: Stale-While-Revalidate (Best of Both Worlds)

```javascript
self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request).then((networkResponse) => {
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, networkResponse.clone());
        });
        return networkResponse;
      });
    
      // Responder cache inmediatamente, actualizar en segundo plano
      return cachedResponse || fetchPromise;
    })
  );
});
```

**Flujo:**

1. Responder con cache instantáneamente (si existe)
2. **En paralelo:** hacer request a red
3. Actualizar cache con respuesta fresca para la próxima visita

**Ideal para:** Contenido que debe ser rápido pero también razonablemente actualizado (feeds, dashboards, listas de productos).

---

### 4. Seguridad y TLS (HTTPS)

#### 4.1 ¿Por qué HTTPS es un Requisito Habilitador para Service Workers?

Los Service Workers tienen capacidades extremadamente poderosas:

- **Interceptan todo el tráfico HTTP** de la aplicación
- **Pueden modificar respuestas** antes de llegar al navegador
- **Persisten datos en cache** que pueden ejecutarse posteriormente

**Sin HTTPS, un atacante podría:**

1. **Man-in-the-Middle (MITM):** Inyectar un Service Worker malicioso en una conexión HTTP no cifrada
2. **Persistencia del ataque:** El SW malicioso se instala y **permanece activo** incluso después de cerrar el navegador
3. **Robo de datos:** Interceptar credenciales, tokens, datos personales
4. **Suplantación:** Modificar respuestas del servidor para mostrar contenido fraudulento

**Por esta razón:**Los navegadores **bloquean Service Workers en contextos HTTP**, permitiéndolos solo en:

- `https://` (producción con certificado válido)
- `localhost` / `127.0.0.1` (desarrollo local)

**Especificación W3C:**

> "Service workers are only available on secure origins (HTTPS) to prevent man-in-the-middle attacks."

#### 4.2 Impacto de los Certificados en el "Install Prompt" del Navegador

El **botón de instalación** de una PWA (que aparece en la barra de direcciones o como banner) tiene requisitos estrictos:

**Criterios para que aparezca el Install Prompt:**

- Manifest válido (`manifest.webmanifest`)
- Service Worker registrado y activo
- HTTPS con certificado válido (requisito crítico)
- Íconos en tamaños requeridos (`192x192`, `512x512`)
- `start_url` accesible
- `display: standalone` o `fullscreen`

**Si el certificado SSL es inválido o falta:**

- El navegador bloquea el Service Worker
- No aparece el icono de "Instalar App"
- Lighthouse PWA audit falla con errores de seguridad
- El sitio muestra "No seguro" en la barra de direcciones
- Las notificaciones push y otras APIs avanzadas quedan deshabilitadas

**Tipos de certificados aceptados:**

- Let's Encrypt (gratis, automatizado con Certbot)
- Certificados comerciales (DigiCert, Sectigo, etc.)
- Certificados proporcionados por proveedores cloud (AWS, IONOS, Cloudflare)
- Los certificados autofirmados son rechazados en producción

**Verificación con Lighthouse:**

En Chrome DevTools → Lighthouse → Progressive Web App, el audit valida:

- "Uses HTTPS"
- "Registers a service worker that controls page and start_url"
- "Web app manifest meets the installability requirements"

**Sin HTTPS válido, todos estos checks fallan.**

---

## Parte 2: Implementación Técnica

### Stack Tecnológico

- **Frontend:** React 18 + TypeScript
- **Build Tool:** Vite 5
- **PWA Features:** Service Workers, Web App Manifest
- **Persistencia:** LocalStorage (Task Manager)
- **Contenedorización:** Docker Multi-stage Build
- **Web Server:** Nginx (Alpine)
- **Despliegue:** IONOS VPS + SSL (Let's Encrypt)

### Funcionalidad Implementada

**Task Manager con PWA:**

- Crear, editar, eliminar tareas
- Marcar como completadas
- Persistencia en LocalStorage (datos sobreviven al reinicio)
- Funciona completamente offline gracias al Service Worker
- Instalable como aplicación nativa
- Responsive design

### Arquitectura de Archivos

```
pwa-ionos-proyecto/
│
├── public/
│   ├── manifest.webmanifest    # Configuración de PWA
│   ├── sw.js                   # Service Worker (cache strategies)
│   └── icons/                  # Íconos 192x192 y 512x512
│
├── src/
│   ├── App.tsx                 # Componente principal (Task Manager)
│   ├── main.tsx                # Entry point + registro de SW
│   ├── registerSW.ts           # Lógica de registro del Service Worker
│   ├── storage.ts              # Funciones de LocalStorage
│   ├── types.ts                # Definiciones TypeScript
│   └── vite-env.d.ts
│
├── Dockerfile                  # Multi-stage build (Node + Nginx)
├── nginx.conf                  # Configuración de Nginx (SPA routing + cache)
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## Docker Multi-stage Build

### Arquitectura

El `Dockerfile` implementa un build de dos etapas para optimizar tamaño y seguridad:

**Etapa 1: Build (Node Alpine)**

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
```

**Propósito:**

- Compilar TypeScript a JavaScript
- Ejecutar Vite build (genera `/dist` optimizado)
- Minificar assets, tree-shaking, code splitting

**Etapa 2: Production (Nginx Alpine)**

```dockerfile
FROM nginx:stable-alpine AS production
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

**Propósito:**

- Servir archivos estáticos con Nginx (ultraliviano)
- **No incluye Node.js** en la imagen final (reducción masiva de tamaño)
- Configuración de cache headers optimizada

**Ventajas del Multi-stage:**

- Imagen final ~25 MB (vs. ~1 GB con Node.js incluido)
- Superficie de ataque reducida (solo Nginx, sin herramientas de build)
- Despliegues más rápidos (menor uso de ancho de banda)

### Comandos Docker

**Build:**

```bash
docker build -t pwa-ionos:latest .
```

**Run (local):**

```bash
docker run -p 8080:80 pwa-ionos:latest
```

**Verificar:** `http://localhost:8080`

---

## Configuración de Nginx

### Características Clave

1. **SPA Routing:** Todas las rutas apuntan a `index.html` (React Router)

   ```nginx
   location / {
       try_files $uri $uri/ /index.html;
   }
   ```
2. **Service Worker sin cache agresivo:**

   ```nginx
   location = /sw.js {
       add_header Cache-Control "no-cache, no-store, must-revalidate";
   }
   ```

   **Razón:** El navegador debe poder detectar actualizaciones del SW.
3. **Assets con cache inmutable:**

   ```nginx
   location ~* \.(?:css|js|png|jpg|svg|woff2)$ {
       add_header Cache-Control "public, max-age=31536000, immutable";
   }
   ```
4. **Headers de seguridad:**

   ```nginx
   add_header X-Content-Type-Options "nosniff";
   add_header X-Frame-Options "DENY";
   ```

---

## Despliegue en IONOS

### Requisitos Previos

1. VPS en IONOS con Ubuntu 20.04/22.04
2. Dominio apuntando al IP del VPS (registro A)
3. Puertos abiertos: 22 (SSH), 80 (HTTP), 443 (HTTPS)

### Pasos de Despliegue

**1. Conectar al VPS:**

```bash
ssh usuario@tu-ip-de-ionos
```

**2. Instalar Docker y Nginx:**

```bash
sudo apt update
sudo apt install -y docker.io nginx certbot python3-certbot-nginx
sudo systemctl enable --now docker nginx
```

**3. Clonar el repositorio:**

```bash
cd /opt
sudo git clone https://github.com/USUARIO/pwa-ionos-tu-nombre.git
cd pwa-ionos-tu-nombre
```

**4. Build y ejecutar contenedor:**

```bash
sudo docker build -t pwa-ionos:latest .
sudo docker run -d \
  --name pwa-ionos \
  -p 127.0.0.1:8080:80 \
  --restart unless-stopped \
  pwa-ionos:latest
```

**5. Configurar Nginx del servidor (reverse proxy):**

```bash
sudo nano /etc/nginx/sites-available/pwa-ionos
```

```nginx
server {
    listen 80;
    server_name tudominio.com www.tudominio.com;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

**6. Activar configuración:**

```bash
sudo ln -s /etc/nginx/sites-available/pwa-ionos /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

**7. Obtener certificado SSL (Let's Encrypt):**

```bash
sudo certbot --nginx -d tudominio.com -d www.tudominio.com
```

Certbot configurará automáticamente:

- Certificado SSL válido
- Redirección HTTP → HTTPS
- Auto-renovación cada 90 días

**8. Verificar:**

- Abrir `https://tudominio.com`
- Debe mostrar candado verde
- DevTools → Application → Service Workers (debe estar registrado)
- Debe aparecer botón "Instalar App"

---

## Validación con Lighthouse

**Chrome DevTools → Lighthouse → Progressive Web App**

Debe pasar todos los checks:

- Installable
- PWA Optimized
- Works offline
- Uses HTTPS
- Configured for a custom splash screen
- Sets a theme color

**Score esperado:** 100/100 en PWA

---

## Scripts Disponibles

```bash
# Desarrollo local
npm run dev

# Build de producción
npm run build

# Preview del build
npm run preview

# Docker
docker build -t pwa-ionos:latest .
docker run -p 8080:80 pwa-ionos:latest
```

---

## Enlaces

- **Repositorio GitHub:** [https://github.com/USUARIO/pwa-ionos-tu-nombre](https://github.com/USUARIO/pwa-ionos-tu-nombre)
- **Aplicación desplegada:** [https://tudominio.com](https://tudominio.com)

---

## Referencias Técnicas

- [MDN - Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [Web.dev - Progressive Web Apps](https://web.dev/progressive-web-apps/)
- [W3C - Web App Manifest Specification](https://www.w3.org/TR/appmanifest/)
- [Google - Workbox (SW Libraries)](https://developers.google.com/web/tools/workbox)
- [Let&#39;s Encrypt Documentation](https://letsencrypt.org/docs/)

---

## Autor

**Ponce Duarte Jose de Jesus 10C**
Universidad Tecnológica de Tijuana
Desarrollo Web Profesional
Febrero 2026

---

## Notas Finales

> "La implementación correcta de una PWA requiere una sinergia perfecta entre el desarrollo frontend y la configuración de infraestructura."

Esta aplicación demuestra:

- Arquitectura PWA completa con Service Workers
- Estrategias de caching optimizadas
- Persistencia de datos local
- Contenedorización profesional con Docker
- Despliegue seguro con HTTPS/TLS
- Cumplimiento de estándares web modernos
