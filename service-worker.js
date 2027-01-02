const CACHE_NAME = "life-planner-v25";

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./styles/shared.css",
  ...[
    "daily",
    "habits",
    "weekly",
    "monthly",
    "annual",
    "insights",
    "profile",
  ].map((view) => `./styles/legacy-views/${view}.css`),
  "./script.js",
  ...[
    "daily",
    "habits",
    "weekly",
    "monthly",
    "annual",
    "insights",
    "profile",
  ].map((view) => `./legacy/views/${view}.js`),
  "./legacy/charts.js",
  "./app-bootstrap.js",
  ...[
    "data-and-shared",
    "routines",
    "base-views",
    "forms-and-actions",
    "data-upgrades-and-analytics",
    "dashboard-and-router",
  ].map((module) => `./modules/${module}.js`),
  "./manifest.json",
  "./appIcon-dark.png",
  "./appIcon-light.png",
  "./view-loader.js",
  ...[
    "overview",
    "habits",
    "schedule",
    "calendar",
    "goals",
    "fitness",
    "learning",
    "analytics",
    "journal",
    "finance",
    "insights",
    "profile",
  ].flatMap((view) => [
    `./views/${view}/${view}.html`,
    `./views/${view}/${view}.js`,
    `./views/${view}/${view}.css`,
  ]),
];

// ── Install: cache core assets ─────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        CORE_ASSETS.map((asset) =>
          cache.add(asset).catch(() => {
            console.warn("Failed to cache:", asset);
          }),
        ),
      ),
    ),
  );

  self.skipWaiting();
});

// ── Activate: remove old caches ────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith("life-planner-") && key !== CACHE_NAME,
            )
            .map((key) => caches.delete(key)),
        ),
      ),
  );

  self.clients.claim();
});

// ── Fetch strategy ─────────────────────────────────────
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Only handle same-origin requests
  if (url.origin !== location.origin) return;

  // ── Navigation → Network First (keeps app fresh)
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();

          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put("./index.html", clone));

          return response;
        })
        .catch(() => caches.match("./index.html")),
    );

    return;
  }

  // ── Assets → Cache First
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request).then((response) => {
        if (!response || response.status !== 200) return response;

        const clone = response.clone();

        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));

        return response;
      });
    }),
  );
});
