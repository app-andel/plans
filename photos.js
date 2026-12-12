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
  let cloudList = [];

  const col = () => firebase.firestore().collection(`communities/${Cloud.S.community.id}/photos`);
  const localList = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
  };
  const all = () => (cloudOn() ? cloudList : localList());
  const byPlace = (place) => all().filter((p) => p.place === place).sort((a, b) => b.created - a.created);
  // обложка и галерея — основатель и администратор; фото отдела — ещё и его руководитель
  const canManage = (place) => (!cloudOn() || !!Cloud.S.community)
    && (place === "cover" || place === "gallery" ? isAdminUser() : Dept.canManage(place));
  const safeSrc = (s) => (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s || "") ? s : "");
  const caption = (p) => p["cap_" + lang()] || p.cap_ru || p.cap_ua || "";

  function watch(cid) {
    return firebase.firestore().collection(`communities/${cid}/photos`).onSnapshot((s) => {
      cloudList = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      // не стираем то, что человек сейчас вводит
      const a = document.activeElement;
      if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName) && a.closest("#main-content")) return;
      render();
    }, (e) => console.warn(e));
  }
  function clear() { cloudList = []; }

  /* ---- интерфейс ---- */
  const img = (p, cls) => `
    <button class="photo-tile ${cls}" data-action="ph-view" data-id="${escapeHtml(p.id)}">
      <img src="${safeSrc(p.data)}" alt="${escapeHtml(caption(p))}" loading="lazy">
      ${caption(p) ? `<span class="photo-caption">${escapeHtml(caption(p))}</span>` : ""}
    </button>`;
  const addTile = (place, cls) => `
    <button class="photo-add ${cls}" data-action="ph-add" data-place="${escapeHtml(place)}">
      <span class="photo-add-plus">＋</span>${t(place === "cover" ? "addCover" : "addPhoto")}
    </button>`;

  function cover() {
    const p = byPlace("cover")[0];
    if (p) return img(p, "photo-cover");
    return canManage("cover") ? addTile("cover", "photo-cover") : "";
  }

  // сетка фото; пустой блок видят только те, кто может добавить фото
  function block(place, title) {
    const list = byPlace(place);
    if (!list.length && !canManage(place)) return "";
    return `
      <section>
        <h2 class="section-title">${title}</h2>
        <div class="photo-grid">
          ${list.map((p) => img(p, "")).join("")}
          ${canManage(place) ? addTile(place, "") : ""}
        </div>
      </section>`;
  }

  function addModal(place) {
    openModal(`
      <h2 class="modal-title">${t(place === "cover" ? "addCover" : "addPhoto")}</h2>
      <div class="form-stack">
        <input class="input" id="ph-file" type="file" accept="image/*" aria-label="${t("addPhoto")}">
        <input class="input" id="ph-cap-ru" maxlength="120" placeholder="${t("photoCaption")} (RU)">
        <input class="input" id="ph-cap-ua" maxlength="120" placeholder="${t("photoCaption")} (UA)">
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
    const old = place === "cover" ? byPlace("cover") : [];
    if (!old.length && byPlace(place).length >= LIMIT) { toast(t("photoLimit")); return; }
    const item = {
      place,
      cap_ru: document.getElementById("ph-cap-ru").value.trim(),
      cap_ua: document.getElementById("ph-cap-ua").value.trim(),
      created: Date.now(),
    };
    try {
      item.data = await compress(file);
      if (cloudOn()) {
        await col().add(item);
        await Promise.all(old.map((p) => col().doc(p.id).delete()));
      } else {
        const list = localList().filter((p) => !old.some((o) => o.id === p.id));
        list.push(Object.assign({ id: Data.uid("ph") }, item));
        localStorage.setItem(KEY, JSON.stringify(list));
      }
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
      if (cloudOn()) await col().doc(id).delete();
      else localStorage.setItem(KEY, JSON.stringify(localList().filter((p) => p.id !== id)));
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
    else if (action === "ph-save") { el.disabled = true; save(place).finally(() => { el.disabled = false; }); }
    else if (action === "ph-del" && confirm(t("deletePhoto") + "?")) remove(id);
  });

  return { watch, clear, cover, block };
})();
