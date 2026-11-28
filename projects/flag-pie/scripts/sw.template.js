// The build fills in the version and file list. All projects share one origin,
// so cache names start with "flagpie-" and only those are ever deleted.
const CACHE = "flagpie-__VERSION__";
const FILES = __FILES__;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key.startsWith("flagpie-") && key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  const cached = (key) => caches.open(CACHE).then((cache) => cache.match(key, { ignoreSearch: true, ignoreVary: true }));
  if (request.mode === "navigate") {
    // Fresh page when online, so a new release shows up; cached page otherwise.
    event.respondWith(fetch(request).catch(() => cached("./")));
  } else {
    event.respondWith(cached(request).then((hit) => hit ?? fetch(request)));
  }
});
