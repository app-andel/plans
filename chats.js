/* =========================================================================
   chats.js — все переписки одним списком: чаты отделов, домашних церквей и
   личные. Показываются только те, где человек участник (права те же, что в
   firestore.rules). Вкладка «Команда»: «Чаты | Люди»; у остальных — «Чаты».
   ========================================================================= */
const Chats = (function () {
  const L = {
    ru: { pin: "Закрепить", unpin: "Открепить", chats: "Чаты", people: "Участники", team: "Команда", empty: "Пока нет доступных чатов.", none: "Сообщений пока нет", priv: "Личное сообщение", fAll: "Все", fEvents: "Мероприятия", ministers: "Служители церкви", others: "Остальные участники", edit: "Изменить", done: "Готово", nobody: "пока никого", you: "это вы", r_leader: "Руководитель", r_owner: "Основатель", r_pastor: "Пастор", r_presbyter: "Пресвитер", r_admin: "Администратор", everyone: "Все люди", all: "Отделы", persons: "чел.", nodep: "Отделов пока нет.", find: "Найти по имени", total: "Всего в общине", write: "Написать", notFound: "Никого не найдено" },
    ua: { pin: "Закріпити", unpin: "Відкріпити", chats: "Чати", people: "Учасники", team: "Команда", empty: "Поки немає доступних чатів.", none: "Повідомлень поки немає", priv: "Особисте повідомлення", fAll: "Усі", fEvents: "Заходи", ministers: "Служителі церкви", others: "Інші учасники", edit: "Змінити", done: "Готово", nobody: "поки нікого", you: "це ви", r_leader: "Керівник", r_owner: "Засновник", r_pastor: "Пастор", r_presbyter: "Пресвітер", r_admin: "Адміністратор", everyone: "Усі люди", all: "Відділи", persons: "осіб", nodep: "Відділів поки немає.", find: "Знайти за ім'ям", total: "Усього в громаді", write: "Написати", notFound: "Нікого не знайдено" },
  };
  const tx = (k) => L[lang()][k];
  const KEY = "church_app_chats_v1:";
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  let evId = "", dm = "", annId = "", picked = "", view = "chats", back = false, query = "", subKey = "", unsubs = [], groupUnsubs = {}, dept = {}, group = {}, personal = [];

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
      const ref = base.collection("groups").doc(g.id);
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
      out.push({ key, kind: "private", id: other, icon: Avatar.face(other, PrivateChat.person(other).name), face: true, name: PrivateChat.person(other).name || "—",
        ts, text: tx("priv"), n: ts && from !== me && ts > (read[key] || read.start) ? 1 : 0 });
    };
    AnnChat.rows().forEach((r) => out.push(r));
    // только те, с кем переписка сейчас разрешена
    EventChat.chats().forEach((c) => add("e:" + c.id, "event", c.id, "📅", c.name, c.list));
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

  // закреплённые чаты (на этом устройстве): долгое нажатие по строке
  const PINS = () => "church_app_pins_v1:" + uid();
  function pins() { try { return JSON.parse(localStorage.getItem(PINS())) || []; } catch (e) { return []; } }
  function togglePin(key) {
    const list = pins(), i = list.indexOf(key);
    if (i < 0) list.push(key); else list.splice(i, 1);
    try { localStorage.setItem(PINS(), JSON.stringify(list)); } catch (e) { /* без сохранения */ }
    paint();
  }
  const PIN_ICON = `<svg class="cl-pin" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M8 3h8l-1 2v5l3 3v2h-5v6l-1 1-1-1v-6H6v-2l3-3V5z"/></svg>`;
  let holdTimer = 0, holdFrom = null, held = false;
  const stopHold = () => clearTimeout(holdTimer);
  function pinMenu(key) {
    stopHold();
    const row = rows().find((r) => r.key === key);
    if (!row) return;
    held = true;
    const on = pins().includes(key);
    openModal(`<h2 class="modal-title">${esc(row.name)}</h2>
      <button type="button" class="btn btn-primary btn-full" data-cl="pin" data-key="${esc(key)}">📌 ${tx(on ? "unpin" : "pin")}</button>`);
  }
  document.addEventListener("pointerdown", (e) => {
    held = false; stopHold();
    const b = e.target.closest && e.target.closest(".cl-chat");
    if (!b) return;
    holdFrom = { x: e.clientX, y: e.clientY };
    holdTimer = setTimeout(() => pinMenu(b.dataset.key), 500);
  }, true);
  document.addEventListener("pointermove", (e) => { if (holdFrom && Math.hypot(e.clientX - holdFrom.x, e.clientY - holdFrom.y) > 10) stopHold(); }, true);
  ["pointerup", "pointercancel", "scroll"].forEach((n) => document.addEventListener(n, stopHold, true));
  document.addEventListener("contextmenu", (e) => {
    const b = e.target.closest && e.target.closest(".cl-chat");
    if (!b) return;
    e.preventDefault();
    if (!held) pinMenu(b.dataset.key);
  });
  // отпускание после долгого нажатия не должно открывать чат или сразу нажимать кнопку в окне
  window.addEventListener("click", (e) => { if (held) { held = false; e.preventDefault(); e.stopPropagation(); } }, true);

  // все чаты в одном окне: сначала закреплённые, затем свежие
  function listHtml() {
    const pinned = pins();
    const every = rows().sort((a, b) => pinned.includes(b.key) - pinned.includes(a.key));
    if (!every.length) return `<p class="empty-note">${tx("empty")}</p>`;
    return `<div class="cl-chats">${every.map((r) => `
      <button type="button" class="cl-chat${r.n ? " fresh" : ""}" data-cl="open" data-key="${esc(r.key)}">
        ${r.face ? r.icon : `<span class="cl-icon">${r.icon}</span>`}
        <span class="cl-main">
          <span class="cl-line"><span class="cl-title">${esc(r.name)}</span><span class="cl-when">${pinned.includes(r.key) ? PIN_ICON : ""}${when(r.ts)}</span></span>
          <span class="cl-line"><span class="cl-text">${esc(r.text)}</span>${r.n ? `<span class="cl-n">${r.n > 29 ? "29+" : r.n}</span>` : ""}</span>
        </span>
      </button>`).join("")}</div>`;
  }

  // «Участники»: видят все; всё раскрыто сразу — служители, отделы, остальные; нажатие открывает чат
  const inDep = (m, id) => (m.teams || []).includes(id) || (m.role === "leader" && (m.departments || []).includes(id));
  const TOP = ["owner", "pastor", "presbyter", "admin"];
  const leadsIn = (m, id) => !!id && m.role === "leader" && (m.departments || []).includes(id);
  const roleName = (m, id) => (leadsIn(m, id) ? tx("r_leader") : TOP.includes(m.role) ? tx("r_" + m.role) : "");
  // email вместо имени простому участнику не показываем
  const nameOf = (m) => m.name || (Cloud.S.member.role !== "member" && m.email) || "—";
  const byName = (a, b) => String(a.name || "").localeCompare(String(b.name || ""), "uk");
  const CHAT_ICON = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H10l-5 4v-4H4z"/></svg>`;

  function line(m, id) {
    const me = m.id === uid(), write = !me && PrivateChat.allowed(m.id);
    const tag = write ? "button" : "div", role = roleName(m, id), name = nameOf(m);
    return `<${tag}${write ? ` type="button" data-cl="dm" data-uid="${esc(m.id)}" title="${tx("write")}"` : ""} class="cl-man${role ? " lead" : ""}" data-name="${esc(name.toLowerCase())}">
      ${Avatar.face(m.id, name)}
      <span class="cl-who"><span class="cl-full">${esc(name)}${me ? ` <small>(${tx("you")})</small>` : ""}</span>${role ? `<span class="cl-role">${role}</span>` : ""}</span>
      ${write ? `<span class="cl-write">${CHAT_ICON}</span>` : ""}</${tag}>`;
  }

  function filterPeople() {
    const root = document.querySelector(".cl-people");
    if (!root) return;
    const q = query.trim().toLowerCase();
    let any = false;
    root.querySelectorAll(".cl-block").forEach((block) => {
      let shown = 0;
      block.querySelectorAll(".cl-man").forEach((el) => { el.hidden = !!q && !el.dataset.name.includes(q); if (!el.hidden) shown++; });
      block.hidden = !!q && !shown;
      if (shown) any = true;
    });
    root.querySelector(".cl-nothing").hidden = !q || any;
  }

  function peopleHtml() {
    const all = (Cloud.S.members || []).slice().sort(byName);
    const can = Dept.manageable().map((d) => d.id);
    const ids = (Data.get().departments || []).map((d) => d.id)
      .filter((id) => id !== "homegroups" && (can.includes(id) || all.some((m) => inDep(m, id))));
    const block = (title, list, id, edit, cls) => `<section class="cl-block${cls ? " " + cls : ""}">
      <header class="cl-head"><h3>${title}</h3><span class="cl-count">${list.length}</span>${edit ? `<button type="button" class="cl-edit" data-cl="edit" data-id="${esc(id)}">${picked === id ? tx("done") : tx("edit")}</button>` : ""}</header>
      <div class="cl-in">${edit && picked === id ? Team.view(id) : list.length ? list.map((m) => line(m, id)).join("") : `<p class="cl-none">${tx("nobody")}</p>`}</div></section>`;
    let out = "";
    const top = all.filter((m) => TOP.includes(m.role)).sort((a, b) => TOP.indexOf(a.role) - TOP.indexOf(b.role));
    if (top.length) out += block(tx("ministers"), top, "", false, "cl-top");
    ids.forEach((id) => {
      const list = all.filter((m) => inDep(m, id)).sort((a, b) => leadsIn(b, id) - leadsIn(a, id));
      out += block(esc(deptOf(id).name), list, id, can.includes(id));
    });
    const rest = all.filter((m) => !TOP.includes(m.role) && !ids.some((id) => inDep(m, id)));
    if (rest.length) out += block(tx("others"), rest, "", false);
    const homes = (Data.get().homeGroups || []).length && (isAdminUser() || (Cloud.S.member.groupLeads || []).length);
    setTimeout(filterPeople, 0);
    return `<div class="cl-people">
      <div class="cl-total"><span>${tx("total")}</span><b>${all.length}</b></div>
      <input type="search" class="cl-find" value="${esc(query)}" placeholder="${tx("find")}" aria-label="${tx("find")}">
      ${out}<p class="empty-note cl-nothing" hidden>${tx("notFound")}</p></div>`
      + (homes ? `<h3 class="section-subtitle">${TeamHub.homeName()}</h3>${Team.groupsView()}` : "");
  }

  // шапка открытого чата: «назад», фото, имя и подпись одной плашкой
  const chatTop = (name, sub, face) => `<div class="chat-top">
      <button type="button" class="chat-top-back" data-cl="list" aria-label="${tx("chats")}">‹</button>
      ${face || ""}
      <div class="chat-top-text"><h2>${esc(name)}</h2><p>${sub}</p></div>
    </div>`;

  // содержимое вкладки: «Участники | Чаты» — у всех участников общины
  function page() {
    back = false;
    subscribe();
    if (annId) return `<button type="button" class="btn btn-ghost btn-sm cl-back" data-cl="list">‹ ${tx("chats")}</button>${AnnChat.view()}`;
    if (evId) return chatTop((EventChat.chats().find((c) => c.id === evId) || {}).name || "", lang() === "ua" ? "Чат заходу" : "Чат мероприятия", "") + EventChat.view(evId);
    if (dm) {
      const name = PrivateChat.person(dm).name;
      return chatTop(name, lang() === "ua" ? "Особисте листування" : "Личная переписка", Avatar.face(dm, name)) + PrivateChat.direct(dm);
    }
    const seg = `<div class="th-seg">${["people", "chats"].map((v) => `<button class="${view === v ? "active" : ""}" data-cl="view" data-view="${v}">${tx(v)}</button>`).join("")}</div>`;
    if (view === "people") return seg + peopleHtml();
    return `${seg}<div id="cl-root">${listHtml()}</div>`;
  }
  function paint() {
    const el = document.getElementById("cl-root");
    if (el) el.innerHTML = listHtml();
  }

  const total = () => rows().reduce((n, r) => n + r.n, 0);
  const has = () => active();
  function badge() {
    const btn = document.querySelector('.nav-btn[data-tab="team"]');
    if (!btn) return;
    let el = btn.querySelector(".nav-badge");
    if (!el) { el = document.createElement("span"); el.className = "nav-badge"; btn.appendChild(el); }
    const n = total();
    el.textContent = n > 99 ? "99+" : n;
    el.hidden = !n;
  }
  // кнопка внизу у всех называется «Чаты»
  let isTeam = false;
  function nav(showTeam) {
    if (showTeam !== undefined) isTeam = showTeam;
    const btn = document.querySelector('.nav-btn[data-tab="team"]');
    if (!btn) return;
    const show = isTeam || has();
    btn.hidden = !show;
    document.querySelector('.nav-btn[data-tab="profile"]').hidden = show;
    document.getElementById("nav-team-label").textContent = tx("chats");
    badge();
  }

  function open(key) {
    const r = rows().find((x) => x.key === key);
    if (!r) return;
    mark(key);
    if (r.kind === "event") return openEvent(r.id);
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
    dm = uid; evId = ""; annId = ""; view = "chats"; back = false;
    AppState.tab = "team"; AppState.activeDepartment = null;
    render();
    window.scrollTo(0, 0);
  }

  function openEvent(id) {
    evId = id; dm = ""; annId = ""; view = "chats"; back = false;
    AppState.tab = "team"; AppState.activeDepartment = null;
    render();
    window.scrollTo(0, 0);
  }

  function openAnn(id) {
    annId = id; evId = ""; dm = ""; view = "chats"; back = false;
    AppState.tab = "team"; AppState.activeDepartment = null;
    render();
    window.scrollTo(0, 0);
  }

  // пока чат открыт на экране, он считается прочитанным; сверху — возврат к списку
  function watchScreen() {
    const main = document.getElementById("main-content");
    if (!main || !active()) return;
    // чат открыт из списка, но лежит на экране отдела — подсвечиваем «Чаты»
    if (back && AppState.tab === "departments") {
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === "team"));
    }
    if (main.querySelector("#th-msgs") && TeamHub.current()) mark("d:" + TeamHub.current());
    if (main.querySelector("#ec-msgs")) mark("e:" + main.querySelector("#ec-root").dataset.id);
    if (main.querySelector("#pv-msgs") && PrivateChat.current()) mark("p:" + PrivateChat.current());
    if (main.querySelector("#gr-msgs") && Groups.current()) mark("g:" + Groups.current());
    if (back && AppState.tab === "departments" && !main.querySelector(".cl-back")) {
      main.insertAdjacentHTML("afterbegin", `<button type="button" class="btn btn-ghost btn-sm cl-back" data-cl="back">‹ ${tx("chats")}</button>`);
    }
  }
  const main = document.getElementById("main-content");
  if (main) new MutationObserver(watchScreen).observe(main, { childList: true, subtree: true });

  document.addEventListener("input", (ev) => {
    if (ev.target.classList.contains("cl-find")) { query = ev.target.value; filterPeople(); }
  });

  document.addEventListener("click", (ev) => {
    if (ev.target.closest(".nav-btn")) { back = false; picked = ""; query = ""; dm = ""; evId = ""; annId = ""; }
    const b = ev.target.closest("[data-cl]");
    if (!b) return;
    if (b.dataset.cl === "view") { view = b.dataset.view; render(); }
    else if (b.dataset.cl === "open") { if (b.dataset.key.startsWith("a:")) AnnChat.open(b.dataset.key.slice(2)); else open(b.dataset.key); }
    else if (b.dataset.cl === "edit") { picked = picked === b.dataset.id ? "" : b.dataset.id; render(); }
    else if (b.dataset.cl === "pin") { closeModal(); togglePin(b.dataset.key); }
    else if (b.dataset.cl === "dm") openDm(b.dataset.uid);
    else if (b.dataset.cl === "list") { dm = ""; evId = ""; annId = ""; render(); }
    else if (b.dataset.cl === "back") { back = false; view = "chats"; AppState.tab = "team"; AppState.activeDepartment = null; render(); }
  }, true);

  function refresh() { subscribe(); paint(); nav(); }

  return { page, refresh, nav, has, rows, openDm, openEvent, openAnn };
})();
