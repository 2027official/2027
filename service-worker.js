'use strict';
/* 2027 Goal Tracker — service-worker.js
   Static assets: cache-first with background refresh.
   Pages (navigations): network-first, falling back to cache, then offline.html.
   Bump CACHE_NAME whenever you change cached files to release a new version. */
const CACHE_NAME = 'y2027-static-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './manifest.json',
  './offline.html',
  './404.html',
  './about.html',
  './how-it-works.html',
  './goal-setting-guide.html',
  './2027-resolutions.html',
  './2027-countdown.html',
  './privacy.html',
  './terms.html',
  './assets/favicon.ico',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (!event.request.url.startsWith(self.location.origin)) return; /* never cache third-party/private calls */

  /* HTML pages: network-first so content updates reach users, offline fallback included */
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
          return response;
        })
        .catch(() => caches.match(event.request).then(hit => hit || caches.match('./offline.html')))
    );
    return;
  }

  /* CSS/JS/images/icons: cache-first, then network (and store a copy for next time) */
  event.respondWith(
    caches.match(event.request).then(hit => {
      if (hit) return hit;
      return fetch(event.request).then(response => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        return response;
      }).catch(() => hit);
    })
  );
});
