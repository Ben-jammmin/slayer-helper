"use strict";

const CACHE_NAME = "osrs-slayer-helper-v20";
const APP_SHELL = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./css/diagnostics.css",
  "./css/atlas.css",
  "./css/drawer.css",
  "./css/responsive.css",
  "./data/masters.js",
  "./data/regular.js",
  "./data/bosses.js",
  "./data/locations.js",
  "./data/image-overrides.js",
  "./data/index.js",
  "./data/image-urls.js",
  "./js/logger.js",
  "./js/config.js",
  "./js/logic.js",
  "./js/ui.js",
  "./js/shell.js",
  "./js/sync.js",
  "./js/account.js",
  "./js/profile.js",
  "./js/storage.js",
  "./js/media.js",
  "./js/detail.js",
  "./js/atlas.js",
  "./js/planner.js",
  "./js/tasks.js",
  "./js/loadout.js",
  "./js/assignment.js",
  "./js/persistence.js",
  "./js/diagnostics.js",
  "./js/app.js",
  "./js/pwa.js",
  "./manifest.json",
  "./assets/icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request)
      .then((cached) => cached || fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        }))
  );
});
