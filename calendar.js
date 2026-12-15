/* =========================================================================
   calendar.js — вкладка «Календарь»: месяц, список и помещения.
   Видны мероприятия ВСЕХ отделов, но только те, что разрешены роли человека
   (canSeeVisibility). Своё мероприятие руководитель/администратор создаёт
   прямо из выбранного дня. «Помещения» — таблица резервации Whatspot,
   доступна только руководителям и администраторам.
   ========================================================================= */
const Cal = (function () {
  // таблица резервации помещения (Whatspot). Открывается отдельной страницей:
  // Whatspot не показывается внутри окна приложения. Дата в ссылке — всегда сегодняшняя.
  const ROOMS_NAME = "Anděl";
  const ROOMS_BASE = "https://app.whatspot.app/external-reservations/2fb67330153b4da7a80562add8f5db5f";
  const ROOMS_SPOT = "eca6ea68650a47bea19d222f1ff0fe20";
  const roomsUrl = () => `${ROOMS_BASE}?spot=${ROOMS_SPOT}&startDate=${todayKey()}&step=reservation`;
  const ROOMS_ROLES = ["leader", "admin", "owner", "pastor", "presbyter"];

  const L = {
    ru: { month: "Месяц", list: "Список", rooms: "Помещения", today: "Сегодня", allDepts: "Все отделы", dayEmpty: "На этот день ничего не запланировано.",
      pick: "Выберите день", roomsHint: "Свободные даты и время для резервации. Таблица откроется на отдельной странице.", roomsOpen: "Посмотреть свободные даты",
      roomsTitle: "Резервация помещения", repeat: "🔁 повторяется" },
    ua: { month: "Місяць", list: "Список", rooms: "Приміщення", today: "Сьогодні", allDepts: "Усі відділи", dayEmpty: "На цей день нічого не заплановано.",
      pick: "Оберіть день", roomsHint: "Вільні дати та час для резервації. Таблиця відкриється на окремій сторінці.", roomsOpen: "Переглянути вільні дати",
      roomsTitle: "Резервація приміщення", repeat: "🔁 повторюється" },
  };
  const tx = (k) => L[lang()][k];
  const locale = () => (lang() === "ua" ? "uk-UA" : "ru-RU");

  const now = new Date();
  const S = { view: "month", year: now.getFullYear(), month: now.getMonth(), day: null, dept: "" };

  const canRooms = () => ROOMS_ROLES.includes(currentUser().role);
  const pad = (n) => String(n).padStart(2, "0");
  const key = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const todayKey = () => { const n = new Date(); return key(n.getFullYear(), n.getMonth(), n.getDate()); };

  // события, доступные этой роли (и выбранному отделу)
  function visible() {
    return Dept.events().filter((e) => canSeeVisibility(e.visibility) && (!S.dept || e.department === S.dept));
  }

  // даты события внутри месяца
  function datesInMonth(e, y, m) {
    const first = key(y, m, 1), last = key(y, m, new Date(y, m + 1, 0).getDate());
    if (!Repeat.isRepeating(e)) return e.date >= first && e.date <= last ? [e.date] : [];
    return Repeat.dates(e, first, 45).filter((d) => d <= last);
  }

  // { "2026-12-14": [событие, ...] }
  function byDay(y, m) {
    const map = {};
    visible().forEach((e) => datesInMonth(e, y, m).forEach((d) => { (map[d] = map[d] || []).push(e); }));
    Object.values(map).forEach((list) => list.sort((a, b) => (a.time || "").localeCompare(b.time || "")));
    return map;
  }

  function deptFilter() {
    const deps = (Data.get().departments || []).filter((d) => d.id !== "homegroups");
    return `<select class="input cal-dept" id="cal-dept">
      <option value="">${tx("allDepts")}</option>
      ${deps.map((d) => `<option value="${escapeHtml(d.id)}" ${S.dept === d.id ? "selected" : ""}>${escapeHtml(shown(d).name.split(" (")[0])}</option>`).join("")}
    </select>`;
  }

  function toolbar() {
    const b = (v, text) => `<button class="switch-btn ${S.view === v ? "active" : ""}" data-action="cal-view" data-view="${v}">${text}</button>`;
    return `<div class="calendar-switch">${b("month", tx("month"))}${b("list", tx("list"))}${canRooms() ? b("rooms", "🏛 " + tx("rooms")) : ""}</div>`;
  }

  /* ---- список (как раньше: ближайшие даты) ---- */
  function listView() {
    const events = visible().sort((a, b) => Repeat.current(a).localeCompare(Repeat.current(b)));
    return `
      ${deptFilter()}
      ${Dept.createButton()}
      <div class="stack">
        ${events.length ? events.map(renderEventCard).join("") : `<p class="empty-note">${t("noEvents")}</p>`}
      </div>`;
  }

  /* ---- месяц ---- */
  function row(e, date) {
    const dep = shown(deptById(e.department));
    const badge = e.visibility === "members" ? " · 👥 " + t("calendarMembers") : e.visibility === "leaders" ? " · 🔑 " + t("calendarLeaders") : "";
    return `
      <div class="card cal-row">
        <span class="event-time">${escapeHtml(e.time || "")}${badge}</span>
        <h3 class="event-title">${escapeHtml(loc(e, "title"))}</h3>
        <p class="event-meta">📍 ${escapeHtml(loc(e, "location"))}${dep ? " · " + dep.icon + " " + escapeHtml(dep.name.split(" (")[0]) : ""}</p>
        ${Dept.meetLine(e)}
        ${Repeat.isRepeating(e) ? `<p class="event-meta">${tx("repeat")}</p>` : ""}
        ${e.description || e.description_ru || e.description_ua ? `<p class="event-desc">${escapeHtml(loc(e, "description"))}</p>` : ""}
        ${Dept.eventButtons(e)}
      </div>`;
  }

  function monthView() {
    const { year: y, month: m } = S;
    const map = byDay(y, m);
    const title = new Date(y, m, 1).toLocaleDateString(locale(), { month: "long", year: "numeric" });
    const offset = (new Date(y, m, 1).getDay() + 6) % 7; // неделя с понедельника
    const days = new Date(y, m + 1, 0).getDate();
    const names = [...Array(7)].map((_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(locale(), { weekday: "short" }));
    const today = todayKey();

    let cells = "";
    for (let i = 0; i < offset; i++) cells += `<span class="cal-cell cal-empty"></span>`;
    for (let d = 1; d <= days; d++) {
      const k = key(y, m, d), n = (map[k] || []).length;
      cells += `<button class="cal-cell ${k === today ? "cal-today" : ""} ${k === S.day ? "cal-selected" : ""}" data-action="cal-day" data-date="${k}">
        <span>${d}</span>${n ? `<span class="cal-dots">${"<i></i>".repeat(Math.min(n, 3))}</span>` : ""}</button>`;
    }

    const list = S.day ? map[S.day] || [] : [];
    return `
      ${deptFilter()}
      <div class="card cal-month">
        <div class="cal-head">
          <button class="icon-btn" data-action="cal-prev" aria-label="‹">‹</button>
          <button class="cal-title" data-action="cal-today">${escapeHtml(title)}</button>
          <button class="icon-btn" data-action="cal-next" aria-label="›">›</button>
        </div>
        <div class="cal-grid cal-names">${names.map((n) => `<span>${escapeHtml(n)}</span>`).join("")}</div>
        <div class="cal-grid">${cells}</div>
      </div>
      ${S.day ? `
        <h3 class="section-subtitle">${formatDateHuman(S.day)}</h3>
        ${Dept.createButton(S.day)}
        <div class="stack">${list.length ? list.map((e) => row(e, S.day)).join("") : `<p class="empty-note">${tx("dayEmpty")}</p>`}</div>`
      : `<p class="empty-note">${tx("pick")}</p>`}`;
  }

  /* ---- помещения ---- */
  function roomsView() {
    if (!canRooms()) return "";
    return `
      <div class="card">
        <h3 class="section-title">${tx("roomsTitle")}</h3>
        <h3 class="section-subtitle">🏛 ${ROOMS_NAME}</h3>
        <p class="hint-text">${tx("roomsHint")}</p>
        <a class="btn btn-primary btn-full" href="${roomsUrl()}" target="_blank" rel="noopener noreferrer">${tx("roomsOpen")} ↗</a>
      </div>`;
  }

  function render() {
    if (S.view === "rooms" && !canRooms()) S.view = "month";
    return toolbar() + (S.view === "rooms" ? roomsView() : S.view === "list" ? listView() : monthView());
  }

  function shift(delta) {
    const d = new Date(S.year, S.month + delta, 1);
    S.year = d.getFullYear(); S.month = d.getMonth(); S.day = null;
  }

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest('[data-action^="cal-"]');
    if (!el) return;
    const a = el.dataset.action;
    if (a === "cal-view") S.view = el.dataset.view;
    else if (a === "cal-prev") shift(-1);
    else if (a === "cal-next") shift(1);
    else if (a === "cal-today") { const n = new Date(); S.year = n.getFullYear(); S.month = n.getMonth(); S.day = todayKey(); }
    else if (a === "cal-day") S.day = S.day === el.dataset.date ? null : el.dataset.date;
    else return;
    render_();
  });
  document.addEventListener("change", (ev) => {
    if (ev.target.id !== "cal-dept") return;
    S.dept = ev.target.value;
    render_();
  });
  const render_ = () => window.render();

  return { render };
})();
