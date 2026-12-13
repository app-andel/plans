/* =========================================================================
   Service Worker — базовое офлайн-кеширование для PWA.
   Кеширует основной "каркас" приложения (App Shell), чтобы оно открывалось
   без интернета и могло быть установлено на домашний экран.
   ========================================================================= */

const CACHE_NAME = "church-app-cache-v15";

// Push-уведомления (Firebase Cloud Messaging) живут в этом же воркере:
// на один адрес можно зарегистрировать только один Service Worker.
// Если Firebase не настроен — воркер работает как раньше, без уведомлений.
try {
  self.window = self;
  importScripts("./firebase-config.js");
  if (self.FIREBASE_CONFIG && self.FIREBASE_CONFIG.messagingSenderId) {
    importScripts(
      "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js",
      "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js"
    );
    firebase.initializeApp(self.FIREBASE_CONFIG);
    firebase.messaging(); // показывает пришедшее уведомление, когда приложение закрыто или свёрнуто
  }
} catch (e) {
  /* без уведомлений приложение всё равно работает */
}
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./community.js",
  "./admin.js",
  "./photos.js",
  "./repeat.js",
  "./prayers.js",
  "./calendar.js",
  "./push.js",
  "./access.js",
  "./dept.js",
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

// Запросы: сначала пробуем сеть (для свежих данных), при ошибке — кеш
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  // запросы к Firebase/Google не кешируем и не перехватываем
  if (new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html")))
  );
});
