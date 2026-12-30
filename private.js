/* =========================================================================
   private.js — личные чаты. communities/{cid}/privateChats/{uidA_uidB}/messages.
   Без пароля: читать может только эта пара (см. firestore.rules) и тот,
   у кого есть доступ к консоли Firebase.
   ========================================================================= */
const PrivateChat = (function () {
  const L = {
    ru: { wait: "Подождите…", nobody: "Пока некому писать", pick: "Выберите собеседника", only: "Личная переписка: вы и", bad: "Старое зашифрованное сообщение", empty: "Сообщений пока нет", write: "Личное сообщение…", err: "Не удалось. Проверьте связь.", delAsk: "Удалить сообщение?" },
    ua: { wait: "Зачекайте…", nobody: "Поки нікому писати", pick: "Оберіть співрозмовника", only: "Особисте листування: ви та", bad: "Старе зашифроване повідомлення", empty: "Повідомлень поки немає", write: "Особисте повідомлення…", err: "Не вдалося. Перевірте зв'язок.", delAsk: "Видалити повідомлення?" },
  };
  const lang = () => (Data.get().settings.language === "ua" ? "ua" : "ru");
  const t = (k) => L[lang()][k];
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  const BOSS = ["owner", "admin", "pastor", "presbyter"];
  const db = () => firebase.firestore();
  const base = () => db().doc(`communities/${Cloud.S.community.id}`);
  const myUid = () => Cloud.S.user.uid;
  const myRole = () => (Cloud.S.member || {}).role;
  const members = () => Cloud.S.members || [];
  const nameOf = (m) => (m && (m.name || m.email)) || "—";
  const pairOf = (a, b) => [a, b].sort().join("_");
  const leads = (m, dept) => m.role === "leader" && (m.departments || []).includes(dept);

  // с кем я могу вести личную переписку на экране этого отдела
  function peers(dept) {
    let list = [];
    if (BOSS.includes(myRole())) list = members().filter((m) => leads(m, dept));
    else if (leads(Cloud.S.member || {}, dept)) list = members().filter((m) => BOSS.includes(m.role));
    return list.filter((m) => m.id !== myUid());
  }

  // основатель пишет любому участнику (и отвечают ему); остальные — как раньше
  const founderId = () => (Cloud.S.community || {}).ownerId;
  const person = (uid) => members().find((m) => m.id === uid)
    || { id: uid, name: uid === founderId() ? (lang() === "ua" ? "Засновник" : "Основатель") : "—" };
  function allowed(uid) {
    if (!uid || uid === myUid()) return false;
    if (myRole() === "owner" || uid === founderId()) return true;
    const m = members().find((x) => x.id === uid);
    if (!m) return false;
    if (m.role === "owner") return true;
    return (BOSS.includes(myRole()) && m.role === "leader") || (myRole() === "leader" && BOSS.includes(m.role));
  }
  let solo = null;                  // разговор открыт из списка «Чаты», без отдела

  let owner = null, dept = null, peer = null, draft = "";
  let oldKey = null;                // ключ прежних зашифрованных сообщений, если остался на устройстве
  let conv = fresh();
  function fresh() { return { id: null, unsub: [], msgs: [], loaded: false, run: 0 }; }
  function stop() { conv.unsub.forEach((f) => f()); conv = fresh(); }
  function reset() { stop(); owner = null; oldKey = null; peer = null; draft = ""; }

  function paint() {
    const el = document.getElementById("pv-root");
    if (!el) return;
    el.innerHTML = body();
    const inp = document.getElementById("pv-input");
    if (inp) inp.value = draft;
    const box = document.getElementById("pv-msgs");
    if (box) box.scrollTop = box.scrollHeight;
  }
  function begin() {
    if (owner === myUid()) return;
    reset(); owner = myUid();
  }

  function view(deptId) {
    begin();
    solo = null;
    if (dept !== deptId) { stop(); dept = deptId; peer = null; draft = ""; }
    setTimeout(paint, 0);
    return `<div class="th-chat" id="pv-root">${body()}</div>`;
  }

  function direct(uid) {
    begin();
    if (solo !== uid) { stop(); solo = uid; dept = ""; peer = uid; draft = ""; }
    setTimeout(paint, 0);
    return `<div class="th-chat" id="pv-root">${body()}</div>`;
  }

  function body() {
    const list = solo ? (allowed(solo) ? [person(solo)] : []) : peers(dept);
    if (!list.length) return `<p class="empty-note">${t("nobody")}</p>`;
    if (!list.some((m) => m.id === peer)) peer = list.length === 1 ? list[0].id : null;
    const picker = list.length > 1 ? `<div class="pv-peers">${list.map((m) => `<button class="th-chip ${m.id === peer ? "active" : ""}" data-pv="peer" data-uid="${esc(m.id)}">${esc(nameOf(m))}</button>`).join("")}</div>` : "";
    if (!peer) return `${picker}<p class="empty-note">${t("pick")}</p>`;
    ensure(peer);
    const name = nameOf(list.find((m) => m.id === peer));
    const head = `${picker}<div class="pv-head">${t("only")} ${esc(name)}</div>`;
    if (!conv.loaded) return `${head}<p class="empty-note">${t("wait")}</p>`;
    const msgs = conv.msgs.length ? conv.msgs.map((m) => MsgUI.bubble(m, { mine: m.uid === myUid(), html: m.text === null ? `<i>${t("bad")}</i>` : "" })).join("") : `<p class="empty-note">${t("empty")}</p>`;
    const compose = `<div class="th-compose">${ChatAttach.button(`data-pv="attach"`)}<textarea id="pv-input" class="input" rows="1" maxlength="1000" placeholder="${t("write")}"></textarea><button class="th-send" data-pv="send" aria-label="send">➤</button></div>`;
    return `${head}<div class="th-msgs" id="pv-msgs">${msgs}</div>${MsgUI.replyBar("private")}${compose}`;
  }

  // прежние зашифрованные сообщения открываем без пароля, только если ключ уже есть на этом устройстве
  async function openOld(m, uid, id) {
    try {
      if (!oldKey) oldKey = await E2E.load(myUid());
      const pub = (await base().collection("chatKeys").doc(uid).get()).data().pub;
      return await E2E.open(await E2E.shared(oldKey.priv, pub, id), m, id);
    } catch (e) { return null; }
  }

  function ensure(uid) {
    const id = pairOf(myUid(), uid);
    if (conv.id === id) return;
    stop();
    conv.id = id;
    const c = conv;
    c.unsub.push(base().collection("privateChats").doc(id).collection("messages").orderBy("ts").limitToLast(100)
      .onSnapshot(async (s) => {
        const run = ++c.run;
        const out = await Promise.all(s.docs.map(async (d) => {
          const m = Object.assign({ id: d.id }, d.data());
          if (typeof m.text !== "string") m.text = await openOld(m, uid, id);
          return m;
        }));
        if (conv !== c || run !== c.run) return;
        c.msgs = out; c.loaded = true; paint();
      }, (e) => console.warn(e)));
  }

  async function send() {
    const text = draft.trim(), c = conv, uid = myUid();
    if (!text || !c.id) return;
    const reply = MsgUI.takeReply("private");
    draft = ""; paint();
    try {
      const ts = Date.now();
      const msg = { uid, ts, text: text.slice(0, 1000) };
      if (reply) msg.reply = reply;
      const chat = base().collection("privateChats").doc(c.id);
      const batch = db().batch();
      const mref = chat.collection("messages").doc();
      batch.set(mref, msg);
      batch.set(chat, { p: c.id.split("_"), from: uid, ts, dept }); // для уведомлений, без текста
      await batch.commit();
      Push.chat("private", c.id, mref.id);
    } catch (e) { console.warn(e); draft = text; paint(); MsgUI.setReply("private", reply); toast(t("err")); }
  }

  // собеседник и чат запоминаются в момент нажатия
  function attach() {
    const id = conv.id, me = myUid(), from = dept;
    if (!id) return;
    ChatAttach.open({
      kind: "private", chat: id, uids: id.split("_"), title: nameOf(person(peer)),
      post: async (text, img) => {
        const ts = Date.now(), chat = base().collection("privateChats").doc(id), mref = chat.collection("messages").doc();
        const batch = db().batch();
        batch.set(mref, Object.assign({ uid: me, ts, text }, img ? { img } : {}));
        batch.set(chat, { p: id.split("_"), from: me, ts, dept: from });
        await batch.commit();
        Push.chat("private", id, mref.id);
      },
    });
  }

  document.addEventListener("input", (e) => { if (e.target.id === "pv-input") draft = e.target.value; });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.shiftKey) return;
    if (e.target.id === "pv-input") { e.preventDefault(); send(); }
  });
  document.addEventListener("click", async (e) => {
    const b = e.target.closest && e.target.closest("[data-pv]");
    if (!b) return;
    switch (b.dataset.pv) {
      case "peer": peer = b.dataset.uid; draft = ""; paint(); break;
      case "send": send(); break;
      case "attach": attach(); break;
    }
  });

  MsgUI.register("private", {
    ref: () => (conv.id ? base().collection("privateChats").doc(conv.id) : null),
    get: (id) => conv.msgs.find((m) => m.id === id),
    author: (m) => (m.uid === myUid() ? nameOf(Cloud.S.member) : nameOf(person(m.uid))),
    canDelete: (m) => m.uid === myUid(),
    remove: async (id) => {
      if (!confirm(t("delAsk"))) return;
      try { await base().collection("privateChats").doc(conv.id).collection("messages").doc(id).delete(); }
      catch (err) { console.warn(err); toast(t("err")); }
    },
  });

  const pick = (uid) => { peer = uid; draft = ""; };
  return { view, direct, allowed, person, peers, stop, reset, pick, current: () => conv.id };
})();
