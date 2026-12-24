/* =========================================================================
   notify.js — колокольчик в шапке: всё новое в одном списке.
   Чат моих команд, молитвенные нужды, заявки и пожелания (администраторам),
   новые объявления и мероприятия. Работает, пока приложение открыто (не push).
   Что уже прочитано, запоминается на этом телефоне.
   ========================================================================= */
const Notify = (function () {
  const L = {
    ru: { title: "Уведомления", empty: "Пока ничего нового.", chat: "Чат", prayer: "Просят о молитве", anon: "Аноним", join: "Заявка на вступление", wish: "Пожелание", ann: "Объявление", material: "Материал", event: "Мероприятие" },
    ua: { title: "Сповіщення", empty: "Поки нічого нового.", chat: "Чат", prayer: "Просять про молитву", anon: "Анонім", join: "Заявка на вступ", wish: "Побажання", ann: "Оголошення", material: "Матеріал", event: "Захід" },
  };
  const tx = (k) => L[lang()][k];
  const KEY = "church_app_notify_v1:";
  const SETTLE = 15000; // при самом первом запуске всё загруженное считаем уже виденным
  const ADMINS = ["owner", "admin", "pastor", "presbyter"];
  const esc = (s) => escapeHtml(String(s == null ? "" : s));

  let subKey = "", unsubs = [], chats = {}, personal = [], groups = {}, joins = [], wishes = [];

  const active = () => typeof Cloud !== "undefined" && cloudOn() && !!Cloud.S.member && !!Cloud.S.community;
  const myDepts = () => Array.from(new Set((Cloud.S.member.departments || []).concat(Cloud.S.member.teams || []))).sort();

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY + Cloud.S.user.uid));
      if (s) return s;
    } catch (e) { /* пусто */ }
    return save({ read: Date.now() - 3 * 864e5, since: Date.now(), known: {} });
  }
  function save(s) {
    try { localStorage.setItem(KEY + Cloud.S.user.uid, JSON.stringify(s)); } catch (e) { /* без сохранения */ }
    return s;
  }

  /* ---- подписки: перезапускаются, когда меняются человек, роль или команды ---- */
  function subscribe() {
    const key = active() ? [Cloud.S.community.id, Cloud.S.user.uid, effRole(Cloud.S.member.role), myDepts().join(), (Cloud.S.member.groupLeads || []).join(), (Data.get().homeGroups || []).map((g) => g.id).join()].join("|") : "";
    if (key === subKey) return;
    unsubs.forEach((f) => f());
    unsubs = []; chats = {}; personal = []; groups = {}; joins = []; wishes = [];
    subKey = key;
    if (!key) return;
    const base = firebase.firestore().doc(`communities/${Cloud.S.community.id}`);
    const listen = (q, set) => unsubs.push(q.onSnapshot((s) => {
      set(s.docs.map((d) => Object.assign({ id: d.id }, d.data())));
      paint();
    }, (e) => console.warn(e)));
    myDepts().forEach((id) => listen(base.collection(`deptChats/${id}/messages`).orderBy("ts", "desc").limit(10), (list) => { chats[id] = list; }));
    listen(base.collection("privateChats").where("p", "array-contains", Cloud.S.user.uid), (list) => { personal = list; });
    Groups.watch((key, list) => { groups[key] = list; render(); }).forEach((f) => unsubs.push(f));
    if (ADMINS.includes(effRole(Cloud.S.member.role))) {
      listen(base.collection("joinRequests"), (list) => { joins = list.filter((r) => r.status === "pending"); });
      listen(base.collection("feedback").orderBy("ts", "desc").limit(20), (list) => { wishes = list; });
    }
  }

  function deptName(id) {
    const d = (Data.get().departments || []).find((x) => x.id === id);
    if (!d) return "";
    try { return (Cloud.dept(d) || d).name; } catch (e) { return d.name; }
  }

  function items() {
    if (!active()) return [];
    const uid = Cloud.S.user.uid, out = [], state = load();
    let changed = false;
    // у объявлений и мероприятий нет точного времени создания: запоминаем, когда увидели впервые
    const firstSeen = (id) => {
      if (!(id in state.known)) {
        state.known[id] = Date.now() - state.since < SETTLE ? 0 : Date.now();
        changed = true;
      }
      return state.known[id];
    };

    Object.keys(chats).forEach((dep) => {
      const last = chats[dep].find((m) => m.uid !== uid); // по одной строке на отдел
      if (!last) return;
      const count = chats[dep].filter((m) => m.uid !== uid && m.ts > state.read).length;
      out.push({ icon: "💬", head: `${tx("chat")}: ${deptName(dep)}${count > 1 ? " (" + count + ")" : ""}`, text: `${last.name}: ${last.text}`, ts: last.ts, attr: `data-nt="chat" data-dept="${esc(dep)}"` });
    });
    personal.filter((c) => c.from !== uid).forEach((c) => {
      const who = PrivateChat.person(c.from);
      out.push({ icon: "🔒", head: `${tx("chat")}: ${who.name}`, text: "", ts: c.ts, attr: `data-nt="dm" data-uid="${esc(c.from)}"` });
    });
    Object.values(groups).flat().forEach((x) => out.push({ icon: x.icon, head: x.head, text: x.text, ts: x.ts, attr: `data-gr="home-open" data-g="${esc(x.g)}"` }));
    Materials.all().filter((m) => m.by !== uid).slice(0, 10).forEach((m) => out.push({ icon: "📚", head: `${tx("material")}: ${deptName(m.dept)}`, text: m.title, ts: m.ts, attr: `data-nt="material" data-dept="${esc(m.dept)}"` }));
    Prayers.waiting().forEach((p) => out.push({ icon: "🙏", head: tx("prayer"), text: `${p.name || tx("anon")}: ${p.text}`, ts: p.created, attr: 'data-nt="home"' }));
    joins.forEach((r) => out.push({ icon: "👋", head: tx("join"), text: `${r.first || ""} ${r.last || ""}`, ts: r.created, attr: 'data-action="ac-open-profile"' }));
    wishes.forEach((w) => out.push({ icon: "💡", head: tx("wish"), text: `${w.anonymous ? tx("anon") : w.name}: ${w.text}`, ts: w.ts, attr: 'data-sp="wishes"' }));

    Data.get().announcements.concat(typeof Dept !== "undefined" ? Dept.announcements() : [])
      .filter((a) => (a.visibility === "public" || hasAtLeast("member")) && !annExpired(a))
      .forEach((a) => {
        const ts = firstSeen("a:" + (a.id || a.title));
        out.push({ icon: "📣", head: tx("ann"), text: loc(a, "title"), ts, attr: 'data-nt="home"' });
      });
    const today = new Date().toLocaleDateString("sv-SE");
    Dept.events()
      .filter((e) => canSeeVisibility(e.visibility) && !String(e.id).startsWith("ann_"))
      .forEach((e) => {
        const ts = firstSeen("e:" + e.id);
        const date = Repeat.current(e, new Date());
        if (date >= today) out.push({ icon: "📅", head: tx("event"), text: `${loc(e, "title")} · ${formatDateHuman(date)}`, ts, attr: 'data-nt="calendar"' });
      });

    if (changed) save(state);
    return out.filter((x) => x.ts > 0).sort((a, b) => b.ts - a.ts)
      .map((x) => Object.assign(x, { fresh: x.ts > state.read }));
  }

  const count = () => items().filter((x) => x.fresh).length;

  function paint() {
    const btn = document.getElementById("header-bell");
    if (!btn) return;
    btn.hidden = !active();
    let badge = btn.querySelector(".nav-badge");
    if (!badge) { badge = document.createElement("span"); badge.className = "nav-badge"; btn.appendChild(badge); }
    const n = count();
    badge.textContent = n > 99 ? "99+" : n;
    badge.hidden = !n;
    btn.title = tx("title");
    btn.setAttribute("aria-label", tx("title") + (n ? ": " + n : ""));
    if (window.Badge) Badge.update();
  }

  // вызывается после каждой отрисовки
  function refresh() { subscribe(); paint(); }

  function open() {
    const list = items().slice(0, 30);
    openModal(`
      <h2 class="modal-title">${tx("title")}</h2>
      <div class="nt-list">
        ${list.length ? list.map((x) => `
          <button type="button" class="nt-row${x.fresh ? " fresh" : ""}" ${x.attr}>
            <span class="nt-icon">${x.icon}</span>
            <span class="nt-body">
              <span class="nt-head">${esc(x.head)}</span>
              <span class="nt-text">${esc(x.text)}</span>
              <span class="nt-when">${new Date(x.ts).toLocaleDateString(lang() === "ua" ? "uk-UA" : "ru-RU", { day: "numeric", month: "short" })}</span>
            </span>
          </button>`).join("") : `<p class="empty-note">${tx("empty")}</p>`}
      </div>`);
    const state = load();
    state.read = Date.now();
    save(state);
    paint();
  }

  document.addEventListener("click", (ev) => {
    if (ev.target.closest("#header-bell")) { open(); return; }
    const row = ev.target.closest("[data-nt]");
    if (!row) return;
    closeModal();
    if (row.dataset.nt === "dm") return Chats.openDm(row.dataset.uid);
    if (row.dataset.nt === "chat" || row.dataset.nt === "material") {
      AppState.tab = "departments";
      AppState.activeDepartment = row.dataset.dept;
      AppState.deptSubtab = row.dataset.nt === "chat" ? "chat" : "materials";
    } else {
      AppState.tab = row.dataset.nt;
      AppState.activeDepartment = null;
    }
    render();
  });

  return { refresh, count };
})();
