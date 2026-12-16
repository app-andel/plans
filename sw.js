/* =========================================================================
   Service Worker — базовое офлайн-кеширование для PWA.
   Кеширует основной "каркас" приложения (App Shell), чтобы оно открывалось
   без интернета и могло быть установлено на домашний экран.
   ========================================================================= */

const CACHE_NAME = "church-app-cache-v85";

const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./homecards.js",
  "./profile.js",
  "./team.js",
  "./teamhub.js",
  "./support.js",
  "./community.js",
  "./admin.js",
  "./photos.js",
  "./repeat.js",
  "./prayers.js",
  "./calendar.js",
  "./sheet.js",
  "./gcal.js",
  "./badge.js",
  "./access.js",
  "./dept.js",
  "./duty.js",
  "./rosters.js",
  "./plan.js",
  "./eventplan.js",
  "./dragsort.js",
  "./firebase-config.js",
  "./manifest.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
];

// Установка: кладём каркас приложения в кеш
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {
      /* если какой-то файл не найден — не мешаем установке SW */
    })
  );
  self.skipWaiting();
});

// Активация: чистим старые версии кеша
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Запросы: сначала отдаём из кэша (мгновенный старт), а свежую версию тихо докачиваем в фоне.
// Новая версия файлов подхватится при следующем открытии приложения.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  // запросы к Firebase/Google не кешируем и не перехватываем
  if (new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request, { ignoreSearch: true }).then((cached) => {
        const fresh = fetch(event.request)
          .then((response) => {
            if (response && response.ok) cache.put(event.request, response.clone()).catch(() => {});
            return response;
          })
          .catch(() => cached || cache.match("./index.html"));
        return cached || fresh;
      })
    )
  );
});
