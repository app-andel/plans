/* =========================================================================
   push.js — push-уведомления на телефон (Firebase Cloud Messaging).
   Приложение только получает «адрес» телефона и отдаёт его Google-скрипту;
   отправляет уведомления скрипт (Code.gs), показывает — sw.js.
   ========================================================================= */
const Push = (function () {
  const VAPID = "BLMF4Iqy1Iovw_EIEesMXv-B_HyriJovoN5uPnR-Pc0775p5pnVH2nLicC7e_gR09-qjENy4PZpgTJ62fzv0C4M";
  const KEY = "church_app_push_v1";
  const L = {
    ru: { row: "Push-уведомления", on: "Включены", off: "Выключены", done: "Уведомления включены", stopped: "Уведомления выключены", denied: "Уведомления запрещены в настройках телефона", no: "Этот браузер не поддерживает уведомления. На iPhone сначала добавьте приложение на экран «Домой».", fail: "Не получилось: " },
    ua: { row: "Push-сповіщення", on: "Увімкнені", off: "Вимкнені", done: "Сповіщення увімкнено", stopped: "Сповіщення вимкнено", denied: "Сповіщення заборонені в налаштуваннях телефону", no: "Цей браузер не підтримує сповіщення. На iPhone спочатку додайте застосунок на екран «Додому».", fail: "Не вдалося: " },
  };
  const tx = (k) => L[lang()][k];
  const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const enabled = () => supported() && Notification.permission === "granted" && !!localStorage.getItem(KEY);

  function sdk() {
    if (firebase.messaging) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js";
      s.onload = res;
      s.onerror = () => { s.remove(); rej(new Error("network")); };
      document.head.appendChild(s);
    });
  }
  async function register() {
    await sdk();
    const fcmToken = await firebase.messaging().getToken({ vapidKey: VAPID, serviceWorkerRegistration: await navigator.serviceWorker.ready });
    await Sheet.call("pushSave", { fcmToken });
    localStorage.setItem(KEY, fcmToken);
  }
  async function toggle() {
    try {
      if (enabled()) {
        await Sheet.call("pushDrop", { fcmToken: localStorage.getItem(KEY) });
        localStorage.removeItem(KEY);
        toast(tx("stopped"));
      } else {
        if (!supported()) { toast(tx("no")); return; }
        if ((await Notification.requestPermission()) !== "granted") { toast(tx("denied")); return; }
        await register();
        await Sheet.call("pushTest");
        toast(tx("done"));
      }
    } catch (e) { console.warn(e); toast(tx("fail") + e.message); }
    render();
  }
  // после отправки сообщения в чат; ошибка не мешает переписке
  function chat(kind, chatId, messageId) {
    if (Sheet.on()) Sheet.call("pushChat", { kind, chat: chatId, messageId }).catch((e) => console.warn("push:", e));
  }
  const block = () => (Sheet.on() ? Profile.row("bell", tx("row"), tx(enabled() ? "on" : "off"), 'data-action="push-toggle"') : "");

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest('[data-action="push-toggle"]');
    if (el) toggle();
  });
  // адрес телефона может меняться: при запуске тихо обновляем
  window.addEventListener("load", () => {
    if (!window.firebase || !firebase.apps.length) return;
    const stop = firebase.auth().onAuthStateChanged((user) => {
      if (!user) return;
      stop();
      if (enabled()) register().catch((e) => console.warn("push:", e));
    });
  });

  return { block, chat };
})();
