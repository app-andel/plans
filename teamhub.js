/* =========================================================================
   teamhub.js — вкладка «Команда»
   Вгорі вибір відділу (за замовчуванням — той, яким керуєте), нижче список
   людей на весь екран і колективний чат команди відділу.
   Чат: communities/{cid}/deptChats/{deptId}/messages (правила — у firestore.rules).
   ========================================================================= */
const TeamHub = (function () {
  const st = { dept: null, sub: "people", thread: "" }; // "" — общий, "@private" — личные
  const chat = { dept: null, unsub: [], msgs: [], threads: [] };

  const L = {
    ru: {
      people: "Люди", chat: "Чат", add: "Добавить", homegroups: "Домашние церкви",
      noLeader: "Руководителя нет", leader: "Руководитель", persons: "чел.",
      empty: "В команде пока никого нет", write: "Написать сообщение…",
      noChat: "Чат доступен только команде этого отдела.",
      general: "Общий", newThread: "Название новой ветки", topic: "Тема", delThread: "Убрать ветку из списка?", privLead: "Руководителю", privBoss: "Пастору и админу",
      noMsgs: "Сообщений пока нет. Напишите первым!", search: "Поиск",
      none: "Некого добавлять", removeAsk: "Убрать человека из команды?",
      delAsk: "Удалить сообщение?", addTitle: "Добавить в команду", cancel: "Отмена",
      err: "Не удалось. Проверьте права или связь.", member: "Член общины",
    },
    ua: {
      people: "Люди", chat: "Чат", add: "Додати", homegroups: "Домашні церкви",
      noLeader: "Керівника немає", leader: "Керівник", persons: "осіб",
      empty: "У команді поки нікого немає", write: "Написати повідомлення…",
      noChat: "Чат доступний лише команді цього відділу.",
      general: "Загальний", newThread: "Назва нової гілки", topic: "Тема", delThread: "Прибрати гілку зі списку?", privLead: "Керівнику", privBoss: "Пастору й адміну",
      noMsgs: "Повідомлень поки немає. Напишіть першим!", search: "Пошук",
      none: "Нікого додавати", removeAsk: "Прибрати людину з команди?",
      delAsk: "Видалити повідомлення?", addTitle: "Додати до команди", cancel: "Скасувати",
      err: "Не вдалося. Перевірте права або зв'язок.", member: "Член громади",
    },
  };
  const lang = () => (Data.get().settings.language === "ua" ? "ua" : "ru");
  const t = (k) => L[lang()][k];
  const esc = (s) => escapeHtml(String(s == null ? "" : s));

  const cloud = () => typeof cloudOn === "function" && cloudOn();
  const db = () => firebase.firestore();
  const cid = () => Cloud.S.community && Cloud.S.community.id;
  const me = () => Cloud.S.member || {};
  const myUid = () => Cloud.S.user && Cloud.S.user.uid;
  const adminLevel = () => ["owner", "admin", "pastor", "presbyter"].includes(effRole(me().role));
  const depts = () => (Data.get().departments || []).filter((d) => d.id !== "homegroups");
  const dInfo = (d) => { try { return Cloud.dept(d) || d; } catch (e) { return d; } };
  const members = () => Cloud.S.members || [];
  const roleLabel = (r) => { try { return Access.t("role_" + r); } catch (e) { return r; } };

  const inDept = (m, id) => (m.teams || []).includes(id) || (m.departments || []).includes(id);
  const isLeaderOf = (m, id) => m.role === "leader" && (m.departments || []).includes(id);
  // ветки отдела — только команда; личные чаты — пастор/администратор и руководитель
  const canTeam = (id) => inDept(me(), id);
  const canPrivate = (id) => PrivateChat.peers(id).length > 0;
  const canChat = (id) => canTeam(id) || canPrivate(id);
  const iLead = (id) => me().role === "leader" && (me().departments || []).includes(id);
  // у «Домашніх церков» чат — это чат лидеров групп
  const chatLabel = (id) => (id === "homegroups" ? (lang() === "ua" ? "Чат лідерів" : "Чат лидеров") : t("chat"));

  function defaultDept() {
    const ids = depts().map((d) => d.id);
    const mine = (me().departments || []).concat(me().teams || []).find((id) => ids.includes(id));
    return mine || ids[0] || null;
  }

  /* ---------------- люди ---------------- */
  function peopleOf(id) {
    return members().filter((m) => inDept(m, id)).sort((a, b) =>
      (isLeaderOf(b, id) - isLeaderOf(a, id)) || String(a.name || a.email || "").localeCompare(String(b.name || b.email || ""), "uk"));
  }

  function personRow(m, deptId) {
    const name = m.name || m.email || "—";
    const lead = isLeaderOf(m, deptId);
    const canRemove = adminLevel() && !lead && (m.teams || []).includes(deptId);
    return `
      <div class="th-person">
        <div class="th-ava ${lead ? "lead" : ""}">${esc(name.trim().charAt(0).toUpperCase())}</div>
        <div class="th-info">
          <div class="th-name">${esc(name)}</div>
          <div class="th-sub">${lead ? "★ " + t("leader") : esc(roleLabel(m.role))}</div>
        </div>
        ${canRemove ? `<button class="th-x" data-th="remove" data-uid="${esc(m.id)}" aria-label="×">✕</button>` : ""}
      </div>`;
  }

  function peopleView(deptId) {
    const list = peopleOf(deptId);
    const lead = list.find((m) => isLeaderOf(m, deptId));
    return `
      <div class="th-summary">
        <div>
          <div class="th-sum-main">${lead ? esc(lead.name || lead.email) : t("noLeader")}</div>
          <div class="th-sum-sub">${lead ? t("leader") + " · " : ""}${list.length} ${t("persons")}</div>
        </div>
        ${adminLevel() ? `<button class="th-add" data-th="add-open"><span>＋</span> ${t("add")}</button>` : ""}
      </div>
      <div class="th-list">
        ${list.length ? list.map((m) => personRow(m, deptId)).join("") : `<p class="empty-note">${t("empty")}</p>`}
      </div>`;
  }

  /* ---------------- чат ---------------- */
  function stopChat() { chat.unsub.forEach((f) => f()); chat.unsub = []; chat.dept = null; chat.msgs = []; chat.threads = []; }
  const chatRef = (id) => db().doc(`communities/${cid()}/deptChats/${id}`);

  function ensureChat(deptId) {
    if (chat.dept === deptId) return;
    stopChat();
    if (!cloud() || !cid() || !canTeam(deptId)) return;
    chat.dept = deptId;
    const list = (s) => s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
    chat.unsub.push(chatRef(deptId).collection("messages").orderBy("ts").limitToLast(300)
      .onSnapshot((s) => { chat.msgs = list(s); paint(); }, (e) => console.warn(e)));
    chat.unsub.push(chatRef(deptId).collection("threads").orderBy("ts")
      .onSnapshot((s) => { chat.threads = list(s); paintThreads(); paint(); }, (e) => console.warn(e)));
  }

  function when(ts) {
    const d = new Date(ts);
    const day = d.toLocaleDateString(lang() === "ua" ? "uk-UA" : "ru-RU", { day: "numeric", month: "short" });
    return day + " " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  const current = () => chat.msgs.filter((m) => (m.thread || "") === st.thread);

  function msgsHtml() {
    const msgs = current();
    if (!msgs.length) return `<p class="empty-note">${t("noMsgs")}</p>`;
    return msgs.map((m) => { const mine = m.uid === myUid(); return MsgUI.bubble(m, { mine, name: !mine }); }).join("");
  }

  function paint() {
    const box = document.getElementById("th-msgs");
    if (!box) return;
    box.innerHTML = msgsHtml();
    box.scrollTop = box.scrollHeight;
  }

  function threadsHtml(deptId) {
    const chip = (id, label) => `<button class="th-chip ${st.thread === id ? "active" : ""}" data-th="thread" data-id="${esc(id)}">${label}</button>`;
    let html = "";
    if (canTeam(deptId)) {
      html += chip("", t("general")) + chat.threads.map((x) => chip(x.id, esc(x.title))).join("");
      if (iLead(deptId)) {
        html += `<button class="th-chip" data-th="thread-add">＋ ${t("topic")}</button>`;
        if (st.thread && st.thread !== "@private") html += `<button class="th-chip" data-th="thread-del" aria-label="${t("delThread")}">🗑</button>`;
      }
    }
    if (canPrivate(deptId)) html += chip("@private", "🔒 " + t(iLead(deptId) ? "privBoss" : "privLead"));
    return html;
  }
  function paintThreads() {
    const el = document.getElementById("th-threads");
    if (!el) return;
    if (st.thread && st.thread !== "@private" && !chat.threads.some((x) => x.id === st.thread)) st.thread = "";
    el.innerHTML = threadsHtml(chat.dept);
  }

  function chatView(deptId) {
    if (!canChat(deptId)) return `<p class="empty-note">${t("noChat")}</p>`;
    ensureChat(deptId);
    if (!canTeam(deptId)) st.thread = "@private";
    else if (st.thread === "@private" && !canPrivate(deptId)) st.thread = "";
    const bar = `<div class="th-threads" id="th-threads">${threadsHtml(deptId)}</div>`;
    if (st.thread === "@private") return bar + PrivateChat.view(deptId);
    PrivateChat.stop();
    return `${bar}
      <div class="th-chat">
        <div class="th-msgs" id="th-msgs">${msgsHtml()}</div>
        ${MsgUI.replyBar("dept")}
        <div class="th-compose">
          ${ChatAttach.button('data-th="attach"')}
          <textarea id="th-input" class="input" rows="1" maxlength="1000" placeholder="${t("write")}"></textarea>
          <button class="th-send" data-th="send" aria-label="send">➤</button>
        </div>
      </div>`;
  }

  async function send() {
    const inp = document.getElementById("th-input");
    if (!inp || !st.dept) return;
    const text = inp.value.trim();
    if (!text || !canTeam(st.dept)) return;
    inp.value = "";
    const msg = {
      uid: myUid(), name: String(me().name || Cloud.S.user.email || "—").slice(0, 120),
      text: text.slice(0, 1000), ts: Date.now(),
    };
    if (st.thread) msg.thread = st.thread;
    const reply = MsgUI.takeReply("dept");
    if (reply) msg.reply = reply;
    const dept = st.dept;
    try { Push.chat("dept", dept, (await chatRef(dept).collection("messages").add(msg)).id); }
    catch (e) { console.warn(e); inp.value = text; MsgUI.setReply("dept", reply); toast(t("err")); }
  }

  // Google Meet и фото: чат и ветка запоминаются в момент нажатия
  function attach() {
    const dept = st.dept, thread = st.thread;
    if (!dept || !canTeam(dept)) return;
    const d = (Data.get().departments || []).find((x) => x.id === dept);
    const uids = (Cloud.S.members || []).filter((m) => (m.teams || []).includes(dept) || (m.departments || []).includes(dept)).map((m) => m.id);
    const target = {
      kind: "dept", chat: dept,
      title: d ? loc(d, "name") || d.name : "", uids,
      post: async (text, img) => {
        const msg = { uid: myUid(), name: String(me().name || Cloud.S.user.email || "—").slice(0, 120), text, ts: Date.now() };
        if (thread) msg.thread = thread;
        if (img) msg.img = img;
        Push.chat("dept", dept, (await chatRef(dept).collection("messages").add(msg)).id);
      },
    };
    ChatAttach.open(target);
  }

  async function addThread() {
    const title = (prompt(t("newThread")) || "").trim().slice(0, 40);
    if (!title) return;
    try {
      const ref = await chatRef(st.dept).collection("threads").add({ title, by: myUid(), ts: Date.now() });
      st.thread = ref.id; render();
    } catch (e) { console.warn(e); toast(t("err")); }
  }

  /* ---------------- вкладка ---------------- */
  function tab() {
    if (!cloud()) return Team.tab();
    const ids = depts().map((d) => d.id);
    if (st.dept !== "homegroups" && !ids.includes(st.dept)) st.dept = defaultDept();
    if (st.dept === "homegroups" || st.sub !== "chat") { stopChat(); PrivateChat.stop(); }

    const chips = depts().map((d) => {
      const i = dInfo(d);
      return `<button class="th-chip ${st.dept === d.id ? "active" : ""}" data-th="dept" data-id="${esc(d.id)}"><span>${i.photo ? UiIcons.face(i) : esc(i.icon || d.icon || "•")}</span>${esc(i.name || d.name)}</button>`;
    }).join("") + `<button class="th-chip ${st.dept === "homegroups" ? "active" : ""}" data-th="dept" data-id="homegroups"><span>🏠</span>${t("homegroups")}</button>`;

    let body;
    if (st.dept === "homegroups") body = Team.groupsView();
    else body = `
      <div class="th-seg">
        <button class="${st.sub === "people" ? "active" : ""}" data-th="sub" data-sub="people">${t("people")}</button>
        <button class="${st.sub === "chat" ? "active" : ""}" data-th="sub" data-sub="chat">${chatLabel(st.dept)}</button>
      </div>
      ${st.sub === "chat" ? chatView(st.dept) : peopleView(st.dept)}`;

    return `<div class="th-wrap"><div class="th-chips">${chips}</div>${body}</div>`;
  }

  /* ---------------- додати/прибрати людину ---------------- */
  async function setTeam(uid, add) {
    const FV = firebase.firestore.FieldValue;
    try {
      await db().doc(`communities/${cid()}/members/${uid}`).update({ teams: add ? FV.arrayUnion(st.dept) : FV.arrayRemove(st.dept) });
    } catch (e) { console.warn(e); toast(t("err")); }
  }

  function openAdd() {
    const cand = members().filter((m) => !inDept(m, st.dept))
      .sort((a, b) => String(a.name || a.email || "").localeCompare(String(b.name || b.email || ""), "uk"));
    openModal(`
      <h2 class="modal-title">${t("addTitle")}</h2>
      <div class="form-stack">
        <input class="input" id="th-search" type="search" placeholder="${t("search")}">
        <div class="th-pick" id="th-pick">
          ${cand.length ? cand.map((m) => `
            <button class="th-person th-pickrow" data-th="add-pick" data-uid="${esc(m.id)}" data-q="${esc(((m.name || "") + " " + (m.email || "")).toLowerCase())}">
              <div class="th-ava">${esc((m.name || m.email || "?").trim().charAt(0).toUpperCase())}</div>
              <div class="th-info"><div class="th-name">${esc(m.name || m.email)}</div><div class="th-sub">${esc(roleLabel(m.role))}</div></div>
            </button>`).join("") : `<p class="empty-note">${t("none")}</p>`}
        </div>
        <button class="btn btn-ghost btn-full" data-th="close">${t("cancel")}</button>
      </div>`);
  }

  document.addEventListener("input", (e) => {
    if (e.target.id !== "th-search") return;
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll("#th-pick .th-pickrow").forEach((r) => { r.hidden = q && !r.dataset.q.includes(q); });
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.id === "th-input" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  });

  document.addEventListener("click", async (e) => {
    const b = e.target.closest && e.target.closest("[data-th]");
    if (!b) return;
    switch (b.dataset.th) {
      case "dept": st.dept = b.dataset.id; st.thread = ""; render(); break;
      case "thread": st.thread = b.dataset.id; render(); break;
      case "thread-add": await addThread(); break;
      case "thread-del":
        if (confirm(t("delThread"))) {
          try { await chatRef(st.dept).collection("threads").doc(st.thread).delete(); st.thread = ""; render(); }
          catch (err) { console.warn(err); toast(t("err")); }
        }
        break;
      case "sub": st.sub = b.dataset.sub; render(); break;
      case "send": send(); break;
      case "attach": attach(); break;
      case "add-open": openAdd(); break;
      case "add-pick": await setTeam(b.dataset.uid, true); closeModal(); break;
      case "close": closeModal(); break;
      case "remove": if (confirm(t("removeAsk"))) await setTeam(b.dataset.uid, false); break;
    }
  });

  /* ---------------- полоса отделов: не прыгает в начало при выборе ----------------
     Запоминаем позицию прокрутки и после каждой перерисовки возвращаем её;
     если выбранный отдел вышел за край, подвигаем полосу ровно настолько, чтобы он был виден.
     При первом открытии вкладки выбранный отдел ставим по центру. */
  let chipsLeft = 0, hadStrip = false;
  document.addEventListener("scroll", (e) => {
    if (e.target.classList && e.target.classList.contains("th-chips")) chipsLeft = e.target.scrollLeft;
  }, true);
  const main = document.getElementById("main-content");
  if (main) new MutationObserver(() => {
    const strip = main.querySelector(".th-chips");
    if (!strip) { hadStrip = false; return; }
    const active = strip.querySelector(".th-chip.active");
    if (!hadStrip) {
      hadStrip = true;
      if (active) chipsLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
    }
    strip.scrollLeft = chipsLeft;
    if (active) {
      const l = active.offsetLeft, r = l + active.offsetWidth, pad = 14;
      if (l - pad < strip.scrollLeft) strip.scrollLeft = l - pad;
      else if (r + pad > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = r + pad - strip.clientWidth;
    }
    chipsLeft = strip.scrollLeft;
  }).observe(main, { childList: true });

  MsgUI.register("dept", {
    ref: () => (chat.dept ? chatRef(chat.dept) : null),
    thread: () => st.thread,
    get: (id) => chat.msgs.find((m) => m.id === id),
    author: () => "—",
    canDelete: (m) => m.uid === myUid(),
    remove: async (id) => {
      if (!confirm(t("delAsk"))) return;
      try { await chatRef(chat.dept).collection("messages").doc(id).delete(); }
      catch (err) { console.warn(err); toast(t("err")); }
    },
  });

  // тот же чат на экране отдела (доступен всей команде, не только руководителям)
  function deptChat(id) {
    if (st.dept !== id) st.thread = "";
    st.dept = id;
    const html = chatView(id);
    setTimeout(() => { const box = document.getElementById("th-msgs"); if (box) box.scrollTop = box.scrollHeight; }, 0);
    return html;
  }

  const openThread = (id, thread) => { st.dept = id; st.thread = thread; };
  return { tab, deptChat, canChat, chatLabel, when, homeName: () => t("homegroups"), openThread, current: () => chat.dept };
})();
