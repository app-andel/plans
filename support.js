/* =========================================================================
   support.js — «Підтримати проєкти» и «Побажання для вдосконалення» (главная)
   Проекты: communities/{cid}/projects/{id}  {title, desc, account, image, order, ts}
     image — картинка QR-кода (dataURL), которую загружает казначей.
     Добавлять и менять проекты может основатель и члены «Фінансового відділу» (id: finance).
   Побажання: communities/{cid}/feedback/{id}; читают и удаляют администраторы.
   ========================================================================= */
const Support = (function () {
  const L = {
    ru: {
      support: "Поддержать проекты", wishes: "Пожелания для усовершенствования",
      intro: "Выберите проект, чтобы увидеть QR-код для перевода.", none: "Пока нет проектов.",
      add: "Добавить проект", edit: "Редактировать", del: "Удалить", save: "Сохранить", cancel: "Отмена", back: "Проекты",
      title: "Название", desc: "Описание", account: "Номер счёта (необязательно)", qr: "QR-код (картинка)",
      upload: "Загрузить QR-код", replace: "Заменить картинку", clear: "Убрать картинку",
      payByTreasurer: "QR-код и номер счёта добавляет казначей.", noQrBadge: "без QR",
      noQr: "QR-код скоро появится.", copy: "Скопировать", copied: "Скопировано", saved: "Сохранено",
      delAsk: "Удалить проект?", err: "Не удалось. Проверьте права или связь.", needTitle: "Введите название.",
      imgErr: "Не удалось обработать картинку. Попробуйте другую.", scan: "Наведите камеру банка на QR-код",
      d1t: "Сбор на молитвенный дом", d1d: "Помогите общине приобрести и обустроить собственный молитвенный дом.",
      d2t: "Поддержка музыкального служения", d2d: "Инструменты, звук и развитие команды прославления.",
      wTitle: "Пожелания для усовершенствования", wIntro: "Напишите, что бы вы хотели улучшить в приложении или в церкви, или что вам не нравится.",
      wPlace: "Ваше пожелание…", wAnon: "Отправить анонимно", wSend: "Отправить", wThanks: "Спасибо! Мы всё прочитаем.",
      wEmpty: "Введите текст.", wInbox: "Полученные пожелания", wNone: "Пока нет пожеланий.", wAnonName: "Аноним", wDelAsk: "Удалить пожелание?",
    },
    ua: {
      support: "Підтримати проєкти", wishes: "Побажання для вдосконалення",
      intro: "Оберіть проєкт, щоб побачити QR-код для переказу.", none: "Поки немає проєктів.",
      add: "Додати проєкт", edit: "Редагувати", del: "Видалити", save: "Зберегти", cancel: "Скасувати", back: "Проєкти",
      title: "Назва", desc: "Опис", account: "Номер рахунку (необов'язково)", qr: "QR-код (картинка)",
      upload: "Завантажити QR-код", replace: "Замінити картинку", clear: "Прибрати картинку",
      payByTreasurer: "QR-код і номер рахунку додає казначей.", noQrBadge: "без QR",
      noQr: "QR-код скоро з'явиться.", copy: "Скопіювати", copied: "Скопійовано", saved: "Збережено",
      delAsk: "Видалити проєкт?", err: "Не вдалося. Перевірте права або зв'язок.", needTitle: "Введіть назву.",
      imgErr: "Не вдалося обробити картинку. Спробуйте іншу.", scan: "Наведіть камеру банку на QR-код",
      d1t: "Збір на молитовний дім", d1d: "Допоможіть громаді придбати та облаштувати власний молитовний дім.",
      d2t: "Підтримка музичного служіння", d2d: "Інструменти, звук і розвиток команди прославлення.",
      wTitle: "Побажання для вдосконалення", wIntro: "Напишіть, що б ви хотіли покращити в застосунку чи в церкві, або що вам не подобається.",
      wPlace: "Ваше побажання…", wAnon: "Надіслати анонімно", wSend: "Надіслати", wThanks: "Дякуємо! Ми все прочитаємо.",
      wEmpty: "Введіть текст.", wInbox: "Отримані побажання", wNone: "Поки немає побажань.", wAnonName: "Анонім", wDelAsk: "Видалити побажання?",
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
  const LS_P = "church_support_projects", LS_F = "church_feedback";

  /* Права:
     • казначей (член «Фінансового відділу») и основатель — всё: проекты, номер счёта, QR-код;
     • руководитель отдела — создаёт проекты и правит свои (название, описание), но без счёта и QR. */
  function canPay() {
    if (cloud()) {
      const m = me();
      if (viewMasked()) return false;
      return m.role === "owner" || (m.departments || []).includes("finance") || (m.teams || []).includes("finance");
    }
    const u = currentUser();
    return isAdminUser() || (u.departments || []).includes("finance");
  }
  const isLeader = () => (cloud() ? effRole(me().role) === "leader" : currentUser().role === "leader");
  const myId = () => (cloud() ? myUid() : "local");
  const canCreate = () => canPay() || isLeader();
  const canEdit = (p) => canPay() || (isLeader() && p && p.by === myId());

  /* ---------------- хранилище ---------------- */
  const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch (e) { return []; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn(e); } };
  const defaults = () => [
    { id: "def-prayer-house", title: t("d1t"), desc: t("d1d"), account: "", image: "", order: 1, ts: 1 },
    { id: "def-music", title: t("d2t"), desc: t("d2d"), account: "", image: "", order: 2, ts: 2 },
  ];
  const sortP = (a) => a.sort((x, y) => (x.order || 0) - (y.order || 0) || (x.ts || 0) - (y.ts || 0));

  async function loadProjects() {
    if (cloud() && cid()) {
      try {
        const s = await db().collection(`communities/${cid()}/projects`).get();
        let items = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
        if (!items.length) {
          items = defaults();
          if (canPay()) { // казначей открыл впервые — сохраняем два стартовых проекта
            await Promise.all(items.map((p) => saveProject(p)));
          }
        }
        return sortP(items);
      } catch (e) { console.warn(e); return []; }
    }
    const items = lsGet(LS_P);
    return sortP(items.length ? items : defaults());
  }
  async function saveProject(p) {
    const data = { title: p.title, desc: p.desc || "", account: p.account || "", image: p.image || "", order: p.order || 0, ts: p.ts || Date.now(), by: p.by || myId() };
    if (cloud() && cid()) { await db().doc(`communities/${cid()}/projects/${p.id}`).set(data); return; }
    const list = lsGet(LS_P).filter((x) => x.id !== p.id);
    list.push(Object.assign({ id: p.id }, data));
    lsSet(LS_P, list);
  }
  async function deleteProject(id) {
    if (cloud() && cid()) { await db().doc(`communities/${cid()}/projects/${id}`).delete(); return; }
    lsSet(LS_P, lsGet(LS_P).filter((x) => x.id !== id));
  }

  /* ---------------- картинка QR ---------------- */
  function fileToDataUrl(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let max = 700;
        for (let i = 0; i < 4; i++) {
          const k = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
          const g = c.getContext("2d");
          g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          let d = c.toDataURL("image/png");
          if (d.length > 700000) d = c.toDataURL("image/jpeg", 0.9);
          if (d.length <= 800000) return res(d);
          max = Math.round(max * 0.75);
        }
        rej(new Error("big"));
      };
      img.onerror = () => rej(new Error("bad"));
      img.src = url;
    });
  }
  const safeImg = (s) => (typeof s === "string" && /^data:image\/(png|jpeg|webp|gif);base64,/.test(s) ? s : "");

  function copy(text) {
    const done = () => toast(t("copied"));
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, fallback); return; }
    fallback();
    function fallback() {
      const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { /* ignore */ }
      ta.remove();
    }
  }

  /* ---------------- главная: кнопки ---------------- */
  function homeButtons() {
    return `
      <button class="btn btn-quick" data-sp="projects">💛 ${t("support")}</button>
      <button class="btn btn-quick" data-sp="wishes">💡 ${t("wishes")}</button>`;
  }

  /* ---------------- проекты ---------------- */
  let cache = [];
  const byId = (id) => cache.find((p) => p.id === id);

  async function openProjects() {
    openModal(`<h2 class="modal-title">${t("support")}</h2><p class="empty-note">…</p>`);
    cache = await loadProjects();
    const rows = cache.map((p) => `
      <button class="sp-row" data-sp="open" data-id="${esc(p.id)}">
        <div class="sp-row-main">
          <div class="sp-row-title">${esc(p.title)}${canPay() && !p.image ? ` <span class="sp-badge">${t("noQrBadge")}</span>` : ""}</div>
          ${p.desc ? `<div class="sp-row-desc">${esc(p.desc)}</div>` : ""}
        </div>
        <span class="sp-chev">›</span>
      </button>`).join("");
    openModal(`
      <h2 class="modal-title">${t("support")}</h2>
      <p class="sp-intro">${t("intro")}</p>
      <div class="sp-list">${rows || `<p class="empty-note">${t("none")}</p>`}</div>
      ${canCreate() ? `<button class="btn btn-primary btn-full" data-sp="add">＋ ${t("add")}</button>` : ""}`);
  }

  function openProject(id) {
    const p = byId(id);
    if (!p) return;
    const img = safeImg(p.image);
    openModal(`
      <button class="sp-back" data-sp="projects">‹ ${t("back")}</button>
      <h2 class="modal-title">${esc(p.title)}</h2>
      ${p.desc ? `<p class="sp-intro">${esc(p.desc)}</p>` : ""}
      ${img ? `<div class="sp-qr"><img src="${img}" alt="QR"></div><p class="sp-scan">${t("scan")}</p>` : `<p class="empty-note">${t("noQr")}</p>`}
      ${p.account ? `<div class="sp-acc"><div class="sp-acc-num">${esc(p.account)}</div><button class="btn btn-ghost btn-sm" data-sp="copy" data-text="${esc(p.account)}">${t("copy")}</button></div>` : ""}
      ${canEdit(p) ? `<button class="btn btn-ghost btn-full" data-sp="edit" data-id="${esc(p.id)}">✏️ ${t("edit")}</button>` : ""}`);
  }

  let draft = null;
  function openEdit(id) {
    const p = id ? byId(id) : null;
    draft = { id: p ? p.id : "p" + Date.now().toString(36), isNew: !p, by: p ? p.by : myId(), account: p ? p.account || "" : "", image: p ? safeImg(p.image) : "", order: p ? p.order : cache.length + 1, ts: p ? p.ts : Date.now() };
    openModal(`
      <button class="sp-back" data-sp="${p ? "open" : "projects"}" data-id="${esc(draft.id)}">‹ ${t("back")}</button>
      <h2 class="modal-title">${p ? t("edit") : t("add")}</h2>
      <div class="form-stack sp-form">
        <label class="sp-label">${t("title")}</label>
        <input class="input" id="sp-title" maxlength="80" value="${esc(p ? p.title : "")}">
        <label class="sp-label">${t("desc")}</label>
        <textarea class="input" id="sp-desc" rows="3" maxlength="400">${esc(p ? p.desc : "")}</textarea>
        ${canPay() ? `
        <label class="sp-label">${t("account")}</label>
        <input class="input" id="sp-account" maxlength="120" value="${esc(p ? p.account : "")}">
        <label class="sp-label">${t("qr")}</label>
        <div class="sp-qr sp-qr-edit" id="sp-preview">${draft.image ? `<img src="${draft.image}" alt="QR">` : ""}</div>
        <input type="file" id="sp-file" accept="image/*" hidden>
        <button class="btn btn-ghost btn-full" data-sp="pick">📷 ${draft.image ? t("replace") : t("upload")}</button>
        <button class="btn btn-ghost btn-full" data-sp="clear-img" id="sp-clear" ${draft.image ? "" : "hidden"}>${t("clear")}</button>
` : `<p class="sp-note">${t("payByTreasurer")}</p>`}
        <button class="btn btn-primary btn-full" data-sp="save">${t("save")}</button>
        ${p && canEdit(p) ? `<button class="btn btn-ghost btn-full sp-danger" data-sp="del" data-id="${esc(p.id)}">🗑 ${t("del")}</button>` : ""}
      </div>`);
  }

  async function saveDraft() {
    const title = document.getElementById("sp-title").value.trim();
    if (!title) { toast(t("needTitle")); return; }
    const p = {
      id: draft.id, title, desc: document.getElementById("sp-desc").value.trim(),
      account: canPay() ? document.getElementById("sp-account").value.trim() : draft.account,
      image: draft.image, order: draft.order, ts: draft.ts, by: draft.by,
    };
    try { await saveProject(p); toast(t("saved")); openProjects(); }
    catch (e) { console.warn(e); toast(t("err")); }
  }

  /* ---------------- побажання ---------------- */
  async function loadWishes() {
    if (cloud() && cid()) {
      try {
        const s = await db().collection(`communities/${cid()}/feedback`).orderBy("ts", "desc").limit(50).get();
        return s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      } catch (e) { console.warn(e); return []; }
    }
    return lsGet(LS_F).sort((a, b) => b.ts - a.ts);
  }
  const fmtDate = (ts) => new Date(ts).toLocaleDateString(lang() === "ua" ? "uk-UA" : "ru-RU", { day: "numeric", month: "short", year: "numeric" });

  function wishRows(list) {
    if (!list.length) return `<p class="empty-note">${t("wNone")}</p>`;
    return list.map((w) => `
      <div class="sp-wish">
        <div class="sp-wish-head"><b>${w.anonymous ? t("wAnonName") : esc(w.name || "—")}</b><span>${fmtDate(w.ts)}</span>
          <button class="th-x" data-sp="del-wish" data-id="${esc(w.id)}" aria-label="×">✕</button></div>
        <div class="sp-wish-text">${esc(w.text)}</div>
      </div>`).join("");
  }

  async function openWishes() {
    const admin = isAdminUser();
    openModal(`
      <h2 class="modal-title">${t("wTitle")}</h2>
      <p class="sp-intro">${t("wIntro")}</p>
      <div class="form-stack">
        <textarea class="input" id="sp-wish" rows="5" maxlength="2000" placeholder="${t("wPlace")}"></textarea>
        <label class="sp-check"><input type="checkbox" id="sp-anon"> ${t("wAnon")}</label>
        <button class="btn btn-primary btn-full" data-sp="send-wish">${t("wSend")}</button>
      </div>
      ${admin ? `<h3 class="sp-sub">${t("wInbox")}</h3><div id="sp-inbox"><p class="empty-note">…</p></div>` : ""}`);
    if (admin) { const box = document.getElementById("sp-inbox"); const list = await loadWishes(); if (box) box.innerHTML = wishRows(list); }
  }

  async function sendWish() {
    const ta = document.getElementById("sp-wish");
    const text = ta.value.trim();
    if (!text) { toast(t("wEmpty")); return; }
    const anonymous = document.getElementById("sp-anon").checked;
    const data = { text: text.slice(0, 2000), ts: Date.now(), anonymous };
    if (!anonymous) {
      data.uid = cloud() ? myUid() : "local";
      data.name = String(cloud() ? (me().name || (Cloud.S.user && Cloud.S.user.email) || "—") : (currentUser().name || "—")).slice(0, 120);
    }
    try {
      if (cloud() && cid()) await db().collection(`communities/${cid()}/feedback`).add(data);
      else { const l = lsGet(LS_F); l.push(Object.assign({ id: "w" + Date.now() }, data)); lsSet(LS_F, l); }
      toast(t("wThanks")); closeModal();
    } catch (e) { console.warn(e); toast(t("err")); }
  }

  async function delWish(id) {
    if (!confirm(t("wDelAsk"))) return;
    try {
      if (cloud() && cid()) await db().doc(`communities/${cid()}/feedback/${id}`).delete();
      else lsSet(LS_F, lsGet(LS_F).filter((w) => w.id !== id));
      const box = document.getElementById("sp-inbox");
      if (box) box.innerHTML = wishRows(await loadWishes());
    } catch (e) { console.warn(e); toast(t("err")); }
  }

  /* ---------------- события ---------------- */
  document.addEventListener("change", async (e) => {
    if (e.target.id !== "sp-file" || !e.target.files[0] || !draft) return;
    try {
      draft.image = await fileToDataUrl(e.target.files[0]);
      document.getElementById("sp-preview").innerHTML = `<img src="${draft.image}" alt="QR">`;
      document.getElementById("sp-clear").hidden = false;
    } catch (err) { console.warn(err); toast(t("imgErr")); }
    e.target.value = "";
  });

  document.addEventListener("click", async (e) => {
    const b = e.target.closest && e.target.closest("[data-sp]");
    if (!b) return;
    switch (b.dataset.sp) {
      case "projects": openProjects(); break;
      case "wishes": openWishes(); break;
      case "open": openProject(b.dataset.id); break;
      case "add": openEdit(null); break;
      case "edit": openEdit(b.dataset.id); break;
      case "pick": document.getElementById("sp-file").click(); break;
      case "clear-img":
        draft.image = ""; document.getElementById("sp-preview").innerHTML = ""; b.hidden = true; break;
      case "save": saveDraft(); break;
      case "del":
        if (confirm(t("delAsk"))) {
          try { await deleteProject(b.dataset.id); openProjects(); } catch (err) { console.warn(err); toast(t("err")); }
        }
        break;
      case "copy": copy(b.dataset.text); break;
      case "send-wish": sendWish(); break;
      case "del-wish": delWish(b.dataset.id); break;
    }
  });

  return { homeButtons };
})();
