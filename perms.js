/* =========================================================================
   perms.js — «Права доступу»: галочки «Бачить / Редагує» для ролей.
   Хранится только отличие от обычных прав: communities/{id}/settings/perms
   = { роль: { "раздел_v|e": true|false } }. Владелец, администратор и пастор
   всегда имеют обычный полный доступ — чтобы никто не закрыл себя сам.
   «Редагує» проверяется и в firestore.rules, «Бачить» только скрывает раздел.
   ========================================================================= */
const Perms = (function () {
  const L = {
    ru: { title: "Права доступа", role: "Роль", see: "Видит", edit: "Изменяет", ro: "Только просмотр. Менять могут администратор и пастор.",
      note: "Владелец, администратор и пастор всегда имеют полный доступ. «Видит» скрывает раздел в приложении, но не закрывает данные в базе.",
      departments: "Раздел «Отделы»", events: "Мероприятия отделов", plans: "Планы служения", roster: "График отдела", materials: "Материалы", news: "Объявления отдела", photos: "Фото отделов", info: "Название и описание отдела", duty: "График служения общины", program: "План богослужения", gpage: "Страница и фото группы", gpeople: "Добавление людей", gDept: "Отделы", gDuty: "Служение", gGroups: "Домашние группы", gApp: "Приложение", cards: "Карточки на главной", calendar: "Календарь", team: "Команда",
      member: "Участник", volunteer: "Служитель", leader: "Руководитель отдела", secretary: "Секретарь", presbyter: "Пресвитер", own: "свой отдел", fail: "Не сохранено. Проверьте, опубликованы ли новые правила." },
    ua: { title: "Права доступу", role: "Роль", see: "Бачить", edit: "Редагує", ro: "Лише перегляд. Змінювати можуть адміністратор і пастор.",
      note: "Власник, адміністратор і пастор завжди мають повний доступ. «Бачить» ховає розділ у застосунку, але не закриває дані в базі.",
      departments: "Розділ «Відділи»", events: "Заходи відділів", plans: "Плани служіння", roster: "Графік відділу", materials: "Матеріали", news: "Оголошення відділу", photos: "Фото відділів", info: "Назва та опис відділу", duty: "Графік служіння громади", program: "План богослужіння", gpage: "Сторінка та фото групи", gpeople: "Додавання людей", gDept: "Відділи", gDuty: "Служіння", gGroups: "Домашні групи", gApp: "Застосунок", cards: "Картки на головній", calendar: "Календар", team: "Команда",
      member: "Учасник", volunteer: "Служитель", leader: "Керівник відділу", secretary: "Секретар", presbyter: "Пресвітер", own: "свій відділ", fail: "Не збережено. Перевірте, чи опубліковані нові правила." },
  };
  const tx = (k) => L[lang()][k];
  const FULL = ["owner", "admin", "pastor"], ROLES = ["member", "volunteer", "leader", "secretary", "presbyter"];
  // раздел: есть ли галочки «видит» / «изменяет», и у кого это разрешено обычно
  const boss = (r) => r === "presbyter", deptE = (r) => r === "leader" || r === "presbyter", dutyE = (r) => r === "secretary" || r === "presbyter";
  const dept = (id) => ({ id, e: deptE, own: true });
  const ROWS = [
    { head: "gDept" }, { id: "departments", v: () => true }, dept("events"), dept("plans"), dept("roster"), dept("materials"), dept("news"), dept("photos"), dept("info"),
    { head: "gDuty" }, { id: "duty", v: () => true, e: dutyE }, { id: "program", e: dutyE },
    { head: "gGroups" }, { id: "gpage", e: () => false }, { id: "gpeople", e: () => false },
    { head: "gApp" }, { id: "cards", e: boss }, { id: "calendar", v: () => true }, { id: "team", v: (r) => r === "leader" || r === "presbyter" },
  ];
  let data = {}, watched = "", unsub = null, shown = "member";
  const me = () => (cloudOn() ? Cloud.S.member : null);
  const ref = () => firebase.firestore().doc(`communities/${Cloud.S.community.id}/settings/perms`);

  function watch() {
    const key = me() && Cloud.S.community ? Cloud.S.community.id + ":" + Cloud.S.user.uid : "";
    if (key === watched) return;
    if (unsub) unsub();
    watched = key; data = {}; unsub = null;
    if (key) unsub = ref().onSnapshot((s) => { data = s.exists ? s.data() : {}; paint(); render(); }, (e) => console.warn(e));
  }

  // def — обычное право; галочка в настройках его перекрывает
  function can(key, def) {
    watch();
    if (!me()) return def;
    const role = effRole(me().role);
    if (FULL.includes(role)) return def;
    const v = (data[role] || {})[key];
    return typeof v === "boolean" ? v : def;
  }

  const mayOpen = () => !!me() && FULL.concat("leader").includes(effRole(me().role));
  const mayEdit = () => !!me() && FULL.includes(effRole(me().role));
  const row = () => (mayOpen() ? Profile.row("sliders", tx("title"), Profile.chevron, 'data-action="pm-open"') : "");

  function box(r, x, kind) {
    if (!x[kind]) return `<span class="pm-none">—</span>`;
    const stored = (data[r] || {})[x.id + "_" + kind], on = typeof stored === "boolean" ? stored : x[kind](r);
    return `<input type="checkbox" data-pm="${x.id}_${kind}" aria-label="${tx(x.id)}: ${tx(kind === "v" ? "see" : "edit")}" ${on ? "checked" : ""} ${mayEdit() ? "" : "disabled"}>`;
  }
  const table = () => `<div class="th-chips">${ROLES.map((r) => `<button type="button" class="th-chip ${r === shown ? "active" : ""}" data-action="pm-role" data-role="${r}">${tx(r)}</button>`).join("")}</div>
    <div class="pm-row pm-head"><span></span><span>${tx("see")}</span><span>${tx("edit")}</span></div>
    ${ROWS.map((x) => x.head ? `<p class="pm-group">${tx(x.head)}</p>` : `<div class="pm-row"><span>${tx(x.id)}${shown === "leader" && x.own ? ` <small>(${tx("own")})</small>` : ""}</span>${box(shown, x, "v")}${box(shown, x, "e")}</div>`).join("")}
    <p class="th-sub">${mayEdit() ? tx("note") : tx("ro")}</p>`;
  function paint() { const el = document.getElementById("pm-root"); if (el) el.innerHTML = table(); }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest('[data-action="pm-open"], [data-action="pm-role"]');
    if (!b) return;
    if (b.dataset.action === "pm-open") return openModal(`<h2 class="modal-title">${tx("title")}</h2><div id="pm-root">${table()}</div>`);
    shown = b.dataset.role; paint();
  });
  document.addEventListener("change", (e) => {
    const el = e.target, key = el.dataset && el.dataset.pm;
    if (!key || !mayEdit()) return;
    const [id, kind] = key.split("_"), x = ROWS.find((y) => y.id === id);
    // совпадает с обычным правом — настройку удаляем (у руководителя остаётся «свой отдел»)
    const value = el.checked === x[kind](shown) ? firebase.firestore.FieldValue.delete() : el.checked;
    ref().set({ [shown]: { [key]: value } }, { merge: true }).catch((err) => { console.warn(err); toast(tx("fail")); paint(); });
  });

  return { can, row };
})();
