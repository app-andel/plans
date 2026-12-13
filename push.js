/* =========================================================================
   push.js — уведомления, когда приложение свёрнуто или закрыто (Firebase Cloud Messaging).
   Устройство получает токен и кладёт его в communities/{cid}/pushTokens/{uid}.
   Сами уведомления рассылает облачная функция из папки push-backend/.
   ========================================================================= */
const Push = (function () {
  const FLAG = "church_push_on";
  const L = {
    ru: { title: "Уведомления", on: "Включены на этом устройстве", enable: "Включить уведомления", disable: "Выключить",
      hint: "Сообщим о новых молитвенных нуждах и мероприятиях, даже если приложение закрыто.",
      denied: "Уведомления запрещены в настройках браузера или телефона. Разрешите их для этого сайта и повторите.",
      unsupported: "Это устройство не поддерживает уведомления. На iPhone добавьте приложение на экран «Домой» и откройте его оттуда.",
      nokey: "Уведомления ещё не настроены (нет ключа в firebase-config.js).", fail: "Не удалось включить уведомления", enabled: "Уведомления включены", disabled: "Уведомления выключены" },
    ua: { title: "Сповіщення", on: "Увімкнені на цьому пристрої", enable: "Увімкнути сповіщення", disable: "Вимкнути",
      hint: "Повідомимо про нові молитовні потреби та заходи, навіть якщо застосунок закритий.",
      denied: "Сповіщення заборонені в налаштуваннях браузера чи телефону. Дозвольте їх для цього сайту й повторіть.",
      unsupported: "Цей пристрій не підтримує сповіщення. На iPhone додайте застосунок на екран «Додому» й відкрийте його звідти.",
      nokey: "Сповіщення ще не налаштовані (немає ключа у firebase-config.js).", fail: "Не вдалося увімкнути сповіщення", enabled: "Сповіщення увімкнено", disabled: "Сповіщення вимкнено" },
  };
  const tx = (k) => L[lang()][k];
  const cfg = () => window.FIREBASE_CONFIG || {};
  const supported = () => "Notification" in window && "serviceWorker" in navigator && "PushManager" in window && !!(window.firebase && firebase.messaging);
  const isOn = () => localStorage.getItem(FLAG) === "1" && supported() && Notification.permission === "granted";
  let listening = false;

  const docRef = (cid) => firebase.firestore().doc(`communities/${cid || Cloud.S.community.id}/pushTokens/${firebase.auth().currentUser.uid}`);

  async function getToken() {
    const reg = await navigator.serviceWorker.ready;
    const messaging = firebase.messaging();
    if (!listening) {
      listening = true;
      // приложение открыто — показываем короткое сообщение внутри приложения
      messaging.onMessage((p) => { if (p && p.notification) toast(p.notification.title + (p.notification.body ? ": " + p.notification.body : "")); });
    }
    return messaging.getToken({ vapidKey: cfg().vapidKey, serviceWorkerRegistration: reg });
  }
  async function save(token, cid) {
    await docRef(cid).set({ tokens: firebase.firestore.FieldValue.arrayUnion(token), lang: lang(), updated: Date.now() }, { merge: true });
  }

  // при каждом входе обновляем токен и язык (токены со временем меняются)
  async function sync(cid) {
    try {
      if (!cfg().vapidKey || !isOn()) return;
      await save(await getToken(), cid);
    } catch (e) { console.warn(e); }
  }

  async function enable() {
    if (!supported() || !cfg().vapidKey) return;
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { toast(tx("denied")); return; }
      await save(await getToken());
      localStorage.setItem(FLAG, "1");
      toast(tx("enabled"));
    } catch (e) { console.warn(e); toast(tx("fail")); }
    render();
  }

  async function disable() {
    try {
      const token = await getToken();
      await docRef().set({ tokens: firebase.firestore.FieldValue.arrayRemove(token) }, { merge: true });
      await firebase.messaging().deleteToken();
    } catch (e) { console.warn(e); }
    localStorage.removeItem(FLAG);
    toast(tx("disabled"));
    render();
  }

  function block() {
    if (!Cloud.S.member) return "";
    const note = !supported() ? tx("unsupported")
      : !cfg().vapidKey ? tx("nokey")
      : Notification.permission === "denied" ? tx("denied") : "";
    return `
      <h3 class="section-subtitle">${tx("title")}</h3>
      <div class="card">
        <p class="hint-text">${isOn() ? tx("on") : tx("hint")}</p>
        ${note ? `<p class="hint-text">${note}</p>` : ""}
        ${note ? "" : isOn()
          ? `<button class="btn btn-ghost btn-full" data-action="push-off">${tx("disable")}</button>`
          : `<button class="btn btn-primary btn-full" data-action="push-on">${tx("enable")}</button>`}
      </div>`;
  }

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest('[data-action^="push-"]');
    if (!el) return;
    if (el.dataset.action === "push-on") enable();
    else if (el.dataset.action === "push-off") disable();
  });

  return { block, sync };
})();
