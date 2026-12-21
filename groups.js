/* =========================================================================
   groups.js — домашние церкви: каталог, вступление, «Встречи · Чат · Люди».
   communities/{cid}/groups/{gid}        — count (видят все участники общины)
     people/{uid}    — состав группы      requests/{uid} — заявки
     phones/{uid}    — телефон для руководителя
     private/info    — адрес              private/last  — для уведомления
     messages/{id}   meetings/{id}/(rsvp|tasks)/{id}
   Руководитель группы: members/{uid}.groupLeads. Права — в firestore.rules.
   ========================================================================= */
const Groups = (function () {
  const L = {
    ru: { want: "Хочу в группу", sent: "Заявка отправлена", openBtn: "Открыть", cancel: "Отозвать", phone: "Телефон", send: "Отправить заявку",
      phoneNote: "Телефон увидит только руководитель группы.", login: "Чтобы вступить, сначала войдите в общину.", back: "Все группы",
      meet: "Встречи", chat: "Чат", people: "Люди", my: "Моя группа", noMeet: "Встреч пока не запланировано", addMeet: "Запланировать встречу",
      date: "Дата", time: "Время", topic: "Тема", save: "Сохранить", go: "Приду", nogo: "Не смогу", coming: "Придут", task: "Что принести или подготовить", add: "Добавить",
      take: "Возьму", drop: "Отказаться", del: "Удалить", sure: "Вы уверены?", address: "Адрес встреч", noAddress: "Адрес не указан", requests: "Заявки",
      ok: "Принять", no: "Отклонить", leader: "Руководитель", share: "Показывать мой телефон группе", leave: "Выйти из группы", remove: "Убрать",
      write: "Сообщение группе…", noMsgs: "Сообщений пока нет", err: "Не удалось. Проверьте связь.", newMsg: "Новое сообщение в группе", newReq: "Заявка в группу", ppl: "чел." },
    ua: { want: "Хочу до групи", sent: "Заявку надіслано", openBtn: "Відкрити", cancel: "Відкликати", phone: "Телефон", send: "Надіслати заявку",
      phoneNote: "Телефон побачить лише керівник групи.", login: "Щоб приєднатися, спочатку увійдіть у спільноту.", back: "Усі групи",
      meet: "Зустрічі", chat: "Чат", people: "Люди", my: "Моя група", noMeet: "Зустрічей поки не заплановано", addMeet: "Запланувати зустріч",
      date: "Дата", time: "Час", topic: "Тема", save: "Зберегти", go: "Прийду", nogo: "Не зможу", coming: "Прийдуть", task: "Що принести чи підготувати", add: "Додати",
      take: "Візьму", drop: "Відмовитися", del: "Видалити", sure: "Ви впевнені?", address: "Адреса зустрічей", noAddress: "Адресу не вказано", requests: "Заявки",
      ok: "Прийняти", no: "Відхилити", leader: "Керівник", share: "Показувати мій телефон групі", leave: "Вийти з групи", remove: "Прибрати",
      write: "Повідомлення групі…", noMsgs: "Повідомлень поки немає", err: "Не вдалося. Перевірте зв'язок.", newMsg: "Нове повідомлення в групі", newReq: "Заявка до групи", ppl: "осіб" },
  };
  const t = (k) => L[Data.get().settings.language === "ua" ? "ua" : "ru"][k];
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  const db = () => firebase.firestore();
  const gref = (g) => db().doc(`communities/${Cloud.S.community.id}/groups/${g}`);
  const uid = () => Cloud.S.user.uid;
  // участник и община загружаются по отдельности: ждём, пока придут все
  const member = () => (Cloud.S && Cloud.S.user && Cloud.S.community && Cloud.S.member) || null;
  const myName = () => String(member().name || Cloud.S.user.email || "—").slice(0, 120);
  const leads = (g) => !!member() && !viewMasked() && (member().groupLeads || []).includes(g);
  const all = () => Data.get().homeGroups || [];
  const group = (g) => all().find((x) => x.id === g);
  const title = (g) => (group(g) ? loc(group(g), "district") : "") || "—";
  const today = () => new Date().toLocaleDateString("sv");

  let owner = "", opened = "", tab = "meet", asking = "";
  let cards = {}, room = null, drafts = {};
  const off = (list) => list.forEach((f) => f());
  function closeRoom() { if (room) off(room.unsub.concat(Object.values(room.sub).flat())); room = null; }
  function reset() { closeRoom(); Object.values(cards).forEach((c) => off(c.unsub)); cards = {}; owner = ""; opened = ""; asking = ""; drafts = {}; }
  const sync = () => { const me = member() ? uid() : ""; if (owner !== me) { reset(); owner = me; } return !!me; };

  // моё положение в группе: person — я в ней, request — заявка отправлена
  function card(g) {
    if (cards[g]) return cards[g];
    const c = cards[g] = { count: 0, person: null, request: null, unsub: [] };
    const watch = (ref, key, pick) => c.unsub.push(ref.onSnapshot((s) => { c[key] = pick(s); refresh(); }, () => { c[key] = pick(null); refresh(); }));
    watch(gref(g), "count", (s) => (s && s.exists && s.data().count) || 0);
    watch(gref(g).collection("people").doc(uid()), "person", (s) => (s && s.exists ? s.data() : null));
    watch(gref(g).collection("requests").doc(uid()), "request", (s) => (s && s.exists ? s.data() : null));
    return c;
  }
  const inside = (g) => leads(g) || !!card(g).person;

  function refresh() {
    const el = document.getElementById("gr-root");
    if (el) {
      if (opened && !inside(opened)) { closeRoom(); opened = ""; render(); return; } // убрали из группы
      el.innerHTML = opened ? roomHtml() : catalogHtml();
      el.querySelectorAll("[data-draft]").forEach((i) => { if (drafts[i.dataset.draft] !== undefined) i.value = drafts[i.dataset.draft]; });
      const box = document.getElementById("gr-msgs");
      if (box) box.scrollTop = box.scrollHeight;
    }
    const home = document.getElementById("gr-home");
    if (home) home.innerHTML = homeHtml();
  }
  // во время набора не перерисовываем поле под пальцами: обновляем только ленту
  function soft() {
    const a = document.activeElement, box = document.getElementById("gr-msgs");
    if (a && a.dataset && a.dataset.draft === "msg" && box) { box.innerHTML = msgsHtml(); box.scrollTop = box.scrollHeight; }
    else if (!(a && a.dataset && a.dataset.draft)) refresh();
  }

  /* ---------------- каталог ---------------- */
  function catalogHtml() {
    const signed = sync();
    return `<div class="stack">${all().map((g) => {
      const c = signed ? card(g.id) : null;
      const mine = signed && inside(g.id);
      const action = mine ? `<button class="btn btn-sm btn-primary" data-gr="open" data-g="${esc(g.id)}">${t("openBtn")}</button>`
        : c && c.request ? `<span class="role-pill">${t("sent")}</span> <button class="btn btn-sm btn-ghost" data-gr="cancel" data-g="${esc(g.id)}">${t("cancel")}</button>`
        : `<button class="btn btn-sm btn-primary" data-gr="ask" data-g="${esc(g.id)}">${t("want")}</button>`;
      return `<div class="card">
        <p class="event-title">${esc(loc(g, "district"))}</p>
        <p class="event-meta">📅 ${esc([loc(g, "day"), g.time].filter(Boolean).join(", "))}</p>
        <p class="event-desc">${esc([loc(g, "leader"), loc(g, "topic")].filter(Boolean).join(" · "))}</p>
        <div class="event-footer">
          <span class="event-count">👥 ${c ? c.count : ""}</span>
          ${annCanWrite() ? `<button class="btn btn-sm btn-ghost" data-action="hg-edit" data-id="${esc(g.id)}" aria-label="edit">✎</button>` : ""}
          ${action}
        </div>
        ${asking === g.id && !mine && !(c && c.request) ? `<div class="form-stack">
          <input class="input" type="tel" data-draft="phone" placeholder="${t("phone")}" maxlength="30">
          <p class="th-sub">${t("phoneNote")}</p>
          <button class="btn btn-primary btn-full" data-gr="request" data-g="${esc(g.id)}">${t("send")}</button></div>` : ""}
      </div>`;
    }).join("")}</div>`;
  }
  const catalog = () => { setTimeout(refresh, 0); return `<div id="gr-root">${catalogHtml()}</div>`; };

  /* ---------------- карточка на главной ---------------- */
  let next = {};
  function homeHtml() {
    if (!sync()) return "";
    return all().filter((g) => inside(g.id)).map((g) => {
      if (!next[g.id]) {
        next[g.id] = { m: null };
        card(g.id).unsub.push(gref(g.id).collection("meetings").where("date", ">=", today()).orderBy("date").limit(1)
          .onSnapshot((s) => { next[g.id].m = s.empty ? null : s.docs[0].data(); refresh(); }, () => {}));
      }
      const m = next[g.id].m;
      return `<div class="card"><p class="th-sub">🏠 ${t("my")}</p><p class="event-title">${esc(loc(g, "district"))}</p>
        <p class="event-meta">${m ? `📅 ${esc(formatDateHuman(m.date))}, ${esc(m.time)} · ${esc(m.topic)}` : t("noMeet")}</p>
        <button class="btn btn-sm btn-primary" data-gr="home-open" data-g="${esc(g.id)}">${t("openBtn")}</button></div>`;
    }).join("");
  }
  const home = () => { setTimeout(refresh, 0); return `<div id="gr-home" class="stack">${homeHtml()}</div>`; };

  /* ---------------- внутри группы ---------------- */
  const docs = (s) => s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
  function openRoom(g) {
    closeRoom();
    const r = room = { g, people: [], requests: [], phones: {}, info: {}, meetings: [], rsvp: {}, tasks: {}, msgs: [], unsub: [], sub: {} };
    const listen = (q, fn) => r.unsub.push(q.onSnapshot((s) => { if (room === r) { fn(s); soft(); } }, (e) => console.warn(e)));
    const ref = gref(g);
    listen(ref.collection("private").doc("info"), (s) => { r.info = s.exists ? s.data() : {}; });
    listen(ref.collection("people"), (s) => {
      r.people = docs(s).sort((a, b) => String(a.name).localeCompare(String(b.name)));
      if (leads(g)) ref.set({ count: r.people.length }).catch(() => {});
    });
    listen(ref.collection("meetings").where("date", ">=", today()).orderBy("date").limit(20), (s) => {
      r.meetings = docs(s);
      r.meetings.forEach((m) => {
        if (r.sub[m.id]) return;
        const at = ref.collection("meetings").doc(m.id);
        r.sub[m.id] = ["rsvp", "tasks"].map((k) => at.collection(k).onSnapshot((x) => { r[k][m.id] = docs(x); soft(); }, () => {}));
      });
    });
    // новичок видит переписку только с момента вступления
    const since = leads(g) ? 0 : card(g).person.joinedAt;
    listen(ref.collection("messages").where("ts", ">=", since).orderBy("ts").limitToLast(100), (s) => { r.msgs = docs(s); });
    if (leads(g)) {
      listen(ref.collection("requests"), (s) => { r.requests = docs(s); });
      listen(ref.collection("phones"), (s) => { r.phones = {}; docs(s).forEach((p) => { r.phones[p.id] = p.phone; }); });
      // руководитель тоже входит в список людей
      ref.collection("people").doc(uid()).get().then((s) => { if (!s.exists) return s.ref.set({ name: myName(), phone: "", joinedAt: Date.now() }); }).catch((e) => console.warn(e));
    }
  }
  function open(g) { opened = g; tab = "meet"; drafts = {}; openRoom(g); render(); }

  const input = (key, ph, type, max) => `<input class="input" type="${type || "text"}" data-draft="${key}" placeholder="${ph}" maxlength="${max || 100}">`;

  function meetHtml() {
    const g = room.g, lead = leads(g);
    const address = lead
      ? `<div class="card form-stack"><label>${t("address")}${input("address", esc(room.info.address || t("address")), "text", 200)}</label><button class="btn btn-ghost btn-full" data-gr="address">${t("save")}</button></div>`
      : `<p class="event-meta">📍 ${esc(room.info.address || t("noAddress"))}</p>`;
    const list = room.meetings.map((m) => {
      const rsvp = room.rsvp[m.id] || [], mine = rsvp.find((x) => x.id === uid());
      const coming = rsvp.filter((x) => x.going);
      const btn = (going, key) => `<button class="btn btn-sm ${mine && mine.going === going ? "btn-primary" : "btn-ghost"}" data-gr="rsvp" data-m="${esc(m.id)}" data-v="${going ? 1 : ""}">${t(key)}</button>`;
      return `<div class="card">
        <p class="event-title">${esc(formatDateHuman(m.date))}, ${esc(m.time)}</p>
        <p class="event-desc">${esc(m.topic)}</p>
        <div class="event-footer">${btn(true, "go")} ${btn(false, "nogo")}</div>
        <p class="th-sub">${t("coming")}: ${coming.length}${coming.length ? " — " + coming.map((x) => esc(x.name)).join(", ") : ""}</p>
        ${(room.tasks[m.id] || []).map((k) => `<p class="gr-row"><span>${esc(k.title)}${k.name ? ` — <b>${esc(k.name)}</b>` : ""}</span>
          ${!k.uid ? `<button class="btn btn-sm btn-ghost" data-gr="take" data-m="${esc(m.id)}" data-id="${esc(k.id)}">${t("take")}</button>`
            : k.uid === uid() ? `<button class="btn btn-sm btn-ghost" data-gr="drop" data-m="${esc(m.id)}" data-id="${esc(k.id)}">${t("drop")}</button>` : ""}
          ${lead ? `<button class="btn btn-sm btn-ghost" data-gr="task-del" data-m="${esc(m.id)}" data-id="${esc(k.id)}" aria-label="${t("del")}">✕</button>` : ""}</p>`).join("")}
        ${lead ? `<div class="gr-row">${input("task-" + m.id, t("task"))}<button class="btn btn-sm btn-ghost" data-gr="task-add" data-m="${esc(m.id)}">${t("add")}</button></div>
          <button class="btn btn-sm btn-ghost" data-gr="meet-del" data-m="${esc(m.id)}">${t("del")}</button>` : ""}
      </div>`;
    }).join("");
    return `${address}${list || `<p class="empty-note">${t("noMeet")}</p>`}
      ${lead ? `<div class="card form-stack"><strong>${t("addMeet")}</strong>${input("date", t("date"), "date")}${input("time", t("time"), "time")}${input("topic", t("topic"))}
        <button class="btn btn-primary btn-full" data-gr="meet-add">${t("save")}</button></div>` : ""}`;
  }

  function msgsHtml() {
    if (!room.msgs.length) return `<p class="empty-note">${t("noMsgs")}</p>`;
    return room.msgs.map((m) => {
      const mine = m.uid === uid();
      return `<div class="th-msg ${mine ? "mine" : ""}">${mine ? "" : `<div class="th-msg-name">${esc(m.name)}</div>`}
        <div class="th-msg-text">${esc(m.text)}</div>
        <div class="th-msg-meta">${TeamHub.when(m.ts)}${mine ? ` <button data-gr="msg-del" data-id="${esc(m.id)}" aria-label="${t("del")}">✕</button>` : ""}</div></div>`;
    }).join("");
  }
  const chatHtml = () => `<div class="th-chat"><div class="th-msgs" id="gr-msgs">${msgsHtml()}</div>
    <div class="th-compose"><textarea class="input" rows="1" maxlength="1000" data-draft="msg" placeholder="${t("write")}"></textarea><button class="th-send" data-gr="send" aria-label="send">➤</button></div></div>`;

  function peopleHtml() {
    const g = room.g, lead = leads(g), me = card(g).person || {};
    const requests = lead && room.requests.length ? `<div class="card"><p class="event-title">${t("requests")}: ${room.requests.length}</p>${room.requests.map((q) => `
      <p class="gr-row"><span>${esc(q.name)}<br><a href="tel:${esc(q.phone.replace(/[^+0-9]/g, ""))}">${esc(q.phone)}</a></span>
      <button class="btn btn-sm btn-primary" data-gr="accept" data-id="${esc(q.id)}">${t("ok")}</button>
      <button class="btn btn-sm btn-ghost" data-gr="decline" data-id="${esc(q.id)}">${t("no")}</button></p>`).join("")}</div>` : "";
    const bosses = (p) => (Cloud.S.members || []).some((m) => m.id === p.id && (m.groupLeads || []).includes(g)) || (p.id === uid() && lead);
    const list = room.people.map((p) => {
      const phone = p.phone || (lead ? room.phones[p.id] : "") || "";
      return `<p class="gr-row"><span>${esc(p.name)}${bosses(p) || p.leader ? ` <span class="role-pill">${t("leader")}</span>` : ""}
        ${phone ? `<br><a href="tel:${esc(phone.replace(/[^+0-9]/g, ""))}">${esc(phone)}</a>` : ""}</span>
        ${lead && p.id !== uid() ? `<button class="btn btn-sm btn-ghost" data-gr="kick" data-id="${esc(p.id)}">${t("remove")}</button>` : ""}</p>`;
    }).join("");
    const own = `<div class="card form-stack">${input("myphone", t("phone"), "tel", 30)}
      <button class="btn btn-ghost btn-full" data-gr="share">${me.phone ? `✓ ${esc(me.phone)} · ${t("save")}` : t("share")}</button>
      ${lead ? "" : `<button class="btn btn-ghost btn-full" data-gr="leave">${t("leave")}</button>`}</div>`;
    return `${requests}<div class="card">${list}</div>${own}`;
  }

  function roomHtml() {
    if (!room) return "";
    const n = leads(room.g) && room.requests.length ? ` (${room.requests.length})` : "";
    const chip = (id, label) => `<button class="th-chip ${tab === id ? "active" : ""}" data-gr="tab" data-v="${id}">${label}</button>`;
    return `<div class="card"><button class="btn btn-sm btn-ghost" data-gr="back">‹ ${t("back")}</button><h2 class="section-title">${esc(title(room.g))}</h2>
      <div class="th-threads">${chip("meet", t("meet"))}${chip("chat", t("chat"))}${chip("people", t("people") + n)}</div></div>
      <div class="stack">${tab === "chat" ? chatHtml() : tab === "people" ? peopleHtml() : meetHtml()}</div>`;
  }
  const isOpen = () => !!opened && sync() && inside(opened);
  const screen = () => { if (!room) openRoom(opened); setTimeout(refresh, 0); return `<div id="gr-root">${roomHtml()}</div>`; };

  /* ---------------- действия ---------------- */
  const take = (k) => { const v = String(drafts[k] || "").trim(); delete drafts[k]; return v; };
  async function act(b) {
    const a = b.dataset.gr, g = b.dataset.g || (room && room.g), id = b.dataset.id, m = b.dataset.m;
    const ref = g ? gref(g) : null;
    const meeting = () => ref.collection("meetings").doc(m);
    switch (a) {
      case "ask": if (!sync()) return toast(t("login")); asking = asking === g ? "" : g; return refresh();
      case "request": {
        const phone = take("phone").slice(0, 30);
        if (!phone) return toast(t("phone"));
        await ref.collection("requests").doc(uid()).set({ name: myName(), phone, ts: Date.now() });
        asking = ""; return;
      }
      case "cancel": return ref.collection("requests").doc(uid()).delete();
      case "open": return open(g);
      case "home-open": if (typeof closeModal === "function") closeModal(); AppState.activeTab = "departments"; AppState.activeDepartment = "homegroups"; AppState.deptSubtab = "catalog"; return open(g);
      case "back": closeRoom(); opened = ""; return render();
      case "tab": tab = b.dataset.v; return refresh();
      case "accept": {
        const q = room.requests.find((x) => x.id === id);
        const batch = db().batch();
        batch.set(ref.collection("people").doc(id), { name: q.name, phone: "", joinedAt: Date.now() });
        batch.set(ref.collection("phones").doc(id), { phone: q.phone });
        batch.delete(ref.collection("requests").doc(id));
        return batch.commit();
      }
      case "decline": return ref.collection("requests").doc(id).delete();
      case "kick": case "leave": {
        if (!confirm(t("sure"))) return;
        const who = a === "leave" ? uid() : id;
        const batch = db().batch();
        batch.delete(ref.collection("people").doc(who));
        batch.delete(ref.collection("phones").doc(who));
        return batch.commit();
      }
      case "share": return ref.collection("people").doc(uid()).update({ phone: take("myphone").slice(0, 30) }); // пустое поле — скрыть
      case "address": { const v = take("address"); if (v) await ref.collection("private").doc("info").set({ address: v.slice(0, 200) }); return; }
      case "meet-add": {
        const date = drafts.date, time = drafts.time || "", topic = String(drafts.topic || "").trim();
        if (!date || !topic) return toast(t("date") + " · " + t("topic"));
        delete drafts.date; delete drafts.time; delete drafts.topic;
        await ref.collection("meetings").add({ date, time, topic: topic.slice(0, 100) });
        return refresh();
      }
      case "meet-del": if (confirm(t("sure"))) await meeting().delete(); return;
      case "rsvp": return meeting().collection("rsvp").doc(uid()).set({ name: myName(), going: !!b.dataset.v });
      case "task-add": { const v = take("task-" + m); if (v) await meeting().collection("tasks").add({ title: v.slice(0, 100), uid: "", name: "" }); return refresh(); }
      case "take": return meeting().collection("tasks").doc(id).update({ uid: uid(), name: myName() });
      case "drop": return meeting().collection("tasks").doc(id).update({ uid: "", name: "" });
      case "task-del": return meeting().collection("tasks").doc(id).delete();
      case "send": {
        const text = take("msg").slice(0, 1000);
        if (!text) return;
        const box = document.querySelector('[data-draft="msg"]');
        if (box) box.value = "";
        const ts = Date.now(), batch = db().batch();
        batch.set(ref.collection("messages").doc(), { uid: uid(), name: myName(), text, ts });
        batch.set(ref.collection("private").doc("last"), { from: uid(), ts });
        try { await batch.commit(); } catch (e) { drafts.msg = text; refresh(); throw e; }
        return;
      }
      case "msg-del": if (confirm(t("sure"))) await ref.collection("messages").doc(id).delete(); return;
    }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-gr]");
    if (b) act(b).catch((err) => { console.warn(err); toast(t("err")); });
  });
  document.addEventListener("input", (e) => { const k = e.target.dataset && e.target.dataset.draft; if (k) drafts[k] = e.target.value; });

  // уведомления: без текста сообщения
  function watch(put) {
    const unsub = [];
    if (!member()) return unsub;
    all().forEach((g) => {
      if (leads(g.id)) unsub.push(gref(g.id).collection("requests").onSnapshot((s) =>
        put("req-" + g.id, docs(s).map((q) => ({ icon: "🏠", head: `${t("newReq")}: ${title(g.id)}`, text: q.name, ts: q.ts, g: g.id }))), () => {}));
      // для не участника чтение запрещено правилами — это нормально
      unsub.push(gref(g.id).collection("private").doc("last").onSnapshot((s) => {
        const d = s.exists ? s.data() : null;
        put("msg-" + g.id, d && d.from !== uid() ? [{ icon: "💬", head: `${t("newMsg")}: ${title(g.id)}`, text: "", ts: d.ts, g: g.id }] : []);
      }, () => {}));
    });
    return unsub;
  }

  return { catalog, home, screen, isOpen, reset, watch };
})();
