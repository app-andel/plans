/* =========================================================================
   eventplan.js — план для каждого события: раскрывается по нажатию на карточке
   (на главной и в календаре). Два вида: «общий план служения» (из Графика, имена
   подтягиваются сами) или свой план текстом. У повторяющегося события план на
   каждую дату свой. Облако: communities/{cid}/eventPlans/{событие_дата}.
   ========================================================================= */
const EventPlan = (function () {
  const L = {
    ru: { plan: "План", add: "＋ Добавить план", edit: "✏️ Изменить план", kind: "Какой план", service: "Общий план служения (имена из графиков)", own: "Свой план",
      text: "Пункты — по одному в строке", hint: "Строка с # — название части. Кто ведёт — после тире: Проповедь — Иван", ph: "# Первая часть\nПриветствие — Иван\nПесня",
      prev: "Взять прошлый план этого события", base: "Заполнить из общего плана", save: "Сохранить", del: "Удалить план", sure: "Удалить план?", need: "Напишите хотя бы один пункт",
      saved: "Сохранено", fail: "Не сохранилось. Проверьте права и интернет." },
    ua: { plan: "План", add: "＋ Додати план", edit: "✏️ Змінити план", kind: "Який план", service: "Загальний план служіння (імена з графіків)", own: "Свій план",
      text: "Пункти — по одному в рядку", hint: "Рядок із # — назва частини. Хто веде — після тире: Проповідь — Іван", ph: "# Перша частина\nПривітання — Іван\nПісня",
      prev: "Взяти минулий план цієї події", base: "Заповнити із загального плану", save: "Зберегти", del: "Видалити план", sure: "Видалити план?", need: "Напишіть хоча б один пункт",
      saved: "Збережено", fail: "Не збереглося. Перевірте права та інтернет." },
  };
  const tx = (k) => L[lang()][k];
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  const clean = (v) => String(v == null ? "" : v).replace(/[<>]/g, "").trim().slice(0, 6000);
  const LEADERS = ["leader", "secretary", "admin", "owner", "pastor", "presbyter"];

  let cloud = {}, unsub = null, current = null;
  const opened = new Set(), targets = {};

  const col = () => firebase.firestore().collection(`communities/${Cloud.S.community.id}/eventPlans`);
  const plans = () => { if (cloudOn()) return cloud; const d = Data.get(); d.eventPlans = d.eventPlans || {}; return d.eventPlans; };

  function watch(cid, role) {
    if (unsub) { unsub(); unsub = null; }
    cloud = {};
    if (!role) return;
    const base = firebase.firestore().collection(`communities/${cid}/eventPlans`);
    // планы «для руководителей» сервер отдаёт только руководителям и выше
    const q = LEADERS.includes(role) ? base : base.where("visibility", "in", ["public", "members"]);
    unsub = q.onSnapshot((s) => {
      cloud = {};
      s.docs.forEach((d) => { cloud[d.id] = d.data(); });
      const a = document.activeElement;
      if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) return;
      render();
    }, (e) => console.warn("eventPlans", e));
  }
  function clear() { if (unsub) { unsub(); unsub = null; } cloud = {}; opened.clear(); }

  // кто может менять: редакторы графика и администраторы; руководитель — план мероприятия своего отдела
  function canEdit(x) {
    if (cloudOn() && !Cloud.S.member) return false;
    if (typeof Duty !== "undefined" && Duty.canEdit()) return true;
    const u = currentUser();
    return !!x.dept && u.role === "leader" && (u.departments || []).includes(x.dept);
  }

  // событие или карточка → ключ плана
  function target(o) {
    const id = String(o.id).replace(/\//g, "_");
    const date = /^\d{4}-\d{2}-\d{2}$/.test(o.date || "") ? o.date : "0000-00-00";
    const x = { key: id + "_" + date, eventId: id, date, title: o.title || "", visibility: o.visibility || "public", dept: o.dept || "" };
    targets[x.key] = x;
    return x;
  }
  const fromEvent = (e, date) => target({ id: e.id, date: date || Repeat.current(e, new Date()), title: loc(e, "title"), visibility: e.visibility, dept: e.deptEvent ? e.department : "" });

  const has = (x) => !!plans()[x.key];

  function textHtml(text) {
    const parts = [];
    String(text || "").split("\n").map((s) => s.trim()).filter(Boolean).forEach((line) => {
      if (line[0] === "#") parts.push({ title: line.replace(/^#+\s*/, ""), items: [] });
      else {
        if (!parts.length) parts.push({ title: "", items: [] });
        parts[parts.length - 1].items.push(line);
      }
    });
    return parts.map((p) => `<div class="pl-part">${p.title ? `<h3 class="pl-part-title">${esc(p.title)}</h3>` : ""}
      ${p.items.map((line, i) => {
        const m = line.split(/\s+[—–-]\s+/);
        return `<div class="pl-item"><span class="pl-title">${i + 1}. ${esc(m[0])}</span>${m.length > 1 ? `<span class="pl-person">${esc(m.slice(1).join(" — "))}</span>` : ""}</div>`;
      }).join("")}</div>`).join("");
  }

  // кнопка «План» и раскрывающийся блок внутри карточки
  function block(x) {
    const p = plans()[x.key], ed = canEdit(x), attr = `data-key="${esc(x.key)}"`;
    if (!p) return ed ? `<button type="button" class="ep-toggle" data-ep="edit" ${attr}>${tx("add")}</button>` : "";
    const open = opened.has(x.key);
    const body = p.kind === "service" ? (typeof Plan !== "undefined" ? Plan.dayView(x.date) : "") : textHtml(p.text);
    return `
      <button type="button" class="ep-toggle" data-ep="toggle" ${attr} aria-expanded="${open}">📋 ${tx("plan")} <span class="ep-arrow">▾</span></button>
      <div class="ep-body"${open ? "" : " hidden"}>${body}
        ${ed ? `<button type="button" class="btn btn-ghost btn-sm" data-ep="edit" ${attr}>${tx("edit")}</button>` : ""}
      </div>`;
  }
  // чтобы нажатие по всей карточке тоже раскрывало план
  const tapAttrs = (x) => (has(x) ? `data-ep="toggle" data-key="${esc(x.key)}"` : "");

  const previous = (x) => Object.values(plans())
    .filter((p) => p.eventId === x.eventId && p.kind === "own" && p.date !== x.date)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];

  function editor(x) {
    if (!canEdit(x)) return;
    current = x;
    const p = plans()[x.key];
    const saturday = x.date !== "0000-00-00" && new Date(x.date + "T12:00:00").getDay() === 6;
    const kind = p ? p.kind : saturday ? "service" : "own";
    openModal(`
      <h2 class="modal-title">${esc(x.title)}</h2>
      <p class="modal-sub">${x.date !== "0000-00-00" ? esc(formatDateHuman(x.date)) : ""}</p>
      <div class="form-stack">
        <label>${tx("kind")}<select class="input" id="ep-kind">
          ${x.date !== "0000-00-00" ? `<option value="service"${kind === "service" ? " selected" : ""}>${tx("service")}</option>` : ""}
          <option value="own"${kind === "own" ? " selected" : ""}>${tx("own")}</option></select></label>
        <div class="form-stack" id="ep-own"${kind === "own" ? "" : " hidden"}>
          ${previous(x) ? `<button type="button" class="btn btn-ghost btn-sm" data-ep="prev">${tx("prev")}</button>` : ""}
          <button type="button" class="btn btn-ghost btn-sm" data-ep="base">${tx("base")}</button>
          <label>${tx("text")}<textarea class="input" id="ep-text" rows="10" maxlength="6000" placeholder="${esc(tx("ph"))}">${esc(p ? p.text || "" : "")}</textarea></label>
          <p class="hint-text">${tx("hint")}</p>
        </div>
        <button class="btn btn-primary btn-full" data-ep="save">${tx("save")}</button>
        ${p ? `<button class="btn btn-ghost btn-full" data-ep="del">${tx("del")}</button>` : ""}
      </div>`);
  }

  async function store(x, val) {
    try {
      if (cloudOn()) {
        const ref = col().doc(x.key);
        if (val) await ref.set(val); else await ref.delete();
      } else {
        if (val) plans()[x.key] = val; else delete plans()[x.key];
        Data.save();
      }
      if (val) opened.add(x.key); else opened.delete(x.key);
      closeModal(); toast(tx("saved")); render();
    } catch (e) { console.warn(e); toast(tx("fail")); }
  }

  document.addEventListener("change", (ev) => {
    if (ev.target.id !== "ep-kind") return;
    document.getElementById("ep-own").hidden = ev.target.value !== "own";
  });

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-ep]");
    if (!el) return;
    const action = el.dataset.ep, x = targets[el.dataset.key] || current;
    if (!x) return;
    if (action === "toggle") {
      // при нажатии по самой карточке не мешаем ссылкам, кнопкам и тексту плана
      if (el.tagName !== "BUTTON" && ev.target.closest("a, button, summary, .ep-body")) return;
      const wrap = el.closest("[data-ep-wrap]"), body = wrap && wrap.querySelector(".ep-body");
      if (!body) return;
      body.hidden = !body.hidden;
      if (body.hidden) opened.delete(x.key); else opened.add(x.key);
      const b = wrap.querySelector('button[data-ep="toggle"]');
      if (b) b.setAttribute("aria-expanded", String(!body.hidden));
    }
    else if (action === "edit") editor(x);
    else if (action === "prev") { const p = previous(x); if (p) document.getElementById("ep-text").value = p.text || ""; }
    else if (action === "base") document.getElementById("ep-text").value = Plan.draft(x.date);
    else if (action === "del") { if (window.confirm(tx("sure"))) store(x, null); }
    else if (action === "save") {
      const kind = document.getElementById("ep-kind").value === "service" ? "service" : "own";
      const text = kind === "own" ? clean(document.getElementById("ep-text").value) : "";
      if (kind === "own" && !text) { toast(tx("need")); return; }
      store(x, { kind, text, eventId: x.eventId, date: x.date, visibility: x.visibility, dept: x.dept, updated: Date.now() });
    }
  });

  return { watch, clear, target, fromEvent, block, has, tapAttrs };
})();
