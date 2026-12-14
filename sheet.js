/* =========================================================================
   sheet.js — связь с Google Таблицей и автоперевод БЕЗ облачных функций Firebase
   (работает на бесплатном тарифе Spark).

   Как это устроено: в Google Таблице живёт небольшой скрипт (папка google-sheet/Code.gs),
   опубликованный как «Веб-приложение». Его адрес вписан в firebase-config.js → sheetUrl.
   Приложение (у администратора) отправляет скрипту свой Firebase-токен; скрипт сам проверяет
   его через Firestore и работает, только если это администратор/пастор/пресвитер/основатель.
   Если sheetUrl пустой — таблица просто не подключена, всё остальное работает как раньше.
   ========================================================================= */
const Sheet = (function () {
  const url = () => (window.FIREBASE_CONFIG || {}).sheetUrl || "";
  const on = () => !!url();
  let queue = {}, revoked = {}, timer = null;

  async function call(action, payload) {
    const user = firebase.auth().currentUser;
    if (!on() || !user) throw new Error("no-sheet");
    const token = await user.getIdToken();
    // тело — обычный текст: так браузер не делает лишний предзапрос, который Google Apps Script не принимает
    const res = await fetch(url(), { method: "POST", body: JSON.stringify(Object.assign({ action, token }, payload || {})) });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || "sheet-error");
    return data;
  }

  const stamp = (v) => (v && typeof v.toDate === "function" ? v.toDate().toLocaleString("sv").slice(0, 16) : "");
  const toRow = (email, d) => [email, d.role || "", (d.departments || []).join(","), d.claimedUid ? "принят" : "ожидает", stamp(d.addedAt), stamp(d.claimedAt)];

  // Приложение → Таблица: вызывается при каждом изменении списка разрешённых email
  function mirror(changes) {
    if (!on()) return;
    changes.forEach((c) => {
      if (c.type === "removed") { revoked[c.doc.id] = true; delete queue[c.doc.id]; }
      else { queue[c.doc.id] = toRow(c.doc.id, c.doc.data()); delete revoked[c.doc.id]; }
    });
    clearTimeout(timer);
    timer = setTimeout(flush, 1500);
  }
  async function flush() {
    const rows = Object.values(queue), gone = Object.keys(revoked);
    if (!rows.length && !gone.length) return;
    queue = {}; revoked = {};
    try { await call("upsert", { rows, revoked: gone }); } catch (e) {
      console.warn("Таблица:", e);
      toast("Таблица: " + e.message); // на телефоне консоль не видно, поэтому показываем причину
    }
  }

  // Таблица → Приложение: добавляет email, которых ещё нет в списке приложения
  async function pull(cid) {
    const data = await call("list");
    const col = firebase.firestore().collection(`communities/${cid}/allowedEmails`);
    const have = new Set((await col.get()).docs.map((d) => d.id));
    const ROLES = ["member", "volunteer", "leader", "secretary", "pastor", "presbyter", "admin"];
    let added = 0, skipped = 0;
    for (const r of data.rows || []) {
      const email = String(r[0] || "").trim().toLowerCase();
      const role = String(r[1] || "member").trim().toLowerCase();
      const departments = String(r[2] || "").split(",").map((s) => s.trim()).filter(Boolean);
      const status = String(r[3] || "").trim().toLowerCase();
      if (!email || status === "отозван" || status === "принят" || have.has(email)) continue;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !ROLES.includes(role) || (role === "leader" ? departments.length !== 1 : departments.length)) { skipped++; continue; }
      try {
        await col.doc(email).set({
          role, departments, addedBy: firebase.auth().currentUser.uid, addedAt: firebase.firestore.FieldValue.serverTimestamp(),
          claimedUid: null, claimedAt: null, source: "sheet",
        });
        added++;
      } catch (e) { skipped++; console.warn(email, e); } // например, роль пастора/админа может выдать только основатель
    }
    return { added, skipped };
  }

  async function translate(text, to) {
    return (await call("translate", { text, to })).translated;
  }

  return { on, mirror, pull, translate, call };
})();
