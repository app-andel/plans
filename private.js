/* =========================================================================
   private.js — личные чаты: пастор / администратор ↔ руководитель отдела.
   communities/{cid}/privateChats/{uidA_uidB}/messages — только шифртекст.
   Читать может только эта пара (см. firestore.rules).
   ========================================================================= */
const PrivateChat = (function () {
  const L = {
    ru: {
      setup: "Придумайте пароль для личных чатов", setupHint: "Не меньше 10 знаков. Восстановить его нельзя: если забудете, старые сообщения пропадут.",
      unlock: "Введите пароль личных чатов", pass: "Пароль", again: "Ещё раз", on: "Включить", open: "Открыть", reset: "Забыли пароль?",
      resetAsk: "Создать новый ключ? Все прежние личные сообщения станут нечитаемыми.", short: "Нужно не меньше 10 знаков", diff: "Пароли не совпадают",
      wrong: "Неверный пароль", wait: "Подождите…", nobody: "Пока некому писать", pick: "Выберите собеседника",
      noPeer: "Собеседник ещё не включил личные чаты. Написать можно будет после этого.", only: "Переписка зашифрована. Видите её только вы и",
      code: "Код безопасности", codeHint: "При встрече сравните его с кодом у собеседника.", changed: "Ключ собеседника изменился. Сравните код безопасности лично, прежде чем писать.",
      trust: "Коды совпали", bad: "Не удалось расшифровать", empty: "Сообщений пока нет", write: "Личное сообщение…",
      err: "Не удалось. Проверьте связь.", delAsk: "Удалить сообщение?", https: "Шифрование работает только по https.",
    },
    ua: {
      setup: "Придумайте пароль для особистих чатів", setupHint: "Не менше 10 знаків. Відновити його не можна: якщо забудете, старі повідомлення зникнуть.",
      unlock: "Введіть пароль особистих чатів", pass: "Пароль", again: "Ще раз", on: "Увімкнути", open: "Відкрити", reset: "Забули пароль?",
      resetAsk: "Створити новий ключ? Усі попередні особисті повідомлення стануть нечитабельними.", short: "Потрібно не менше 10 знаків", diff: "Паролі не збігаються",
      wrong: "Неправильний пароль", wait: "Зачекайте…", nobody: "Поки нікому писати", pick: "Оберіть співрозмовника",
      noPeer: "Співрозмовник ще не увімкнув особисті чати. Написати можна буде після цього.", only: "Листування зашифроване. Бачите його лише ви та",
      code: "Код безпеки", codeHint: "Під час зустрічі порівняйте його з кодом у співрозмовника.", changed: "Ключ співрозмовника змінився. Порівняйте код безпеки особисто, перш ніж писати.",
      trust: "Коди збіглися", bad: "Не вдалося розшифрувати", empty: "Повідомлень поки немає", write: "Особисте повідомлення…",
      err: "Не вдалося. Перевірте зв'язок.", delAsk: "Видалити повідомлення?", https: "Шифрування працює лише через https.",
    },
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

  let owner = null;                 // чей ключ и состояние в памяти
  let me = null;                    // { priv, pub }
  let status = "idle";              // idle | loading | setup | locked | ready | error
  let backup = null, dept = null, peer = null, draft = "", note = "";
  let conv = fresh();
  function fresh() { return { id: null, unsub: [], key: null, pub: null, code: "", msgs: [], changed: false, run: 0 }; }
  function stop() { conv.unsub.forEach((f) => f()); conv = fresh(); }
  function reset() { stop(); owner = null; me = null; status = "idle"; backup = null; peer = null; draft = ""; note = ""; }

  function paint() {
    const el = document.getElementById("pv-root");
    if (!el) return;
    el.innerHTML = body();
    const inp = document.getElementById("pv-input");
    if (inp) inp.value = draft;
    const box = document.getElementById("pv-msgs");
    if (box) box.scrollTop = box.scrollHeight;
  }

  async function init() {
    const uid = myUid();
    status = "loading";
    try {
      if (!globalThis.crypto || !crypto.subtle) throw new Error("https");
      const snap = await base().collection("chatKeyBackups").doc(uid).get();
      const local = await E2E.load(uid);
      if (owner !== uid) return;
      backup = snap.exists ? snap.data() : null;
      if (backup && local && local.pub === backup.pub) { me = local; status = "ready"; }
      else status = backup ? "locked" : "setup";
    } catch (e) { console.warn(e); status = "error"; note = e.message === "https" ? t("https") : t("err"); }
    paint();
  }

  function view(deptId) {
    if (owner !== myUid()) { reset(); owner = myUid(); }
    solo = null;
    if (dept !== deptId) { stop(); dept = deptId; peer = null; draft = ""; }
    if (status === "idle") init();
    setTimeout(paint, 0);
    return `<div class="th-chat" id="pv-root">${body()}</div>`;
  }

  function direct(uid) {
    if (owner !== myUid()) { reset(); owner = myUid(); }
    if (solo !== uid) { stop(); solo = uid; dept = ""; peer = uid; draft = ""; }
    if (status === "idle") init();
    setTimeout(paint, 0);
    return `<div class="th-chat" id="pv-root">${body()}</div>`;
  }

  function body() {
    if (status === "idle" || status === "loading") return `<p class="empty-note">${t("wait")}</p>`;
    if (status === "error") return `<p class="empty-note">${esc(note)}</p>`;
    if (status === "setup" || status === "locked") {
      const setup = status === "setup";
      return `
        <div class="form-stack pv-gate">
          <strong>${t(setup ? "setup" : "unlock")}</strong>
          ${setup ? `<p class="th-sub">${t("setupHint")}</p>` : ""}
          <input class="input" id="pv-pass" type="password" autocomplete="${setup ? "new-password" : "current-password"}" placeholder="${t("pass")}">
          ${setup ? `<input class="input" id="pv-pass2" type="password" autocomplete="new-password" placeholder="${t("again")}">` : ""}
          ${note ? `<p class="th-sub" role="alert">${esc(note)}</p>` : ""}
          <button class="btn btn-primary btn-full" data-pv="${setup ? "setup" : "unlock"}">${t(setup ? "on" : "open")}</button>
          ${setup ? "" : `<button class="btn btn-ghost btn-full" data-pv="reset">${t("reset")}</button>`}
        </div>`;
    }
    const list = solo ? (allowed(solo) ? [person(solo)] : []) : peers(dept);
    if (!list.length) return `<p class="empty-note">${t("nobody")}</p>`;
    if (!list.some((m) => m.id === peer)) peer = list.length === 1 ? list[0].id : null;
    const picker = list.length > 1 ? `<div class="pv-peers">${list.map((m) => `<button class="th-chip ${m.id === peer ? "active" : ""}" data-pv="peer" data-uid="${esc(m.id)}">${esc(nameOf(m))}</button>`).join("")}</div>` : "";
    if (!peer) return `${picker}<p class="empty-note">${t("pick")}</p>`;
    ensure(peer);
    const name = nameOf(list.find((m) => m.id === peer));
    const head = `${picker}<div class="pv-head">🔒 ${t("only")} ${esc(name)}
      ${conv.code ? `<details><summary>${t("code")}</summary><b>${conv.code}</b><br>${t("codeHint")}</details>` : ""}</div>`;
    if (conv.pub === "") return `${head}<p class="empty-note">${t("noPeer")}</p>`;
    if (!conv.key) return `${head}<p class="empty-note">${t("wait")}</p>`;
    const msgs = conv.msgs.length ? conv.msgs.map((m) => {
      const mine = m.uid === myUid();
      return `<div class="th-msg ${mine ? "mine" : ""}">
        <div class="th-msg-text">${m.text === null ? `<i>${t("bad")}</i>` : esc(m.text)}</div>
        <div class="th-msg-meta">${TeamHub.when(m.ts)}${mine ? ` <button data-pv="del" data-id="${esc(m.id)}" aria-label="×">✕</button>` : ""}</div>
      </div>`;
    }).join("") : `<p class="empty-note">${t("empty")}</p>`;
    const compose = conv.changed
      ? `<div class="form-stack pv-gate"><p role="alert">${t("changed")}</p><button class="btn btn-primary" data-pv="trust">${t("trust")}</button></div>`
      : `<div class="th-compose"><textarea id="pv-input" class="input" rows="1" maxlength="1000" placeholder="${t("write")}"></textarea><button class="th-send" data-pv="send" aria-label="send">➤</button></div>`;
    return `${head}<div class="th-msgs" id="pv-msgs">${msgs}</div>${compose}`;
  }

  const seenKey = (uid) => `pv-peer-key:${myUid()}:${uid}`;

  function ensure(uid) {
    const id = pairOf(myUid(), uid);
    if (conv.id === id) return;
    stop();
    conv.id = id;
    const c = conv;
    let raw = [];
    const refresh = async () => {
      const run = ++c.run;
      const out = c.key ? await Promise.all(raw.map(async (m) => {
        try { return Object.assign({}, m, { text: await E2E.open(c.key, m, id) }); } catch (e) { return Object.assign({}, m, { text: null }); }
      })) : [];
      if (conv !== c || run !== c.run) return;
      c.msgs = out; paint();
    };
    c.unsub.push(base().collection("chatKeys").doc(uid).onSnapshot(async (s) => {
      const pub = s.exists ? s.data().pub : "";
      if (conv !== c) return;
      c.pub = pub; c.key = null; c.code = ""; c.changed = false;
      if (pub) {
        try {
          const key = await E2E.shared(me.priv, pub, id), code = await E2E.code(me.pub, pub);
          if (conv !== c || c.pub !== pub) return;
          c.key = key; c.code = code;
          const seen = localStorage.getItem(seenKey(uid));
          c.changed = !!seen && seen !== pub;
          if (!seen) localStorage.setItem(seenKey(uid), pub);
        } catch (e) { console.warn(e); }
      }
      paint(); refresh();
    }, (e) => console.warn(e)));
    c.unsub.push(base().collection("privateChats").doc(id).collection("messages").orderBy("ts").limitToLast(100)
      .onSnapshot((s) => { raw = s.docs.map((d) => Object.assign({ id: d.id }, d.data())); refresh(); }, (e) => console.warn(e)));
  }

  async function submit(setup) {
    const p = document.getElementById("pv-pass"), p2 = document.getElementById("pv-pass2");
    if (!p) return;
    const pass = p.value, uid = myUid();
    if (setup && pass.length < 10) { note = t("short"); return paint(); }
    if (setup && pass !== p2.value) { note = t("diff"); return paint(); }
    note = ""; status = "loading"; paint();
    try {
      if (setup) {
        const k = await E2E.create(pass);
        const batch = db().batch();
        batch.set(base().collection("chatKeyBackups").doc(uid), k.backup);
        batch.set(base().collection("chatKeys").doc(uid), { pub: k.pub });
        await batch.commit();
        backup = k.backup; me = k;
      } else {
        try { me = await E2E.restore(backup, pass); }
        catch (e) { status = "locked"; note = t("wrong"); return paint(); }
      }
      await E2E.save(uid, me);
      stop(); status = "ready";
    } catch (e) { console.warn(e); status = backup ? "locked" : "setup"; note = t("err"); }
    paint();
  }

  async function send() {
    const text = draft.trim(), c = conv, uid = myUid();
    if (!text || !c.key || c.changed) return;
    draft = ""; paint();
    try {
      const ts = Date.now();
      const msg = await E2E.seal(c.key, text.slice(0, 1000), c.id, uid, ts);
      const chat = base().collection("privateChats").doc(c.id);
      const batch = db().batch();
      const mref = chat.collection("messages").doc();
      batch.set(mref, msg);
      batch.set(chat, { p: c.id.split("_"), from: uid, ts, dept }); // для уведомлений, без текста
      await batch.commit();
      Push.chat("private", c.id, mref.id);
    } catch (e) { console.warn(e); draft = text; paint(); toast(t("err")); }
  }

  document.addEventListener("input", (e) => { if (e.target.id === "pv-input") draft = e.target.value; });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.shiftKey) return;
    if (e.target.id === "pv-input") { e.preventDefault(); send(); }
    else if (e.target.id === "pv-pass" || e.target.id === "pv-pass2") { e.preventDefault(); submit(status === "setup"); }
  });
  document.addEventListener("click", async (e) => {
    const b = e.target.closest && e.target.closest("[data-pv]");
    if (!b) return;
    switch (b.dataset.pv) {
      case "setup": submit(true); break;
      case "unlock": submit(false); break;
      case "reset": if (confirm(t("resetAsk"))) { status = "setup"; note = ""; paint(); } break;
      case "peer": peer = b.dataset.uid; draft = ""; paint(); break;
      case "send": send(); break;
      case "trust": localStorage.setItem(seenKey(peer), conv.pub); conv.changed = false; paint(); break;
      case "del":
        if (confirm(t("delAsk"))) {
          try { await base().collection("privateChats").doc(conv.id).collection("messages").doc(b.dataset.id).delete(); }
          catch (err) { console.warn(err); toast(t("err")); }
        }
        break;
    }
  });

  const pick = (uid) => { peer = uid; draft = ""; };
  return { view, direct, allowed, person, peers, stop, reset, pick, current: () => conv.id };
})();
