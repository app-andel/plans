/* =========================================================================
   badge.js — число на значке приложения на экране телефона (Badging API).
   Считает то же, что и красные кружки внутри приложения: молитвенные нужды,
   на которые вы ещё не откликнулись, и (для администратора) новые заявки.
   Это НЕ push-уведомления: число обновляется, когда приложение открыто или
   было открыто в последний раз. Пока приложение закрыто, оно само не меняется.
   ========================================================================= */
const Badge = (function () {
  const L = {
    ru: { title: "Значок на иконке", hint: "Показывать на иконке приложения число новых молитвенных нужд и заявок. Число обновляется, когда вы открываете приложение.", allow: "Включить", denied: "Значок не разрешён в настройках телефона." },
    ua: { title: "Значок на іконці", hint: "Показувати на іконці застосунку кількість нових молитовних потреб і заявок. Число оновлюється, коли ви відкриваєте застосунок.", allow: "Увімкнути", denied: "Значок не дозволено в налаштуваннях телефона." },
  };
  const tx = (k) => L[lang()][k];
  const supported = () => "setAppBadge" in navigator;

  function count() {
    try {
      if (!(typeof Cloud !== "undefined" && Cloud.enabled && Cloud.S.member)) return 0;
      return (Prayers.count ? Prayers.count() : 0) + (Access.count ? Access.count() : 0);
    } catch (e) { return 0; }
  }

  function update() {
    if (!supported()) return;
    const n = count();
    try { (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch (e) { /* не поддерживается */ }
  }

  // На iPhone значку нужно то же разрешение, что и уведомлениям (сами уведомления при этом не приходят)
  function block() {
    if (!supported() || !("Notification" in window) || !Cloud.S.member) return "";
    if (Notification.permission === "granted") return "";
    const denied = Notification.permission === "denied";
    return `<div class="pf-item">
      ${Profile.row("bell", tx("title"), denied ? "" : Profile.value(tx("allow")), denied ? "disabled" : 'data-action="badge-on"')}
      <p class="pf-note pf-indent">${tx(denied ? "denied" : "hint")}</p>
    </div>`;
  }

  document.addEventListener("click", async (ev) => {
    if (!ev.target.closest('[data-action="badge-on"]')) return;
    try { await Notification.requestPermission(); } catch (e) { /* пропускаем */ }
    update();
    render();
  });
  document.addEventListener("visibilitychange", update);

  return { block, update };
})();
