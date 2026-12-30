/* =========================================================================
   profile.js — экран «Профиль»: одна карточка. Нажатие на имя раскрывает
   все настройки одним блоком. У руководства внизу блока — пункты управления.
   ========================================================================= */
const Profile = (function () {
  const L = {
    ru: {
      personal: "Личные данные", name: "Имя и фамилия", phone: "Телефон с кодом страны", telegram: "Имя в Telegram",
      birth: "Дата рождения", baptism: "Дата крещения",
      privacy: "Даты видите только вы. Телефон и Telegram видят также администраторы и руководитель вашего отдела.", save: "Сохранить",
      away: "Когда меня не будет", awayHint: "Нажмите на дни, когда не сможете служить. Сохраняется сразу.",
      none: "Нет дат", depts: "Мои отделы", language: "Язык", prev: "Предыдущий месяц", next: "Следующий месяц",
      manage: "Управление", settings: "Настройки общины", community: "Моя община",
      viewAs: "Вид обычного участника", viewBack: "Вернуть вид руководителя",
    },
    ua: {
      personal: "Особисті дані", name: "Імʼя та прізвище", phone: "Телефон з кодом країни", telegram: "Імʼя в Telegram",
      birth: "Дата народження", baptism: "Дата хрещення",
      privacy: "Дати бачите лише ви. Телефон і Telegram бачать також адміністратори та керівник вашого відділу.", save: "Зберегти",
      away: "Коли мене не буде", awayHint: "Натисніть на дні, коли не зможете служити. Зберігається одразу.",
      none: "Немає дат", depts: "Мої відділи", language: "Мова", prev: "Попередній місяць", next: "Наступний місяць",
      manage: "Керування", settings: "Налаштування громади", community: "Моя громада",
      viewAs: "Вигляд звичайного учасника", viewBack: "Повернути вигляд керівника",
    },
  };
  const tx = (k) => L[lang()][k];
  const state = { open: false, row: "", month: null, draft: {} };

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICONS = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1.4-3.6 4.3-5.5 7.5-5.5s6.1 1.9 7.5 5.5"/>',
    calendar: '<rect x="4" y="5.5" width="16" height="15" rx="2.2"/><path d="M4 10h16M8 3.5V7M16 3.5V7"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17-5-5-5-12 0-17Z"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16ZM10 21h4"/>',
    sync: '<path d="M19 8a8 8 0 0 0-14 1M5 16a8 8 0 0 0 14-1M19 3.500V8h-4.500M5 20.500V16h4.500"/>',
    people: '<circle cx="9" cy="8.500" r="3.5"/><path d="M2.500 19c1-3.200 3.500-4.800 6.500-4.800s5.500 1.600 6.500 4.800M16 5.500a3.300 3.300 0 0 1 0 6.200M18 14.800c1.800.7 3 2.100 3.500 4.200"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    palette: '<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.500-2.200-.6-1.500.3-2.800 2-2.800h2c2 0 3-1.200 3-3.300 0-4.800-3.800-8.700-8.500-8.700Z"/><path d="M7.500 11h.01M10 7.500h.01M14.500 7.500h.01"/>',
    link: '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
    exit: '<path d="M14 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8M10 12h10M17 8.500l3.500 3.500-3.500 3.500"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8.500-8.500M16 7l3 3"/>',
    finger: '<path d="M6 8a7 7 0 0 1 12 0M5 16c.700-1.500 1-3 1-4.500a6 6 0 0 1 12 0c0 2.500-.200 4.500-.800 6.500M9 19.500c.800-2 1.200-4.500 1.200-7.500a1.800 1.800 0 0 1 3.600 0c0 3.500-.500 6.300-1.600 8.500"/>',
    chevron: '<path d="m9 5.500 6.500 6.500L9 18.500"/>',
  };
  const icon = (n) => `<span class="pf-icon">${svg(ICONS[n])}</span>`;

  // строка блока: значок, название, значение справа
  function row(name, label, extra, attrs) {
    return `<button type="button" class="pf-row" ${attrs}>${icon(name)}<span class="pf-label">${label}</span>${extra || ""}</button>`;
  }
  const value = (v) => (v ? `<span class="pf-value">${v}</span>` : "");
  const chevron = `<span class="pf-chevron">${svg(ICONS.chevron)}</span>`;
  // раскрывающаяся строка
  function fold(id, name, label, val, body) {
    const open = state.row === id;
    return `<div class="pf-item ${open ? "is-open" : ""}">
      ${row(name, label, value(val) + chevron, `data-action="pf-row" data-row="${id}" aria-expanded="${open}"`)}
      ${open ? `<div class="pf-panel">${body()}</div>` : ""}
    </div>`;
  }

  /* ---- личные данные ---- */
  const stored = (u) => {
    const extra = cloudOn() ? Cloud.S.profile || {} : u;
    return { name: u.name || "", birth: extra.birthDate || "", baptism: extra.baptismDate || "" };
  };
  function personal(u) {
    const v = Object.assign(stored(u), state.draft);
    const c = cloudOn() ? Team.contact(u.id) : null;
    const contactField = (key, type, hint) => `
      <label class="pf-field"><span>${tx(key)}</span>
        <input class="input" type="${type}" data-pf-field="${key}" maxlength="40" placeholder="${hint}" ${c && !c.failed ? "" : "disabled"}
          value="${escapeHtml(key in state.draft ? state.draft[key] : (c && c[key]) || "")}">
      </label>`;
    const field = (key, type) => `
      <label class="pf-field"><span>${tx(key)}</span>
        <input class="input" type="${type}" data-pf-field="${key}" value="${escapeHtml(v[key])}" ${type === "date" ? `max="${today()}"` : 'maxlength="80"'}>
      </label>`;
    return `${field("name", "text")}${cloudOn() ? contactField("phone", "tel", "+420 …") + contactField("telegram", "text", "@name") : ""}${field("birth", "date")}${field("baptism", "date")}
      <button type="button" class="btn btn-primary btn-full" data-action="pf-save">${tx("save")}</button>
      <p class="pf-note">${tx("privacy")}</p>`;
  }

  /* ---- даты, когда меня не будет ---- */
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  function today() { const n = new Date(); return iso(n.getFullYear(), n.getMonth(), n.getDate()); }
  const upcoming = (u) => (u.unavailable || []).filter((x) => x >= today()).sort();

  function calendar(u) {
    const now = new Date();
    const m = state.month || (state.month = { y: now.getFullYear(), m: now.getMonth() });
    const locale = lang() === "ua" ? "uk" : "ru";
    const title = new Date(m.y, m.m, 1).toLocaleDateString(locale, { month: "long" });
    const week = [1, 2, 3, 4, 5, 6, 7].map((d) => new Date(2024, 0, d).toLocaleDateString(locale, { weekday: "short" }));
    const blanks = (new Date(m.y, m.m, 1).getDay() + 6) % 7;
    const count = new Date(m.y, m.m + 1, 0).getDate();
    const picked = new Set(u.unavailable || []);
    const atStart = m.y === now.getFullYear() && m.m === now.getMonth();
    let days = "<span></span>".repeat(blanks);
    for (let d = 1; d <= count; d++) {
      const date = iso(m.y, m.m, d);
      const on = picked.has(date);
      days += `<button type="button" class="pf-day ${on ? "is-on" : ""} ${date === today() ? "is-today" : ""}"
        data-action="pf-day" data-date="${date}" aria-pressed="${on}" ${date < today() ? "disabled" : ""}>${d}</button>`;
    }
    const list = upcoming(u).map(formatDateHuman).join(", ");
    return `
      <div class="pf-month">
        <button type="button" class="pf-arrow pf-arrow-prev" data-action="pf-month" data-step="-1" aria-label="${tx("prev")}" ${atStart ? "disabled" : ""}>${svg(ICONS.chevron)}</button>
        <strong>${title} ${m.y}</strong>
        <button type="button" class="pf-arrow" data-action="pf-month" data-step="1" aria-label="${tx("next")}">${svg(ICONS.chevron)}</button>
      </div>
      <div class="pf-days">${week.map((w) => `<span class="pf-weekday">${w}</span>`).join("")}${days}</div>
      ${list ? `<p class="pf-picked">${list}</p>` : ""}
      <p class="pf-note">${tx("awayHint")}</p>`;
  }

  /* ---- весь блок ---- */
  function render() {
    const u = currentUser();
    const cloud = cloudOn();
    const current = lang();
    const role = t("role" + u.role.charAt(0).toUpperCase() + u.role.slice(1));
    const teams = (cloud && Cloud.S.member && Cloud.S.member.teams) || [];
    const depNames = [...new Set(u.departments.concat(teams))].map((id) => shown(deptById(id))?.name).filter(Boolean);
    const requests = cloud && typeof Access !== "undefined" ? Access.count() : 0;
    const badge = requests ? `<span class="pf-count">${requests}</span>` : "";

    const head = `
      <button type="button" class="pf-head" data-action="pf-toggle" aria-expanded="${state.open}">
        <span class="profile-avatar">${cloud && Cloud.S.user ? Avatar.inner(Cloud.S.user.uid, u.name) : escapeHtml((u.name || "?").charAt(0))}</span>
        <span class="pf-who">
          <span class="profile-name">${escapeHtml(tr(u.name))}</span>
          <span class="profile-phone">${escapeHtml(u.phone)}</span>
          <span class="role-pill">${role}</span>
        </span>
        ${state.open ? "" : badge}${chevron}
      </button>`;
    if (!state.open) return `<div class="card pf ">${head}</div>`;

    const away = upcoming(u);
    const manager = ["owner", "admin", "secretary", "pastor", "presbyter"].includes(u.role);
    const communityName = cloud && Cloud.S.community ? escapeHtml(Cloud.S.community.name) : "";
    const communityRow = cloud
      ? row("people", tx(manager ? "settings" : "community"), badge + value(manager ? "" : communityName) + chevron, 'data-action="cm-open-settings"')
      : "";
    const adminRows = cloud && manager
      ? communityRow + Perms.row() + Admin.button() + Admin.designButton()
      : "";
    const gas = !cloud && isAdminUser()
      ? fold("gas", "link", t("gasUrlLabel"), "", () => `
          <input type="url" id="gas-url-input" class="input" placeholder="https://script.google.com/..." value="${escapeHtml(Data.get().settings.gasUrl || "")}">
          <button type="button" class="btn btn-primary btn-full" data-action="save-gas-url">${tx("save")}</button>
          <p class="pf-note">${t("gasUrlHint")}</p>`)
      : "";

    return `
      <div class="card pf is-open">
        ${head}
        <div class="pf-group">
          ${fold("personal", "user", tx("personal"), "", () => personal(u))}
          ${fold("away", "calendar", tx("away"), away.length ? String(away.length) : tx("none"), () => calendar(u))}
          ${depNames.length ? `<div class="pf-row pf-static">${icon("grid")}<span class="pf-label">${tx("depts")}</span>${value(escapeHtml(depNames.join(", ")))}</div>` : ""}
        </div>
        <div class="pf-group">
          <div class="pf-row pf-static">${icon("globe")}<span class="pf-label">${tx("language")}</span>
            <span class="pf-seg">${[["ru", "RU"], ["ua", "UA"]].map(([id, text]) =>
              `<button type="button" class="${current === id ? "active" : ""}" aria-pressed="${current === id}" data-action="set-language" data-lang="${id}">${text}</button>`).join("")}</span>
          </div>
          ${cloud ? Avatar.block() : ""}
          ${cloud ? Access.security() + Gcal.block() + (manager ? Gcal.adminRow() : "") + Push.block() + Badge.block() : ""}
          ${cloud && !manager ? communityRow : ""}
        </div>
        ${canViewAsMember() ? `<div class="pf-group">${row("user", tx(viewMasked() ? "viewBack" : "viewAs"), "", `data-view-toggle="${viewMasked() ? "off" : "on"}"`)}</div>` : ""}
        ${adminRows || gas ? `<div class="pf-group"><p class="pf-group-title">${tx("manage")}</p>${adminRows}${gas}</div>` : ""}
        <div class="pf-group">
          ${row("exit", cloud ? Cloud.logoutText() : t("logout"), "", `data-action="${cloud ? "cm-logout" : "logout"}"`).replace("pf-row", "pf-row pf-exit")}
        </div>
      </div>`;
  }

  /* ---- действия ---- */
  function close() { state.open = false; state.row = ""; state.month = null; state.draft = {}; }

  async function save() {
    const u = currentUser();
    const v = Object.assign(stored(u), state.draft);
    const name = v.name.trim();
    if (!name) { toast(t("fillRequired")); return; }
    try {
      if (cloudOn()) {
        await Cloud.savePersonal({ birthDate: v.birth, baptismDate: v.baptism });
        if (name !== u.name) await Cloud.saveName(name);
        if ("phone" in state.draft || "telegram" in state.draft) {
          const c = Team.contact(u.id) || {};
          await Team.saveOwn(Object.assign({ phone: c.phone, telegram: c.telegram }, state.draft));
        }
      } else {
        Object.assign(Data.get().users.find((x) => x.id === u.id), { name, birthDate: v.birth, baptismDate: v.baptism });
        Data.save();
      }
      state.draft = {};
      state.row = "";
      toast(t("savedOk"));
      window.render();
    } catch (e) { console.warn(e); toast(e.message); }
  }

  function toggleDay(date) {
    const u = currentUser();
    const list = (u.unavailable || []).slice();
    const i = list.indexOf(date);
    if (i < 0) list.push(date); else list.splice(i, 1);
    u.unavailable = list.sort();
    if (cloudOn()) Cloud.saveUnavailable(list).catch((e) => { console.warn(e); toast(e.message); });
    else Data.save();
    window.render();
  }

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest('[data-action^="pf-"]');
    if (!el) return;
    const a = el.dataset.action;
    if (a === "pf-save") { save(); return; }
    if (a === "pf-day") { toggleDay(el.dataset.date); return; }
    if (a === "pf-toggle") { if (state.open) close(); else state.open = true; }
    if (a === "pf-row") { state.row = state.row === el.dataset.row ? "" : el.dataset.row; state.draft = {}; }
    if (a === "pf-month") {
      const d = new Date(state.month.y, state.month.m + Number(el.dataset.step), 1);
      state.month = { y: d.getFullYear(), m: d.getMonth() };
    }
    window.render();
  });
  // введённое не пропадает, если экран перерисуется до нажатия «Сохранить»
  document.addEventListener("input", (ev) => {
    const key = ev.target.dataset && ev.target.dataset.pfField;
    if (key) state.draft[key] = ev.target.value;
  });

  // значок аккаунта вверху открывает профиль сразу развёрнутым
  const expand = () => { state.open = true; };
  return { render, close, expand, row, value, chevron, title: () => tx("community") };
})();
