/* =========================================================================
   gdrive.js — загрузка файла из приложения на Google Диск общины.
   Файл уходит в скрипт (drive-script.gs), опубликованный из аккаунта церкви;
   скрипт проверяет роль человека и кладёт файл на этот один Диск.
   Нужен driveScriptUrl в firebase-config.js (см. SETUP.md). Пусто — кнопка скрыта.
   ========================================================================= */
const Drive = (function () {
  const MAX = 20 * 1024 * 1024;
  const L = {
    ru: { pick: "Файл с телефона (до 20 МБ)", upload: "Загрузить на Диск церкви", hint: "Открыть файл сможет любой, у кого есть ссылка.", choose: "Сначала выберите файл", big: "Файл больше 20 МБ", wait: "Загрузка… не закрывайте окно", done: "Файл загружен. Нажмите «Сохранить».", fail: "Не удалось загрузить" },
    ua: { pick: "Файл з телефона (до 20 МБ)", upload: "Завантажити на Диск церкви", hint: "Відкрити файл зможе кожен, хто має посилання.", choose: "Спочатку виберіть файл", big: "Файл більший за 20 МБ", wait: "Завантаження… не закривайте вікно", done: "Файл завантажено. Натисніть «Зберегти».", fail: "Не вдалося завантажити" },
  };
  const tx = (k) => L[lang()][k];
  const url = () => (window.FIREBASE_CONFIG || {}).driveScriptUrl || "";

  function block(deptId) {
    if (!url()) return "";
    return `
      <label>${tx("pick")}<input class="input" id="gd-file" type="file"></label>
      <button type="button" class="btn btn-ghost btn-full" data-gd="upload" data-dept="${escapeHtml(deptId)}">${tx("upload")}</button>
      <p class="hint-text">${tx("hint")}</p>`;
  }

  const base64 = (file) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] || "");
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });

  async function upload(file, dept) {
    const token = await firebase.auth().currentUser.getIdToken();
    // тело — обычный текст: так браузер не делает предзапрос, который Apps Script не принимает
    const res = await fetch(url(), { method: "POST", body: JSON.stringify({ token, dept, name: file.name, type: file.type, data: await base64(file) }) });
    const out = await res.json();
    if (!out.ok) throw new Error(out.error || "upload");
    return out.url;
  }

  document.addEventListener("click", async (ev) => {
    const btn = ev.target.closest && ev.target.closest('[data-gd="upload"]');
    if (!btn) return;
    const input = document.getElementById("gd-file");
    const file = input && input.files[0];
    if (!file) { toast(tx("choose")); return; }
    if (file.size > MAX) { toast(tx("big")); return; }
    btn.disabled = true;
    btn.textContent = tx("wait");
    try {
      const link = await upload(file, btn.dataset.dept);
      const field = document.getElementById("mt-link"), title = document.getElementById("mt-title");
      if (field && btn.isConnected) {
        field.value = link;
        if (title && !title.value.trim()) title.value = file.name.replace(/\.[^.]+$/, "").slice(0, 150);
        toast(tx("done"));
      }
    } catch (e) { console.warn(e); toast(tx("fail") + ": " + e.message); }
    btn.disabled = false;
    btn.textContent = tx("upload");
  });

  return { block };
})();
