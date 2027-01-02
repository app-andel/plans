/* =========================================================================
   Картки на головному екрані (v22)
   Адміністратор / пастор / пресвітер / засновник додає скільки завгодно
   карток типу «Найближче богослужіння», вибирає колір, дату, час, місце.
   Хмара: communities/{id}/homeCards. Без хмари — зберігається в Data.homeCards.
   ========================================================================= */
const HomeCards = (function () {
  const COLORS = ["violet", "blue", "green", "orange", "red", "dark"];
  const T = {
    ru: {
      add: "＋ Добавить карточку", edit: "Изменить", newTitle: "Новая карточка", editTitle: "Карточка",
      label: "Подпись сверху (например: Ближайшее богослужение)", title: "Название", date: "Дата",
      time: "Время", place: "Место", weekly: "Повторять каждую неделю в этот день",
      visibility: "Кто видит", vPublic: "Все", vMembers: "Члены церкви", vLeaders: "Руководители",
      color: "Цвет", save: "Сохранить", del: "Удалить", confirmDel: "Удалить карточку?",
      needTitle: "Введите название", saved: "Сохранено", past: "прошла",
      showBefore: "Показывать на главной", always: "Всегда", d1: "За 1 день до даты", d2: "За 2 дня до даты", d3: "За 3 дня до даты", w1: "За неделю до даты", w2: "За 2 недели до даты",
      more: "Подробнее ›", details: "Подробности (текст)", link: "Ссылка (сайт, реклама)", linkLabel: "Текст кнопки со ссылкой", poster: "Афиша / фото", removePhoto: "Убрать фото", tooBig: "Не удалось загрузить фото", openLink: "Открыть ссылку", join: "Принять участие",
      pinBtn: "📌 На главную", pinnedBtn: "📌 На главной · изменить", pinTitle: "Мероприятие на главной", unpin: "Снять с главной",
      pinHint: "Видимость берётся из мероприятия: если оно для руководителей — карточку увидят только руководители.",
      appears: "появится", sortDate: "↺ Сортировать по дате", up: "Выше", down: "Ниже", noDateHint: "Без даты — карточка просто закреплена на главной",
    },
    ua: {
      add: "＋ Додати картку", edit: "Змінити", newTitle: "Нова картка", editTitle: "Картка",
      label: "Підпис зверху (наприклад: Найближче богослужіння)", title: "Назва", date: "Дата",
      time: "Час", place: "Місце", weekly: "Повторювати щотижня в цей день",
      visibility: "Хто бачить", vPublic: "Усі", vMembers: "Члени церкви", vLeaders: "Керівники",
      color: "Колір", save: "Зберегти", del: "Видалити", confirmDel: "Видалити картку?",
      needTitle: "Введіть назву", saved: "Збережено", past: "минула",
      showBefore: "Показувати на головній", always: "Завжди", d1: "За 1 день до дати", d2: "За 2 дні до дати", d3: "За 3 дні до дати", w1: "За тиждень до дати", w2: "За 2 тижні до дати",
      more: "Детальніше ›", details: "Деталі (текст)", link: "Посилання (сайт, реклама)", linkLabel: "Текст кнопки з посиланням", poster: "Афіша / фото", removePhoto: "Прибрати фото", tooBig: "Не вдалося завантажити фото", openLink: "Відкрити посилання", join: "Взяти участь",
      pinBtn: "📌 На головну", pinnedBtn: "📌 На головній · змінити", pinTitle: "Захід на головній", unpin: "Зняти з головної",
      pinHint: "Видимість береться із заходу: якщо він для керівників — картку побачать лише керівники.",
      appears: "зʼявиться", sortDate: "↺ Сортувати за датою", up: "Вище", down: "Нижче", noDateHint: "Без дати — картка просто закріплена на головній",
    },
  };
  const tx = (k) => T[(Data.get().settings.language === "ua") ? "ua" : "ru"][k];

  let remote = [], started = false, draft = null, annKeysCache = null, annUntilCache = {};
  const ANN_DOC = "annorder_list";

  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const clean = (v, n) => String(v || "").replace(/[<>]/g, "").trim().slice(0, n);

  const events = () => (typeof Dept !== "undefined" && Dept.events ? Dept.events() : []);
  const pinId = (eventId) => "ev_" + String(eventId).replace(/[^A-Za-z0-9_-]/g, "_");

  // безпечне посилання: тільки http(s)
  function safeUrl(u) {
    u = String(u || "").trim();
    if (!u) return "";
    if (!/^https?:\/\//i.test(u)) u = "https://" + u;
    try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch (e) { return ""; }
  }
  const okImage = (v) => (/^data:image\/(jpeg|png|webp);base64,/.test(v || "") ? v : "");

  // стискає фото до ~1000px, щоб воно вмістилось у документ Firestore (ліміт 1 МБ)
  function readImage(file) {
    return new Promise((resolve, reject) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, 1000 / Math.max(img.width, img.height));
        const cv = document.createElement("canvas");
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        let q = 0.82, out = cv.toDataURL("image/jpeg", q);
        while (out.length > 600000 && q > 0.35) { q -= 0.1; out = cv.toDataURL("image/jpeg", q); }
        if (out.length > 700000) reject(new Error("big")); else resolve(out);
      };
      img.onerror = () => reject(new Error("bad"));
      img.src = url;
    });
  }

  function extraFields() {
    return `
      <label class="hc-label">${tx("details")}</label>
      <textarea class="input" id="hc-details" maxlength="2000" rows="3">${escapeHtml(draft.details || "")}</textarea>
      <label class="hc-label">${tx("link")}</label>
      <input class="input" id="hc-link" type="url" inputmode="url" placeholder="https://" value="${escapeHtml(draft.link || "")}">
      <label class="hc-label">${tx("linkLabel")}</label>
      <input class="input" id="hc-linklabel" maxlength="60" value="${escapeHtml(draft.linkLabel || "")}">
      <label class="hc-label">${tx("poster")}</label>
      <input type="file" id="hc-file" accept="image/*" class="hc-file">
      <img id="hc-img-prev" class="hc-poster-prev" alt=""${okImage(draft.image) ? ` src="${okImage(draft.image)}"` : " hidden"}>
      <button type="button" class="btn btn-ghost btn-sm" id="hc-img-rm" data-hc="rmimg"${okImage(draft.image) ? "" : " hidden"}>${tx("removePhoto")}</button>`;
  }
  function readExtras() {
    return { details: clean(val("hc-details"), 2000), link: safeUrl(val("hc-link")), linkLabel: clean(val("hc-linklabel"), 60), image: okImage(draft.image) };
  }
  function syncPreview() {
    const im = document.getElementById("hc-img-prev"), rm = document.getElementById("hc-img-rm");
    if (!im) return;
    const has = !!okImage(draft.image);
    if (has) im.src = draft.image; else im.removeAttribute("src");
    im.hidden = !has; if (rm) rm.hidden = !has;
  }

  function useCloud() { return cloudOn() && !!Cloud.CID; }
  function canManage() { return Perms.can("cards_e", hasAtLeast("admin")); }

  function all() {
    if (useCloud()) { startCloud(); return remote; }
    const d = Data.get();
    d.homeCards = d.homeCards || [];
    return d.homeCards;
  }

  function startCloud() {
    if (started || !Cloud.S.member || typeof firebase === "undefined") return;
    started = true;
    firebase.firestore().collection("communities/" + Cloud.CID + "/homeCards").onSnapshot((s) => {
      const ord = s.docs.find((x) => x.id === ANN_DOC);
      annKeysCache = ord && Array.isArray(ord.data().keys) && ord.data().keys.length ? ord.data().keys : null;
      annUntilCache = {};
      if (ord && Array.isArray(ord.data().until)) ord.data().until.forEach((u) => { if (u && u.k && /^\d{4}-\d{2}-\d{2}$/.test(u.d || "")) annUntilCache[u.k] = u.d; });
      remote = s.docs.filter((x) => x.id !== ANN_DOC).map((x) => Object.assign({ id: x.id }, x.data()));
      if (AppState.tab === "home") render();
    }, (e) => console.warn("homeCards", e));
  }

  // дата показу: для щотижневих — найближче повторення
  function shownDate(c, now) {
    if (!c.date) return { date: "", past: false };
    // картка «минула» лише з наступного дня після події (а не одразу після часу початку)
    const today = iso(now);
    if (!c.weekly) return { date: c.date, past: c.date < today };
    const d = new Date(c.date + "T00:00:00");
    if (isNaN(d.getTime())) return { date: c.date, past: false };
    let guard = 0;
    while (iso(d) < today && guard++ < 1500) d.setDate(d.getDate() + 7);
    return { date: iso(d), past: false };
  }

  // за скільки днів до дати картка з'являється; повертає дату появи, якщо ще рано
  function appearDate(c, dateStr, now) {
    const sb = Number(c.showBefore) || 0;
    if (!dateStr || !sb) return "";
    const today = new Date(iso(now) + "T00:00:00");
    const target = new Date(dateStr + "T00:00:00");
    const days = Math.round((target - today) / 86400000);
    if (days <= sb) return "";
    target.setDate(target.getDate() - sb);
    return iso(target);
  }

  function visibleCards() {
    const now = new Date(), admin = canManage();
    const evs = events();
    const list = all()
      .map((c) => {
        if (!c.eventId) return c;
        const e = evs.find((x) => x.id === c.eventId);
        if (!e) return null; // захід видалено
        return Object.assign({}, c, {
          title: loc(e, "title"), place: loc(e, "location"), time: e.time || "",
          date: Repeat.current(e, now), weekly: false, visibility: e.visibility || "public", desc: loc(e, "description"),
        });
      })
      .filter(Boolean)
      .filter((c) => canSeeVisibility(c.visibility))
      .map((c) => {
        const s = shownDate(c, now);
        return Object.assign({}, c, { _date: s.date, _past: s.past, _later: appearDate(c, s.date, now) });
      })
      .filter((c) => admin || (!c._past && !c._later));
    const byDate = (a, b) => {
      if (!a._date && !b._date) return 0;
      if (!a._date) return -1;
      if (!b._date) return 1;
      return new Date(a._date + "T" + (a.time || "00:00")) - new Date(b._date + "T" + (b.time || "00:00"));
    };
    const manual = list.some((c) => typeof c.order === "number");
    return list.sort((a, b) => {
      if (manual) {
        const d = (typeof a.order === "number" ? a.order : 1e9) - (typeof b.order === "number" ? b.order : 1e9);
        if (d) return d;
      }
      return byDate(a, b);
    });
  }

  function isPinned(eventId) { return all().some((c) => c.eventId === eventId); }

  function pinButton(e) {
    if (!canManage()) return "";
    return `<button class="btn btn-ghost btn-sm" data-hc="pin" data-event="${escapeHtml(e.id)}">${isPinned(e.id) ? tx("pinnedBtn") : tx("pinBtn")}</button>`;
  }

  function openPin(eventId) {
    const e = events().find((x) => x.id === eventId);
    if (!e) return;
    const cur = all().find((c) => c.eventId === eventId);
    draft = Object.assign({ id: pinId(eventId), eventId, label: "", color: "violet", showBefore: 0 }, cur || {});
    const swatches = COLORS.map((col) =>
      `<button type="button" class="hc-swatch hc-sw-${col}${draft.color === col ? " on" : ""}" data-hc="color" data-color="${col}" aria-label="${col}"></button>`).join("");
    openModal(`
      <h3 class="modal-title">${tx("pinTitle")}</h3>
      <p class="modal-sub">${escapeHtml(loc(e, "title"))}</p>
      <label class="hc-label">${tx("label")}</label>
      <input class="input" id="hc-label" maxlength="80" value="${escapeHtml(draft.label)}">
      <label class="hc-label">${tx("showBefore")}</label>
      <select class="input" id="hc-before">${[[0, "always"], [1, "d1"], [2, "d2"], [3, "d3"], [7, "w1"], [14, "w2"]].map((o) => `<option value="${o[0]}"${Number(draft.showBefore) === o[0] ? " selected" : ""}>${tx(o[1])}</option>`).join("")}</select>
      <label class="hc-label">${tx("color")}</label>
      <div class="hc-swatches" id="hc-swatches">${swatches}</div>
      ${extraFields()}
      <p class="modal-sub hc-hint">${tx("pinHint")}</p>
      <button class="btn btn-primary btn-full" data-hc="savepin">${tx("save")}</button>
      ${cur ? `<button class="btn btn-ghost btn-full hc-del" data-hc="delete" data-id="${escapeHtml(draft.id)}">${tx("unpin")}</button>` : ""}
    `);
  }

  async function savePin() {
    const e = events().find((x) => x.id === draft.eventId);
    if (!e) return;
    const obj = {
      kind: "event", eventId: draft.eventId, title: clean(loc(e, "title"), 120) || "—",
      label: clean(val("hc-label"), 80), color: COLORS.includes(draft.color) ? draft.color : "violet",
      visibility: "public", date: "", time: "", place: "", weekly: false,
      showBefore: [0, 1, 2, 3, 7, 14].includes(Number(val("hc-before"))) ? Number(val("hc-before")) : 0,
    };
    if (typeof draft.order === "number") obj.order = draft.order;
    Object.assign(obj, readExtras());
    try {
      if (useCloud()) await firebase.firestore().doc("communities/" + Cloud.CID + "/homeCards/" + draft.id).set(obj);
      else {
        const list = all(), i = list.findIndex((c) => c.id === draft.id);
        if (i >= 0) list[i] = Object.assign({ id: draft.id }, obj); else list.push(Object.assign({ id: draft.id }, obj));
        Data.save();
      }
      closeModal(); toast(tx("saved")); render();
    } catch (err) { console.warn(err); toast("⚠ " + (err && err.message ? err.message : err)); }
  }

  /* ---- порядок оголошень на головній (зберігається окремо від самих оголошень) ---- */
  const annKey = (a) => (a.id ? "id:" + a.id : "t:" + (a.title || "") + "|" + (a.date || ""));
  function annKeys() {
    if (useCloud()) { startCloud(); return annKeysCache; }
    return Data.get().annOrder || null;
  }
  function annUntilMap() {
    if (useCloud()) { startCloud(); return annUntilCache; }
    return Data.get().annUntil || {};
  }
  // порядок і «актуально до» лежать в одній службовій записі
  async function saveAnn(keys, until) {
    const list = Object.keys(until || {}).map((k) => ({ k, d: until[k] }));
    try {
      if (useCloud()) {
        annKeysCache = keys && keys.length ? keys : null;
        annUntilCache = Object.assign({}, until || {});
        render();
        await firebase.firestore().doc("communities/" + Cloud.CID + "/homeCards/" + ANN_DOC)
          .set({ kind: "annOrder", title: "order", color: "violet", visibility: "public", keys: keys || [], until: list });
      } else {
        const d = Data.get();
        if (keys && keys.length) d.annOrder = keys; else delete d.annOrder;
        d.annUntil = Object.assign({}, until || {});
        Data.save(); render();
      }
    } catch (e) { console.warn(e); toast("⚠ " + (e && e.message ? e.message : e)); }
  }
  const setAnnKeys = (keys) => saveAnn(keys, annUntilMap());
  function setAnnUntil(key, date) {
    const u = Object.assign({}, annUntilMap());
    if (/^\d{4}-\d{2}-\d{2}$/.test(date || "")) u[key] = date; else delete u[key];
    return saveAnn(annKeys(), u);
  }

  function isManual() { return all().some((c) => typeof c.order === "number"); }

  // посилання, яке відкриває місце в Google Картах (на телефоні — у додатку Карти)
  const mapUrl = (q) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);

  const hasMore = (c) => !!(c.eventId || c.details || safeUrl(c.link) || okImage(c.image));

  // посилання картки (власне або з події) — нажаття на картку відкриває його одразу
  const cardLink = (c) => safeUrl(c.link) || (typeof AnnChat !== "undefined" ? AnnChat.eventUrl(c.eventId) : "");
  // вікно з подробицями потрібне, лише коли там є щось, чого не видно на картці
  function hasExtra(c) {
    if (c.details || c.desc) return true;
    const ev = c.eventId ? events().find((x) => x.id === c.eventId) : null;
    return !!(ev && ev.join !== "no" && typeof canJoin === "function" && canJoin(ev));
  }

  function openDetails(c) {
    const ev = c.eventId ? events().find((x) => x.id === c.eventId) : null;
    const when = [c._date ? formatDateHuman(c._date) : "", c.time].filter(Boolean).join(" · ");
    const text = c.details || c.desc || "";
    const link = safeUrl(c.link), img = okImage(c.image);
    const canJoinIt = ev && ev.join !== "no" && typeof canJoin === "function" && canJoin(ev);
    openModal(`
      <h3 class="modal-title">${escapeHtml(c.title)}</h3>
      ${c.label ? `<p class="modal-sub">${escapeHtml(c.label)}</p>` : ""}
      ${img ? `<img class="hc-poster" src="${img}" alt="">` : typeof AnnChat !== "undefined" ? AnnChat.eventBanner(c.eventId) : ""}
      ${typeof AnnChat !== "undefined" ? AnnChat.eventLink(c.eventId) : ""}
      ${when ? `<p class="hc-d-row">🗓 ${escapeHtml(when)}</p>` : ""}
      ${c.place ? `<p class="hc-d-row">📍 <a class="map-link" href="${mapUrl(c.place)}" target="_blank" rel="noopener">${escapeHtml(c.place)}</a></p>` : ""}
      ${text ? `<p class="hc-d-text">${escapeHtml(text)}</p>` : ""}
      ${link ? `<a class="btn btn-primary btn-full hc-d-link" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.linkLabel || tx("openLink"))}</a>` : ""}
      ${canJoinIt ? `<button class="btn btn-ghost btn-full" data-action="open-participate" data-event="${escapeHtml(ev.id)}">${tx("join")}</button>` : ""}
    `);
  }

  // картка найближчої події: чи є що відкривати по нажаттю
  const eventTappable = (id) => {
    const e = events().find((x) => x.id === id);
    return !!e && !!(cardLink({ eventId: id }) || hasExtra({ eventId: id, desc: loc(e, "description") }));
  };

  function openEventInfo(eventId) {
    const e = events().find((x) => x.id === eventId);
    if (!e) return;
    openDetails({
      eventId: e.id, title: loc(e, "title"), label: typeof t === "function" ? t("nextService") : "",
      place: loc(e, "location"), time: e.time || "", _date: Repeat.current(e, new Date()), desc: loc(e, "description"),
    });
  }

  function planTarget(c) {
    if (typeof EventPlan === "undefined") return null;
    const ev = c.eventId ? events().find((x) => x.id === c.eventId) : null;
    if (ev) return EventPlan.fromEvent(ev, c._date);
    return EventPlan.target({ id: "card_" + c.id, date: c._date, title: c.title, visibility: c.visibility });
  }

  function cardHtml(c, i, n) {
    const x = planTarget(c), planned = !!x && EventPlan.has(x);
    const color = COLORS.includes(c.color) ? c.color : "violet";
    const head = [c.label ? escapeHtml(c.label) : "", c.time ? escapeHtml(c.time) : ""].filter(Boolean).join(" · ");
    const tap = !!cardLink(c) || hasExtra(c);
    let left;
    if (c._date) {
      const p = formatDateParts(c._date);
      left = `<span class="hero-ticket-day">${p.day}</span><span class="hero-ticket-month">${p.month}</span>`;
    } else {
      left = `<span class="hero-ticket-day hc-pin">📌</span>`;
    }
    return `
      <section class="card hero-card hc-card hc-${color}${c._past || c._later ? " hc-past" : ""}${canManage() ? " hc-admin" : ""}${tap || planned ? " hc-tap" : ""}" data-card-id="${escapeHtml(c.id)}" data-ep-wrap ${planned ? EventPlan.tapAttrs(x) : tap ? `data-hc="open" data-id="${escapeHtml(c.id)}"` : ""}>
        ${okImage(c.image) ? `<img class="an-banner ev-banner" src="${okImage(c.image)}" alt="">` : typeof AnnChat !== "undefined" ? AnnChat.eventBanner(c.eventId) : ""}
        <div class="hero-next">
          <div class="hero-ticket-date">${left}</div>
          <div class="hero-ticket-info">
            ${head ? `<p class="hero-next-label">${head}</p>` : ""}
            <p class="hero-next-value">${escapeHtml(c.title)}</p>
            ${c.place ? `<p class="hero-next-meta">📍 <a class="map-link" href="${mapUrl(c.place)}" target="_blank" rel="noopener">${escapeHtml(c.place)}</a></p>` : ""}
            ${c._past ? `<p class="hero-next-meta">${tx("past")}</p>` : ""}
            ${(planned ? hasMore(c) : tap) ? `<p class="hc-more"${planned ? ` data-hc="open" data-id="${escapeHtml(c.id)}"` : ""}>${tx("more")}</p>` : ""}
            ${c._later ? `<p class="hero-next-meta">⏳ ${tx("appears")} ${formatDateParts(c._later).day} ${formatDateParts(c._later).month}</p>` : ""}
          </div>
          ${canManage() ? `<div class="hc-ctrl">
          <button class="hc-btn" data-hc="up" data-id="${escapeHtml(c.id)}" aria-label="${tx("up")}"${i === 0 ? " disabled" : ""}>▲</button>
          <button class="hc-btn" data-hc="edit" data-id="${escapeHtml(c.id)}" aria-label="${tx("edit")}">✎</button>
          <button class="hc-btn" data-hc="down" data-id="${escapeHtml(c.id)}" aria-label="${tx("down")}"${i === n - 1 ? " disabled" : ""}>▼</button>
        </div>` : ""}
        </div>
        ${x ? EventPlan.block(x) : ""}
      </section>`;
  }

  function renderBlock() {
    const cards = visibleCards().filter((c) => !c._past);
    if (!cards.length && !canManage()) return "";
    return `
      <div class="hc-stack">
        ${cards.map((c, i) => cardHtml(c, i, cards.length)).join("")}
        ${canManage() ? `<button class="btn btn-ghost btn-full hc-add" data-hc="add">${tx("add")}</button>` : ""}
        ${canManage() && isManual() ? `<button class="btn btn-ghost btn-sm hc-reset" data-hc="resetorder">${tx("sortDate")}</button>` : ""}
      </div>`;
  }

  // прошедшие карточки показывает календарь в свой день (видит только тот, кто ими управляет).
  // Карточки, закреплённые из мероприятий, там уже есть как само мероприятие.
  const pastList = () => (canManage() ? visibleCards().filter((c) => c._past && !c.eventId) : []);
  const pastHtml = (c) => `<div class="hc-stack cal-past">${cardHtml(c, 0, 1)}</div>`;

  /* ---------------- Редактор ---------------- */
  function openEditor(id) {
    const found = id ? all().find((c) => c.id === id) : null;
    draft = Object.assign({ id: "", showBefore: 0, details: "", link: "", linkLabel: "", image: "", label: "", title: "", date: "", time: "", place: "", weekly: false, visibility: "public", color: "violet" }, found || {});
    const swatches = COLORS.map((col) =>
      `<button type="button" class="hc-swatch hc-sw-${col}${draft.color === col ? " on" : ""}" data-hc="color" data-color="${col}" aria-label="${col}"></button>`).join("");
    const vis = (v, label) => `<option value="${v}"${draft.visibility === v ? " selected" : ""}>${label}</option>`;
    openModal(`
      <h3 class="modal-title">${found ? tx("editTitle") : tx("newTitle")}</h3>
      <label class="hc-label">${tx("label")}</label>
      <input class="input" id="hc-label" maxlength="80" value="${escapeHtml(draft.label)}">
      <label class="hc-label">${tx("title")}</label>
      <input class="input" id="hc-title" maxlength="120" value="${escapeHtml(draft.title)}">
      <div class="hc-row">
        <div><label class="hc-label">${tx("date")}</label><input class="input" id="hc-date" type="date" value="${escapeHtml(draft.date)}"></div>
        <div><label class="hc-label">${tx("time")}</label><input class="input" id="hc-time" type="time" value="${escapeHtml(draft.time)}"></div>
      </div>
      <p class="modal-sub hc-hint">${tx("noDateHint")}</p>
      <label class="hc-label">${tx("showBefore")}</label>
      <select class="input" id="hc-before">${[[0, "always"], [1, "d1"], [2, "d2"], [3, "d3"], [7, "w1"], [14, "w2"]].map((o) => `<option value="${o[0]}"${Number(draft.showBefore) === o[0] ? " selected" : ""}>${tx(o[1])}</option>`).join("")}</select>
      <label class="hc-label">${tx("place")}</label>
      <input class="input" id="hc-place" maxlength="120" value="${escapeHtml(draft.place)}">
      ${extraFields()}
      <label class="hc-check"><input type="checkbox" id="hc-weekly"${draft.weekly ? " checked" : ""}> ${tx("weekly")}</label>
      <label class="hc-label">${tx("visibility")}</label>
      <select class="input" id="hc-vis">${vis("public", tx("vPublic"))}${vis("members", tx("vMembers"))}${vis("leaders", tx("vLeaders"))}</select>
      <label class="hc-label">${tx("color")}</label>
      <div class="hc-swatches" id="hc-swatches">${swatches}</div>
      ${found ? "" : EventChat.checkbox()}
      <button class="btn btn-primary btn-full" data-hc="save">${tx("save")}</button>
      ${found ? `<button class="btn btn-ghost btn-full hc-del" data-hc="delete" data-id="${escapeHtml(found.id)}">${tx("del")}</button>` : ""}
    `);
  }

  const val = (id) => { const el = document.getElementById(id); return el ? el.value : ""; };

  async function save() {
    const title = clean(val("hc-title"), 120);
    if (!title) { toast(tx("needTitle")); return; }
    const vis = val("hc-vis");
    const obj = {
      label: clean(val("hc-label"), 80), title,
      date: /^\d{4}-\d{2}-\d{2}$/.test(val("hc-date")) ? val("hc-date") : "",
      time: /^\d{2}:\d{2}$/.test(val("hc-time")) ? val("hc-time") : "",
      place: clean(val("hc-place"), 120),
      weekly: !!document.getElementById("hc-weekly").checked,
      visibility: ["public", "members", "leaders"].includes(vis) ? vis : "public",
      color: COLORS.includes(draft.color) ? draft.color : "violet",
      showBefore: [0, 1, 2, 3, 7, 14].includes(Number(val("hc-before"))) ? Number(val("hc-before")) : 0,
    };
    if (typeof draft.order === "number") obj.order = draft.order; // не губимо ручний порядок при редагуванні
    Object.assign(obj, readExtras());
    try {
      if (useCloud()) {
        const col = firebase.firestore().collection("communities/" + Cloud.CID + "/homeCards");
        const wantChat = !!(document.getElementById("ec-make") || {}).checked;
        if (draft.id) await col.doc(draft.id).set(obj);
        else {
          const added = await col.add(obj);
          if (wantChat) setTimeout(() => EventChat.picker({ eventId: "card_" + added.id, title, date: obj.date, dept: "" }), 80);
        }
      } else {
        const list = all();
        if (draft.id) { const i = list.findIndex((c) => c.id === draft.id); if (i >= 0) list[i] = Object.assign({ id: draft.id }, obj); }
        else list.push(Object.assign({ id: Data.uid("hc") }, obj));
        Data.save();
      }
      closeModal(); toast(tx("saved")); render();
    } catch (e) { console.warn(e); toast("⚠ " + (e && e.message ? e.message : e)); }
  }

  async function remove(id) {
    if (!confirm(tx("confirmDel"))) return;
    try {
      if (useCloud()) await firebase.firestore().doc("communities/" + Cloud.CID + "/homeCards/" + id).delete();
      else { const d = Data.get(); d.homeCards = (d.homeCards || []).filter((c) => c.id !== id); Data.save(); }
      closeModal(); render();
    } catch (e) { console.warn(e); toast("⚠ " + (e && e.message ? e.message : e)); }
  }

  async function setOrder(ids) {
    try {
      if (useCloud()) {
        const db = firebase.firestore(), batch = db.batch();
        ids.forEach((id, n) => batch.update(db.doc("communities/" + Cloud.CID + "/homeCards/" + id), { order: n }));
        await batch.commit();
      } else {
        const list = all();
        ids.forEach((id, n) => { const c = list.find((x) => x.id === id); if (c) c.order = n; });
        Data.save(); render();
      }
    } catch (e) { console.warn(e); toast("⚠ " + (e && e.message ? e.message : e)); }
  }

  function move(id, dir) {
    // стрелки меняют местами только соседей из одной группы: будущих или прошедших
    const list = visibleCards(), card = list.find((c) => c.id === id);
    if (!card) return;
    const group = list.filter((c) => c._past === card._past);
    const other = group[group.indexOf(card) + dir];
    if (!other) return;
    const ids = list.map((c) => c.id);
    const i = ids.indexOf(id), j = ids.indexOf(other.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setOrder(ids);
  }

  async function resetOrder() {
    try {
      if (useCloud()) {
        const db = firebase.firestore(), batch = db.batch();
        all().forEach((c) => { if (typeof c.order === "number") batch.update(db.doc("communities/" + Cloud.CID + "/homeCards/" + c.id), { order: firebase.firestore.FieldValue.delete() }); });
        await batch.commit();
      } else {
        all().forEach((c) => { delete c.order; });
        Data.save(); render();
      }
    } catch (e) { console.warn(e); toast("⚠ " + (e && e.message ? e.message : e)); }
  }

  document.addEventListener("change", async function (ev) {
    if (!ev.target || ev.target.id !== "hc-file" || !ev.target.files || !ev.target.files[0]) return;
    try { draft.image = await readImage(ev.target.files[0]); syncPreview(); }
    catch (e) { console.warn(e); toast(tx("tooBig")); }
    ev.target.value = "";
  });

  document.addEventListener("click", function (ev) {
    const el = ev.target.closest && ev.target.closest("[data-hc]");
    if (!el) return;
    const ep = ev.target.closest("[data-ep], .ep-body");
    if (ep && ep !== el && el.contains(ep)) return; // нажатие относится к плану
    if ((el.dataset.hc === "open" || el.dataset.hc === "openev") && ev.target.closest("[data-action]")) return; // ✎ открывает редактор
    if ((el.dataset.hc === "open" || el.dataset.hc === "openev") && ev.target.closest("a")) return; // посилання на карту працює окремо
    switch (el.dataset.hc) {
      case "add": openEditor(""); break;
      case "edit": {
        const c = all().find((x) => x.id === el.dataset.id);
        if (c && c.eventId) openPin(c.eventId); else openEditor(el.dataset.id);
        break;
      }
      case "pin": openPin(el.dataset.event); break;
      case "open": { const c = visibleCards().find((x) => x.id === el.dataset.id); if (!c) break;
        const link = el.classList.contains("hc-card") ? cardLink(c) : ""; // «Докладніше» під планом відкриває вікно
        if (link) window.open(link, "_blank", "noopener"); else openDetails(c);
        break; }
      case "openev": {
        const link = cardLink({ eventId: el.dataset.event });
        if (link) window.open(link, "_blank", "noopener"); else openEventInfo(el.dataset.event);
        break; }
      case "rmimg": draft.image = ""; syncPreview(); break;
      case "savepin": savePin(); break;
      case "save": save(); break;
      case "delete": remove(el.dataset.id); break;
      case "up": move(el.dataset.id, -1); break;
      case "down": move(el.dataset.id, 1); break;
      case "resetorder": resetOrder(); break;
      case "color":
        draft.color = el.dataset.color;
        document.querySelectorAll("#hc-swatches .hc-swatch").forEach((b) => b.classList.toggle("on", b === el));
        break;
      default: break;
    }
  });

  return { eventTappable, render: renderBlock, pastList, pastHtml, isPinned, pinButton, annKey, annKeys, setAnnKeys, annUntilMap, setAnnUntil };
})();
