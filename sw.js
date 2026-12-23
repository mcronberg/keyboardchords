const cacheName = "keyboard-chords-VERSION";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("keyboard-chords-") && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    !e.request.url.startsWith(self.registration.scope) ||
    e.request.method !== "GET"
  )
    return;
  if (
    e.request.mode === "navigate" &&
    e.request.url !== self.registration.scope + "licenses.txt"
  ) {
    e.respondWith(
      fetch(e.request).catch(() =>
        caches.open(cacheName).then((c) => c.match("./")),
      ),
    );
  } else
    e.respondWith(
      caches
        .open(cacheName)
        .then(
          async (c) =>
            (await c.match(e.request, { ignoreVary: true })) ||
            fetch(e.request),
        ),
    );
});
