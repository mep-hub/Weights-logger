const CACHE = "gym-log-v38";
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  // Other apps share this origin on GitHub Pages: only delete this app's old caches
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k.startsWith("gym-log-") && k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // never cache account traffic: only this site's files and the fonts
  const host = new URL(e.request.url).hostname;
  if (host !== self.location.hostname && !/^fonts\.(googleapis|gstatic)\.com$/.test(host)) return;
  if (e.request.mode === "navigate" || e.request.destination === "document") {
    e.respondWith(
      fetch(e.request).then(res => {
        // only the app page itself may replace the offline copy, never an error page
        const path = new URL(e.request.url).pathname, root = new URL("./", self.location).pathname;
        if (res.ok && (path === root || path === root + "index.html")) {
          const c = res.clone(); caches.open(CACHE).then(x=>x.put("./index.html", c));
        }
        return res;
      })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => hit ||
      fetch(e.request).then(res => {
        if (res.ok || res.type === "opaque") { const c = res.clone(); caches.open(CACHE).then(x=>x.put(e.request, c)); }
        return res;
      })
    )
  );
});
