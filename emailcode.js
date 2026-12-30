/* =========================================================================
   emailcode.js — вход по email и коду из письма, без пароля.
   Включается, когда в firebase-config.js задан loginScriptUrl
   (google-sync/LoginCode.gs). Пока пусто — работает прежний вход.
   ========================================================================= */
const EmailCode = (function () {
  const L = {
    ru: { title: "Вход", hint: "Напишите email — мы пришлём код.", email: "Email", get: "Получить код", sentTo: "Код отправлен на {e}. Проверьте и папку «Спам».", code: "Код из письма", enter: "Войти", again: "Прислать ещё раз", other: "Другой email", sent: "Код отправлен",
      e_email: "Проверьте email", e_wait: "Новый код можно запросить через минуту", e_limit: "Слишком много писем. Попробуйте позже.", e_expired: "Код устарел. Запросите новый.", e_code: "Неверный код", e_disabled: "Этот аккаунт отключён", e_server: "Не удалось. Попробуйте ещё раз." },
    ua: { title: "Вхід", hint: "Напишіть email — ми надішлемо код.", email: "Email", get: "Отримати код", sentTo: "Код надіслано на {e}. Перевірте й теку «Спам».", code: "Код із листа", enter: "Увійти", again: "Надіслати ще раз", other: "Інший email", sent: "Код надіслано",
      e_email: "Перевірте email", e_wait: "Новий код можна запросити за хвилину", e_limit: "Забагато листів. Спробуйте пізніше.", e_expired: "Код застарів. Запросіть новий.", e_code: "Невірний код", e_disabled: "Цей акаунт вимкнено", e_server: "Не вдалося. Спробуйте ще раз." },
  };
  const tx = (k) => L[lang()][k];
  const esc = (s) => escapeHtml(String(s == null ? "" : s)).replace(/"/g, "&quot;");
  const url = () => (window.FIREBASE_CONFIG || {}).loginScriptUrl || "";
  const on = () => !!url();
  const KEY = "church_login_code"; // на случай, если телефон перезагрузит приложение, пока человек читает письмо
  let email = "";

  const pending = () => {
    try { const p = JSON.parse(localStorage.getItem(KEY)); return p && Date.now() - p.ts < 600000 ? p.email : ""; }
    catch (e) { return ""; }
  };

  function open(prefill) {
    if (pending() && (!prefill || prefill === pending())) { email = pending(); codeStep(); return; }
    openModal(`
      <h2 class="modal-title">${tx("title")}</h2>
      <p class="hint-text">${tx("hint")}</p>
      <div class="form-stack">
        <input class="input" id="ec-mail" type="email" maxlength="120" autocomplete="email" placeholder="${tx("email")}" value="${esc(prefill || "")}">
        <button class="btn btn-primary btn-full" data-code="send">${tx("get")}</button>
      </div>`);
  }

  function codeStep() {
    openModal(`
      <h2 class="modal-title">${tx("title")}</h2>
      <p class="hint-text">${esc(tx("sentTo").replace("{e}", email))}</p>
      <div class="form-stack">
        <input class="input code-input" id="ec-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="${tx("code")}">
        <button class="btn btn-primary btn-full" data-code="verify">${tx("enter")}</button>
        <button class="btn btn-ghost btn-sm" data-code="resend">${tx("again")}</button>
        <button class="btn btn-ghost btn-sm" data-code="other">${tx("other")}</button>
      </div>`);
  }

  async function call(body) {
    let out;
    // обычный текст: без предзапроса, который Apps Script не принимает
    try { out = await (await fetch(url(), { method: "POST", body: JSON.stringify(Object.assign({ email, lang: lang() }, body)) })).json(); }
    catch (e) { console.warn(e); out = { ok: false, error: "server" }; }
    if (!out.ok) toast(tx("e_" + out.error) || tx("e_server"));
    return out;
  }

  async function send() {
    const out = await call({ action: "send" });
    // «подождите минуту» значит, что письмо уже ушло — показываем ввод кода
    if (!out.ok && out.error !== "wait") return;
    localStorage.setItem(KEY, JSON.stringify({ email, ts: Date.now() }));
    if (out.ok) toast(tx("sent"));
    codeStep();
  }

  async function verify() {
    const code = document.getElementById("ec-code").value.replace(/\D/g, "");
    if (code.length !== 6) { toast(tx("e_code")); return; }
    const out = await call({ action: "verify", code });
    if (!out.ok) return;
    try {
      Access.wantsJoin(); // новому человеку сразу покажется заявка на вступление
      await firebase.auth().signInWithCustomToken(out.token);
      localStorage.removeItem(KEY);
      closeModal();
    } catch (e) { console.warn(e); toast(tx("e_server")); }
  }

  async function act(el) {
    const what = el.dataset.code;
    if (what === "other") { localStorage.removeItem(KEY); open(); return; }
    if (what === "send") email = document.getElementById("ec-mail").value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast(tx("e_email")); return; }
    el.disabled = true;
    try { await (what === "verify" ? verify() : send()); }
    finally { el.disabled = false; }
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-code]");
    if (b) act(b);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !["ec-mail", "ec-code"].includes(e.target.id)) return;
    e.preventDefault();
    const b = document.querySelector('[data-code="send"], [data-code="verify"]');
    if (b) act(b);
  });

  return { on, open };
})();
