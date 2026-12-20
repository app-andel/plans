/* =========================================================================
   teamhub.js — вкладка «Команда»
   Вгорі вибір відділу (за замовчуванням — той, яким керуєте), нижче список
   людей на весь екран і колективний чат команди відділу.
   Чат: communities/{cid}/deptChats/{deptId}/messages (правила — у firestore.rules).
   ========================================================================= */
const TeamHub = (function () {
  const st = { dept: null, sub: "people" };
  const chat = { dept: null, unsub: null, msgs: [] };

  const L = {
    ru: {
      people: "Люди", chat: "Чат", add: "Добавить", homegroups: "Домашние церкви",
      noLeader: "Руководителя нет", leader: "Руководитель", persons: "чел.",
      empty: "В команде пока никого нет", write: "Написать сообщение…",
      noChat: "Чат доступен только команде этого отдела и администраторам.",
      noMsgs: "Сообщений пока нет. Напишите первым!", search: "Поиск",
      none: "Некого добавлять", removeAsk: "Убрать человека из команды?",
      delAsk: "Удалить сообщение?", addTitle: "Добавить в команду", cancel: "Отмена",
      err: "Не удалось. Проверьте права или связь.", member: "Член общины",
    },
    ua: {
      people: "Люди", chat: "Чат", add: "Додати", homegroups: "Домашні церкви",
      noLeader: "Керівника немає", leader: "Керівник", persons: "осіб",
      empty: "У команді поки нікого немає", write: "Написати повідомлення…",
      noChat: "Чат доступний лише команді цього відділу та адміністраторам.",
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
  const canChat = (id) => adminLevel() || inDept(me(), id);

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
  function stopChat() { if (chat.unsub) chat.unsub(); chat.unsub = null; chat.dept = null; chat.msgs = []; }

  function ensureChat(deptId) {
    if (chat.dept === deptId) return;
    stopChat();
    chat.dept = deptId;
    if (!cloud() || !cid() || !canChat(deptId)) return;
    chat.unsub = db().collection(`communities/${cid()}/deptChats/${deptId}/messages`)
      .orderBy("ts").limitToLast(100)
      .onSnapshot((s) => {
        chat.msgs = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
        paint();
      }, (e) => console.warn(e));
  }

  function when(ts) {
    const d = new Date(ts);
    const day = d.toLocaleDateString(lang() === "ua" ? "uk-UA" : "ru-RU", { day: "numeric", month: "short" });
    return day + " " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function msgsHtml() {
    if (!chat.msgs.length) return `<p class="empty-note">${t("noMsgs")}</p>`;
    return chat.msgs.map((m) => {
      const mine = m.uid === myUid();
      const canDel = mine || adminLevel();
      return `
        <div class="th-msg ${mine ? "mine" : ""}">
          ${mine ? "" : `<div class="th-msg-name">${esc(m.name)}</div>`}
          <div class="th-msg-text">${esc(m.text)}</div>
          <div class="th-msg-meta">${when(m.ts)}${canDel ? ` · <button data-th="del-msg" data-id="${esc(m.id)}">✕</button>` : ""}</div>
        </div>`;
    }).join("");
  }

  function paint() {
    const box = document.getElementById("th-msgs");
    if (!box) return;
    box.innerHTML = msgsHtml();
    box.scrollTop = box.scrollHeight;
  }

  function chatView(deptId) {
    if (!canChat(deptId)) return `<p class="empty-note">${t("noChat")}</p>`;
    ensureChat(deptId);
    return `
      <div class="th-chat">
        <div class="th-msgs" id="th-msgs">${msgsHtml()}</div>
        <div class="th-compose">
          <textarea id="th-input" class="input" rows="1" maxlength="1000" placeholder="${t("write")}"></textarea>
          <button class="th-send" data-th="send" aria-label="send">➤</button>
        </div>
      </div>`;
  }

  async function send() {
    const inp = document.getElementById("th-input");
    if (!inp || !st.dept) return;
    const text = inp.value.trim();
    if (!text || !canChat(st.dept)) return;
    inp.value = "";
    try {
      await db().collection(`communities/${cid()}/deptChats/${st.dept}/messages`).add({
        uid: myUid(), name: String(me().name || Cloud.S.user.email || "—").slice(0, 120),
        text: text.slice(0, 1000), ts: Date.now(),
      });
    } catch (e) { console.warn(e); inp.value = text; toast(t("err")); }
  }

  /* ---------------- вкладка ---------------- */
  function tab() {
    if (!cloud()) return Team.tab();
    const ids = depts().map((d) => d.id);
    if (st.dept !== "homegroups" && !ids.includes(st.dept)) st.dept = defaultDept();
    if (st.dept === "homegroups" || st.sub !== "chat") stopChat();

    const chips = depts().map((d) => {
      const i = dInfo(d);
      return `<button class="th-chip ${st.dept === d.id ? "active" : ""}" data-th="dept" data-id="${esc(d.id)}"><span>${i.photo ? UiIcons.face(i) : esc(i.icon || d.icon || "•")}</span>${esc(i.name || d.name)}</button>`;
    }).join("") + `<button class="th-chip ${st.dept === "homegroups" ? "active" : ""}" data-th="dept" data-id="homegroups"><span>🏠</span>${t("homegroups")}</button>`;

    let body;
    if (st.dept === "homegroups") body = Team.groupsView();
    else body = `
      <div class="th-seg">
        <button class="${st.sub === "people" ? "active" : ""}" data-th="sub" data-sub="people">${t("people")}</button>
        <button class="${st.sub === "chat" ? "active" : ""}" data-th="sub" data-sub="chat">${t("chat")}</button>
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
      case "dept": st.dept = b.dataset.id; render(); break;
      case "sub": st.sub = b.dataset.sub; render(); break;
      case "send": send(); break;
      case "add-open": openAdd(); break;
      case "add-pick": await setTeam(b.dataset.uid, true); closeModal(); break;
      case "close": closeModal(); break;
      case "remove": if (confirm(t("removeAsk"))) await setTeam(b.dataset.uid, false); break;
      case "del-msg":
        if (confirm(t("delAsk"))) {
          try { await db().doc(`communities/${cid()}/deptChats/${st.dept}/messages/${b.dataset.id}`).delete(); }
          catch (err) { console.warn(err); toast(t("err")); }
        }
        break;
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

  // тот же чат на экране отдела (доступен всей команде, не только руководителям)
  function deptChat(id) {
    st.dept = id;
    const html = chatView(id);
    setTimeout(() => { const box = document.getElementById("th-msgs"); if (box) box.scrollTop = box.scrollHeight; }, 0);
    return html;
  }

  return { tab, deptChat };
})();
