/* =========================================================================
   chats.js — все переписки одним списком: чаты отделов, домашних церквей и
   личные. Показываются только те, где человек участник (права те же, что в
   firestore.rules). Вкладка «Команда»: «Чаты | Люди»; у остальных — «Чаты».
   ========================================================================= */
const Chats = (function () {
  const L = {
    ru: { chats: "Чаты", people: "Отделы", team: "Команда", empty: "Пока нет доступных чатов.", none: "Сообщений пока нет", priv: "Личное сообщение", everyone: "Все люди", all: "Отделы", persons: "чел.", nodep: "Отделов пока нет." },
    ua: { chats: "Чати", people: "Відділи", team: "Команда", empty: "Поки немає доступних чатів.", none: "Повідомлень поки немає", priv: "Особисте повідомлення", everyone: "Усі люди", all: "Відділи", persons: "осіб", nodep: "Відділів поки немає." },
  };
  const tx = (k) => L[lang()][k];
  const KEY = "church_app_chats_v1:";
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  let dm = "", picked = "", view = "chats", back = false, subKey = "", unsubs = [], groupUnsubs = {}, dept = {}, group = {}, personal = [];

  const active = () => typeof Cloud !== "undefined" && cloudOn() && !!Cloud.S.member && !!Cloud.S.community;
  const uid = () => Cloud.S.user.uid;
  const myDepts = () => Array.from(new Set((Cloud.S.member.departments || []).concat(Cloud.S.member.teams || [])))
    .filter((id) => (Data.get().departments || []).some((d) => d.id === id)).sort();

  function readMap() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY + uid())); } catch (e) { /* пусто */ }
    if (!s) { s = { start: Date.now() - 3 * 864e5 }; write(s); }
    return s;
  }
  function write(s) { try { localStorage.setItem(KEY + uid(), JSON.stringify(s)); } catch (e) { /* без сохранения */ } }
  function mark(key) {
    const s = readMap(), last = Math.max(0, ...rows().filter((r) => r.key === key).map((r) => r.ts));
    if ((s[key] || s.start) >= last) return;
    s[key] = Date.now(); write(s); badge();
  }

  const docs = (s) => s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
  const changed = () => { paint(); nav(); };

  function subscribe() {
    const groupsList = active() ? (Data.get().homeGroups || []) : [];
    const key = active() ? [Cloud.S.community.id, uid(), myDepts().join(), (Cloud.S.member.groupLeads || []).join(), groupsList.map((g) => g.id).join()].join("|") : "";
    if (key === subKey) return;
    unsubs.concat(Object.values(groupUnsubs).flat()).forEach((f) => f());
    unsubs = []; groupUnsubs = {}; dept = {}; group = {}; personal = [];
    subKey = key;
    if (!key) return;
    const base = firebase.firestore().doc(`communities/${Cloud.S.community.id}`);
    const warn = (e) => console.warn("chats:", e);
    myDepts().forEach((id) => {
      dept[id] = [];
      unsubs.push(base.collection(`deptChats/${id}/messages`).orderBy("ts", "desc").limit(30)
        .onSnapshot((s) => { dept[id] = docs(s); changed(); }, warn));
    });
    unsubs.push(base.collection("privateChats").where("p", "array-contains", uid())
      .onSnapshot((s) => { personal = docs(s); changed(); }, warn));
    groupsList.forEach((g) => {
      const ref = base.collection("homeGroups").doc(g.id);
      const list = groupUnsubs[g.id] = [];
      const leads = (Cloud.S.member.groupLeads || []).includes(g.id);
      const messages = (since) => ref.collection("messages").where("ts", ">=", since).orderBy("ts").limitToLast(30)
        .onSnapshot((s) => { group[g.id] = docs(s); changed(); }, warn);
      if (leads) { group[g.id] = []; list.push(messages(0)); return; }
      let stop = null;
      list.push(() => { if (stop) stop(); });
      list.push(ref.collection("people").doc(uid()).onSnapshot((s) => {
        if (stop) { stop(); stop = null; }
        if (s.exists) { group[g.id] = group[g.id] || []; stop = messages(s.data().joinedAt || 0); } else delete group[g.id];
        changed();
      }, warn));
    });
  }

  const deptOf = (id) => {
    const d = (Data.get().departments || []).find((x) => x.id === id) || { id, name: id };
    try { return Cloud.dept(d) || d; } catch (e) { return d; }
  };

  function rows() {
    if (!active()) return [];
    const me = uid(), read = readMap(), out = [];
    const fresh = (key, list) => list.filter((m) => m.uid !== me && m.ts > (read[key] || read.start)).length;
    const add = (key, kind, id, icon, name, list) => {
      const last = list.reduce((a, b) => (!a || b.ts > a.ts ? b : a), null);
      out.push({ key, kind, id, icon, name, ts: last ? last.ts : 0, text: last ? `${last.name}: ${last.text}` : tx("none"), n: fresh(key, list) });
    };
    Object.keys(dept).forEach((id) => {
      const d = deptOf(id);
      add("d:" + id, "dept", id, d.photo ? UiIcons.face(d) : esc(d.icon || "💬"), id === "homegroups" ? TeamHub.chatLabel(id) : d.name, dept[id]);
    });
    Object.keys(group).forEach((id) => {
      const g = (Data.get().homeGroups || []).find((x) => x.id === id);
      if (g) add("g:" + id, "group", id, "🏠", loc(g, "district") || id, group[id]);
    });
    const me2 = (c) => (c.p || []).find((x) => x !== me);
    const priv = (other, ts, from) => {
      const key = "p:" + [me, other].sort().join("_");
      out.push({ key, kind: "private", id: other, icon: "🔒", name: PrivateChat.person(other).name || "—",
        ts, text: tx("priv"), n: ts && from !== me && ts > (read[key] || read.start) ? 1 : 0 });
    };
    // только те, с кем переписка сейчас разрешена
    personal.filter((c) => PrivateChat.allowed(me2(c))).forEach((c) => priv(me2(c), c.ts, c.from));
    // основателю можно написать всегда — так участник включает личные чаты и отвечает
    const founder = (Cloud.S.community || {}).ownerId;
    if (founder && founder !== me && !personal.some((c) => me2(c) === founder)) priv(founder, 0, "");
    return out.sort((a, b) => b.ts - a.ts || String(a.name).localeCompare(String(b.name)));
  }

  const when = (ts) => {
    if (!ts) return "";
    const d = new Date(ts);
    return d.toDateString() === new Date().toDateString()
      ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString(lang() === "ua" ? "uk-UA" : "ru-RU", { day: "numeric", month: "short" });
  };

  function listHtml() {
    const list = rows();
    if (!list.length) return `<p class="empty-note">${tx("empty")}</p>`;
    return `<div class="card cl-list">${list.map((r) => `
      <button type="button" class="cl-row${r.n ? " fresh" : ""}" data-cl="open" data-key="${esc(r.key)}">
        <span class="cl-icon">${r.icon}</span>
        <span class="cl-body"><span class="cl-name">${esc(r.name)}</span><span class="cl-text">${esc(r.text)}</span></span>
        <span class="cl-side"><span class="cl-when">${when(r.ts)}</span>${r.n ? `<span class="cl-n">${r.n > 29 ? "29+" : r.n}</span>` : ""}</span>
      </button>`).join("")}</div>`;
  }

  // «Отделы»: список, участники раскрываются внутри своего отдела с отступом
  const inDep = (m, id) => id === "all" || (m.teams || []).includes(id) || (m.role === "leader" && (m.departments || []).includes(id));
  // отдел, где я только участник: состав без кнопок управления
  function simple(id) {
    const list = (Cloud.S.members || []).filter((m) => inDep(m, id));
    return `<div class="card pf"><div>${list.map((m) => `<div class="pf-item has-msg">
      ${PrivateChat.allowed(m.id) ? `<button type="button" class="cl-msg" data-cl="dm" data-uid="${esc(m.id)}" aria-label="${tx("priv")}">✉</button>` : ""}
      <div class="pf-row"><span class="tm-avatar">${esc(String(m.name || "?").charAt(0))}</span><span class="pf-label">${esc(m.name)}</span></div>
    </div>`).join("")}</div></div>`;
  }
  function peopleHtml() {
    const can = Dept.manageable().map((d) => d.id);
    const ids = Array.from(new Set(can.concat(myDepts().filter((id) => id !== "homegroups"))));
    const list = ids.map((id) => { const x = deptOf(id); return { id, name: x.name, icon: x.photo ? UiIcons.face(x) : esc(x.icon || "👥") }; });
    if ((Data.get().homeGroups || []).length && (isAdminUser() || (Cloud.S.member.groupLeads || []).length)) list.push({ id: "homegroups", name: TeamHub.homeName(), icon: "🏠" });
    // основателю — все участники, в том числе те, кто пока ни в одном отделе
    if (Cloud.S.member.role === "owner") list.push({ id: "all", name: tx("everyone"), icon: "👥" });
    if (!list.length) return `<p class="empty-note">${tx("nodep")}</p>`;
    return `<div class="cl-deps">${list.map((x) => {
      const open = x.id === picked, home = x.id === "homegroups";
      const count = home ? "" : `${(Cloud.S.members || []).filter((m) => inDep(m, x.id)).length} ${tx("persons")}`;
      return `<div class="card cl-dep">
        <button type="button" class="cl-row" data-cl="pick" data-id="${esc(x.id)}" aria-expanded="${open}">
          <span class="cl-icon">${x.icon}</span><span class="cl-body"><span class="cl-name">${esc(x.name)}</span><span class="cl-text">${count}</span></span><span class="cl-side">${open ? "▲" : "▼"}</span>
        </button>
        ${open ? `<div class="cl-in">${home ? Team.groupsView() : can.includes(x.id) ? Team.view(x.id) : simple(x.id)}</div>` : ""}
      </div>`;
    }).join("")}</div>`;
  }

  // содержимое вкладки; withPeople — у руководителей и администраторов есть ещё «Люди»
  function page(withPeople) {
    back = false;
    subscribe();
    if (dm) return `<button type="button" class="btn btn-ghost btn-sm cl-back" data-cl="list">‹ ${tx("chats")}</button>
      <h2 class="section-title">${esc(PrivateChat.person(dm).name)}</h2>${PrivateChat.direct(dm)}`;
    const seg = withPeople ? `<div class="th-seg">${["people", "chats"].map((v) => `<button class="${view === v ? "active" : ""}" data-cl="view" data-view="${v}">${tx(v)}</button>`).join("")}</div>` : "";
    if (withPeople && view === "people") return seg + peopleHtml();
    return `${seg}<div id="cl-root">${listHtml()}</div>`;
  }
  function paint() {
    const el = document.getElementById("cl-root");
    if (el) el.innerHTML = listHtml();
  }

  const total = () => rows().reduce((n, r) => n + r.n, 0);
  const has = () => active() && rows().length > 0;
  function badge() {
    const btn = document.querySelector('.nav-btn[data-tab="team"]');
    if (!btn) return;
    let el = btn.querySelector(".nav-badge");
    if (!el) { el = document.createElement("span"); el.className = "nav-badge"; btn.appendChild(el); }
    const n = total();
    el.textContent = n > 99 ? "99+" : n;
    el.hidden = !n;
  }
  // кнопка внизу: «Команда» у руководителей, «Чаты» у остальных участников
  let isTeam = false;
  function nav(showTeam) {
    if (showTeam !== undefined) isTeam = showTeam;
    const btn = document.querySelector('.nav-btn[data-tab="team"]');
    if (!btn) return;
    const show = isTeam || has();
    btn.hidden = !show;
    document.querySelector('.nav-btn[data-tab="profile"]').hidden = show;
    document.getElementById("nav-team-label").textContent = isTeam ? tx("team") : tx("chats");
    badge();
  }

  function open(key) {
    const r = rows().find((x) => x.key === key);
    if (!r) return;
    mark(key);
    if (r.kind === "private") return openDm(r.id);
    back = true;
    if (r.kind === "group") {
      AppState.tab = "departments"; AppState.activeDepartment = "homegroups"; AppState.deptSubtab = "catalog";
      Groups.openChat(r.id);
    } else {
      TeamHub.openThread(r.id, "");
      AppState.tab = "departments"; AppState.activeDepartment = r.id; AppState.deptSubtab = "chat";
      render();
    }
    setTimeout(() => {
      const box = document.querySelector("#main-content .th-chat, #main-content #pv-root");
      if (box) box.scrollIntoView({ block: "center" });
    }, 250);
  }

  function openDm(uid) {
    dm = uid; view = "chats"; back = false;
    AppState.tab = "team"; AppState.activeDepartment = null;
    render();
    window.scrollTo(0, 0);
  }

  // пока чат открыт на экране, он считается прочитанным; сверху — возврат к списку
  function watchScreen() {
    const main = document.getElementById("main-content");
    if (!main || !active()) return;
    if (main.querySelector("#th-msgs") && TeamHub.current()) mark("d:" + TeamHub.current());
    if (main.querySelector("#pv-msgs") && PrivateChat.current()) mark("p:" + PrivateChat.current());
    if (main.querySelector("#gr-msgs") && Groups.current()) mark("g:" + Groups.current());
    if (back && AppState.tab === "departments" && !main.querySelector(".cl-back")) {
      main.insertAdjacentHTML("afterbegin", `<button type="button" class="btn btn-ghost btn-sm cl-back" data-cl="back">‹ ${tx("chats")}</button>`);
    }
  }
  const main = document.getElementById("main-content");
  if (main) new MutationObserver(watchScreen).observe(main, { childList: true, subtree: true });

  document.addEventListener("click", (ev) => {
    if (ev.target.closest(".nav-btn")) { back = false; picked = ""; dm = ""; }
    const b = ev.target.closest("[data-cl]");
    if (!b) return;
    if (b.dataset.cl === "view") { view = b.dataset.view; render(); }
    else if (b.dataset.cl === "open") open(b.dataset.key);
    else if (b.dataset.cl === "pick") { picked = picked === b.dataset.id ? "" : b.dataset.id; render(); }
    else if (b.dataset.cl === "dm") openDm(b.dataset.uid);
    else if (b.dataset.cl === "list") { dm = ""; render(); }
    else if (b.dataset.cl === "back") { back = false; view = "chats"; AppState.tab = "team"; AppState.activeDepartment = null; render(); }
  }, true);

  function refresh() { subscribe(); paint(); nav(); }

  return { page, refresh, nav, has, rows, openDm };
})();
