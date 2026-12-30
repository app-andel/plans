/* =========================================================================
   gcal.js — события приложения в Google Календаре участников.
   Скрипт (google-sheet/Code.gs) ведёт два календаря: «Община» и «Община — руководители»,
   и открывает доступ тем, кто включил это у себя в профиле.
   Отправляет данные приложение администратора: по кнопке, а после первого раза — само.
   Всё берётся заново с сервера, чтобы не отправить неполный или демо-список.
   ========================================================================= */
const Gcal = (function () {
  const L = {
    ru: { title: "Google Календарь", rosterHint: "Автоматически добавлять служения в календарь", on: "Добавлять события в мой календарь", off: "Отключить календарь",
      hint: "Придёт письмо от Google со ссылкой «Добавить календарь», нажмите её один раз. Дальше события появляются сами. Письмо придёт после обновления у администратора.",
      enabled: "Включено. Ждите письмо от Google.", disabled: "Отключено", send: "Обновить календари участников",
      done: "Календари обновлены. Событий: {e}, подписчиков: {p}" },
    ua: { title: "Google Календар", rosterHint: "Автоматично додавати служіння в календар", on: "Додавати події в мій календар", off: "Вимкнути календар",
      hint: "Прийде лист від Google з посиланням «Додати календар», натисніть його один раз. Далі події зʼявляються самі. Лист прийде після оновлення в адміністратора.",
      enabled: "Увімкнено. Чекайте лист від Google.", disabled: "Вимкнено", send: "Оновити календарі учасників",
      done: "Календарі оновлено. Подій: {e}, підписників: {p}" },
  };
  const tx = (k) => L[lang()][k];
  const AUTO = "gcal_auto";
  const ADMINS = ["owner", "admin", "pastor", "presbyter"];
  const me = () => (cloudOn() ? Cloud.S.member : null);
  const isAdmin = () => !!me() && ADMINS.includes(effRole(me().role));
  const path = () => `communities/${Cloud.S.community.id}`;

  // пока скрипт календаря не настроен, кнопки не показываем (включается в firebase-config.js: calendar: true)
  const ready = () => Sheet.on() && !!(window.FIREBASE_CONFIG || {}).calendar;

  function block() {
    // rosterCalendar: служения из графиков (отдельный скрипт google-sync/RosterSync.gs)
    const rosters = !!(window.FIREBASE_CONFIG || {}).rosterCalendar;
    if (!(ready() || rosters) || !me()) return "";
    const hint = ready() ? tx("hint") : tx("rosterHint");
    const on = !!me().calendarSync;
    return `<div class="pf-item">
      ${Profile.row("sync", tx("title"), `<span class="pf-switch ${on ? "is-on" : ""}"></span>`, `data-action="gc-toggle" role="switch" aria-checked="${on}"`)}
      <p class="pf-note pf-indent">${hint}</p>
    </div>`;
  }
  function adminRow() {
    if (!Sheet.on() || !isAdmin()) return "";
    // стоит рядом с личным переключателем календаря, поэтому подписываем, что это настройка на всех
    return `<div class="pf-item">
      ${Profile.row("calendar", nx("row"), "", 'data-action="gc-notify"')}
      <p class="pf-note pf-indent">${lang() === "ua" ? "Для всієї громади" : "Для всей общины"}</p>
    </div>` + (ready() ? Profile.row("sync", tx("send"), "", 'data-action="gc-send"') : "");
  }

  /* ---- уведомления календаря: настройки администратора (хранит Google-скрипт) ---- */
  const N = {
    ru: { row: "Уведомления календаря", events: "Приглашения на мероприятия отделов", plans: "Приглашения назначенным в план", remind: "Письмо-напоминание за день", hour: "Время напоминания", save: "Сохранить", load: "Загрузка…", ok: "Сохранено", fail: "Не получилось: ", note: "Отключение не отменяет уже отправленные приглашения." },
    ua: { row: "Сповіщення календаря", events: "Запрошення на заходи відділів", plans: "Запрошення призначеним у план", remind: "Лист-нагадування за день", hour: "Час нагадування", save: "Зберегти", load: "Завантаження…", ok: "Збережено", fail: "Не вдалося: ", note: "Вимкнення не скасовує вже надіслані запрошення." },
  };
  const nx = (k) => N[lang()][k];
  async function notifyOpen() {
    if (!isAdmin()) return;
    openModal(`<h2 class="modal-title">${nx("row")}</h2><p class="hint-text" id="gc-n-state">${nx("load")}</p>`);
    try {
      const s = (await Sheet.call("settingsGet")).settings;
      if (!document.getElementById("gc-n-state")) return; // окно уже закрыли
      const box = (k) => `<label class="checkbox-row"><input type="checkbox" id="gc-n-${k}" ${s[k] ? "checked" : ""}> ${nx(k)}</label>`;
      openModal(`<h2 class="modal-title">${nx("row")}</h2>
        <div class="form-stack">${box("events")}${box("plans")}${box("remind")}
          <label>${nx("hour")}<select class="input" id="gc-n-hour">${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h === s.hour ? "selected" : ""}>${pad(h)}:00</option>`).join("")}</select></label>
          <p class="hint-text">${nx("note")}</p>
          <button type="button" class="btn btn-primary btn-full" data-action="gc-notify-save">${nx("save")}</button>
        </div>`);
    } catch (e) {
      console.warn(e);
      const p = document.getElementById("gc-n-state");
      if (p) p.textContent = nx("fail") + e.message;
    }
  }
  async function notifySave(el) {
    if (!isAdmin()) return;
    const on = (k) => document.getElementById("gc-n-" + k).checked;
    const settings = { events: on("events"), plans: on("plans"), remind: on("remind"), hour: Number(document.getElementById("gc-n-hour").value) };
    el.disabled = true;
    try {
      await Sheet.call("settingsSet", { settings });
      closeModal(); toast(nx("ok"));
    } catch (e) { console.warn(e); el.disabled = false; toast(nx("fail") + e.message); }
  }

  const pad = (n) => String(n).padStart(2, "0");
  const DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
  const localDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  // у событий нет времени окончания — считаем 1,5 часа
  function endOf(date, time) {
    const d = new Date(`${date}T${time}:00Z`);
    d.setUTCMinutes(d.getUTCMinutes() + 90);
    return d.toISOString().slice(0, 19);
  }

  function toCalendar(e) {
    let date = e.date, rrule = "";
    const every = Number(e.interval) || 1;
    if (Repeat.isRepeating(e)) {
      date = Repeat.dates(e, e.date, 1)[0]; // первая дата, подходящая под правило
      if (!date) return null;
      if (e.repeat === "weekly") {
        const days = e.weekdays && e.weekdays.length ? e.weekdays.map(Number) : [new Date(date + "T00:00:00Z").getUTCDay()];
        rrule = `FREQ=WEEKLY;INTERVAL=${every};WKST=MO;BYDAY=${days.map((d) => DAYS[d]).join(",")}`;
      } else {
        rrule = `FREQ=MONTHLY;INTERVAL=${every}` + (e.monthMode === "weekday" ? `;BYDAY=${Number(e.nth)}${DAYS[Number(e.weekday)]}` : "");
      }
      if (e.until) rrule += `;UNTIL=${e.until.replace(/-/g, "")}T235959Z`;
    } else {
      const yesterday = new Date(Date.now() - 864e5);
      if (date < localDay(yesterday)) return null; // прошедшее не добавляем
    }
    const time = /^\d\d:\d\d$/.test(e.time) ? e.time : "10:00";
    return {
      id: e.id, calendar: e.visibility === "leaders" ? "leaders" : "all",
      title: loc(e, "title"), location: loc(e, "location") || "", description: loc(e, "description") || "",
      start: `${date}T${time}:00`, end: endOf(date, time), rrule: rrule ? "RRULE:" + rrule : "",
    };
  }

  async function payload() {
    const db = firebase.firestore(), server = { source: "server" };
    const [members, dept, common] = await Promise.all([
      db.collection(path() + "/members").get(server),
      db.collection(path() + "/deptEvents").get(server),
      db.doc(path() + "/content/events").get(server),
    ]);
    const all = ((common.exists && common.data().items) || [])
      .concat(dept.docs.map((d) => Object.assign({}, d.data(), { id: d.id })))
      .filter((e) => e.visibility !== "team"); // «только команда» — приглашениями, не в общий календарь
    const subs = members.docs.map((d) => d.data()).filter((m) => m.calendarSync && m.email);
    return {
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      events: all.map(toCalendar).filter(Boolean),
      keep: all.map((e) => e.id), // эти не удалять, даже если уже прошли
      readers: {
        all: subs.map((m) => m.email.toLowerCase()).sort(),
        leaders: subs.filter((m) => roleRank(m.role) >= roleRank("leader")).map((m) => m.email.toLowerCase()).sort(),
      },
    };
  }

  let busy = false, again = false, timer = null, seen = "";
  async function send(manual) {
    if (!isAdmin()) return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      const data = await payload();
      await Sheet.call("calendar", data);
      try { localStorage.setItem(AUTO, "1"); } catch (e) { /* без автообновления */ }
      if (manual) toast(tx("done").replace("{e}", data.events.length).replace("{p}", data.readers.all.length));
    } catch (e) {
      console.warn("Календарь:", e);
      toast("Календарь: " + e.message);
    } finally {
      busy = false;
      if (again) { again = false; send(false); }
    }
  }

  // после каждой перерисовки: изменились события или подписчики → обновить календари
  function check() {
    let auto = false;
    try { auto = !!localStorage.getItem(AUTO); } catch (e) { /* выключено */ }
    if (!auto || !ready() || !isAdmin() || !Cloud.S.community) return;
    const now = JSON.stringify([
      Dept.events().map((e) => [e.id, e.title, e.date, e.time, e.location, e.description, e.visibility, e.repeat, e.interval, e.weekdays, e.monthMode, e.nth, e.weekday, e.until]),
      Cloud.S.members.filter((m) => m.calendarSync).map((m) => m.id + m.role),
    ]);
    if (now === seen) return;
    seen = now;
    clearTimeout(timer);
    timer = setTimeout(() => send(false), 8000);
  }

  document.addEventListener("click", async (ev) => {
    const el = ev.target.closest("[data-action^='gc-']");
    if (!el) return;
    if (el.dataset.action === "gc-send") { send(true); return; }
    if (el.dataset.action === "gc-notify") { notifyOpen(); return; }
    if (el.dataset.action === "gc-notify-save") { notifySave(el); return; }
    const on = !me().calendarSync;
    try {
      await firebase.firestore().doc(`${path()}/members/${firebase.auth().currentUser.uid}`).update({ calendarSync: on });
      toast(tx(on ? "enabled" : "disabled"));
    } catch (e) { console.warn(e); toast("Календарь: " + e.message); }
  });

  return { block, adminRow, check, toCalendar };
})();
