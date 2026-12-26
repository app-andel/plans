/* =========================================================================
   avatar.js — кружок человека: фото из профиля или две буквы имени.
   communities/{cid}/avatars/{uid}: { data } — маленький JPEG, меняет только сам человек.
   ========================================================================= */
const Avatar = (function () {
  const L = {
    ru: { row: "Моё фото", add: "Выбрать", del: "Убрать фото", fail: "Не удалось сохранить фото." },
    ua: { row: "Моє фото", add: "Вибрати", del: "Прибрати фото", fail: "Не вдалося зберегти фото." },
  };
  const tx = (k) => L[lang()][k];
  const active = () => typeof Cloud !== "undefined" && cloudOn() && !!Cloud.S.member && !!Cloud.S.community;
  const col = () => firebase.firestore().collection(`communities/${Cloud.S.community.id}/avatars`);
  const safe = (s) => (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s || "") ? s : "");
  let key = "", unsub = null, photos = {};

  function subscribe() {
    const next = active() ? Cloud.S.community.id + "|" + Cloud.S.user.uid : "";
    if (next === key) return;
    if (unsub) unsub();
    unsub = null; photos = {}; key = next;
    if (!next) return;
    unsub = col().onSnapshot((s) => {
      photos = Object.fromEntries(s.docs.map((d) => [d.id, safe(d.data().data)]));
      const a = document.activeElement;
      if (!a || !["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) render();
    }, (e) => console.warn("avatar:", e));
  }

  const initials = (name) => escapeHtml(String(name || "?").trim().split(/\s+/).slice(0, 2).map((w) => Array.from(w)[0] || "").join("").toUpperCase());
  const tone = (id) => Array.from(String(id)).reduce((n, c) => n + c.charCodeAt(0), 0) % 5;
  // содержимое кружка: фото или буквы
  function inner(id, name) {
    subscribe();
    return photos[id] ? `<img src="${photos[id]}" alt="">` : initials(name);
  }
  const face = (id, name) => `<span class="cl-dot t${tone(id)}">${inner(id, name)}</span>`;

  // строки в профиле
  function block() {
    if (!active()) return "";
    subscribe();
    const has = !!photos[Cloud.S.user.uid];
    return `<button type="button" class="pf-row" data-av="pick">${face(Cloud.S.user.uid, Cloud.S.member.name)}<span class="pf-label">${tx("row")}</span><span class="pf-value">${tx("add")}</span></button>
      ${has ? `<button type="button" class="pf-row" data-av="del"><span class="pf-label">${tx("del")}</span></button>` : ""}`;
  }

  // обрезаем по центру до квадрата 160×160
  function shrink(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const c = document.createElement("canvas"), side = Math.min(img.width, img.height);
        c.width = c.height = 160;
        c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 160, 160);
        URL.revokeObjectURL(url);
        res(c.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("image")); };
      img.src = url;
    });
  }
  function pick() {
    const input = document.createElement("input");
    input.type = "file"; input.accept = "image/*";
    input.onchange = async () => {
      if (!input.files || !input.files[0]) return;
      try { await col().doc(Cloud.S.user.uid).set({ data: await shrink(input.files[0]) }); }
      catch (e) { console.warn(e); toast(tx("fail")); }
    };
    input.click();
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest && e.target.closest("[data-av]");
    if (!b) return;
    if (b.dataset.av === "pick") pick();
    else try { await col().doc(Cloud.S.user.uid).delete(); } catch (err) { console.warn(err); toast(tx("fail")); }
  });

  return { inner, face, block };
})();
