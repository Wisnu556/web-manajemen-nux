/* =========================================================================
   Service worker — mode offline Ruang Harian
   Naikkan CACHE_VERSION setiap kali file aplikasi berubah supaya pengguna
   menerima versi baru, bukan versi lama dari cache.
   ========================================================================= */

const CACHE_VERSION = "v41";
const CACHE_NAME = `kumpulan-tugas-${CACHE_VERSION}`;

/* Semua path relatif terhadap lokasi service worker agar tetap benar saat
   aplikasi di-host di root domain maupun di dalam subfolder. */
const CORE_APP_SHELL = [
  "./index.html",
  "./style.css",
  "./script.js"
];

const OPTIONAL_APP_ASSETS = [
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./fonts/dm-sans.woff2",
  "./fonts/manrope.woff2"
];

const OFFLINE_PATH = "./index.html";
const NETWORK_TIMEOUT_MS = 4000;

function appUrl(path) {
  return new URL(path, self.registration.scope).href;
}

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const targetUrl = new URL("./index.html", self.registration.scope).href;
      const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const existing = clients.find(client => client.url.startsWith(self.registration.scope));
      if (existing) {
        await existing.focus();
        await existing.navigate(targetUrl);
        return;
      }
      await self.clients.openWindow(targetUrl);
    })()
  );
});

/* --- Pemasangan --------------------------------------------------------- */
self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        for (const path of CORE_APP_SHELL) {
          const url = appUrl(path);
          const response = await fetch(new Request(url, { cache: "reload" }));
          if (!response.ok) {
            throw new Error(`Required app file returned HTTP ${response.status}: ${url}`);
          }
          await cache.put(url, response);
        }

        for (const path of OPTIONAL_APP_ASSETS) {
          const url = appUrl(path);
          try {
            const response = await fetch(new Request(url, { cache: "reload" }));
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }
            await cache.put(url, response);
          } catch (error) {
            console.warn(`Optional offline asset was not cached: ${url}`, error);
          }
        }

        await self.skipWaiting();
      } catch (error) {
        await caches.delete(CACHE_NAME);
        throw error;
      }
    })()
  );
});

/* --- Aktivasi ----------------------------------------------------------- */
self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(key => key.startsWith("kumpulan-tugas-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

/* --- Pengambilan -------------------------------------------------------- */
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
    return;
  }

  event.respondWith(networkFirst(request));
});

/* Halaman: coba jaringan dulu supaya pembaruan langsung terlihat, tapi jangan
   menggantung kelamaan saat sinyal jelek — setelah beberapa detik pakai cache. */
async function handleNavigation(request) {
  const cache = await caches.open(CACHE_NAME);

  try {
    const response = await withTimeout(
      fetch(request, { cache: "no-cache" }),
      NETWORK_TIMEOUT_MS
    );
    if (response && response.ok) {
      cache.put(request, response.clone()).catch(error => {
        console.warn(`Could not update cached page ${request.url}`, error);
      });
      return response;
    }
    const cached = await cache.match(request);
    if (cached) return cached;
    const fallback = await cache.match(appUrl(OFFLINE_PATH));
    return fallback || response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    const fallback = await cache.match(appUrl(OFFLINE_PATH));
    return fallback || Response.error();
  }
}

/* Aset aplikasi harus mencoba jaringan dulu agar kode terbaru langsung dipakai.
   Cache hanya menjadi cadangan saat offline atau jaringan gagal. */
async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await withTimeout(
      fetch(request, { cache: "no-cache" }),
      NETWORK_TIMEOUT_MS
    );
    if (response && response.ok) {
      cache.put(request, response.clone()).catch(error => {
        console.warn(`Could not update cached asset ${request.url}`, error);
      });
      return response;
    }
    const cached = await cache.match(request);
    return cached || response;
  } catch {
    const cached = await cache.match(request);
    return cached || Response.error();
  }
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("network-timeout")), ms);
    promise.then(
      value => {
        clearTimeout(timer);
        resolve(value);
      },
      error => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}
