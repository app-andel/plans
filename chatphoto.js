/* =========================================================================
   chatphoto.js — фото в чатах отделов и обсуждений мероприятий.
   Снимок уменьшается на телефоне и хранится прямо в сообщении (поле img),
   поэтому Firebase Storage и платный тариф не нужны.
   ========================================================================= */
const ChatPhoto = (function () {
  const MAX = 250000; // символов в базе; в firestore.rules предел чуть выше
  const L = {
    ru: { btn: "Отправить фото", title: "Отправить фото", photo: "Фото", caption: "Подпись (не обязательно)", send: "Отправить", bad: "Не удалось открыть фото", fail: "Не удалось отправить", save: "Сохранить на телефон" },
    ua: { btn: "Надіслати фото", title: "Надіслати фото", photo: "Фото", caption: "Підпис (не обовʼязково)", send: "Надіслати", bad: "Не вдалося відкрити фото", fail: "Не вдалося надіслати", save: "Зберегти на телефон" },
  };
  const tx = (k) => L[lang()][k];
  const ok = (src) => typeof src === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(src);
  let draft = null; // { img, post(text, img) }

  const button = (attrs) => `<button type="button" class="th-send th-meet" ${attrs} aria-label="${tx("btn")}" title="${tx("btn")}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4 4 3 3-2.5 4.5 4"/></svg></button>`;

  // содержимое пузыря: фото и подпись (стандартную подпись «📷 Фото» не повторяем)
  function html(m, textHtml) {
    if (!ok(m.img)) return textHtml;
    const plain = m.text === "📷 Фото";
    return `<img class="chat-photo" src="${m.img}" alt="${tx("photo")}">${plain ? "" : `<div>${textHtml}</div>`}`;
  }

  function shrink(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let side = Math.min(1280, Math.max(img.width, img.height)), quality = 0.8, out = "";
        for (let i = 0; i < 10 && (!out || out.length > MAX); i++) {
          const k = side / Math.max(img.width, img.height);
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
          const g = c.getContext("2d");
          g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
          g.drawImage(img, 0, 0, c.width, c.height);
          out = c.toDataURL("image/jpeg", quality);
          side *= 0.85; quality = Math.max(0.55, quality - 0.05);
        }
        out.length <= MAX ? res(out) : rej(new Error("big"));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("image")); };
      img.src = url;
    });
  }

  // вызывается прямо из нажатия: иначе телефон не откроет выбор файла
  function pick(post) {
    const input = document.createElement("input");
    input.type = "file"; input.accept = "image/*";
    input.onchange = async () => {
      if (!input.files[0]) return;
      try { draft = { img: await shrink(input.files[0]), post }; }
      catch (e) { console.warn(e); toast(tx("bad")); return; }
      openModal(`
        <h2 class="modal-title">${tx("title")}</h2>
        <div class="form-stack">
          <img class="chat-photo-full" src="${draft.img}" alt="">
          <input class="input" id="cp-caption" maxlength="1000" placeholder="${tx("caption")}">
          <button type="button" class="btn btn-primary btn-full" data-cp="send">${tx("send")}</button>
        </div>`);
    };
    input.click();
  }

  async function send(el) {
    const d = draft;
    if (!d) return;
    el.disabled = true;
    try {
      await d.post(document.getElementById("cp-caption").value.trim() || "📷 Фото", d.img);
      draft = null; closeModal();
    } catch (e) { console.warn(e); el.disabled = false; toast(tx("fail")); }
  }

  document.addEventListener("click", (e) => {
    if (!e.target.closest) return;
    const b = e.target.closest("[data-cp]");
    if (b) { send(b); return; }
    const img = e.target.closest("img.chat-photo");
    if (img) openModal(`<div class="form-stack"><img class="chat-photo-full" src="${img.src}" alt=""><a class="btn btn-ghost btn-full" href="${img.src}" download="photo.jpg">${tx("save")}</a></div>`);
  });
  // фото дорисовывается позже текста — держим чат у последнего сообщения
  document.addEventListener("load", (e) => {
    const img = e.target;
    if (!img.classList || !img.classList.contains("chat-photo")) return;
    const box = img.closest(".th-msgs");
    if (box && box.scrollHeight - box.scrollTop - box.clientHeight < img.clientHeight + 80) box.scrollTop = box.scrollHeight;
  }, true);

  return { button, html, pick };
})();
