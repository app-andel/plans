/* =========================================================================
   Service Worker — базовое офлайн-кеширование для PWA.
   Кеширует основной "каркас" приложения (App Shell), чтобы оно открывалось
   без интернета и могло быть установлено на домашний экран.
   ========================================================================= */

const CACHE_NAME = "church-app-cache-v297";

const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./style-andel.css",
  "./style.js",
  "./andel-sky.svg",
  "./app.js",
  "./icons.js",
  "./perms.js",
  "./homecards.js",
  "./profile.js",
  "./team.js",
  "./e2e.js",
  "./meet.js",
  "./chatattach.js",
  "./chatphoto.js",
  "./msgui.js",
  "./back.js",
  "./private.js",
  "./groups.js",
  "./teamhub.js",
  "./support.js",
  "./community.js",
  "./qr.js",
  "./admin.js",
  "./photos.js",
  "./repeat.js",
  "./prayers.js",
  "./calendar.js",
  "./sheet.js",
  "./push.js",
  "./gcal.js",
  "./badge.js",
  "./notify.js",
  "./chats.js",
  "./eventchat.js",
  "./annchat.js",
  "./avatar.js",
  "./materials.js",
  "./gdrive.js",
  "./emailcode.js",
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
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL.map((u) => new Request(u, { cache: "reload" })))).catch(() => {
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

// Запросы: сначала берём свежую версию из сети (так обновления видны сразу при открытии),
// а если сети нет или она слишком медленная (>4 с) — отдаём сохранённую копию.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  // запросы к Firebase/Google не кешируем и не перехватываем
  if (new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request, { ignoreSearch: true });
      try {
        const response = await Promise.race([
          fetch(event.request),
          new Promise((_, reject) => setTimeout(reject, 4000)),
        ]);
        if (response && response.ok) cache.put(event.request, response.clone()).catch(() => {});
        return response;
      } catch (e) {
        return cached || cache.match("./index.html");
      }
    })
  );
});

// push-уведомления: скрипт присылает только поле data
self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data.json().data || {}; } catch (e) { /* пустое сообщение */ }
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    // приложение открыто на экране — всплывающее не показываем (всё видно в чате и в колокольчике).
    // На устройствах Apple показываем всегда: за «тихие» push Safari отключает подписку
    const apple = /iPhone|iPad|iPod|Macintosh/.test(self.navigator.userAgent);
    if (!apple && list.some((c) => c.visibilityState === "visible")) return;
    return self.registration.showNotification(d.title || "Церковь", {
      body: d.body || "", icon: "./icon-192.png", tag: d.tag || undefined, renotify: !!d.tag, vibrate: [200, 100, 200],
    });
  }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: "window" }).then((list) =>
    list.length ? list[0].focus() : self.clients.openWindow("./index.html")));
});
