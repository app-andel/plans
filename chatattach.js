/* =========================================================================
   chatattach.js — кнопка «＋» в чате: фото, файл, встреча Google Meet.
   Файл уходит на Диск церкви через google-sync/Meet.gs, в чат — ссылка.
   ========================================================================= */
const ChatAttach = (function () {
  const MAX = 20 * 1024 * 1024;
  const L = {
    ru: { add: "Прикрепить", photo: "Фото", file: "Файл", meet: "Google Meet", wait: "Загружаем файл…", big: "Файл больше 20 МБ", fail: "Не удалось отправить файл: " },
    ua: { add: "Прикріпити", photo: "Фото", file: "Файл", meet: "Google Meet", wait: "Завантажуємо файл…", big: "Файл більший за 20 МБ", fail: "Не вдалося надіслати файл: " },
  };
  const tx = (k) => L[lang()][k];
  const url = () => (window.FIREBASE_CONFIG || {}).meetScriptUrl || "";
  let target = null, busy = false; // { kind, chat, title, uids, post(text, img) }

  const button = (attrs) => `<button type="button" class="th-send th-meet ca-plus" ${attrs} aria-label="${tx("add")}" title="${tx("add")}">＋</button>`;

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON = {
    photo: svg("M4 5h16v14H4zM4 16.500l5-4.500 4 3.500 3-2.500 4 3.500M15.500 9h.01"),
    file: svg("M6 3.500h8l4 4v13H6zM14 3.500v4h4M9 12.500h6M9 16h6"),
    meet: svg("M3.500 7h11v10h-11zM14.500 10.500l6-3.500v10l-6-3.500"),
  };
  let menu = null;
  function close() { if (menu) menu.remove(); menu = null; }

  // небольшое меню прямо над кнопкой «＋»
  function open(t) {
    close();
    const plus = document.querySelector(".ca-plus");
    if (!plus) return;
    target = t;
    const ids = url() ? ["photo", "file", "meet"] : ["photo", "meet"];
    menu = document.createElement("div");
    menu.className = "ca-back";
    menu.innerHTML = `<div class="ca-menu" role="menu">${ids.map((id) => `<button type="button" role="menuitem" data-ca="${id}"><i class="ca-${id}">${ICON[id]}</i><span>${tx(id)}</span></button>`).join("")}</div>`;
    document.body.appendChild(menu);
    const pop = menu.firstChild, r = plus.getBoundingClientRect();
    pop.style.left = Math.max(8, r.left) + "px";
    pop.style.top = Math.max(8, r.top - pop.offsetHeight - 10) + "px";
  }
  window.addEventListener("popstate", close);
  window.addEventListener("resize", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  const base64 = (file) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] || "");
    r.onerror = () => rej(r.error);
    r.readAsDataURL(file);
  });

  // чат запоминается до выбора файла: пока он грузится, можно уйти в другой
  function pickFile(t) {
    const input = document.createElement("input");
    input.type = "file";
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      if (file.size > MAX) { toast(tx("big")); return; }
      if (busy) return;
      busy = true;
      toast(tx("wait"));
      try {
        const body = {
          action: "file", cid: Cloud.S.community.id, kind: t.kind, chat: t.chat,
          requestId: Date.now().toString(36) + Math.random().toString(36).slice(2, 10),
          token: await firebase.auth().currentUser.getIdToken(),
          name: file.name, type: file.type, data: await base64(file),
        };
        const out = await (await fetch(url(), { method: "POST", body: JSON.stringify(body) })).json();
        if (!out.ok) throw new Error(out.error);
        await t.post(`📎 ${file.name.slice(0, 200)}\n${out.link}`);
      } catch (e) { console.warn("file:", e); toast(tx("fail") + e.message); }
      busy = false;
    };
    input.click();
  }

  document.addEventListener("click", (e) => {
    if (menu && e.target === menu) { close(); return; } // нажали мимо
    const b = e.target.closest && e.target.closest("[data-ca]");
    if (!b || !target) return;
    const what = b.dataset.ca;
    close();
    if (what !== "photo" && target.fresh) { toast(lang() === "ua" ? "Спочатку напишіть перше повідомлення" : "Сначала напишите первое сообщение"); return; }
    if (what === "photo") ChatPhoto.pick(target.post);
    else if (what === "file") pickFile(target);
    else Meet.open(target);
  });

  return { button, open };
})();
