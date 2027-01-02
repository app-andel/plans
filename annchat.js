/* =========================================================================
   annchat.js — контактное лицо объявления и переписка по нему.
   communities/{cid}/annContacts/{annId}: { uid, title, dept } — кому писать.
   communities/{cid}/annChats/{annId~contact~user} + /messages — видят только двое.
   ========================================================================= */
const AnnChat = (function () {
  const L = {
    ru: { photo: "Фото (баннер)", photoDel: "Убрать фото", link: "Ссылка (необязательно)", openLink: "Открыть ссылку", bad: "Не удалось открыть фото.", who: "Кому писать (необязательно)", none: "— никому —", write: "Написать", inbox: "Сообщения", empty: "Пока никто не написал", noMsg: "Сообщений пока нет", input: "Сообщение…", ann: "Объявление", err: "Не удалось. Проверьте, опубликованы ли новые правила.", delAsk: "Удалить сообщение?" },
    ua: { photo: "Фото (банер)", photoDel: "Прибрати фото", link: "Посилання (необов'язково)", openLink: "Відкрити посилання", bad: "Не вдалося відкрити фото.", who: "Кому писати (необов'язково)", none: "— нікому —", write: "Написати", inbox: "Повідомлення", empty: "Поки ніхто не написав", noMsg: "Повідомлень поки немає", input: "Повідомлення…", ann: "Оголошення", err: "Не вдалося. Перевірте, чи опубліковані нові правила.", delAsk: "Видалити повідомлення?" },
  };
  const tx = (k) => L[lang()][k];
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  const active = () => typeof Cloud !== "undefined" && cloudOn() && !!Cloud.S.member && !!Cloud.S.community;
  const uid = () => Cloud.S.user.uid;
  const base = () => firebase.firestore().doc(`communities/${Cloud.S.community.id}`);
  const chatId = (ann, contact, user) => `${ann}~${contact}~${user}`;

  let key = "", unsubs = [], contacts = {}, extras = {}, evExtras = {}, draftPhoto = null, mine = {}, theirs = {};
  let cur = { ann: "", contact: "", user: "" }, msgs = [], msgUnsub = null, msgId = "", draft = "";

  const all = () => Object.values(Object.assign({}, mine, theirs));
  const find = (id) => mine[id] || theirs[id];

  function stopMsgs() { if (msgUnsub) msgUnsub(); msgUnsub = null; msgId = ""; msgs = []; }
  function subscribe() {
    const next = active() ? Cloud.S.community.id + "|" + uid() : "";
    if (next === key) return;
    unsubs.forEach((f) => f()); unsubs = []; stopMsgs(); contacts = {}; extras = {}; evExtras = {}; mine = {}; theirs = {}; key = next;
    if (!next) return;
    const warn = (e) => console.warn("annchat:", e);
    const map = (s) => Object.fromEntries(s.docs.map((d) => [d.id, Object.assign({ id: d.id, pending: d.metadata.hasPendingWrites }, d.data())]));
    unsubs.push(base().collection("annExtras").onSnapshot((s) => { extras = map(s); redraw(); }, warn));
    unsubs.push(base().collection("eventExtras").onSnapshot((s) => { evExtras = map(s); redraw(); }, warn));
    unsubs.push(base().collection("annContacts").onSnapshot((s) => { contacts = map(s); redraw(); }, warn));
    const listen = (field, set) => unsubs.push(base().collection("annChats").where(field, "==", uid())
      .onSnapshot({ includeMetadataChanges: true }, (s) => { set(map(s)); ensure(); paint(); Chats.refresh(); }, warn));
    listen("user", (v) => { mine = v; });
    listen("contact", (v) => { theirs = v; });
  }
  // не перерисовываем страницу, пока человек что-то набирает
  function redraw() {
    const a = document.activeElement;
    if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) return;
    render();
  }

  // ---------- поля в форме объявления: фото, ссылка, кому писать ----------
  const safeImg = (v) => (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v || "") ? v : "");
  const safeLink = (v) => (/^https?:\/\/[^\s]+$/i.test(v || "") ? v : "");
  function field(annId, isEvent) {
    if (!active()) return "";
    subscribe();
    draftPhoto = null; // null — фото не меняли, "" — убрать
    const x = (isEvent ? evExtras : extras)[annId] || {}, photo = safeImg(x.photo);
    const chosen = (contacts[annId] || {}).uid || "";
    const people = (Cloud.S.members || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name), "uk"));
    return `<label>${tx("photo")}<input class="input" type="file" accept="image/*" id="an-photo"></label>
      <img id="an-preview" class="an-banner" alt="" ${photo ? `src="${photo}"` : "hidden"}>
      <button type="button" class="btn btn-ghost btn-sm" id="an-photo-del" data-an="nophoto" ${photo ? "" : "hidden"}>${tx("photoDel")}</button>
      <label>${tx("link")}<input class="input" type="url" id="an-link" maxlength="500" placeholder="https://" value="${esc(x.link || "")}"></label>
      ${isEvent ? "" : `<label>${tx("who")}<select class="input" id="an-contact"><option value="">${tx("none")}</option>${people.map((m) => `<option value="${esc(m.id)}"${m.id === chosen ? " selected" : ""}>${esc(m.name || m.email)}</option>`).join("")}</select></label>`}`;
  }
  function preview(src) {
    const img = document.getElementById("an-preview"), del = document.getElementById("an-photo-del");
    if (!img) return;
    if (src) img.src = src; else img.removeAttribute("src");
    img.hidden = del.hidden = !src;
  }
  // уменьшаем до ширины 1200 и сжимаем, пока не поместится в базу
  function shrink(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        let width = Math.min(1200, img.width), out = "";
        for (let i = 0; i < 6 && (!out || out.length > 600000); i++, width *= 0.8) {
          const c = document.createElement("canvas");
          c.width = Math.round(width); c.height = Math.max(1, Math.round(width * img.height / img.width));
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          out = c.toDataURL("image/jpeg", 0.8);
        }
        URL.revokeObjectURL(url);
        res(out);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("image")); };
      img.src = url;
    });
  }
  function picked() {
    const el = document.getElementById("an-contact");
    if (!document.getElementById("an-link")) return null;
    let link = document.getElementById("an-link").value.trim();
    if (link && !/^https?:\/\//i.test(link)) link = "https://" + link;
    return { contact: el ? el.value : "", photo: draftPhoto, link: safeLink(link.slice(0, 500)) };
  }
  async function save(annId, form, title, dept) {
    if (!form || !active()) return;
    const contact = form.contact, ref = base().collection("annContacts").doc(annId), extra = base().collection("annExtras").doc(annId);
    try {
      const chosen = await form.photo;
      const photo = safeImg(chosen === null ? (extras[annId] || {}).photo : chosen);
      if (photo || form.link) await extra.set({ photo, link: form.link, dept: String(dept || "") });
      else if (extras[annId]) await extra.delete();
      if (contact) await ref.set({ uid: contact, title: String(title || "").slice(0, 200), dept: String(dept || "") });
      else if (contacts[annId]) await ref.delete();
    } catch (e) { console.warn(e); toast(tx("err")); }
  }

  // фото и ссылка мероприятия: communities/{cid}/eventExtras/{eventId}
  async function saveEvent(eventId, form, dept) {
    if (!form || !active()) return;
    const ref = base().collection("eventExtras").doc(eventId);
    try {
      const chosen = await form.photo;
      const photo = safeImg(chosen === null ? (evExtras[eventId] || {}).photo : chosen);
      if (photo || form.link) await ref.set({ photo, link: form.link, dept: String(dept || "") });
      else if (evExtras[eventId]) await ref.delete();
    } catch (e) { console.warn(e); toast(tx("err")); }
  }
  function eventBanner(eventId) {
    if (!active() || !eventId) return "";
    subscribe();
    const photo = safeImg((evExtras[eventId] || {}).photo);
    return photo ? `<img class="an-banner ev-banner" src="${photo}" alt="">` : "";
  }
  function eventUrl(eventId) {
    return active() && eventId ? safeLink((evExtras[eventId] || {}).link) || "" : "";
  }
  function eventLink(eventId) {
    if (!active() || !eventId) return "";
    const href = safeLink((evExtras[eventId] || {}).link);
    return href ? `<a class="btn btn-ghost btn-sm an-write" href="${esc(href)}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg><span>${tx("openLink")}</span></a>` : "";
  }

  // ---------- на карточке объявления: баннер, ссылка, кнопка «Написать» ----------
  const LINK_ICON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>`;
  function banner(a) {
    if (!active()) return "";
    subscribe();
    const photo = safeImg((extras[a.id] || {}).photo);
    if (!photo) return "";
    const img = `<img class="an-banner" src="${photo}" alt="">`;
    const href = safeLink((extras[a.id] || {}).link);
    // есть ссылка — нажатие на афишу открывает её; значок в углу это подсказывает
    return href ? `<a class="an-linked" href="${esc(href)}" target="_blank" rel="noopener noreferrer" aria-label="${tx("openLink")}">${img}<i class="an-linked-mark">${LINK_ICON}</i></a>` : img;
  }
  function button(a) {
    if (!active()) return "";
    subscribe();
    const href = safeLink((extras[a.id] || {}).link);
    // без афиши нажимать не на что — оставляем маленькую текстовую ссылку
    const link = href && !safeImg((extras[a.id] || {}).photo) ? `<a class="an-textlink" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${LINK_ICON}<span>${tx("openLink")}</span></a>` : "";
    const c = contacts[a.id];
    if (!c) return link;
    const me = c.uid === uid();
    const name = PrivateChat.person(c.uid).name;
    return `${link}<button type="button" class="btn btn-primary btn-sm an-write" data-an="open" data-id="${esc(a.id)}">💬 ${me ? tx("inbox") : `${tx("write")}: ${esc(name)}`}</button>`;
  }

  // ---------- список «Чаты» ----------
  const SEEN = () => "church_app_annchats_v1:" + uid();
  function seen() { try { return JSON.parse(localStorage.getItem(SEEN())) || {}; } catch (e) { return {}; } }
  const fresh = (c, s) => c.from !== uid() && c.ts > (s[c.id] || 0);
  function markSeen(c) {
    const s = seen();
    if (!c || !fresh(c, s)) return;
    s[c.id] = c.ts;
    try { localStorage.setItem(SEEN(), JSON.stringify(s)); } catch (e) { /* без сохранения */ }
    Chats.refresh();
  }
  function title(annId) {
    const a = allAnnouncements().find((x) => x.id === annId);
    return (a && loc(a, "title")) || (contacts[annId] || {}).title || (all().find((c) => c.ann === annId) || {}).title || tx("ann");
  }
  // по одной строке на объявление
  function rows() {
    if (!active()) return [];
    subscribe();
    const s = seen(), by = {};
    all().forEach((c) => (by[c.ann] = by[c.ann] || []).push(c));
    return Object.keys(by).map((ann) => {
      const list = by[ann].slice().sort((a, b) => b.ts - a.ts), last = list[0];
      return { key: "a:" + ann, kind: "ann", id: ann, icon: "📣", name: title(ann), ts: last.ts,
        text: last.contact === uid() ? `${last.userName}: ${last.last}` : last.last, n: list.filter((c) => fresh(c, s)).length };
    });
  }

  // ---------- экран переписки ----------
  function open(ann) {
    const c = contacts[ann], old = all().filter((x) => x.ann === ann);
    const organizer = (c && c.uid === uid()) || old.some((x) => x.contact === uid());
    stopMsgs(); draft = "";
    if (organizer) cur = { ann, contact: uid(), user: "" };
    else {
      const contact = c ? c.uid : (old[0] || {}).contact;
      if (!contact) return;
      cur = { ann, contact, user: uid() };
    }
    Chats.openAnn(ann);
  }
  const curId = () => (cur.user ? chatId(cur.ann, cur.contact, cur.user) : "");
  function ensure() {
    const id = curId(), c = id && find(id);
    if (!c || c.pending || msgId === id || !document.getElementById("an-root")) return;
    stopMsgs(); msgId = id;
    msgUnsub = base().collection("annChats").doc(id).collection("messages").orderBy("ts").limitToLast(100)
      .onSnapshot((s) => { msgs = s.docs.map((d) => Object.assign({ id: d.id }, d.data())); paint(); }, (e) => { msgId = ""; console.warn("annchat:", e); });
  }
  function body() {
    const head = "";
    if (!cur.user) {
      const s = seen(), list = Object.values(theirs).filter((c) => c.ann === cur.ann).sort((a, b) => b.ts - a.ts);
      return head + (list.length ? `<div class="card cl-list">${list.map((c) => `
        <button type="button" class="cl-row${fresh(c, s) ? " fresh" : ""}" data-an="person" data-user="${esc(c.user)}">
          ${Avatar.face(c.user, c.userName)}
          <span class="cl-body"><span class="cl-name">${esc(c.userName)}</span><span class="cl-text">${esc(c.last)}</span></span>
          <span class="cl-side">${fresh(c, s) ? `<span class="cl-n">●</span>` : ""}</span>
        </button>`).join("")}</div>` : `<p class="empty-note">${tx("empty")}</p>`);
    }
    const c = find(curId()), organizer = cur.contact === uid();
    const other = organizer ? (c ? c.userName : "") : PrivateChat.person(cur.contact).name;
    return `${head}${organizer ? `<button type="button" class="btn btn-ghost btn-sm" data-an="people">‹ ${tx("inbox")}</button>` : ""}
      <div class="pv-head">${esc(other)}</div>
      <div class="th-msgs" id="an-msgs">${msgs.length ? msgs.map((m) => MsgUI.bubble(m, { mine: m.uid === uid() })).join("") : `<p class="empty-note">${tx("noMsg")}</p>`}</div>
      ${MsgUI.replyBar("annchat")}
      <div class="th-compose">${ChatAttach.button(`data-an="attach"`)}<textarea id="an-input" class="input" rows="1" maxlength="1000" placeholder="${tx("input")}"></textarea><button class="th-send" data-an="send" aria-label="send">➤</button></div>`;
  }
  function paint() {
    const el = document.getElementById("an-root");
    if (!el) return;
    const focus = document.activeElement && document.activeElement.id === "an-input";
    el.innerHTML = body();
    const inp = document.getElementById("an-input"), box = document.getElementById("an-msgs");
    if (inp) { inp.value = draft; if (focus) inp.focus(); }
    if (box) { box.scrollTop = box.scrollHeight; markSeen(find(curId())); }
  }
  function view() {
    setTimeout(() => { ensure(); paint(); }, 0);
    const ua = lang() === "ua";
    // шапка: «назад» и название объявления; нажатие на название открывает само объявление
    return `<div class="chat-top">
        <button type="button" class="chat-top-back" data-cl="list" aria-label="${ua ? "Чати" : "Чаты"}">‹</button>
        <button type="button" class="chat-top-link" data-an="goto" data-id="${esc(cur.ann)}">
          <span class="chat-top-icon"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10v4h4l9 5V5l-9 5zM19 9a4 4 0 0 1 0 6"/></svg></span>
          <span class="chat-top-text"><b>${esc(title(cur.ann))}</b><small>${ua ? "Відкрити оголошення" : "Открыть объявление"} ›</small></span>
        </button>
      </div>
      <div class="th-chat" id="an-root">${body()}</div>`;
  }

  // переход из чата к объявлению на главной
  function gotoAnn(id) {
    const home = document.querySelector('.nav-btn[data-tab="home"]');
    if (!home) return;
    home.click();
    setTimeout(() => {
      const card = [...document.querySelectorAll("[data-ann-id]")].find((x) => x.dataset.annId === id);
      if (!card) { toast(lang() === "ua" ? "Цього оголошення вже немає на головній" : "Этого объявления уже нет на главной"); return; }
      card.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  }

  async function send() {
    const text = draft.trim().slice(0, 1000), id = curId();
    if (!text || !id) return;
    const reply = MsgUI.takeReply("annchat");
    draft = ""; paint();
    try {
      const ts = Date.now(), chat = base().collection("annChats").doc(id), mref = chat.collection("messages").doc();
      const head = { ts, from: uid(), last: text.slice(0, 120) };
      const batch = firebase.firestore().batch();
      if (find(id)) batch.update(chat, head);
      else batch.set(chat, Object.assign({ ann: cur.ann, title: String(title(cur.ann)).slice(0, 200), contact: cur.contact, user: cur.user, userName: String(Cloud.S.member.name || "—").slice(0, 80) }, head));
      batch.set(mref, Object.assign({ uid: uid(), ts, text }, reply ? { reply } : {}));
      await batch.commit();
      ensure();
    } catch (e) { console.warn(e); draft = text; paint(); MsgUI.setReply("annchat", reply); toast(tx("err")); }
  }

  function attach() {
    const id = curId(), at = Object.assign({}, cur), me = uid();
    if (!id) return;
    const name = String(title(at.ann)).slice(0, 200);
    ChatAttach.open({
      kind: "annchat", chat: id, uids: [at.contact, at.user], title: name,
      fresh: !find(id), // пока переписки нет в базе, скрипт файлов не может проверить доступ
      post: async (text, img) => {
        const ts = Date.now(), chat = base().collection("annChats").doc(id), mref = chat.collection("messages").doc();
        const head = { ts, from: me, last: text.slice(0, 120) };
        const batch = firebase.firestore().batch();
        if (find(id)) batch.update(chat, head);
        else batch.set(chat, Object.assign({ ann: at.ann, title: name, contact: at.contact, user: at.user, userName: String(Cloud.S.member.name || "—").slice(0, 80) }, head));
        batch.set(mref, Object.assign({ uid: me, ts, text }, img ? { img } : {}));
        await batch.commit();
        ensure();
      },
    });
  }

  document.addEventListener("change", (e) => {
    if (e.target.id !== "an-photo" || !e.target.files || !e.target.files[0]) return;
    const before = draftPhoto;
    draftPhoto = shrink(e.target.files[0]).then((out) => { preview(out); return out; })
      .catch((err) => { console.warn(err); toast(tx("bad")); return before; });
  });
  document.addEventListener("input", (e) => { if (e.target.id === "an-input") draft = e.target.value; });
  document.addEventListener("keydown", (e) => {
    if (e.target.id !== "an-input" || e.key !== "Enter" || e.shiftKey) return;
    e.preventDefault(); send();
  });
  document.addEventListener("click", (e) => {
    const go = e.target.closest && e.target.closest('[data-an="goto"]');
    if (go) { gotoAnn(go.dataset.id); return; }
    const b = e.target.closest && e.target.closest("[data-an]");
    if (!b) return;
    const a = b.dataset.an;
    if (a === "open") open(b.dataset.id);
    else if (a === "person") { stopMsgs(); draft = ""; cur.user = b.dataset.user; ensure(); paint(); }
    else if (a === "people") { stopMsgs(); cur.user = ""; paint(); }
    else if (a === "send") send();
    else if (a === "attach") attach();
    else if (a === "nophoto") { draftPhoto = ""; document.getElementById("an-photo").value = ""; preview(""); }
  });

  const openRef = () => (document.getElementById("an-msgs") && curId() && find(curId()) ? base().collection("annChats").doc(curId()) : null);
  MsgUI.register("annchat", {
    ref: openRef,
    get: (id) => msgs.find((m) => m.id === id),
    author: (m) => (m.uid === uid() ? Cloud.S.member.name || "—" : PrivateChat.person(m.uid).name),
    canDelete: (m) => m.uid === uid(),
    remove: async (id) => {
      if (!confirm(tx("delAsk"))) return;
      try { await base().collection("annChats").doc(curId()).collection("messages").doc(id).delete(); }
      catch (err) { console.warn(err); toast(tx("err")); }
    },
  });

  return { field, picked, save, saveEvent, eventBanner, eventUrl, eventLink, banner, button, rows, open, view };
})();
