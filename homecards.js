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
      add: "+ Добавить карточку", edit: "Изменить", newTitle: "Новая карточка", editTitle: "Карточка",
      label: "Подпись сверху (например: Ближайшее богослужение)", title: "Название", date: "Дата",
      time: "Время", place: "Место", weekly: "Повторять каждую неделю в этот день",
      visibility: "Кто видит", vPublic: "Все", vMembers: "Члены церкви", vLeaders: "Руководители",
      color: "Цвет", save: "Сохранить", del: "Удалить", confirmDel: "Удалить карточку?",
      needTitle: "Введите название", saved: "Сохранено", past: "прошла", noDateHint: "Без даты — карточка просто закреплена на главной",
    },
    ua: {
      add: "+ Додати картку", edit: "Змінити", newTitle: "Нова картка", editTitle: "Картка",
      label: "Підпис зверху (наприклад: Найближче богослужіння)", title: "Назва", date: "Дата",
      time: "Час", place: "Місце", weekly: "Повторювати щотижня в цей день",
      visibility: "Хто бачить", vPublic: "Усі", vMembers: "Члени церкви", vLeaders: "Керівники",
      color: "Колір", save: "Зберегти", del: "Видалити", confirmDel: "Видалити картку?",
      needTitle: "Введіть назву", saved: "Збережено", past: "минула", noDateHint: "Без дати — картка просто закріплена на головній",
    },
  };
  const tx = (k) => T[(Data.get().settings.language === "ua") ? "ua" : "ru"][k];

  let remote = [], started = false, draft = null;

  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const clean = (v, n) => String(v || "").replace(/[<>]/g, "").trim().slice(0, n);

  function useCloud() { return cloudOn() && !!Cloud.CID; }
  function canManage() { return hasAtLeast("admin"); }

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
      remote = s.docs.map((x) => Object.assign({ id: x.id }, x.data()));
      if (AppState.tab === "home") render();
    }, (e) => console.warn("homeCards", e));
  }

  // дата показу: для щотижневих — найближче повторення
  function shownDate(c, now) {
    if (!c.date) return { date: "", past: false };
    const at = (ds) => new Date(ds + "T" + (c.time || "23:59"));
    if (!c.weekly) return { date: c.date, past: at(c.date) < now };
    const d = new Date(c.date + "T00:00:00");
    if (isNaN(d.getTime())) return { date: c.date, past: false };
    let guard = 0;
    while (at(iso(d)) < now && guard++ < 1500) d.setDate(d.getDate() + 7);
    return { date: iso(d), past: false };
  }

  function visibleCards() {
    const now = new Date(), admin = canManage();
    return all()
      .filter((c) => canSeeVisibility(c.visibility))
      .map((c) => Object.assign({}, c, (() => { const s = shownDate(c, now); return { _date: s.date, _past: s.past }; })()))
      .filter((c) => admin || !c._past)
      .sort((a, b) => {
        if (!a._date && !b._date) return 0;
        if (!a._date) return -1;
        if (!b._date) return 1;
        return new Date(a._date + "T" + (a.time || "00:00")) - new Date(b._date + "T" + (b.time || "00:00"));
      });
  }

  function cardHtml(c) {
    const color = COLORS.includes(c.color) ? c.color : "violet";
    const head = [c.label ? escapeHtml(c.label) : "", c.time ? escapeHtml(c.time) : ""].filter(Boolean).join(" · ");
    let left;
    if (c._date) {
      const p = formatDateParts(c._date);
      left = `<span class="hero-ticket-day">${p.day}</span><span class="hero-ticket-month">${p.month}</span>`;
    } else {
      left = `<span class="hero-ticket-day hc-pin">📌</span>`;
    }
    return `
      <section class="card hero-card hc-card hc-${color}${c._past ? " hc-past" : ""}">
        <div class="hero-next">
          <div class="hero-ticket-date">${left}</div>
          <div class="hero-ticket-info">
            ${head ? `<p class="hero-next-label">${head}</p>` : ""}
            <p class="hero-next-value">${escapeHtml(c.title)}</p>
            ${c.place ? `<p class="hero-next-meta">📍 ${escapeHtml(c.place)}</p>` : ""}
            ${c._past ? `<p class="hero-next-meta">${tx("past")}</p>` : ""}
          </div>
        </div>
        ${canManage() ? `<button class="hc-edit" data-hc="edit" data-id="${escapeHtml(c.id)}" aria-label="${tx("edit")}">✎</button>` : ""}
      </section>`;
  }

  function renderBlock() {
    const cards = visibleCards();
    if (!cards.length && !canManage()) return "";
    return `
      <div class="hc-stack">
        ${cards.map(cardHtml).join("")}
        ${canManage() ? `<button class="btn btn-ghost btn-full hc-add" data-hc="add">${tx("add")}</button>` : ""}
      </div>`;
  }

  /* ---------------- Редактор ---------------- */
  function openEditor(id) {
    const found = id ? all().find((c) => c.id === id) : null;
    draft = Object.assign({ id: "", label: "", title: "", date: "", time: "", place: "", weekly: false, visibility: "public", color: "violet" }, found || {});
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
      <label class="hc-label">${tx("place")}</label>
      <input class="input" id="hc-place" maxlength="120" value="${escapeHtml(draft.place)}">
      <label class="hc-check"><input type="checkbox" id="hc-weekly"${draft.weekly ? " checked" : ""}> ${tx("weekly")}</label>
      <label class="hc-label">${tx("visibility")}</label>
      <select class="input" id="hc-vis">${vis("public", tx("vPublic"))}${vis("members", tx("vMembers"))}${vis("leaders", tx("vLeaders"))}</select>
      <label class="hc-label">${tx("color")}</label>
      <div class="hc-swatches" id="hc-swatches">${swatches}</div>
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
    };
    try {
      if (useCloud()) {
        const col = firebase.firestore().collection("communities/" + Cloud.CID + "/homeCards");
        if (draft.id) await col.doc(draft.id).set(obj); else await col.add(obj);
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

  document.addEventListener("click", function (ev) {
    const el = ev.target.closest && ev.target.closest("[data-hc]");
    if (!el) return;
    switch (el.dataset.hc) {
      case "add": openEditor(""); break;
      case "edit": openEditor(el.dataset.id); break;
      case "save": save(); break;
      case "delete": remove(el.dataset.id); break;
      case "color":
        draft.color = el.dataset.color;
        document.querySelectorAll("#hc-swatches .hc-swatch").forEach((b) => b.classList.toggle("on", b === el));
        break;
      default: break;
    }
  });

  return { render: renderBlock };
})();
