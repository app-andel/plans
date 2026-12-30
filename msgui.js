/* =========================================================================
   msgui.js — общее для всех чатов: пузырь сообщения, меню по долгому нажатию
   (ответить / копировать / удалить) и отметки «прочитано».
   Прочтение: {чат}/reads/{uid} = { at: { main | ветка: ts последнего увиденного } }.
   ========================================================================= */
const MsgUI = (function () {
  const L = {
    ru: { reply: "Ответить", copy: "Копировать", del: "Удалить", copied: "Скопировано", fail: "Не удалось скопировать", sent: "Отправлено", read: "Прочитано", cancel: "Отменить ответ" },
    ua: { reply: "Відповісти", copy: "Копіювати", del: "Видалити", copied: "Скопійовано", fail: "Не вдалося скопіювати", sent: "Надіслано", read: "Прочитано", cancel: "Скасувати відповідь" },
  };
  const t = (k) => L[lang()][k];
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  const BOX = { "th-msgs": "dept", "pv-msgs": "private", "ec-msgs": "event", "gr-msgs": "group", "an-msgs": "annchat" };
  const svg = (d, w) => `<svg viewBox="0 0 ${w || 24} 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON = {
    reply: svg("M10 8 5 12.5l5 4.5M5 12.5h8c4 0 6 2 6 6"),
    copy: svg("M9 9h11v11H9zM15 9V4H4v11h5"),
    del: svg("M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13"),
    one: svg("M7 12.5l4 4L20 7.5", 28),
    two: svg("M2 12.5l4 4L15 7.5M13 15.5l1 1L23 7.5", 28),
  };
  const kinds = {};
  const replies = {};   // черновик ответа по каждому чату
  const reads = {};     // путь чата -> { unsub, list: {uid: at} }
  const sent = {};      // что уже записано в базу

  /* kinds[kind]: ref() — документ открытого чата, thread() — ветка,
     get(id), canDelete(m), remove(id) */
  const register = (kind, a) => { kinds[kind] = a; };
  const chatKey = (kind) => {
    const a = kinds[kind], ref = a && a.ref();
    return ref ? ref.path + "#" + ((a.thread && a.thread()) || "main") : "";
  };

  /* ---------------- пузырь ---------------- */
  function bubble(m, o) {
    const q = m.reply;
    return `<div class="th-msg ${o.mine ? "mine" : ""}" data-id="${esc(m.id)}" data-ts="${Number(m.ts) || 0}" tabindex="0">
      ${o.name ? `<div class="th-msg-name">${esc(m.name)}</div>` : ""}
      ${q ? `<div class="th-quote" data-quote="${esc(q.id)}"><b>${esc(q.name)}</b><span>${esc(q.text)}</span></div>` : ""}
      <div class="th-msg-text">${o.html || ChatPhoto.html(m, Meet.linkify(esc(m.text)))}</div>
      <div class="th-msg-meta">${TeamHub.when(m.ts)}${o.mine ? ` <span class="msg-ticks" title="${t("sent")}"><span class="one">${ICON.one}</span><span class="two">${ICON.two}</span><span class="n"></span></span>` : ""}</div>
    </div>`;
  }

  /* ---------------- ответ ---------------- */
  const barHtml = (r) => `<div class="th-replybar"><div><b>${esc(r.name)}</b><span>${esc(r.text)}</span></div><button type="button" data-unreply aria-label="${t("cancel")}">✕</button></div>`;
  const replyBar = (kind) => { const r = replies[chatKey(kind)]; return r ? barHtml(r) : ""; };
  function takeReply(kind) {
    const k = chatKey(kind), r = replies[k] || null;
    delete replies[k];
    const bar = document.querySelector(".th-replybar");
    if (bar) bar.remove();
    return r;
  }
  function setReply(kind, r) {
    if (!r) return;
    replies[chatKey(kind)] = r;
    const box = Object.keys(BOX).find((id) => BOX[id] === kind);
    const list = document.getElementById(box);
    const compose = list && list.parentElement.querySelector(".th-compose");
    if (!compose) return;
    const old = list.parentElement.querySelector(".th-replybar");
    if (old) old.remove();
    compose.insertAdjacentHTML("beforebegin", barHtml(r));
    compose.querySelector("textarea").focus();
  }

  /* ---------------- прочитано ---------------- */
  function paintTicks(kind, box) {
    const a = kinds[kind], ref = a.ref();
    const state = ref && reads[ref.path];
    if (!state) return;
    const th = (a.thread && a.thread()) || "main", me = Cloud.S.user.uid;
    const others = Object.keys(state.list).filter((u) => u !== me).map((u) => state.list[u][th] || 0);
    // в личном чате ответ собеседника тоже означает, что всё написанное до него прочитано
    if (kind === "private" || kind === "annchat") others.push(Math.max(0, ...Array.from(box.querySelectorAll(".th-msg:not(.mine)")).map((el) => Number(el.dataset.ts))));
    box.querySelectorAll(".th-msg.mine").forEach((el) => {
      const n = others.filter((ts) => ts >= Number(el.dataset.ts)).length;
      const tick = el.querySelector(".msg-ticks");
      if (!tick) return;
      tick.classList.toggle("read", n > 0);
      tick.title = t(n > 0 ? "read" : "sent");
      // в общих чатах показываем, сколько человек прочитали
      const label = kind !== "private" && kind !== "annchat" && n > 0 ? String(n) : "";
      const num = tick.querySelector(".n");
      if (num.textContent !== label) num.textContent = label;
    });
  }

  function markRead(kind, box) {
    if (document.visibilityState !== "visible") return;
    const rect = box.getBoundingClientRect();
    if (!rect.height || rect.bottom <= 0 || rect.top >= window.innerHeight) return;
    const a = kinds[kind], ref = a.ref(), th = (a.thread && a.thread()) || "main";
    const last = Math.max(0, ...Array.from(box.querySelectorAll(".th-msg:not(.mine)")).map((el) => Number(el.dataset.ts)));
    const k = ref.path + "#" + th;
    if (!last || (sent[k] || 0) >= last) return;
    sent[k] = last;
    ref.collection("reads").doc(Cloud.S.user.uid).set({ at: { [th]: last } }, { merge: true })
      .catch((e) => { delete sent[k]; console.warn("reads:", e); });
  }

  function sync() {
    const seen = {};
    Object.keys(BOX).forEach((id) => {
      const box = document.getElementById(id), kind = BOX[id];
      if (!box || !kinds[kind]) return;
      const ref = kinds[kind].ref();
      if (!ref) return;
      seen[ref.path] = true;
      if (!reads[ref.path]) {
        const state = reads[ref.path] = { list: {}, unsub: null };
        state.unsub = ref.collection("reads").onSnapshot((s) => {
          state.list = {};
          s.docs.forEach((d) => { state.list[d.id] = d.data().at || {}; });
          sync();
        }, (e) => console.warn("reads:", e));
      }
      paintTicks(kind, box);
      markRead(kind, box);
    });
    Object.keys(reads).forEach((p) => { if (!seen[p]) { if (reads[p].unsub) reads[p].unsub(); delete reads[p]; } });
  }

  /* ---------------- меню ---------------- */
  let menu = null, timer = 0, start = null, armed = false;
  function close() { if (menu) menu.remove(); menu = null; }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast(t("copied")); }
    catch (e) { toast(t("fail")); }
  }

  function open(el) {
    const box = el.closest(".th-msgs"), kind = box && BOX[box.id];
    if (!kind) return;
    const a = kinds[kind], m = a.get(el.dataset.id);
    if (!m) return;
    close(); armed = false;
    const sel = window.getSelection && window.getSelection();
    if (sel) sel.removeAllRanges();
    const hasText = typeof m.text === "string";
    const items = [];
    if (hasText) items.push(["reply", () => setReply(kind, { id: m.id, name: String(m.name || a.author(m)).slice(0, 120), text: m.text.slice(0, 120) })]);
    if (hasText) items.push(["copy", () => copy(m.text)]);
    if (a.canDelete(m)) items.push(["del", () => a.remove(m.id)]);
    if (!items.length) return;
    menu = document.createElement("div");
    menu.className = "msg-menu-back";
    menu.innerHTML = `<div class="msg-menu" role="menu">${items.map(([k], i) => `<button type="button" role="menuitem" class="${k}" data-i="${i}">${ICON[k]}<span>${t(k)}</span></button>`).join("")}</div>`;
    document.body.appendChild(menu);
    const pop = menu.firstChild, r = el.getBoundingClientRect();
    const h = pop.offsetHeight, w = pop.offsetWidth;
    const top = r.bottom + h + 8 < window.innerHeight - 8 ? r.bottom + 8 : Math.max(8, r.top - h - 8);
    const left = el.classList.contains("mine") ? r.right - w : r.left;
    pop.style.top = top + "px";
    pop.style.left = Math.max(8, Math.min(left, window.innerWidth - w - 8)) + "px";
    // палец, открывший меню, не должен сразу нажать на пункт
    menu.addEventListener("pointerdown", () => { armed = true; });
    menu.addEventListener("click", (e) => {
      if (!armed && e.detail) return;
      const b = e.target.closest("[data-i]");
      close();
      if (b) items[Number(b.dataset.i)][1]();
    });
    if (navigator.vibrate) navigator.vibrate(15);
  }

  const cancel = () => { clearTimeout(timer); start = null; };
  document.addEventListener("pointerdown", (e) => {
    cancel();
    const el = e.button === 0 && e.target.closest && e.target.closest(".th-msg[data-id]");
    if (!el) return;
    start = { x: e.clientX, y: e.clientY };
    timer = setTimeout(() => { start = null; if (el.isConnected) open(el); }, 450);
  });
  document.addEventListener("pointermove", (e) => { if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) cancel(); });
  document.addEventListener("pointerup", cancel);
  document.addEventListener("pointercancel", cancel);
  document.addEventListener("contextmenu", (e) => {
    const el = e.target.closest && e.target.closest(".th-msg[data-id]");
    if (!el) { if (menu && menu.contains(e.target)) e.preventDefault(); return; }
    e.preventDefault(); cancel();
    if (!menu) open(el);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
    else if (e.key === "Enter" && e.target.matches && e.target.matches(".th-msg[data-id]")) { e.preventDefault(); open(e.target); armed = true; }
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest) return;
    if (e.target.closest("[data-unreply]")) {
      const bar = e.target.closest(".th-replybar"), list = bar.parentElement.querySelector(".th-msgs");
      delete replies[chatKey(BOX[list.id])];
      bar.remove();
      return;
    }
    const q = e.target.closest("[data-quote]");
    if (!q) return;
    const target = Array.from(q.closest(".th-msgs").querySelectorAll(".th-msg")).find((x) => x.dataset.id === q.dataset.quote);
    if (!target) return;
    target.scrollIntoView({ block: "center", behavior: "smooth" });
    target.classList.add("flash");
    setTimeout(() => target.classList.remove("flash"), 1200);
  });

  let queued = false;
  const later = () => { if (queued) return; queued = true; setTimeout(() => { queued = false; sync(); }, 120); };
  const main = document.getElementById("main-content");
  if (main) new MutationObserver(later).observe(main, { childList: true, subtree: true });
  document.addEventListener("scroll", () => { cancel(); later(); }, true);
  document.addEventListener("visibilitychange", later);

  return { register, bubble, replyBar, takeReply, setReply };
})();
