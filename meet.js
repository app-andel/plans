/* =========================================================================
   meet.js — встреча Google Meet из чата отдела и обсуждения мероприятия.
   Если задан meetScriptUrl (google-sync/Meet.gs), встреча и приглашения по email
   создаются автоматически. Иначе ссылку делают вручную на meet.google.com/new.
   В обоих случаях ссылка уходит сообщением в чат.
   ========================================================================= */
const Meet = (function () {
  const L = {
    ru: { btn: "Встреча Google Meet", title: "Встреча Google Meet", to: "Чат: {n}", s1: "1. Создайте встречу и скопируйте ссылку", create: "Создать в Google Meet", s2: "2. Вставьте ссылку сюда", paste: "Вставить", when: "Когда (не обязательно)", send: "Отправить приглашение", bad: "Нужна ссылка вида https://meet.google.com/abc-defg-hij", noPaste: "Вставьте ссылку долгим нажатием на поле", msg: "Встреча Google Meet", done: "Приглашение отправлено в чат", fail: "Не удалось отправить", name: "Название", start: "Начало", len: "Длительность", min: "мин", who: "Кого пригласить по email", allChat: "Все участники чата", others: "Добавить других из общины", extra: "Другие email через запятую", noMail: "нет email", auto: "Создать и пригласить", wait: "Создаём встречу…", noCreate: "Не удалось создать", noDate: "Укажите дату и время", created: "Встреча создана", notPosted: "Приглашения отправлены, но сообщение в чат не ушло. Скопируйте ссылку.", invited: "Встреча создана. Приглашено: {c}", mail: "Пригласить по email", mailHint: "Откроется Google Календарь. Нажмите «Сохранить», затем «Отправить» приглашения. Адресов: {c}" },
    ua: { btn: "Зустріч Google Meet", title: "Зустріч Google Meet", to: "Чат: {n}", s1: "1. Створіть зустріч і скопіюйте посилання", create: "Створити в Google Meet", s2: "2. Вставте посилання сюди", paste: "Вставити", when: "Коли (не обовʼязково)", send: "Надіслати запрошення", bad: "Потрібне посилання виду https://meet.google.com/abc-defg-hij", noPaste: "Вставте посилання довгим натисканням на поле", msg: "Зустріч Google Meet", done: "Запрошення надіслано в чат", fail: "Не вдалося надіслати", name: "Назва", start: "Початок", len: "Тривалість", min: "хв", who: "Кого запросити по email", allChat: "Усі учасники чату", others: "Додати інших з громади", extra: "Інші email через кому", noMail: "немає email", auto: "Створити й запросити", wait: "Створюємо зустріч…", noCreate: "Не вдалося створити", noDate: "Вкажіть дату й час", created: "Зустріч створено", notPosted: "Запрошення надіслані, але повідомлення в чат не пішло. Скопіюйте посилання.", invited: "Зустріч створено. Запрошено: {c}", mail: "Запросити по email", mailHint: "Відкриється Google Календар. Натисніть «Зберегти», потім «Надіслати» запрошення. Адрес: {c}" },
  };
  const tx = (k) => L[lang()][k];
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  const LINK = /meet\.google\.com\/([a-z]{3}-[a-z]{4}-[a-z]{3})/i;
  let ctx = null; // { kind, chat, title, uids, post(text) }

  const button = (attrs) => `<button type="button" class="th-send th-meet" ${attrs} aria-label="${tx("btn")}" title="${tx("btn")}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6.5" width="12.5" height="11" rx="2.5"/><path d="M15.5 10.5 21 7.5v9l-5.500-3"/></svg></button>`;

  // ссылки Meet в сообщениях становятся нажимаемыми (на вход — уже экранированный текст)
  const linkify = (html) => html.replace(/https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}/gi,
    (u) => `<a class="meet-link" href="${u}" target="_blank" rel="noopener">${u}</a>`)
    .replace(/https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view/g,
      (u) => `<a class="meet-link" href="${u}" target="_blank" rel="noopener">${u}</a>`);

  const scriptUrl = () => (window.FIREBASE_CONFIG || {}).meetScriptUrl || "";
  const isLeader = () => ["leader", "admin", "owner", "pastor", "presbyter"].includes(Cloud.S.member.role);
  const pad = (n) => String(n).padStart(2, "0");

  // список приглашённых: участники чата отмечены, остальных из общины можно добавить
  function invitees(c) {
    const me = Cloud.S.user.uid;
    const all = (Cloud.S.members || []).filter((m) => m.id !== me)
      .sort((a, b) => String(a.name || a.email || "").localeCompare(String(b.name || b.email || "")));
    const row = (m, on) => `<label class="hc-check"><input type="checkbox" class="meet-who" value="${esc(m.id)}"${on && m.email ? " checked" : ""}${m.email ? "" : " disabled"}> ${esc(m.name || m.email)}${m.email ? "" : " · " + tx("noMail")}</label>`;
    const inChat = all.filter((m) => c.uids.includes(m.id)), other = all.filter((m) => !c.uids.includes(m.id));
    return `<p class="hc-label">${tx("who")}</p>
      <label class="hc-check"><input type="checkbox" id="meet-all" checked> <b>${tx("allChat")}</b></label>
      <div class="meet-list">${inChat.map((m) => row(m, true)).join("")}</div>
      ${other.length ? `<details><summary>${tx("others")}</summary><div class="meet-list">${other.map((m) => row(m, false)).join("")}</div></details>` : ""}
      ${isLeader() ? `<label>${tx("extra")}<input class="input" id="meet-extra" type="text" inputmode="email" autocomplete="off" placeholder="name@example.com"></label>` : ""}`;
  }

  const chosen = () => Array.from(document.querySelectorAll(".meet-who:checked")).map((e) => e.value);
  const extra = () => {
    const f = document.getElementById("meet-extra");
    return f ? f.value.split(/[\s,;]+/).filter((m) => /^[^@]+@[^@]+\.[^@]+$/.test(m)) : [];
  };

  function open(c) {
    ctx = Object.assign({ requestId: Date.now().toString(36) + Math.random().toString(36).slice(2, 10) }, c);
    const auto = !!scriptUrl();
    const d = new Date();
    const now = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const manual = `<p class="hc-label">${tx("s1")}</p>
        <a class="btn btn-ghost btn-full" href="https://meet.google.com/new" target="_blank" rel="noopener">${tx("create")}</a>
        <label>${tx("s2")}<input class="input" id="meet-link" type="url" inputmode="url" autocomplete="off" placeholder="https://meet.google.com/…"></label>
        <button type="button" class="btn btn-ghost btn-sm" data-meet="paste">${tx("paste")}</button>`;
    openModal(`
      <h2 class="modal-title">${tx("title")}</h2>
      <p class="modal-sub">${esc(tx("to").replace("{n}", c.title))}</p>
      <div class="form-stack">
        ${auto ? `<label>${tx("name")}<input class="input" id="meet-name" maxlength="200" value="${esc(c.title).replace(/"/g, "&quot;")}"></label>` : manual}
        <label>${tx(auto ? "start" : "when")}<input class="input" id="meet-when" type="datetime-local"${auto ? ` value="${now}"` : ""}></label>
        ${auto ? `<label>${tx("len")}<select class="input" id="meet-len">${[30, 60, 90, 120].map((n) => `<option value="${n}"${n === 60 ? " selected" : ""}>${n} ${tx("min")}</option>`).join("")}</select></label>` : ""}
        ${invitees(c)}
        <button type="button" class="btn btn-primary btn-full" data-meet="${auto ? "auto" : "send"}">${tx(auto ? "auto" : "send")}</button>
      </div>`);
  }

  // ручной режим: приглашение в Google Календаре выбранным людям
  function calendarUrl(c, link, when, uids, more) {
    const emails = (Cloud.S.members || []).filter((m) => uids.includes(m.id) && m.email).map((m) => m.email).concat(more);
    if (!emails.length) return null;
    const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const start = when ? new Date(when) : null;
    const dates = start ? `&dates=${stamp(start)}/${stamp(new Date(start.getTime() + 36e5))}` : "";
    return {
      count: emails.length,
      url: "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(tx("msg") + ": " + c.title) +
        dates + "&location=" + encodeURIComponent(link) + "&details=" + encodeURIComponent(link) + "&add=" + emails.map(encodeURIComponent).join(","),
    };
  }

  const message = (when, link) => {
    const date = when ? new Date(when).toLocaleString(lang() === "ua" ? "uk-UA" : "ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "";
    return `📹 ${tx("msg")}${date ? " — " + date : ""}\n${link}`;
  };

  // встреча уже есть, а отправить в чат или открыть календарь осталось человеку
  function result(title, hint, link, mail) {
    openModal(`
      <h2 class="modal-title">${title}</h2>
      <p class="modal-sub">${esc(hint)}</p>
      <p class="th-msg-text">${linkify(link)}</p>
      ${mail ? `<a class="btn btn-primary btn-full" href="${esc(mail.url)}" target="_blank" rel="noopener">${tx("mail")}</a>` : ""}`);
  }

  async function createAuto(el) {
    const c = ctx, when = document.getElementById("meet-when").value;
    if (!c) return;
    if (!when) { toast(tx("noDate")); return; }
    const name = document.getElementById("meet-name").value.trim() || c.title;
    const body = {
      cid: Cloud.S.community.id, kind: c.kind, chat: c.chat, requestId: c.requestId,
      title: name, start: new Date(when).toISOString(), minutes: Number(document.getElementById("meet-len").value),
      uids: chosen(), extra: extra(),
    };
    el.disabled = true;
    el.textContent = tx("wait");
    let out;
    try {
      body.token = await firebase.auth().currentUser.getIdToken();
      // обычный текст: без предзапроса, который Apps Script не принимает
      out = await (await fetch(scriptUrl(), { method: "POST", body: JSON.stringify(body) })).json();
      if (!out.ok) throw new Error(out.error);
    } catch (e) {
      console.warn("meet:", e);
      el.disabled = false; el.textContent = tx("auto");
      toast(tx("noCreate") + ": " + e.message);
      return;
    }
    try { await c.post(message(when, out.link)); }
    catch (e) { console.warn(e); result(tx("created"), tx("notPosted"), out.link); return; }
    closeModal();
    toast(tx("invited").replace("{c}", out.invited));
  }

  async function send(el) {
    const c = ctx, found = LINK.exec(document.getElementById("meet-link").value);
    if (!c) return;
    if (!found) { toast(tx("bad")); return; }
    const link = "https://meet.google.com/" + found[1].toLowerCase();
    const when = document.getElementById("meet-when").value;
    const mail = calendarUrl(c, link, when, chosen(), extra());
    el.disabled = true;
    try { await c.post(message(when, link)); }
    catch (e) { console.warn(e); el.disabled = false; toast(tx("fail")); return; }
    if (!mail) { closeModal(); toast(tx("done")); return; }
    result(tx("done"), tx("mailHint").replace("{c}", mail.count), link, mail);
  }

  async function paste() {
    const field = document.getElementById("meet-link");
    try { field.value = (await navigator.clipboard.readText()).trim(); }
    catch (e) { field.focus(); toast(tx("noPaste")); }
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-meet]");
    if (!b) return;
    if (b.dataset.meet === "auto") createAuto(b);
    else if (b.dataset.meet === "send") send(b);
    else paste();
  });

  // «все участники чата» отмечает и снимает только их
  document.addEventListener("change", (e) => {
    if (e.target.id !== "meet-all") return;
    document.querySelector(".meet-list").querySelectorAll(".meet-who:not(:disabled)").forEach((b) => { b.checked = e.target.checked; });
  });

  return { button, linkify, open };
})();
