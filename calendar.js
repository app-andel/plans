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
    ru: { month: "Месяц", list: "Расписание", rooms: "Помещения", today: "Сегодня", allDepts: "Все отделы", dayEmpty: "На этот день ничего не запланировано.",
      pick: "Выберите день", roomsHint: "Свободные даты и время для резервации. Таблица откроется на отдельной странице.", roomsOpen: "Посмотреть свободные даты",
      roomsTitle: "Резервация помещения", repeat: "🔁 повторяется",
      general: "Общие", loadMore: "Показать ещё 60 дней", nothing: "В ближайшее время ничего не запланировано." },
    ua: { month: "Місяць", list: "Розклад", rooms: "Приміщення", today: "Сьогодні", allDepts: "Усі відділи", dayEmpty: "На цей день нічого не заплановано.",
      pick: "Оберіть день", roomsHint: "Вільні дати та час для резервації. Таблиця відкриється на окремій сторінці.", roomsOpen: "Переглянути вільні дати",
      roomsTitle: "Резервація приміщення", repeat: "🔁 повторюється",
      general: "Загальні", loadMore: "Показати ще 60 днів", nothing: "Найближчим часом нічого не заплановано." },
  };
  const tx = (k) => L[lang()][k];
  const locale = () => (lang() === "ua" ? "uk-UA" : "ru-RU");

  const now = new Date();
  const S = { view: "month", year: now.getFullYear(), month: now.getMonth(), day: null, dept: "", open: "", horizon: 60 };

  // цвет мероприятия — по отделу (как календари в Google Календаре)
  const PALETTE = ["#7884b9", "#3e7ebe", "#4a9272", "#c4804f", "#ba4c5a", "#8e6bb0", "#2f8f9d", "#9b7a2f"];
  const DEFAULT_COLOR = "#8c6341";
  const MAX_CHIPS = 3;
  function colorOf(e) {
    const i = (Data.get().departments || []).findIndex((d) => d.id === e.department);
    return i < 0 ? DEFAULT_COLOR : PALETTE[i % PALETTE.length];
  }
  const deptName = (e) => { const d = shown(deptById(e.department)); return d ? d.name.split(" (")[0] : tx("general"); };

  const canRooms = () => ROOMS_ROLES.includes(currentUser().role);
  const pad = (n) => String(n).padStart(2, "0");
  const key = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const todayKey = () => { const n = new Date(); return key(n.getFullYear(), n.getMonth(), n.getDate()); };

  // события, доступные этой роли (и выбранному отделу)
  function visible() {
    return Dept.events().concat(cloudOn() ? Groups.events() : []).filter((e) => canSeeVisibility(e.visibility) && (!S.dept || Dept.deptsOf(e).includes(S.dept)));
  }

  /* ---- мои служения из графиков: видит только сам человек ---- */
  const MY_COLOR = "#2f3f7f";
  const myLabel = () => (lang() === "ua" ? "Моє служіння" : "Моё служение");
  function myService(date) {
    if (typeof Roster === "undefined") return null;
    const mine = Roster.myOn(date).filter((a) => !S.dept || a.dept === S.dept
      || (a.dept === "_duty" && typeof Duty !== "undefined" && Duty.isSchool(S.dept)));
    return mine.length ? { duty: true, date, time: "", roles: mine.map((a) => a.where) } : null;
  }
  function addMine(map, date) {
    const mine = myService(date);
    if (mine) (map[date] = map[date] || []).push(mine);
  }
  const myCard = (e) => `<div class="card cal-row" style="--cc:${MY_COLOR}">
      <h3 class="event-title">⭐ ${myLabel()}</h3>
      ${e.roles.map((r) => `<p class="event-meta">${escapeHtml(r)}</p>`).join("")}
    </div>`;

  // даты события внутри месяца
  function datesInMonth(e, y, m) {
    const first = key(y, m, 1), last = key(y, m, new Date(y, m + 1, 0).getDate());
    if (!Repeat.isRepeating(e)) return e.date >= first && e.date <= last ? [e.date] : [];
    return Repeat.dates(e, first, 45).filter((d) => d <= last);
  }

  // прошедшие карточки с главной
  function addPast(map, from, to) {
    if (typeof HomeCards === "undefined" || S.dept) return;
    HomeCards.pastList().filter((c) => c._date >= from && c._date <= to).forEach((c) => {
      (map[c._date] = map[c._date] || []).push({ past: c, title: c.title, time: c.time || "", date: c._date });
    });
  }

  // { "2026-12-14": [событие, ...] }
  function byDay(y, m) {
    const map = {};
    visible().forEach((e) => datesInMonth(e, y, m).forEach((d) => { (map[d] = map[d] || []).push(e); }));
    for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) addMine(map, key(y, m, d));
    addPast(map, key(y, m, 1), key(y, m, new Date(y, m + 1, 0).getDate()));
    Object.values(map).forEach((list) => list.sort((a, b) => (a.time || "").localeCompare(b.time || "")));
    return map;
  }

  const deptList = () => [{ id: "", name: tx("allDepts") }].concat((Data.get().departments || [])
    .filter((d) => d.id !== "homegroups").map((d) => ({ id: d.id, name: shown(d).name.split(" (")[0] })));

  function deptFilter() {
    const cur = deptList().find((d) => d.id === (S.dept || "")) || deptList()[0];
    return `<button type="button" class="cal-dept" id="cal-dept" aria-haspopup="dialog">
      <span>${escapeHtml(cur.name)}</span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
    </button>`;
  }

  // выезжающий снизу список отделов (вместо системного чёрного окна)
  function openDeptSheet() {
    const wrap = document.createElement("div");
    wrap.className = "dept-sheet";
    wrap.innerHTML = `<div class="dept-sheet-box" role="dialog" aria-modal="true" aria-label="${escapeHtml(tx("allDepts"))}">
      <i class="dept-sheet-grip"></i>
      <div class="dept-sheet-list">${deptList().map((d) => `<button type="button" class="dept-sheet-item${d.id === (S.dept || "") ? " active" : ""}" data-dept="${escapeHtml(d.id)}">${escapeHtml(d.name)}</button>`).join("")}</div>
    </div>`;
    wrap.addEventListener("click", (ev) => {
      const item = ev.target.closest(".dept-sheet-item");
      if (!item && ev.target !== wrap) return;
      wrap.remove();
      if (item) { S.dept = item.dataset.dept; render_(); }
    });
    document.body.appendChild(wrap);
  }

  function toolbar() {
    const b = (v, text) => `<button class="switch-btn ${S.view === v ? "active" : ""}" data-action="cal-view" data-view="${v}">${text}</button>`;
    return `<div class="calendar-switch">${b("month", tx("month"))}${b("list", tx("list"))}${canRooms() ? `<a class="switch-btn" href="${roomsUrl()}" target="_blank" rel="noopener noreferrer">🏛 ${tx("rooms")}</a>` : ""}</div>`;
  }

  /* ---- расписание: даты слева, цветные карточки справа (как «Расписание» в Google Календаре) ---- */
  function upcoming() {
    const from = todayKey();
    const end = new Date(); end.setDate(end.getDate() + S.horizon);
    const to = key(end.getFullYear(), end.getMonth(), end.getDate());
    const map = {};
    visible().forEach((e) => {
      const ds = Repeat.isRepeating(e)
        ? Repeat.dates(e, from, 200).filter((d) => d <= to)
        : (e.date >= from && e.date <= to ? [e.date] : []);
      ds.forEach((d) => { (map[d] = map[d] || []).push(e); });
    });
    for (const d = new Date(); ; d.setDate(d.getDate() + 1)) {
      const k = key(d.getFullYear(), d.getMonth(), d.getDate());
      if (k > to) break;
      addMine(map, k);
    }
    return Object.keys(map).sort().map((d) => [d, map[d].sort((a, b) => (a.time || "").localeCompare(b.time || ""))]);
  }

  /* ---- меню «⋮» на карточке ---- */
  // мероприятия отделов меняют по правам отдела, общие — только основатель
  const canMenu = (e) => !e.groupMeet && (Dept.eventButtons(e) !== "" || (!e.deptEvent && cloudOn() && Admin.canEdit()));
  const menuButton = (e) => (canMenu(e)
    ? `<button class="ev-menu-btn" data-action="cal-menu" data-id="${escapeHtml(e.id)}" aria-label="${lang() === "ua" ? "Меню заходу" : "Меню мероприятия"}">⋮</button>`
    : "");

  // маленькое меню возле кнопки «⋮», в том же виде, что меню сообщений в чате
  function openMenu(btn) {
    const e = Dept.events().find((x) => x.id === btn.dataset.id);
    if (!e || !canMenu(e)) return;
    const ua = lang() === "ua";
    const data = `data-id="${escapeHtml(e.id)}"`;
    const own = e.deptEvent || !cloudOn();
    const edit = own ? `data-action="dp-event" ${data}` : `data-action="adm-edit" data-type="events" data-inline="1" ${data}`;
    const del = own ? `data-action="dp-event-del" ${data}` : `data-action="adm-del" data-type="events" data-inline="1" ${data}`;
    const back = document.createElement("div");
    back.className = "msg-menu-back";
    back.innerHTML = `
      <div class="msg-menu">
        <button ${edit}>✏️ ${ua ? "Змінити" : "Изменить"}</button>
        <button class="del" ${del}>🗑 ${ua ? "Видалити" : "Удалить"}${Repeat.isRepeating(e) ? (ua ? " всю серію" : " всю серию") : ""}</button>
      </div>`;
    document.body.appendChild(back);
    // любое нажатие закрывает меню; само действие выполняют общие обработчики
    back.addEventListener("click", () => back.remove());
    const menu = back.firstElementChild;
    const r = btn.getBoundingClientRect();
    const below = r.bottom + menu.offsetHeight + 8 < window.innerHeight;
    menu.style.top = (below ? r.bottom : r.top - menu.offsetHeight) + "px";
    menu.style.left = Math.max(8, r.right - menu.offsetWidth) + "px";
  }

  function card(e, date) {
    if (e.duty) return myCard(e);
    const id = e.id + "|" + date;
    const open = S.open === id;
    const place = loc(e, "location");
    const dep = shown(deptById(e.department));
    const hasDesc = e.description || e.description_ru || e.description_ua;
    return `
      <div class="sch-card ${open ? "open" : ""} ${canMenu(e) ? "has-menu" : ""}" style="--cc:${colorOf(e)}">
        ${menuButton(e)}
        ${AnnChat.eventBanner(e.id)}
        <button class="sch-head" data-action="cal-card" data-id="${escapeHtml(id)}" data-ev-id="${escapeHtml(id)}">
          <span class="sch-time">${escapeHtml(e.time || "")}</span>
          <span class="sch-title">${escapeHtml(loc(e, "title"))}</span>
          <span class="sch-meta">${place ? "📍 " + escapeHtml(place) : ""}${dep ? (place ? " · " : "") + dep.icon + " " + escapeHtml(deptName(e)) : ""}${Repeat.isRepeating(e) ? " · 🔁" : ""}</span>
        </button>
        ${open ? `<div class="sch-body" data-ep-wrap>
          ${hasDesc ? `<p class="event-desc">${escapeHtml(loc(e, "description"))}</p>` : ""}
          ${Dept.meetLine(e)}
          ${AnnChat.eventLink(e.id)}
          ${e.groupMeet ? "" : EventPlan.block(EventPlan.fromEvent(e, date))}
        </div>` : ""}
      </div>`;
  }

  function listView() {
    const today = todayKey();
    let lastMonth = "";
    const body = upcoming().map(([date, list]) => {
      const dt = new Date(date + "T00:00:00");
      const mk = date.slice(0, 7);
      const head = mk !== lastMonth
        ? `<h3 class="sch-month">${escapeHtml(dt.toLocaleDateString(locale(), { month: "long", year: "numeric" }))}</h3>` : "";
      lastMonth = mk;
      return `${head}
        <div class="sch-day ${date === today ? "sch-today" : ""}">
          <div class="sch-date"><b>${dt.getDate()}</b><span>${escapeHtml(dt.toLocaleDateString(locale(), { weekday: "short" }))}</span></div>
          <div class="sch-list">${list.map((e) => card(e, date)).join("")}</div>
        </div>`;
    }).join("");
    return `
      ${deptFilter()}
      ${Dept.createButton()}
      ${body || `<p class="empty-note">${tx("nothing")}</p>`}
      ${S.horizon < 365 ? `<button class="btn btn-ghost btn-full" data-action="cal-more">${tx("loadMore")}</button>` : ""}`;
  }

  /* ---- месяц ---- */
  function row(e, date) {
    if (e.duty) return myCard(e);
    if (e.past) return HomeCards.pastHtml(e.past);
    const dep = shown(deptById(e.department));
    const badge = e.visibility === "team" || e.groupMeet ? " · 🔒 " + (lang() === "ua" ? "Тільки свої" : "Только свои") : e.visibility === "members" ? " · 👥 " + t("calendarMembers") : e.visibility === "leaders" ? " · 🔑 " + t("calendarLeaders") : "";
    return `
      <div class="card cal-row ${canMenu(e) ? "has-menu" : ""}" data-ev-id="${escapeHtml(e.id + "|" + date)}" data-ep-wrap style="--cc:${colorOf(e)}">
        ${menuButton(e)}
        ${AnnChat.eventBanner(e.id)}
        <span class="event-time">${escapeHtml(e.time || "")}${badge}</span>
        <h3 class="event-title">${escapeHtml(loc(e, "title"))}</h3>
        <p class="event-meta">${loc(e, "location") ? "📍 " + escapeHtml(loc(e, "location")) : ""}${dep ? " · " + dep.icon + " " + escapeHtml(dep.name.split(" (")[0]) : ""}${Dept.deptsOf(e).slice(1).map((id) => shown(deptById(id))).filter(Boolean).map((d) => " + " + escapeHtml(d.name.split(" (")[0])).join("")}</p>
        ${Dept.meetLine(e)}
        ${Repeat.isRepeating(e) ? `<p class="event-meta">${tx("repeat")}</p>` : ""}
        ${e.description || e.description_ru || e.description_ua ? `<p class="event-desc">${escapeHtml(loc(e, "description"))}</p>` : ""}
        ${AnnChat.eventLink(e.id)}
        ${e.groupMeet ? "" : Dept.eventTasks(e, date)}
        ${e.groupMeet ? "" : EventPlan.block(EventPlan.fromEvent(e, date))}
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
      const k = key(y, m, d), evs = map[k] || [];
      const chips = evs.slice(0, MAX_CHIPS).map((e) => `<span class="cal-chip" style="--cc:${e.duty ? MY_COLOR : colorOf(e)}">${e.duty ? "⭐ " + (lang() === "ua" ? "Моє" : "Моё") : escapeHtml(loc(e, "title"))}</span>`).join("");
      const more = evs.length > MAX_CHIPS ? `<span class="cal-more">+${evs.length - MAX_CHIPS}</span>` : "";
      cells += `<button class="cal-cell ${k === today ? "cal-today" : ""} ${k === S.day ? "cal-selected" : ""}" data-action="cal-day" data-date="${k}">
        <span class="cal-num">${d}</span>${evs.length ? `<span class="cal-chips">${chips}${more}</span>` : ""}</button>`;
    }

    const list = S.day ? map[S.day] || [] : [];
    const used = {};
    Object.values(map).forEach((arr) => arr.forEach((e) => { if (!e.duty && !e.past) used[e.department || ""] = e; }));
    const hasMine = Object.values(map).some((arr) => arr.some((e) => e.duty));
    const legend = Object.keys(used).length || hasMine
      ? `<div class="cal-legend">${Object.values(used).map((e) => `<span class="cal-leg"><i style="background:${colorOf(e)}"></i>${escapeHtml(deptName(e))}</span>`).join("")}${hasMine ? `<span class="cal-leg"><i style="background:${MY_COLOR}"></i>${myLabel()}</span>` : ""}</div>` : "";
    return `
      ${deptFilter()}
      <div class="card cal-month">
        <div class="cal-head">
          <button class="cal-title" data-action="cal-today">${escapeHtml(title)}</button>
          <span class="cal-nav">
            <button class="cal-todaybtn" data-action="cal-today">${tx("today")}</button>
            <button class="icon-btn" data-action="cal-prev" aria-label="‹">‹</button>
            <button class="icon-btn" data-action="cal-next" aria-label="›">›</button>
          </span>
        </div>
        <div class="cal-grid cal-names">${names.map((n) => `<span>${escapeHtml(n)}</span>`).join("")}</div>
        <div class="cal-grid">${cells}</div>
        ${legend}
      </div>
      ${S.day ? `
        <h3 class="section-subtitle">${formatDateHuman(S.day)}</h3>
        ${Dept.createButton(S.day)}
        <div class="stack">${list.length ? list.map((e) => row(e, S.day)).join("") : `<p class="empty-note">${tx("dayEmpty")}</p>`}</div>`
      : `<p class="empty-note">${tx("pick")}</p>`}`;
  }

  function render() {
    return toolbar() + (S.view === "list" ? listView() : monthView());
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
    else if (a === "cal-menu") { openMenu(el); return; }
    else if (a === "cal-card") S.open = S.open === el.dataset.id ? "" : el.dataset.id;
    else if (a === "cal-more") S.horizon += 60;
    else return;
    render_();
  });
  document.addEventListener("click", (ev) => {
    if (ev.target.closest && ev.target.closest("#cal-dept")) openDeptSheet();
  });
  const render_ = () => window.render();

  // свайп по месяцу влево/вправо — следующий/предыдущий месяц
  let sx = null, sy = 0;
  document.addEventListener("touchstart", (ev) => {
    if (ev.touches.length !== 1 || !ev.target.closest(".cal-month")) { sx = null; return; }
    sx = ev.touches[0].clientX; sy = ev.touches[0].clientY;
  }, { passive: true });
  document.addEventListener("touchend", (ev) => {
    if (sx === null) return;
    const t = ev.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { shift(dx < 0 ? 1 : -1); render_(); }
  }, { passive: true });

  // показать событие: ближайшая дата в списке, а прошедшее — в месяце. Возвращает метку карточки или ""
  function focus(eventId, date) {
    const e = visible().concat(Dept.events(), cloudOn() ? Groups.events() : [])
      .find((x) => x.id === eventId && canSeeVisibility(x.visibility));
    if (!e) return "";
    S.dept = "";
    const next = upcoming().filter(([, list]) => list.some((x) => x.id === eventId)).map(([d]) => d);
    const day = next.find((d) => d >= date) || next[0];
    if (day) { S.view = "list"; S.open = eventId + "|" + day; return S.open; }
    const d = new Date((date || e.date) + "T00:00:00");
    S.view = "month"; S.year = d.getFullYear(); S.month = d.getMonth(); S.day = key(S.year, S.month, d.getDate());
    return eventId + "|" + S.day;
  }

  return { render, focus };
})();
