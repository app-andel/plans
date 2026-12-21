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
      write: "Сообщение группе…", noMsgs: "Сообщений пока нет", err: "Не удалось. Проверьте связь.", newMsg: "Новое сообщение в группе", newReq: "Заявка в группу", ppl: "чел.",
      about: "Обзор", desc: "О группе", contacts: "Контакты", photo: "Добавить фото", edit: "Описание и контакты (видны всем в общине)", pending: "Ваша заявка ждёт ответа руководителя" },
    ua: { want: "Хочу до групи", sent: "Заявку надіслано", openBtn: "Відкрити", cancel: "Відкликати", phone: "Телефон", send: "Надіслати заявку",
      phoneNote: "Телефон побачить лише керівник групи.", login: "Щоб приєднатися, спочатку увійдіть у спільноту.", back: "Усі групи",
      meet: "Зустрічі", chat: "Чат", people: "Люди", my: "Моя група", noMeet: "Зустрічей поки не заплановано", addMeet: "Запланувати зустріч",
      date: "Дата", time: "Час", topic: "Тема", save: "Зберегти", go: "Прийду", nogo: "Не зможу", coming: "Прийдуть", task: "Що принести чи підготувати", add: "Додати",
      take: "Візьму", drop: "Відмовитися", del: "Видалити", sure: "Ви впевнені?", address: "Адреса зустрічей", noAddress: "Адресу не вказано", requests: "Заявки",
      ok: "Прийняти", no: "Відхилити", leader: "Керівник", share: "Показувати мій телефон групі", leave: "Вийти з групи", remove: "Прибрати",
      write: "Повідомлення групі…", noMsgs: "Повідомлень поки немає", err: "Не вдалося. Перевірте зв'язок.", newMsg: "Нове повідомлення в групі", newReq: "Заявка до групи", ppl: "осіб",
      about: "Огляд", desc: "Про групу", contacts: "Контакти", photo: "Додати фото", edit: "Опис і контакти (бачать усі в спільноті)", pending: "Ваша заявка чекає відповіді керівника" },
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
  // полный список участников: руководитель группы, руководитель домашних церквей и пастор
  const overseer = () => {
    const m = member();
    return !!m && !viewMasked() && (m.role === "pastor" || (m.role === "leader" && (m.departments || []).includes("homegroups")));
  };
  const seesList = (g) => leads(g) || overseer();
  // страницу группы (описание, фото, контакты) могут заполнять руководитель и администраторы
  const canEdit = (g) => leads(g) || (!!member() && !viewMasked() && (["owner", "admin"].includes(member().role) || (member().role === "leader" && (member().departments || []).includes("homegroups"))));
  const today = () => new Date().toLocaleDateString("sv");

  let owner = "", opened = "", tab = "about", asking = "";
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
      if (opened && room && room.inside !== inside(opened)) { openRoom(opened); } // приняли или убрали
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
      const status = signed && inside(g.id) ? t("my") : c && c.request ? t("sent") : "";
      const when = [loc(g, "day"), g.time].filter(Boolean).join(", ");
      return `<div class="card gr-card" data-gr="open" data-g="${esc(g.id)}" role="button" tabindex="0">
        <div class="gr-row"><span><span class="event-title">${esc(loc(g, "district"))}</span>
          ${when ? `<br><span class="event-meta">📅 ${esc(when)}</span>` : ""}
          ${status ? `<br><span class="role-pill">${status}</span>` : ""}</span>
          ${annCanWrite() ? `<button class="btn btn-sm btn-ghost" data-action="hg-edit" data-id="${esc(g.id)}" aria-label="edit">✎</button>` : ""}
          <span aria-hidden="true">›</span></div>
      </div>`;
    }).join("")}</div>`;
  }

  /* ---------------- страница группы ---------------- */
  function aboutHtml() {
    const g = room.g, x = group(g) || {}, c = member() ? card(g) : null, p = room.profile, mine = inside(g);
    const when = [loc(x, "day"), x.time].filter(Boolean).join(", ");
    const tel = (p.phone || "").replace(/[^+0-9]/g, "");
    const join = mine ? "" : c && c.request
      ? `<div class="card form-stack"><p>${t("pending")}</p><button class="btn btn-ghost btn-full" data-gr="cancel">${t("cancel")}</button></div>`
      : asking === g
        ? `<div class="card form-stack">${input("phone", t("phone"), "tel", 30)}<p class="th-sub">${t("phoneNote")}</p><button class="btn btn-primary btn-full" data-gr="request">${t("send")}</button></div>`
        : `<button class="btn btn-primary btn-full" data-gr="ask">${t("want")}</button>`;
    const photos = room.photos.map((f) => `<figure class="gr-photo"><img src="${esc(f.data)}" alt="">${canEdit(g) ? `<button class="btn btn-sm btn-ghost" data-gr="photo-del" data-id="${esc(f.id)}">${t("del")}</button>` : ""}</figure>`).join("");
    const me = (c && c.person) || {};
    return `
      ${photos ? `<div class="gr-photos">${photos}</div>` : ""}
      <div class="card">
        ${p.about || loc(x, "topic") ? `<p class="event-title">${t("desc")}</p><p class="gr-text">${esc(p.about || loc(x, "topic"))}</p>` : ""}
        ${loc(x, "leader") ? `<p>👤 ${t("leader")}: <b>${esc(loc(x, "leader"))}</b></p>` : ""}
        ${when ? `<p>📅 ${esc(when)}</p>` : ""}
        ${p.phone ? `<p>📞 <a href="tel:${esc(tel)}">${esc(p.phone)}</a></p>` : ""}
      </div>
      ${join}
      ${canEdit(g) ? `<div class="card form-stack"><strong>${t("edit")}</strong>
        <textarea class="input" rows="4" maxlength="1500" data-draft="about" placeholder="${t("desc")}">${esc(p.about || "")}</textarea>
        <input class="input" type="tel" maxlength="30" data-draft="contact" placeholder="${t("contacts")}" value="${esc(p.phone || "")}">
        <button class="btn btn-ghost btn-full" data-gr="profile">${t("save")}</button>
        ${room.photos.length < 6 ? `<label class="btn btn-ghost btn-full">${t("photo")}<input type="file" accept="image/*" data-gr-file hidden></label>` : ""}</div>` : ""}
      ${mine && !leads(g) ? `<div class="card form-stack">${input("myphone", t("phone"), "tel", 30)}
        <button class="btn btn-ghost btn-full" data-gr="share">${me.phone ? `✓ ${esc(me.phone)} · ${t("save")}` : t("phone") + " · " + t("save")}</button>
        <button class="btn btn-ghost btn-full" data-gr="leave">${t("leave")}</button></div>` : ""}`;
  }

  // фото уменьшаем на телефоне, чтобы оно помещалось в запись базы
  function shrink(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1200 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        let q = 0.8, data = c.toDataURL("image/jpeg", q);
        while (data.length > 400000 && q > 0.3) data = c.toDataURL("image/jpeg", (q -= 0.1));
        res(data);
      };
      img.onerror = rej;
      img.src = url;
    });
  }
  document.addEventListener("change", async (e) => {
    const inp = e.target;
    if (!inp.matches || !inp.matches("[data-gr-file]") || !inp.files[0] || !room) return;
    const ref = gref(room.g);
    try { await ref.collection("photos").add({ data: await shrink(inp.files[0]), ts: Date.now() }); }
    catch (err) { console.warn(err); toast(t("err")); }
  });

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
    const r = room = { g, inside: inside(g), profile: {}, photos: [], people: [], requests: [], phones: {}, info: {}, meetings: [], rsvp: {}, tasks: {}, msgs: [], unsub: [], sub: {} };
    const listen = (q, fn) => r.unsub.push(q.onSnapshot((s) => { if (room === r) { fn(s); soft(); } }, (e) => console.warn(e)));
    const ref = gref(g);
    listen(ref.collection("public").doc("profile"), (s) => { r.profile = s.exists ? s.data() : {}; });
    listen(ref.collection("photos").orderBy("ts"), (s) => { r.photos = docs(s); });
    if (seesList(g)) {
      listen(ref.collection("people"), (s) => {
        r.people = docs(s).sort((a, b) => String(a.name).localeCompare(String(b.name)));
        if (leads(g)) ref.set({ count: r.people.length }).catch(() => {});
      });
      listen(ref.collection("phones"), (s) => { r.phones = {}; docs(s).forEach((p) => { r.phones[p.id] = p.phone; }); });
    }
    if (!r.inside) return;
    listen(ref.collection("private").doc("info"), (s) => { r.info = s.exists ? s.data() : {}; });
    listen(ref.collection("meetings").where("date", ">=", today()).orderBy("date").limit(20), (s) => {
      r.meetings = docs(s);
      r.meetings.forEach((m) => {
        if (r.sub[m.id]) return;
        const at = ref.collection("meetings").doc(m.id);
        const answers = leads(g)
          ? at.collection("rsvp").onSnapshot((x) => { r.rsvp[m.id] = docs(x); soft(); }, () => {})
          : at.collection("rsvp").doc(uid()).onSnapshot((x) => { r.rsvp[m.id] = x.exists ? [Object.assign({ id: uid() }, x.data())] : []; soft(); }, () => {});
        r.sub[m.id] = [answers, at.collection("tasks").onSnapshot((x) => { r.tasks[m.id] = docs(x); soft(); }, () => {})];
      });
    });
    // новичок видит переписку только с момента вступления
    const since = leads(g) ? 0 : card(g).person.joinedAt;
    listen(ref.collection("messages").where("ts", ">=", since).orderBy("ts").limitToLast(100), (s) => { r.msgs = docs(s); });
    if (leads(g)) {
      listen(ref.collection("requests"), (s) => { r.requests = docs(s); });
      // руководитель тоже входит в список людей
      ref.collection("people").doc(uid()).get().then((s) => { if (!s.exists) return s.ref.set({ name: myName(), phone: "", joinedAt: Date.now() }); }).catch((e) => console.warn(e));
    }
  }
  function open(g, to) { if (!sync()) return toast(t("login")); opened = g; tab = to || "about"; asking = ""; drafts = {}; openRoom(g); render(); }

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
        ${lead ? `<p class="th-sub">${t("coming")}: ${coming.length}${coming.length ? " — " + coming.map((x) => esc(x.name)).join(", ") : ""}</p>` : ""}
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
    const g = room.g, lead = leads(g);
    const requests = lead && room.requests.length ? `<div class="card"><p class="event-title">${t("requests")}: ${room.requests.length}</p>${room.requests.map((q) => `
      <p class="gr-row"><span>${esc(q.name)}<br><a href="tel:${esc(q.phone.replace(/[^+0-9]/g, ""))}">${esc(q.phone)}</a></span>
      <button class="btn btn-sm btn-primary" data-gr="accept" data-id="${esc(q.id)}">${t("ok")}</button>
      <button class="btn btn-sm btn-ghost" data-gr="decline" data-id="${esc(q.id)}">${t("no")}</button></p>`).join("")}</div>` : "";
    const bosses = (p) => (Cloud.S.members || []).some((m) => m.id === p.id && (m.groupLeads || []).includes(g)) || (p.id === uid() && lead);
    const list = room.people.map((p) => {
      const phone = p.phone || room.phones[p.id] || "";
      return `<p class="gr-row"><span>${esc(p.name)}${bosses(p) || p.leader ? ` <span class="role-pill">${t("leader")}</span>` : ""}
        ${phone ? `<br><a href="tel:${esc(phone.replace(/[^+0-9]/g, ""))}">${esc(phone)}</a>` : ""}</span>
        ${lead && p.id !== uid() ? `<button class="btn btn-sm btn-ghost" data-gr="kick" data-id="${esc(p.id)}">${t("remove")}</button>` : ""}</p>`;
    }).join("");
    return `${requests}<div class="card">${list || "—"}</div>`;
  }

  function roomHtml() {
    if (!room) return "";
    const g = room.g, n = leads(g) && room.requests.length ? ` (${room.requests.length})` : "";
    const tabs = ["about"].concat(inside(g) ? ["meet", "chat"] : [], seesList(g) ? ["people"] : []);
    if (!tabs.includes(tab)) tab = "about";
    const chip = (id) => `<button class="th-chip ${tab === id ? "active" : ""}" data-gr="tab" data-v="${id}">${t(id)}${id === "people" ? n : ""}</button>`;
    return `<div class="card"><button class="btn btn-sm btn-ghost" data-gr="back">‹ ${t("back")}</button><h2 class="section-title">${esc(title(g))}</h2>
      ${tabs.length > 1 ? `<div class="th-threads">${tabs.map(chip).join("")}</div>` : ""}</div>
      <div class="stack">${tab === "chat" ? chatHtml() : tab === "people" ? peopleHtml() : tab === "meet" ? meetHtml() : aboutHtml()}</div>`;
  }
  const isOpen = () => !!opened && sync();
  const screen = () => { if (!room) openRoom(opened); setTimeout(refresh, 0); return `<div id="gr-root">${roomHtml()}</div>`; };

  /* ---------------- действия ---------------- */
  const take = (k) => { const v = String(drafts[k] || "").trim(); delete drafts[k]; return v; };
  async function act(b) {
    const a = b.dataset.gr, g = b.dataset.g || (room && room.g), id = b.dataset.id, m = b.dataset.m;
    const ref = g ? gref(g) : null;
    const meeting = () => ref.collection("meetings").doc(m);
    switch (a) {
      case "ask": asking = g; return refresh();
      case "profile": {
        const about = drafts.about !== undefined ? drafts.about : room.profile.about || "";
        const phone = drafts.contact !== undefined ? drafts.contact : room.profile.phone || "";
        delete drafts.about; delete drafts.contact;
        await ref.collection("public").doc("profile").set({ about: String(about).trim().slice(0, 1500), phone: String(phone).trim().slice(0, 30) });
        return;
      }
      case "photo-del": if (confirm(t("sure"))) await ref.collection("photos").doc(id).delete(); return;
      case "request": {
        const phone = take("phone").slice(0, 30);
        if (!phone) return toast(t("phone"));
        await ref.collection("requests").doc(uid()).set({ name: myName(), phone, ts: Date.now() });
        asking = ""; return refresh();
      }
      case "cancel": return ref.collection("requests").doc(uid()).delete();
      case "open": return open(g);
      case "home-open": if (typeof closeModal === "function") closeModal(); AppState.activeTab = "departments"; AppState.activeDepartment = "homegroups"; AppState.deptSubtab = "catalog"; return open(g, "meet");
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
    if (e.target.closest && e.target.closest('[data-action="hg-edit"]')) return; // карандаш не открывает группу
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
