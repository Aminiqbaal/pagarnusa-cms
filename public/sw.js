// Service worker Pagar Nusa CMS (PWA).
// Tujuan: bisa dipasang & terbuka cepat. Data (Firestore/Auth) TIDAK disimpan di sini; selalu langsung ke jaringan.
const VERSION = "pn-v1";
const STATIC = `${VERSION}-static`;
const SHELL_KEY = "/__shell";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(STATIC).then((c) => c.addAll(["/offline.html", "/logo.png", "/icons/icon-192.png"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return; // Firebase & CDN: biarkan lewat
  if (url.pathname.startsWith("/api/")) return;

  // Halaman: jaringan dulu; bila offline pakai cangkang aplikasi terakhir.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(STATIC).then((c) => c.put(SHELL_KEY, copy)); }
        return res;
      }).catch(async () => (await caches.match(SHELL_KEY)) || (await caches.match("/offline.html")))
    );
    return;
  }

  // /assets/* bernama hash (tidak pernah berubah isinya): cache dulu.
  if (url.pathname.startsWith("/assets/")) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(STATIC).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }

  // Ikon & gambar: tampilkan yang tersimpan, perbarui di belakang layar.
  if (/\.(png|jpg|jpeg|svg|webp|ico|woff2?|ttf)$/i.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(STATIC).then((c) => c.put(req, copy)); } return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
