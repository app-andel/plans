/* =========================================================================
   photos.js — фотоблоки: обложка, галерея общины, фото отделов.
   Облако: communities/{cid}/photos/{id} (видят участники, меняют
   основатель и администратор). Демо-режим: localStorage этого устройства.
   Фото сжимается в браузере и хранится в Firestore — Firebase Storage не нужен.
   ========================================================================= */
const Photos = (function () {
  const KEY = "church_app_photos_v1";
  const LIMIT = 12;            // фото в одном блоке
  const MAX_CHARS = 500000;    // ~370 КБ на фото
  const BG_KEY = "church_app_bg_v1"; // последний фон: чтобы он появлялся сразу при открытии, до загрузки из облака
  const COVER_KEY = "church_app_cover_v1"; // последняя обложка: показываем сразу, пока фото ещё идёт из облака
  let cloudList = [];
  let loaded = false; // первый ответ облака с фото получен

  const col = () => firebase.firestore().collection(`communities/${Cloud.S.community.id}/photos`);
  const localList = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
  };
  const all = () => (cloudOn() ? cloudList : localList());
  const byPlace = (place) => all().filter((p) => p.place === place).sort((a, b) => b.created - a.created);
  // обложка и галерея — основатель и администратор; фото отдела — ещё и его руководитель
  const canManage = (place) => (!cloudOn() || !!Cloud.S.community)
    && (place === "cover" || place === "gallery" || place === "header" ? isAdminUser() : Dept.canManage(place, "photos"));
  const safeSrc = (s) => (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s || "") ? s : "");
  const caption = (p) => p["cap_" + lang()] || p.cap_ru || p.cap_ua || "";

  /* ---- фоновое фото всего приложения (поверх него — матовое стекло) ---- */
  function setBg(src) {
    let el = document.getElementById("bg-photo");
    if (!src) { if (el) el.remove(); document.body.classList.remove("has-bg"); return; }
    if (!el) { el = document.createElement("div"); el.id = "bg-photo"; document.body.appendChild(el); }
    el.style.backgroundImage = `url("${src}")`;
    document.body.classList.add("has-bg");
  }
  /* ---- своё фото в шапке (оформление «Небо и крест») ---- */
  const HEAD_KEY = "church_app_header_v1";
  function setHeader(src) {
    const root = document.documentElement.style;
    if (src) root.setProperty("--header-photo", `url("${src}")`);
    else root.removeProperty("--header-photo");
  }
  try { setHeader(safeSrc(localStorage.getItem(HEAD_KEY))); } catch (e) { /* без фото */ }
  function headerBlock() {
    if (!canManage("header") || document.documentElement.dataset.style !== "andel") return "";
    const p = byPlace("header")[0];
    const ua = lang() === "ua";
    return `
      <h3 class="section-subtitle">${ua ? "Фото шапки" : "Фото шапки"}</h3>
      <div class="card">
        <p class="hint-text">${ua ? "Горизонтальне фото вгорі застосунку. Його бачать усі учасники." : "Горизонтальное фото вверху приложения. Его видят все участники."}</p>
        ${p ? `<img class="bg-preview" src="${safeSrc(p.data)}" alt="">` : ""}
        <button class="btn btn-primary btn-full" data-action="ph-add" data-place="header">${ua ? (p ? "Замінити фото" : "Обрати фото") : (p ? "Заменить фото" : "Выбрать фото")}</button>
        ${p ? `<button class="btn btn-ghost btn-full" data-action="ph-del" data-id="${escapeHtml(p.id)}">${ua ? "Повернути картинку з хрестом" : "Вернуть картинку с крестом"}</button>` : ""}
      </div>`;
  }
  function refreshBg(list) {
    const h = list.filter((x) => x.place === "header").sort((a, b) => b.created - a.created)[0];
    const head = h ? safeSrc(h.data) : "";
    setHeader(head);
    try { if (head) localStorage.setItem(HEAD_KEY, head); else localStorage.removeItem(HEAD_KEY); } catch (e) { /* место закончилось */ }
    const p = list.filter((x) => x.place === "background").sort((a, b) => b.created - a.created)[0];
    const src = p ? safeSrc(p.data) : "";
    setBg(src);
    try { if (src) localStorage.setItem(BG_KEY, src); else localStorage.removeItem(BG_KEY); } catch (e) { /* место закончилось — не страшно */ }
  }
  try { setBg(safeSrc(localStorage.getItem(BG_KEY))); } catch (e) { /* без фона */ }

  // блок в профиле администратора: выбрать / заменить / убрать фон
  function backgroundBlock() {
    if (!canManage("background")) return "";
    const p = byPlace("background")[0];
    return `
      <h3 class="section-subtitle">${t("bgTitle")}</h3>
      <div class="card">
        <p class="hint-text">${t("bgHint")}</p>
        ${p ? `<img class="bg-preview" src="${safeSrc(p.data)}" alt="">` : ""}
        <button class="btn btn-primary btn-full" data-action="ph-add" data-place="background">${t(p ? "bgChange" : "bgChoose")}</button>
        ${p ? `<button class="btn btn-ghost btn-full" data-action="ph-del" data-id="${escapeHtml(p.id)}">${t("bgRemove")}</button>` : ""}
      </div>`;
  }

  function watch(cid) {
    return firebase.firestore().collection(`communities/${cid}/photos`).onSnapshot((s) => {
      cloudList = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      refreshBg(cloudList);
      loaded = true;
      cacheCover(cloudList);
      // не стираем то, что человек сейчас вводит
      const a = document.activeElement;
      if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName) && a.closest("#main-content")) return;
      render();
      if (typeof checkSplash === "function") checkSplash();
    }, (e) => { console.warn(e); loaded = true; if (typeof checkSplash === "function") checkSplash(); });
  }
  function cacheCover(list) {
    const p = list.filter((x) => x.place === "cover").sort((a, b) => b.created - a.created)[0];
    try { if (p && safeSrc(p.data)) localStorage.setItem(COVER_KEY, JSON.stringify({ id: p.id, data: p.data, cap_ru: p.cap_ru || "", cap_ua: p.cap_ua || "" })); else localStorage.removeItem(COVER_KEY); } catch (e) { /* место закончилось — не страшно */ }
  }
  function cachedCover() {
    try { const c = JSON.parse(localStorage.getItem(COVER_KEY)); return c && safeSrc(c.data) ? c : null; } catch (e) { return null; }
  }
  function clear() { cloudList = []; }

  /* ---- интерфейс ---- */
  const img = (p, cls, eager) => `
    <button class="photo-tile ${cls}" data-action="ph-view" data-id="${escapeHtml(p.id)}">
      <img src="${safeSrc(p.data)}" alt="${escapeHtml(caption(p))}" ${eager ? 'decoding="async" fetchpriority="high"' : 'loading="lazy"'}>
      ${caption(p) ? `<span class="photo-caption">${escapeHtml(caption(p))}</span>` : ""}
    </button>`;
  const addTile = (place, cls) => `
    <button class="photo-add ${cls}" data-action="ph-add" data-place="${escapeHtml(place)}">
      <span class="photo-add-plus">＋</span>${t(place === "cover" ? "addCover" : "addPhoto")}
    </button>`;

  function cover() {
    // пока облако не ответило — берём обложку из кэша устройства, чтобы она была на экране сразу
    const p = byPlace("cover")[0] || (cloudOn() && !loaded ? cachedCover() : null);
    if (p) return img(p, "photo-cover", true);
    return canManage("cover") ? addTile("cover", "photo-cover") : "";
  }

  // обложка отдела — самое новое фото; нажатие открывает его (там же можно удалить)
  function deptCover(place) {
    const p = byPlace(place)[0];
    return p ? `<button class="dp-cover-img" data-action="ph-view" data-id="${escapeHtml(p.id)}"><img src="${safeSrc(p.data)}" alt="${escapeHtml(caption(p))}"></button>` : "";
  }

  // сетка фото; пустой блок видят только те, кто может добавить фото
  function block(place, title, skip) {
    const all_ = byPlace(place);
    if (!all_.length && !canManage(place)) return "";
    const list = all_.slice(skip || 0); // skip — фото, уже показанные обложкой
    return `
      <section>
        <h2 class="section-title">${title}</h2>
        <div class="photo-grid">
          ${list.map((p) => img(p, "")).join("")}
          ${canManage(place) ? addTile(place, "") : ""}
        </div>
      </section>`;
  }

  // фото внутри формы отдела: добавить и удалить, не закрывая форму
  function editor(place) {
    if (!canManage(place)) return "";
    const list = byPlace(place), ua = lang() === "ua";
    return `
      <div class="ph-edit" data-place="${escapeHtml(place)}">
        <p class="ph-edit-title">${t("deptPhotos")}</p>
        <div class="ph-edit-grid">
          ${list.map((p, i) => `
          <div class="ph-edit-item">
            <img src="${safeSrc(p.data)}" alt="${escapeHtml(caption(p))}">
            ${i ? "" : `<span class="ph-edit-mark">${ua ? "Обкладинка" : "Обложка"}</span>`}
            <button type="button" class="ph-edit-del" data-action="ph-edit-del" data-place="${escapeHtml(place)}" data-id="${escapeHtml(p.id)}" aria-label="${t("deletePhoto")}">✕</button>
          </div>`).join("")}
          ${list.length < LIMIT ? `<label class="ph-edit-add"><span>＋</span>${t("addPhoto")}<input type="file" accept="image/*" data-ph-edit hidden></label>` : ""}
        </div>
      </div>`;
  }
  function editorRefresh(place) {
    const el = document.querySelector(".ph-edit");
    if (el && el.dataset.place === place) el.outerHTML = editor(place);
    render();
  }
  async function add(place, item, file) {
    item.data = await compress(file);
    const old = place === "cover" || place === "background" || place === "header" ? byPlace(place) : [];
    if (cloudOn()) {
      await col().add(item);
      await Promise.all(old.map((p) => col().doc(p.id).delete()));
    } else {
      const list = localList().filter((p) => !old.some((o) => o.id === p.id));
      list.push(Object.assign({ id: Data.uid("ph") }, item));
      localStorage.setItem(KEY, JSON.stringify(list));
      refreshBg(list);
    }
  }
  async function drop(id) {
    if (cloudOn()) await col().doc(id).delete();
    else { const left = localList().filter((p) => p.id !== id); localStorage.setItem(KEY, JSON.stringify(left)); refreshBg(left); }
  }
  document.addEventListener("change", async function (ev) {
    const input = ev.target;
    if (!input.matches || !input.matches("input[data-ph-edit]") || !input.files[0]) return;
    const place = input.closest(".ph-edit").dataset.place;
    if (!canManage(place)) return;
    input.disabled = true;
    try {
      await add(place, { place, cap_ru: "", cap_ua: "", created: Date.now() }, input.files[0]);
      toast(t("savedOk"));
    } catch (e) { console.warn(e); toast(t("photoFail")); }
    editorRefresh(place);
  });

  function addModal(place) {
    const bg = place === "background" || place === "header";
    openModal(`
      <h2 class="modal-title">${place === "header" ? "Фото шапки" : t(bg ? "bgTitle" : place === "cover" ? "addCover" : "addPhoto")}</h2>
      <div class="form-stack">
        <input class="input" id="ph-file" type="file" accept="image/*" aria-label="${t("addPhoto")}">
        ${bg ? "" : `<input class="input" id="ph-cap-ru" maxlength="120" placeholder="${t("photoCaption")} (RU)">
        <input class="input" id="ph-cap-ua" maxlength="120" placeholder="${t("photoCaption")} (UA)">`}
        <button class="btn btn-primary btn-full" data-action="ph-save" data-place="${escapeHtml(place)}">${t("save")}</button>
      </div>`);
  }

  function viewModal(id) {
    const p = all().find((x) => x.id === id);
    if (!p) return;
    openModal(`
      <img class="photo-full" src="${safeSrc(p.data)}" alt="${escapeHtml(caption(p))}">
      <p class="modal-sub">${escapeHtml(caption(p))}</p>
      ${canManage(p.place) ? `
        ${p.place === "cover" ? `<button class="btn btn-primary btn-full" data-action="ph-add" data-place="cover">${t("replacePhoto")}</button>` : ""}
        <button class="btn btn-ghost btn-full" data-action="ph-del" data-id="${escapeHtml(id)}">${t("deletePhoto")}</button>` : ""}
    `);
  }

  /* ---- сжатие и сохранение ---- */
  function compress(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        let side = 1280, quality = 0.82, out = "";
        do {
          const k = Math.min(1, side / Math.max(image.width, image.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.width * k));
          canvas.height = Math.max(1, Math.round(image.height * k));
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          out = canvas.toDataURL("image/jpeg", quality);
          side = Math.round(side * 0.85);
          quality = Math.max(0.6, quality - 0.06);
        } while (out.length > MAX_CHARS && side > 300);
        URL.revokeObjectURL(url);
        resolve(out);
      };
      image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
      image.src = url;
    });
  }

  async function save(place) {
    const file = document.getElementById("ph-file").files[0];
    if (!file) { toast(t("choosePhoto")); return; }
    const single = place === "cover" || place === "background" || place === "header";
    if (!single && byPlace(place).length >= LIMIT) { toast(t("photoLimit")); return; }
    const item = {
      place,
      cap_ru: (document.getElementById("ph-cap-ru") || { value: "" }).value.trim(),
      cap_ua: (document.getElementById("ph-cap-ua") || { value: "" }).value.trim(),
      created: Date.now(),
    };
    try {
      await add(place, item, file);
      closeModal();
      toast(t("savedOk"));
      render();
    } catch (e) {
      console.warn(e);
      toast(t("photoFail"));
    }
  }

  async function remove(id) {
    try {
      await drop(id);
      closeModal();
      render();
    } catch (e) {
      console.warn(e);
      toast(t("photoFail"));
    }
  }

  document.addEventListener("click", function (ev) {
    const el = ev.target.closest('[data-action^="ph-"]');
    if (!el) return;
    const { action, id, place } = el.dataset;
    if (action === "ph-view") viewModal(id);
    else if (!canManage(place || (all().find((p) => p.id === id) || {}).place)) return;
    else if (action === "ph-add") addModal(place);
    else if (action === "ph-edit-del") {
      if (confirm(t("deletePhoto") + "?")) drop(id).catch((e) => { console.warn(e); toast(t("photoFail")); }).then(() => editorRefresh(place));
    }
    else if (action === "ph-save") { el.disabled = true; save(place).finally(() => { el.disabled = false; }); }
    else if (action === "ph-del" && confirm(t("deletePhoto") + "?")) remove(id);
  });

  return { watch, clear, cover, deptCover, editor, block, backgroundBlock, headerBlock, loaded: () => !cloudOn() || loaded };
})();
