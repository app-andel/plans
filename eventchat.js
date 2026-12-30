/* =========================================================================
   eventchat.js — чат обсуждения мероприятия.
   communities/{cid}/eventChats/{eventId} + /messages. Видят только участники
   (members) — см. firestore.rules. Кнопка «Обсуждение» на карточке события,
   сами чаты — в общем списке «Чаты».
   ========================================================================= */
const EventChat = (function () {
  const L = {
    ru: { open: "💬 Обсуждение", make: "＋ Чат обсуждения", check: "Чат обсуждения (выбрать участников)", title: "Участники обсуждения", save: "Сохранить", people: "Участники", all: "Отделы целиком", one: "Люди", empty: "Сообщений пока нет", write: "Сообщение…", taken: "Не удалось. Возможно, обсуждение уже создал другой человек.", del: "Удалить обсуждение", delAsk: "Удалить это обсуждение для всех?", delMsg: "Удалить сообщение?", gone: "Обсуждение недоступно.", event: "Мероприятие" },
    ua: { open: "💬 Обговорення", make: "＋ Чат обговорення", check: "Чат обговорення (вибрати учасників)", title: "Учасники обговорення", save: "Зберегти", people: "Учасники", all: "Відділи повністю", one: "Люди", empty: "Повідомлень поки немає", write: "Повідомлення…", taken: "Не вдалося. Можливо, обговорення вже створила інша людина.", del: "Видалити обговорення", delAsk: "Видалити це обговорення для всіх?", delMsg: "Видалити повідомлення?", gone: "Обговорення недоступне.", event: "Захід" },
  };
  const tx = (k) => L[lang()][k];
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  let key = "", unsub = null, subs = {}, list = [], msgs = {}, draft = "";
  const targets = {};

  const active = () => typeof Cloud !== "undefined" && cloudOn() && !!Cloud.S.member && !!Cloud.S.community;
  const uid = () => Cloud.S.user.uid;
  const col = () => firebase.firestore().collection(`communities/${Cloud.S.community.id}/eventChats`);
  const organizer = (dept) => isAdminUser() || (Cloud.S.member.role === "leader" && !!dept && Dept.canManage(dept, "events"));
  const owns = (c) => c.by === uid() || Cloud.S.member.role === "owner";
  const find = (id) => list.find((c) => c.id === id);

  function subscribe() {
    const next = active() ? Cloud.S.community.id + "|" + uid() : "";
    if (next === key) return;
    if (unsub) unsub();
    Object.values(subs).forEach((f) => f());
    unsub = null; subs = {}; list = []; msgs = {}; key = next;
    if (!next) return;
    unsub = col().where("members", "array-contains", uid()).onSnapshot((s) => {
      const before = list.map((c) => c.id).join();
      list = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      Object.keys(subs).forEach((id) => { if (!find(id)) { subs[id](); delete subs[id]; delete msgs[id]; } });
      list.forEach((c) => {
        if (subs[c.id]) return;
        subs[c.id] = col().doc(c.id).collection("messages").orderBy("ts", "desc").limit(50)
          .onSnapshot((m) => { msgs[c.id] = m.docs.map((d) => Object.assign({ id: d.id }, d.data())).reverse(); paint(); Chats.refresh(); }, (e) => console.warn("eventchat:", e));
      });
      if (before !== list.map((c) => c.id).join()) redraw();
    }, (e) => console.warn("eventchat:", e));
  }
  // не перерисовываем страницу, пока человек что-то набирает
  function redraw() {
    const a = document.activeElement;
    if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) return Chats.refresh();
    render();
  }

  // кнопка на карточке события (x — из EventPlan.target)
  function button(x) {
    if (!active()) return "";
    subscribe();
    targets[x.eventId] = x;
    const has = !!find(x.eventId);
    if (!has && !organizer(x.dept)) return "";
    return `<button type="button" class="ep-toggle ec-btn" data-ec="${has ? "go" : "new"}" data-id="${esc(x.eventId)}">${tx(has ? "open" : "make")}</button>`;
  }
  // галочка в формах создания мероприятия
  const checkbox = () => (active() ? `<label class="hc-check"><input type="checkbox" id="ec-make"> ${tx("check")}</label>` : "");

  // недавние обсуждения для общего списка; старше недели после события и без новых сообщений — в архиве
  function chats() {
    subscribe();
    const limit = Date.now() - 7 * 864e5;
    return list.map((c) => ({ id: c.id, name: c.title || tx("event"), list: msgs[c.id] || [] }))
      .filter((r) => {
        const c = find(r.id), day = Date.parse(c.date) || 0, last = r.list.length ? r.list[r.list.length - 1].ts : 0;
        return Math.max(day, last, c.ts || 0) > limit;
      });
  }

  function body(id) {
    const c = find(id);
    if (!c) return `<p class="empty-note">${tx("gone")}</p>`;
    const m = msgs[id] || [];
    return `${owns(c) || isAdminUser() && c.by === uid() ? `<button type="button" class="btn btn-ghost btn-sm" data-ec="people" data-id="${esc(id)}">${tx("people")}: ${c.members.length}</button>` : ""}
      <div class="th-msgs" id="ec-msgs">${m.length ? m.map((x) => MsgUI.bubble(x, { mine: x.uid === uid(), name: x.uid !== uid() })).join("") : `<p class="empty-note">${tx("empty")}</p>`}</div>
      ${MsgUI.replyBar("event")}
      <div class="th-compose">${ChatAttach.button(`data-ec="attach" data-id="${esc(id)}"`)}<textarea id="ec-input" class="input" rows="1" maxlength="1000" placeholder="${tx("write")}"></textarea><button class="th-send" data-ec="send" data-id="${esc(id)}" aria-label="send">➤</button></div>`;
  }
  // шапка: «назад» и название события; нажатие на название открывает само событие
  function header(id, back) {
    const ua = lang() === "ua", c = find(id) || {};
    return `<div class="chat-top">
        <button type="button" class="chat-top-back" data-cl="list" aria-label="${esc(back)}">‹</button>
        <button type="button" class="chat-top-link" data-ec="event" data-id="${esc(id)}">
          <span class="chat-top-icon"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5.5" width="16" height="15" rx="2.2"/><path d="M4 10h16M8 3.5v3.5M16 3.5v3.5"/></svg></span>
          <span class="chat-top-text"><b>${esc(c.title || tx("event"))}</b><small>${ua ? "Відкрити захід" : "Открыть мероприятие"} ›</small></span>
        </button>
      </div>`;
  }

  // переход из чата к событию: карточка на главной или событие в календаре
  function gotoEvent(id) {
    const c = find(id) || {}, card = String(id).startsWith("card_");
    const gone = () => toast(lang() === "ua" ? "Цього заходу вже немає" : "Этого мероприятия уже нет");
    const found = card ? null : Cal.focus(id, c.date || "");
    if (!card && !found) return gone();
    const nav = document.querySelector(`.nav-btn[data-tab="${card ? "home" : "calendar"}"]`);
    if (!nav) return gone();
    nav.click();
    setTimeout(() => {
      const el = [...document.querySelectorAll(card ? "[data-card-id]" : "[data-ev-id]")]
        .find((x) => (card ? "card_" + x.dataset.cardId : x.dataset.evId) === (card ? id : found));
      if (!el) return gone();
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  }

  let shown = "";
  function view(id) {
    if (shown !== id) draft = "";
    shown = id;
    setTimeout(paint, 0);
    return `<div class="th-chat" id="ec-root" data-id="${esc(id)}">${body(id)}</div>`;
  }
  function paint() {
    const el = document.getElementById("ec-root");
    if (!el) return;
    const focus = document.activeElement && document.activeElement.id === "ec-input";
    el.innerHTML = body(el.dataset.id);
    const inp = document.getElementById("ec-input"), box = document.getElementById("ec-msgs");
    if (inp) { inp.value = draft; if (focus) inp.focus(); }
    if (box) box.scrollTop = box.scrollHeight;
  }

  // выбор участников: целыми отделами или по одному
  function picker(x) {
    if (!active() || !organizer(x.dept)) return;
    targets[x.eventId] = x;
    const c = find(x.eventId), chosen = new Set(c ? c.members : [uid()]);
    const people = (Cloud.S.members || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
    const inDep = (m, d) => (m.teams || []).includes(d) || (m.departments || []).includes(d);
    const deps = (Data.get().departments || []).map((d) => ({ d, ids: people.filter((m) => inDep(m, d.id)).map((m) => m.id) })).filter((r) => r.ids.length);
    openModal(`
      <h2 class="modal-title">${tx("title")}</h2>
      <p class="modal-sub">${esc(x.title)}</p>
      ${deps.length ? `<p class="hc-label">${tx("all")}</p>${deps.map((r) => `<label class="hc-check"><input type="checkbox" data-ec-dep="${esc(r.ids.join(" "))}"> ${esc(loc(r.d, "name") || r.d.name)} (${r.ids.length})</label>`).join("")}` : ""}
      <p class="hc-label">${tx("one")}</p>
      ${people.map((m) => `<label class="hc-check"><input type="checkbox" class="ec-man" value="${esc(m.id)}"${chosen.has(m.id) ? " checked" : ""}${m.id === uid() ? " disabled" : ""}> ${esc(m.name || m.email)}</label>`).join("")}
      <button type="button" class="btn btn-primary btn-full" data-ec="save" data-id="${esc(x.eventId)}">${tx("save")}</button>
      ${c && owns(c) ? `<button type="button" class="btn btn-ghost btn-full" data-ec="delete" data-id="${esc(c.id)}">${tx("del")}</button>` : ""}`);
  }

  async function save(id) {
    const x = targets[id], c = find(id);
    const members = Array.from(new Set([c ? c.by : uid()].concat(Array.from(document.querySelectorAll(".ec-man:checked")).map((e) => e.value)))).slice(0, 200);
    const item = { title: String((x && x.title) || (c && c.title) || "").slice(0, 200), date: (x && x.date) || (c && c.date) || "", members, by: c ? c.by : uid(), ts: c ? c.ts : Date.now() };
    try {
      await col().doc(id).set(item);
      closeModal(); Chats.openEvent(id);
    } catch (e) { console.warn(e); toast(tx("taken")); }
  }
  async function send(id) {
    const text = draft.trim();
    if (!text) return;
    const reply = MsgUI.takeReply("event");
    draft = ""; paint();
    try {
      const ref = col().doc(id).collection("messages").doc();
      await ref.set(Object.assign({ uid: uid(), name: String(Cloud.S.member.name || "—").slice(0, 80), ts: Date.now(), text: text.slice(0, 1000) }, reply ? { reply } : {}));
      Push.chat("event", id, ref.id);
    } catch (e) { console.warn(e); draft = text; paint(); MsgUI.setReply("event", reply); toast(L[lang()].gone); }
  }

  function attach(id) {
    const c = find(id);
    if (!c) return;
    const target = {
      kind: "event", chat: id,
      title: c.title || tx("event"), uids: c.members,
      post: async (text, img) => {
        const ref = col().doc(id).collection("messages").doc();
        await ref.set(Object.assign({ uid: uid(), name: String(Cloud.S.member.name || "—").slice(0, 80), ts: Date.now(), text }, img ? { img } : {}));
        Push.chat("event", id, ref.id);
      },
    };
    ChatAttach.open(target);
  }

  document.addEventListener("input", (e) => { if (e.target.id === "ec-input") draft = e.target.value; });
  document.addEventListener("change", (e) => {
    const ids = e.target.dataset && e.target.dataset.ecDep;
    if (ids === undefined) return;
    const set = new Set(ids.split(" "));
    document.querySelectorAll(".ec-man:not(:disabled)").forEach((b) => { if (set.has(b.value)) b.checked = e.target.checked; });
  });
  document.addEventListener("keydown", (e) => {
    if (e.target.id !== "ec-input" || e.key !== "Enter" || e.shiftKey) return;
    e.preventDefault(); send(shown);
  });
  // перехватываем раньше карточки, чтобы нажатие не раскрывало план
  document.addEventListener("click", async (e) => {
    const b = e.target.closest && e.target.closest("[data-ec]");
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const id = b.dataset.id, a = b.dataset.ec;
    if (a === "go") Chats.openEvent(id);
    else if (a === "event") gotoEvent(id);
    else if (a === "new") picker(targets[id]);
    else if (a === "people") picker(targets[id] || { eventId: id, title: find(id).title, date: find(id).date, dept: "" });
    else if (a === "save") save(id);
    else if (a === "send") send(id);
    else if (a === "attach") attach(id);
    else if (a === "delete" && confirm(tx("delAsk"))) { try { await col().doc(id).delete(); closeModal(); render(); } catch (err) { console.warn(err); } }
  }, true);

  const openId = () => { const el = document.getElementById("ec-root"); return el ? el.dataset.id : ""; };
  MsgUI.register("event", {
    ref: () => (openId() && find(openId()) ? col().doc(openId()) : null),
    get: (id) => (msgs[openId()] || []).find((m) => m.id === id),
    author: () => "—",
    canDelete: (m) => m.uid === uid() || Cloud.S.member.role === "owner",
    remove: async (id) => {
      if (!confirm(tx("delMsg"))) return;
      try { await col().doc(openId()).collection("messages").doc(id).delete(); } catch (err) { console.warn(err); }
    },
  });

  return { header, button, checkbox, picker, chats, view };
})();
