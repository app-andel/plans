/* =========================================================================
   team.js — команда отдела и связь с людьми.
   Участников отдела добавляет и убирает администратор (поле members/{uid}.teams).
   Поле departments по-прежнему означает «каким отделом руководит».
   Телефон и Telegram лежат в contacts/{uid}: по правилам их читают только сам человек,
   администраторы и руководитель отдела, в команде которого он состоит.
   ========================================================================= */
const Team = (function () {
  const L = {
    ru: {
      team: "Команда", empty: "В команде пока никого.", add: "Добавить человека", addTitle: "Кого добавить", nobody: "Все участники уже в команде.",
      added: "Добавлен(а)", remove: "Убрать из команды", sure: "Убрать этого человека из команды?", leader: "Руководитель",
      only: "Список команды видят руководитель отдела и администраторы.", call: "Позвонить", mail: "Письмо", noPhone: "Телефон и Telegram пока не указаны.",
      loading: "Загружаю контакты…", failed: "Не удалось загрузить контакты.", away: "Не сможет:",
      structure: "Структура отделов", myTeam: "Моя команда", leaders: "Руководитель", noLeader: "руководителя нет", people: "чел.", noDepts: "Отделов пока нет.",
      churches: "церквей", homeChurches: "Домашние церкви", depts: "Отделы", noGroups: "Домашних церквей пока нет. Они добавляются в админ-панели.",
      addLead: "Добавить руководителя", addLeadTitle: "Кого назначить руководителем", makeLead: "Назначить руководителем", dropLead: "Снять с руководства", noOne: "Никого нет.",
    },
    ua: {
      team: "Команда", empty: "У команді поки нікого.", add: "Додати людину", addTitle: "Кого додати", nobody: "Усі учасники вже в команді.",
      added: "Додано", remove: "Прибрати з команди", sure: "Прибрати цю людину з команди?", leader: "Керівник",
      only: "Список команди бачать керівник відділу та адміністратори.", call: "Подзвонити", mail: "Лист", noPhone: "Телефон і Telegram ще не вказані.",
      loading: "Завантажую контакти…", failed: "Не вдалося завантажити контакти.", away: "Не зможе:",
      structure: "Структура відділів", myTeam: "Моя команда", leaders: "Керівник", noLeader: "керівника немає", people: "осіб", noDepts: "Відділів поки немає.",
      churches: "церков", homeChurches: "Домашні церкви", depts: "Відділи", noGroups: "Домашніх церков поки немає. Вони додаються в адмін-панелі.",
      addLead: "Додати керівника", addLeadTitle: "Кого призначити керівником", makeLead: "Призначити керівником", dropLead: "Зняти з керівництва", noOne: "Нікого немає.",
    },
  };
  const tx = (k) => L[lang()][k];
  const path = () => `communities/${Cloud.S.community.id}`;
  let cache = {}, cacheOwner = "", open = "", openDept = "", openGroups = false;

  // контакты человека: undefined — ещё грузятся, {failed} — нет доступа или сети
  function contact(uid) {
    const me = Cloud.S.user.uid;
    if (cacheOwner !== me) { cache = {}; cacheOwner = me; }
    if (!(uid in cache)) { cache[uid] = undefined; load(uid); }
    return cache[uid];
  }
  async function load(uid) {
    try {
      const s = await firebase.firestore().doc(`${path()}/contacts/${uid}`).get();
      cache[uid] = Object.assign({ phone: "", telegram: "" }, s.exists ? s.data() : {});
    } catch (e) { console.warn(e); cache[uid] = { phone: "", telegram: "", failed: true }; }
    const a = document.activeElement;
    if (!(a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName))) render();
  }

  const cleanPhone = (v) => String(v || "").replace(/[^+0-9 ()-]/g, "").trim().slice(0, 30);
  const cleanTelegram = (v) => String(v || "").trim().replace(/^(https?:\/\/)?t\.me\//i, "").replace(/^@/, "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 40);
  async function saveOwn(data) {
    const uid = Cloud.S.user.uid;
    const value = { phone: cleanPhone(data.phone), telegram: cleanTelegram(data.telegram) };
    await firebase.firestore().doc(`${path()}/contacts/${uid}`).set(value);
    cache[uid] = value;
  }

  /* ---- экран команды ---- */
  const byName = (a, b) => String(a.name).localeCompare(String(b.name));
  // «dep» — это id отдела или id домашней церкви. Руководитель отдела: роль leader + departments.
  // Руководитель домашней церкви: id в поле groupLeads, участник: id в поле teams.
  const isGroup = (id) => (Data.get().homeGroups || []).some((g) => g.id === id);
  const leads = (m, dep) => isGroup(dep) ? (m.groupLeads || []).includes(dep) : m.role === "leader" && (m.departments || []).includes(dep);
  function canSee(id) {
    const me = Cloud.S.member;
    if (!me) return false;
    if (!isGroup(id)) return Dept.canManage(id);
    return isAdminUser() || (!viewMasked() && me.role !== "member" && (me.groupLeads || []).includes(id));
  }
  const inTeam = (m, dep) => (m.teams || []).includes(dep);
  const people = (dep) => Cloud.S.members.filter((m) => leads(m, dep) || inTeam(m, dep))
    .sort((a, b) => leads(b, dep) - leads(a, dep) || byName(a, b));

  function actions(m) {
    const c = contact(m.id);
    const phone = c ? cleanPhone(c.phone) : "";
    const digits = phone.replace(/\D/g, "").replace(/^00/, "");
    const nick = c ? cleanTelegram(c.telegram) : "";
    const email = String(m.email || "");
    const link = (href, label, web) => `<a class="tm-act" href="${escapeHtml(href)}" ${web ? 'target="_blank" rel="noopener"' : ""}>${label}</a>`;
    const links = [];
    if (digits) links.push(link("tel:" + phone.replace(/[^+0-9]/g, ""), tx("call")), link("https://wa.me/" + digits, "WhatsApp", true));
    if (nick || digits) links.push(link("https://t.me/" + (nick || "+" + digits), "Telegram", true));
    if (email) {
      links.push(link("https://calendar.google.com/calendar/render?action=TEMPLATE&text=Google%20Meet&add=" + encodeURIComponent(email), "Google Meet", true));
      links.push(link("mailto:" + encodeURIComponent(email).replace("%40", "@"), tx("mail")));
    }
    const note = !c ? tx("loading") : c.failed ? tx("failed") : !digits && !nick ? tx("noPhone") : "";
    return `<div class="tm-actions">${links.join("")}</div>${note ? `<p class="pf-note">${note}</p>` : ""}`;
  }

  function person(m, dep) {
    const isOpen = open === m.id;
    const today = new Date().toLocaleDateString("sv");
    const away = (m.unavailable || []).filter((d) => d >= today).sort().slice(0, 4).map(formatDateHuman).join(", ");
    const write = PrivateChat.allowed(m.id);
    return `<div class="pf-item${write ? " has-msg" : ""}">
      ${write ? `<button type="button" class="cl-msg" data-cl="dm" data-uid="${escapeHtml(m.id)}" aria-label="✉">✉</button>` : ""}
      <button type="button" class="pf-row" data-action="tm-open" data-uid="${escapeHtml(m.id)}" aria-expanded="${isOpen}">
        <span class="tm-avatar">${escapeHtml(String(m.name || "?").charAt(0))}</span>
        <span class="pf-label">${escapeHtml(m.name)}</span>
        ${leads(m, dep) ? `<span class="role-pill">${tx("leader")}</span>` : ""}${Profile.chevron}
      </button>
      ${isOpen ? `<div class="pf-panel">
        <p class="pf-note tm-email">${escapeHtml(m.email)}</p>
        ${away ? `<p class="pf-note">${tx("away")} ${away}</p>` : ""}
        ${actions(m)}
        ${isAdminUser() && isGroup(dep) ? (leads(m, dep)
          ? `<button type="button" class="tm-remove" data-action="tm-lead-off" data-uid="${escapeHtml(m.id)}" data-dept="${escapeHtml(dep)}">${tx("dropLead")}</button>`
          : `<button type="button" class="btn btn-ghost btn-full" data-action="tm-lead-on" data-uid="${escapeHtml(m.id)}" data-dept="${escapeHtml(dep)}">${tx("makeLead")}</button>`) : ""}
        ${isAdminUser() && inTeam(m, dep) ? `<button type="button" class="tm-remove" data-action="tm-remove" data-uid="${escapeHtml(m.id)}" data-dept="${escapeHtml(dep)}">${tx("remove")}</button>` : ""}
      </div>` : ""}
    </div>`;
  }

  function view(dep) {
    if (!canSee(dep)) return `<p class="empty-note">${tx("only")}</p>`;
    // состав домашней группы виден только внутри самой группы
    const list = isGroup(dep) ? people(dep).filter((m) => leads(m, dep)) : people(dep);
    return `
      ${isAdminUser() && isGroup(dep) && !list.length ? `<button type="button" class="btn btn-primary btn-full" data-action="tm-lead-add" data-dept="${escapeHtml(dep)}">${tx("addLead")}</button>` : ""}
      ${isAdminUser() ? `<button type="button" class="btn btn-primary btn-full" ${isGroup(dep) ? "hidden" : ""} data-action="tm-add" data-dept="${escapeHtml(dep)}">${tx("add")}</button>` : ""}
      ${list.length ? `<div class="card pf"><p class="pf-group-title">${tx("team")}: ${list.length}</p><div>${list.map((m) => person(m, dep)).join("")}</div></div>` : `<p class="empty-note">${tx("empty")}</p>`}`;
  }

  /* ---- вкладка «Команда» внизу: руководитель видит свою команду, администратор — все отделы ---- */
  function card(d) {
    const isOpen = openDept === d.id;
    const heads = Cloud.S.members.filter((m) => leads(m, d.id)).map((m) => m.name).sort();
    const sub = [d.extra, heads.length ? tx("leaders") + ": " + heads.map(escapeHtml).join(", ") : tx("noLeader"), isGroup(d.id) ? "" : `${people(d.id).length} ${tx("people")}`].filter(Boolean).join(" · ");
    return `<div>
      <div class="card pf tm-dept-head"><button type="button" class="pf-row" data-action="tm-dept" data-dept="${escapeHtml(d.id)}" aria-expanded="${isOpen}">
        <span class="dept-icon">${UiIcons.face(d)}</span>
        <span class="pf-label">${escapeHtml(d.name)}<span class="tm-sub">${sub}</span></span>${Profile.chevron}
      </button></div>
      ${isOpen ? `<div class="tm-dept-body">${view(d.id)}</div>` : ""}
    </div>`;
  }
  function groupItems() {
    return (Data.get().homeGroups || []).filter((g) => canSee(g.id)).map((g) => ({
      id: g.id, icon: "🏠", name: loc(g, "district") || g.id, extra: [loc(g, "day"), g.time].filter(Boolean).join(", "),
    }));
  }
  // вкладка «Команда» внутри отдела «Домашние церкви»: список церквей, у каждой руководители и участники
  function groupsView() {
    const list = groupItems();
    if (!Cloud.S.member || !list.length) return `<p class="empty-note">${isAdminUser() ? tx("noGroups") : tx("only")}</p>`;
    return `<div class="tm-dept-body">${list.map(card).join("")}</div>`;
  }

  function tab() {
    if (!Cloud.S.member) return `<p class="empty-note">${tx("only")}</p>`;
    const admin = isAdminUser();
    const deps = Dept.manageable().map(shown).map((d) => ({ id: d.id, icon: d.icon, name: d.name, extra: "" }));
    const groups = groupItems();
    const all = deps.concat(groups);
    const title = `<h2 class="section-title">${admin ? tx("structure") : tx("myTeam")}</h2>`;
    if (!all.length) return title + `<p class="empty-note">${admin ? tx("noDepts") : tx("empty")}</p>`;

    // у руководителя только одна команда — сразу показываем её
    if (!admin && all.length === 1) {
      const d = all[0];
      return `${title}<div class="tm-dept-title"><span class="dept-icon">${UiIcons.face(d)}</span><h3 class="dept-link-title">${escapeHtml(d.name)}</h3></div>${view(d.id)}`;
    }

    const section = (label, list, emptyText) => `${label ? `<h3 class="section-subtitle">${label}</h3>` : ""}${list.length ? `<div class="stack">${list.map(card).join("")}</div>` : emptyText ? `<p class="empty-note">${emptyText}</p>` : ""}`;
    // все домашние церкви — одним блоком: раскрыл, увидел список, нажал на нужную — руководители и участники
    const groupsBlock = () => {
      if (!groups.length) return admin ? `<h3 class="section-subtitle">${tx("homeChurches")}</h3><p class="empty-note">${tx("noGroups")}</p>` : "";
      return `<div class="stack"><div>
        <div class="card pf tm-dept-head"><button type="button" class="pf-row" data-action="tm-groups" aria-expanded="${openGroups}">
          <span class="dept-icon">🏠</span>
          <span class="pf-label">${tx("homeChurches")}<span class="tm-sub">${groups.length} ${tx("churches")}</span></span>${Profile.chevron}
        </button></div>
        ${openGroups ? `<div class="tm-dept-body">${groups.map(card).join("")}</div>` : ""}
      </div></div>`;
    };
    return title
      + section(admin || deps.length ? tx("depts") : "", deps, admin ? tx("noDepts") : "")
      + groupsBlock();
  }

  /* ---- добавить и убрать (администратор) ---- */
  function openAdd(dep, asLead) {
    // руководителем домашней церкви назначают только тех, у кого уже роль руководителя
    const rest = Cloud.S.members.filter((m) => asLead ? !leads(m, dep) : !inTeam(m, dep) && !leads(m, dep)).sort(byName);
    openModal(`
      <h2 class="modal-title">${tx(asLead ? "addLeadTitle" : "addTitle")}</h2>
      ${rest.length ? `<div class="card pf">${rest.map((m) => `<div class="pf-item">
        <button type="button" class="pf-row" data-action="${asLead ? "tm-pick-lead" : "tm-pick"}" data-uid="${escapeHtml(m.id)}" data-dept="${escapeHtml(dep)}">
          <span class="tm-avatar">${escapeHtml(String(m.name || "?").charAt(0))}</span>
          <span class="pf-label">${escapeHtml(m.name)}<span class="tm-sub">${escapeHtml(m.email)}</span></span>
          <span class="tm-plus">+</span>
        </button></div>`).join("")}</div>` : `<p class="empty-note">${tx("nobody")}</p>`}`);
  }
  function setLead(uid, dep, add) {
    const field = firebase.firestore.FieldValue;
    return firebase.firestore().doc(`${path()}/members/${uid}`).update({ groupLeads: add ? field.arrayUnion(dep) : field.arrayRemove(dep) });
  }
  function setTeam(uid, dep, add) {
    const field = firebase.firestore.FieldValue;
    return firebase.firestore().doc(`${path()}/members/${uid}`).update({ teams: add ? field.arrayUnion(dep) : field.arrayRemove(dep) });
  }

  document.addEventListener("click", async (ev) => {
    const el = ev.target.closest('[data-action^="tm-"]');
    if (!el) return;
    const { action, uid, dept } = el.dataset;
    try {
      if (action === "tm-groups") {
        openGroups = !openGroups;
        open = "";
        render();
      } else if (action === "tm-dept") {
        openDept = openDept === dept ? "" : dept;
        open = "";
        render();
      } else if (action === "tm-open") {
        open = open === uid ? "" : uid;
        if (open) delete cache[uid]; // берём свежие контакты
        render();
      } else if (action === "tm-add") {
        if (isAdminUser()) openAdd(dept);
      } else if (action === "tm-lead-add") {
        if (isAdminUser()) openAdd(dept, true);
      } else if (action === "tm-pick-lead") {
        el.disabled = true;
        await setLead(uid, dept, true);
        toast(tx("added"));
        openAdd(dept, true);
      } else if (action === "tm-lead-on") {
        if (isAdminUser()) await setLead(uid, dept, true);
      } else if (action === "tm-lead-off") {
        if (isAdminUser() && confirm(tx("dropLead") + "?")) await setLead(uid, dept, false);
      } else if (action === "tm-pick") {
        el.disabled = true;
        await setTeam(uid, dept, true);
        toast(tx("added"));
        openAdd(dept);
      } else if (action === "tm-remove") {
        if (confirm(tx("sure"))) await setTeam(uid, dept, false);
      }
    } catch (e) { console.warn(e); el.disabled = false; toast(e.message); }
  });

  return { view, tab, groupsView, contact, saveOwn };
})();
