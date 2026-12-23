
// হিসাব খাতা — Service Worker
const CACHE = "hisabkhata-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg"
];

// ইনস্টল: প্রয়োজনীয় ফাইল ক্যাশ
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

// অ্যাক্টিভেট: পুরনো ক্যাশ পরিষ্কার
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// ফেচ: HTML = network-first (আপডেট পেতে), বাকি সব = cache-first (দ্রুত অফলাইন)
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // শুধু নিজের ডোমেইনের রিকোয়েস্ট ক্যাশ করব
  if (url.origin !== self.location.origin) return;

  const isHTML = req.mode === "navigate"
    || url.pathname.endsWith("/")
    || url.pathname.endsWith("/index.html");

  if (isHTML) {
    // Network-first
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
          return res;
        })
        .catch(() =>
          caches.match(req).then(r => r || caches.match("./index.html"))
        )
    );
    return;
  }

  // Cache-first
  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
