/* =========================================================================
   eventplan.js — план для каждого события: раскрывается по нажатию на карточке
   (на главной и в календаре). Два вида: «общий план служения» (из Графика, имена
   подтягиваются сами) или свой план текстом. У повторяющегося события план на
   каждую дату свой. Облако: communities/{cid}/eventPlans/{событие_дата}.
   ========================================================================= */
const EventPlan = (function () {
  const L = {
    ru: { plan: "План", add: "＋ Добавить план", edit: "✏️ Изменить план", kind: "Какой план", service: "Общий план служения (имена из графиков)", own: "Свой план",
      text: "Пункты — по одному в строке", hint: "Строка с # — название части. Кто ведёт — после тире, комментарий — после «|»: Проповедь — Иван | Тема: вера", ph: "# Первая часть\nПриветствие — Иван\nПесня",
      prev: "Взять прошлый план этого события", saved: "Сохранённые планы (по названию и дате)", pick: "— выбрать план —", sureFill: "Заменить текст выбранным планом?", base: "Заполнить из общего плана", save: "Сохранить", del: "Удалить план", sure: "Удалить план?", need: "Напишите хотя бы один пункт",
      saved: "Сохранено", fail: "Не сохранилось. Проверьте права и интернет.",
      pencil: "✏️ Редактировать", done: "✓ Готово", drag: "Нажмите на пункт, чтобы изменить. Долгое нажатие — перетащить.", title: "Название пункта", who: "Кто проводит", note: "Комментарий", item: "＋ Пункт", delItem: "Удалить пункт", whole: "⚙️ Вид плана и весь текст",
      firstPart: "Первая часть", img: "🖼 Поделиться картинкой", byGraph: "📋 План по графику", byGraphHint: "Имена подставятся сами и обновляются вместе с графиком.", ownNew: "✏️ Свой план", savedHead: "Взять сохранённый план", addPart: "＋ Часть", editPart: "✏️ Часть", partTitle: "Название части (например, Первая часть 10:00)", noTitle: "без названия", up: "↑ Часть выше", delPart: "Удалить часть", sureDel: "Удалить часть вместе с пунктами?" },
    ua: { plan: "План", add: "＋ Додати план", edit: "✏️ Змінити план", kind: "Який план", service: "Загальний план служіння (імена з графіків)", own: "Свій план",
      text: "Пункти — по одному в рядку", hint: "Рядок із # — назва частини. Хто веде — після тире, коментар — після «|»: Проповідь — Іван | Тема: віра", ph: "# Перша частина\nПривітання — Іван\nПісня",
      prev: "Взяти минулий план цієї події", saved: "Збережені плани (за назвою та датою)", pick: "— обрати план —", sureFill: "Замінити текст обраним планом?", base: "Заповнити із загального плану", save: "Зберегти", del: "Видалити план", sure: "Видалити план?", need: "Напишіть хоча б один пункт",
      saved: "Збережено", fail: "Не збереглося. Перевірте права та інтернет.",
      pencil: "✏️ Редагувати", done: "✓ Готово", drag: "Натисніть на пункт, щоб змінити. Довге натискання — перетягнути.", title: "Назва пункту", who: "Хто проводить", note: "Коментар", item: "＋ Пункт", delItem: "Видалити пункт", whole: "⚙️ Вид плану та весь текст",
      firstPart: "Перша частина", img: "🖼 Поділитися картинкою", byGraph: "📋 План за графіком", byGraphHint: "Імена підставляться самі й оновлюються разом із графіком.", ownNew: "✏️ Свій план", savedHead: "Взяти збережений план", addPart: "＋ Частина", editPart: "✏️ Частина", partTitle: "Назва частини (наприклад, Перша частина 10:00)", noTitle: "без назви", up: "↑ Частину вище", delPart: "Видалити частину", sureDel: "Видалити частину разом з пунктами?" },
  };
  const tx = (k) => L[lang()][k];
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  const clean = (v) => String(v == null ? "" : v).replace(/[<>]/g, "").trim().slice(0, 6000);
  const LEADERS = ["leader", "secretary", "admin", "owner", "pastor", "presbyter"];

  let cloud = {}, unsub = null, current = null;
  const opened = new Set(), editing = new Set(), targets = {};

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
      if (window.PlanDrag && window.PlanDrag.active()) return;
      render();
    }, (e) => console.warn("eventPlans", e));
  }
  function clear() { if (unsub) { unsub(); unsub = null; } cloud = {}; opened.clear(); }

  // кто может менять: редакторы графика и администраторы; руководитель — план мероприятия своего отдела
  function canEdit(x) {
    if (cloudOn() && !Cloud.S.member) return false;
    if (typeof Duty !== "undefined" && Duty.canEditPlan()) return true;
    return !!x.dept && Dept.canManage(x.dept, "plans");
  }

  // событие или карточка → ключ плана
  function target(o) {
    const id = String(o.id).replace(/\//g, "_");
    const date = /^\d{4}-\d{2}-\d{2}$/.test(o.date || "") ? o.date : "0000-00-00";
    const x = { key: id + "_" + date, eventId: id, date, title: o.title || "", visibility: o.visibility === "team" ? "members" : o.visibility || "public", dept: o.dept || "" };
    targets[x.key] = x;
    return x;
  }
  const fromEvent = (e, date) => target({ id: e.id, date: date || Repeat.current(e, new Date()), title: loc(e, "title"), visibility: e.visibility, dept: e.deptEvent ? e.department : "" });

  const has = (x) => !!plans()[x.key];

  function parse(text) {
    const parts = [];
    String(text || "").split("\n").map((s) => s.trim()).filter(Boolean).forEach((line) => {
      if (line[0] === "#") parts.push({ title: line.replace(/^#+\s*/, ""), items: [] });
      else {
        if (!parts.length) parts.push({ title: "", items: [] });
        parts[parts.length - 1].items.push(line);
      }
    });
    return parts;
  }
  const serialize = (parts) => parts.map((p) => (p.title ? ["# " + p.title] : []).concat(p.items).join("\n")).join("\n\n").trim();
  const split = (line) => {
    const c = String(line).split(/\s+\|\s*/), m = c[0].split(/\s+[—–-]\s+/);
    return { title: m[0], who: m.slice(1).join(" — "), note: c.slice(1).join(" | ") };
  };

  function textHtml(x, text, edit) {
    const attr = `data-key="${esc(x.key)}"`;
    return parse(text).map((p, pi) => `<div class="pl-part" data-part="${pi}">${edit
      ? `<div class="pl-part-head"><h3 class="pl-part-title">${p.title ? esc(p.title) : `<i>${tx("noTitle")}</i>`}</h3><button type="button" class="btn btn-ghost btn-sm" data-ep="part" ${attr} data-at="${pi}">${tx("editPart")}</button></div>`
      : p.title ? `<h3 class="pl-part-title">${esc(p.title)}</h3>` : ""}
      ${p.items.map((line, i) => {
        const m = split(line);
        const tap = edit ? ` pl-drag" role="button" data-drag="${pi}:${i}" data-ep="item" ${attr} data-at="${pi}:${i}` : "";
        return `<div class="pl-item${tap}"><span class="pl-title">${i + 1}. ${esc(m.title)}</span>${m.note ? `<span class="pl-text">${esc(m.note)}</span>` : ""}${m.who ? `<span class="pl-person">${esc(m.who)}</span>` : ""}</div>`;
      }).join("")}
      ${edit ? `<div class="pl-add row-buttons"><button type="button" class="btn btn-ghost btn-sm" data-ep="item" ${attr} data-at="${pi}:">${tx("item")}</button></div>` : ""}</div>`).join("");
  }

  // кнопка «План» и раскрывающийся блок внутри карточки
  function block(x) {
    return planBlock(x) + (typeof EventChat !== "undefined" ? EventChat.button(x) : "");
  }
  function planBlock(x) {
    const p = plans()[x.key], ed = canEdit(x), attr = `data-key="${esc(x.key)}"`;
    if (!p) return ed ? `<button type="button" class="ep-toggle ep-add" data-ep="edit" ${attr}><span class="ep-label">${tx("add")}</span></button>` : "";
    const open = opened.has(x.key);
    const whole = `<button type="button" class="btn btn-ghost btn-sm" data-ep="edit" ${attr}>${tx("whole")}</button>`;
    let body = "";
    if (p.kind === "service") {
      if (typeof Plan !== "undefined") {
        body = Plan.dayView(x.date, x.key);
        if (ed && (Plan.editing(x.key) || !Plan.canEdit())) body += whole;
      }
    } else {
      const edit = ed && editing.has(x.key);
      body = `${edit ? `<p class="hint-text tip">${tx("drag")}</p>` : ""}
        <div ${edit ? `data-sortable="own" ${attr}` : ""}>${textHtml(x, p.text, edit)}</div>
        ${edit ? `<div class="row-buttons"><button type="button" class="btn btn-ghost btn-sm" data-ep="part" ${attr} data-at="new">${tx("addPart")}</button></div>` : ""}
        ${edit ? whole : ""}
        ${ed ? `<button type="button" class="btn ${edit ? "btn-primary" : "btn-ghost"} btn-full pl-pencil" data-ep="mode" ${attr}>${tx(edit ? "done" : "pencil")}</button>` : ""}`;
    }
    const shareBtn = !(p.kind === "service" ? ed && typeof Plan !== "undefined" && Plan.editing(x.key) : ed && editing.has(x.key))
      ? `<div class="row-buttons ep-share"><button type="button" class="btn btn-ghost btn-sm" data-ep="share" ${attr}>${tx("img")}</button></div>` : "";
    body += shareBtn;
    const chevron = `<svg class="ep-arrow" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    return `
      <button type="button" class="ep-toggle" data-ep="toggle" ${attr} aria-expanded="${open}"><span class="ep-label">${tx("plan")}</span>${chevron}</button>
      <div class="ep-body${open ? " is-open" : ""}"><div class="ep-sheet"><div class="ep-inner">${body}</div></div></div>`;
  }

  function itemEditor(x, at) {
    const p = plans()[x.key];
    if (!p || !canEdit(x)) return;
    current = x;
    const [pi, i] = at.split(":");
    const m = split(i === "" ? "" : (parse(p.text)[pi] || { items: [] }).items[i] || "");
    openModal(`
      <h2 class="modal-title">${esc(m.title || tx("item"))}</h2>
      <div class="form-stack">
        <label>${tx("title")}<input class="input" id="ep-ititle" maxlength="200" value="${esc(m.title)}"></label>
        <label>${tx("who")}<textarea class="input" id="ep-iwho" rows="3" maxlength="500">${esc(m.who)}</textarea></label>
        ${namePicker("ep-iwho")}
        <label>${tx("note")}<textarea class="input" id="ep-inote" rows="3" maxlength="500">${esc(m.note)}</textarea></label>
        <button class="btn btn-primary btn-full" data-ep="item-save" data-key="${esc(x.key)}" data-at="${esc(at)}">${tx("save")}</button>
        ${i === "" ? "" : `<button class="btn btn-ghost btn-full" data-ep="item-del" data-key="${esc(x.key)}" data-at="${esc(at)}">${tx("delItem")}</button>`}
      </div>`);
  }

  // название части: новая (at = "new") или существующая
  function partEditor(x, at) {
    const p = plans()[x.key];
    if (!p || !canEdit(x)) return;
    current = x;
    const parts = parse(p.text), isNew = at === "new", part = isNew ? { title: "" } : parts[at];
    if (!part) return;
    openModal(`
      <h2 class="modal-title">${esc(part.title || tx("addPart"))}</h2>
      <div class="form-stack">
        <label>${tx("partTitle")}<input class="input" id="ep-ptitle" maxlength="80" value="${esc(part.title)}"></label>
        <button class="btn btn-primary btn-full" data-ep="part-save" data-key="${esc(x.key)}" data-at="${esc(at)}">${tx("save")}</button>
        ${!isNew && Number(at) > 0 ? `<button class="btn btn-ghost btn-full" data-ep="part-up" data-key="${esc(x.key)}" data-at="${esc(at)}">${tx("up")}</button>` : ""}
        ${isNew ? "" : `<button class="btn btn-ghost btn-full" data-ep="part-del" data-key="${esc(x.key)}" data-at="${esc(at)}">${tx("delPart")}</button>`}
      </div>`);
  }

  // изменить пункты своего плана и сохранить
  function change(x, fn) {
    const p = plans()[x.key];
    if (!p || !canEdit(x)) return;
    const parts = parse(p.text);
    fn(parts);
    const text = clean(serialize(parts));
    if (!text) { toast(tx("need")); return; }
    store(x, Object.assign({}, p, { text, updated: Date.now() }));
  }

  // чтобы нажатие по всей карточке тоже раскрывало план
  const tapAttrs = (x) => (has(x) ? `data-ep="toggle" data-key="${esc(x.key)}"` : "");

  const previous = (x) => Object.values(plans())
    .filter((p) => p.eventId === x.eventId && p.kind === "own" && p.date !== x.date)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];

  // все уже созданные свои планы: группы по названию, внутри — по дате (новые сверху)
  function savedOptions(x) {
    const list = Object.values(plans()).filter((p) => p.kind === "own" && p.text && p.eventId && !(p.eventId === x.eventId && p.date === x.date))
      .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 80);
    if (!list.length) return "";
    const groups = {};
    list.forEach((p) => { const t = p.title || p.eventId; (groups[t] = groups[t] || []).push(p); });
    return Object.keys(groups).sort((a, b) => a.localeCompare(b)).map((t) => `<optgroup label="${esc(t)}">${groups[t].map((p) =>
      `<option value="${esc(p.eventId + "_" + p.date)}">${esc(t)} · ${p.date && p.date !== "0000-00-00" ? esc(formatDateHuman(p.date)) : "—"}</option>`).join("")}</optgroup>`).join("");
  }

  // создать план и сразу включить правку; first — открыть окно первого пункта
  function create(x, kind, text, first) {
    const doc = { kind, text, title: x.title, eventId: x.eventId, date: x.date, visibility: x.visibility, dept: x.dept, updated: Date.now() };
    store(x, doc).then((ok) => {
      if (!ok || kind !== "own") return;
      editing.add(x.key); render();
      if (first) setTimeout(() => itemEditor(x, "0:"), 80);
    });
  }

  // «Додати план»: сначала выбор — общий, свой с нуля или один из сохранённых
  function chooser(x) {
    current = x;
    const attr = `data-key="${esc(x.key)}"`;
    const saved = Object.values(plans()).filter((p) => p.kind === "own" && p.text && p.eventId && !(p.eventId === x.eventId && p.date === x.date))
      .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 30);
    const dated = x.date !== "0000-00-00";
    // в субботу главный выбор — план по графику, в другие дни — свой
    const saturday = dated && new Date(x.date + "T12:00:00").getDay() === 6;
    const btn = (action, label, main) => `<button type="button" class="btn ${main ? "btn-primary" : "btn-ghost"} btn-full" data-ep="${action}" ${attr}>${label}</button>`;
    const service = dated ? btn("new-service", tx("byGraph"), saturday) : "";
    const own = btn("new-own", tx("ownNew"), !saturday);
    openModal(`
      <h2 class="modal-title">${esc(x.title)}</h2>
      <p class="modal-sub">${dated ? esc(formatDateHuman(x.date)) : ""}</p>
      <div class="form-stack">
        ${saturday ? service + `<p class="hint-text">${tx("byGraphHint")}</p>` + own : own + service}
        ${saved.length ? `<details><summary>${tx("savedHead")}</summary><div class="form-stack">${saved.map((p) =>
          `<button type="button" class="btn btn-ghost btn-full" data-ep="new-saved" ${attr} data-src="${esc(p.eventId + "_" + p.date)}">${esc(p.title || p.eventId)} · ${p.date && p.date !== "0000-00-00" ? esc(formatDateHuman(p.date)) : "—"}</button>`).join("")}</div></details>` : ""}
      </div>`);
  }

  function editor(x) {
    if (!canEdit(x)) return;
    if (!plans()[x.key]) { chooser(x); return; }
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
          ${savedOptions(x) ? `<label>${tx("saved")}<select class="input" id="ep-saved"><option value="">${tx("pick")}</option>${savedOptions(x)}</select></label>` : ""}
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
        if (val) cloud[x.key] = val; else delete cloud[x.key];
        if (val) await ref.set(val); else await ref.delete();
      } else {
        if (val) plans()[x.key] = val; else delete plans()[x.key];
        Data.save();
      }
      if (val) opened.add(x.key); else opened.delete(x.key);
      closeModal(); toast(tx("saved")); render();
      return true;
    } catch (e) { console.warn(e); toast(tx("fail")); return false; }
  }

  document.addEventListener("change", (ev) => {
    if (ev.target.id === "ep-saved") {
      const p = Object.values(plans()).find((q) => q.eventId + "_" + q.date === ev.target.value), ta = document.getElementById("ep-text");
      if (p && ta && (!ta.value.trim() || window.confirm(tx("sureFill")))) ta.value = p.text || "";
      ev.target.value = "";
      return;
    }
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
      const nowOpen = body.classList.toggle("is-open");
      if (nowOpen) opened.add(x.key); else opened.delete(x.key);
      const b = wrap.querySelector('button[data-ep="toggle"]');
      if (b) b.setAttribute("aria-expanded", String(nowOpen));
    }
    else if (action === "edit") editor(x);
    else if (action === "share") {
      const p = plans()[x.key];
      if (!p || typeof Plan === "undefined") return;
      const sub = x.date !== "0000-00-00" ? formatDateHuman(x.date) : "";
      const m = p.kind === "service" ? Plan.model(x.date)
        : { name: x.title, sub, parts: parse(p.text).map((pt) => ({ title: pt.title, items: pt.items.map((line) => { const s = split(line); return { title: s.title, note: s.note, people: s.who ? [s.who] : [] }; }) })) };
      Plan.share(m, `plan-${x.date}.png`);
    }
    else if (action === "new-service") create(x, "service", "", false);
    else if (action === "new-own") create(x, "own", "# " + tx("firstPart"), true);
    else if (action === "new-saved") {
      const p = Object.values(plans()).find((q) => q.eventId + "_" + q.date === el.dataset.src);
      if (p) create(x, "own", p.text, false);
    }
    else if (action === "mode") { if (editing.has(x.key)) editing.delete(x.key); else editing.add(x.key); render(); }
    else if (action === "item") itemEditor(x, el.dataset.at);
    else if (action === "part") partEditor(x, el.dataset.at);
    else if (action === "part-save") {
      const title = clean(document.getElementById("ep-ptitle").value).replace(/\s*\n\s*/g, " ").replace(/^#+\s*/, "");
      if (!title) { toast(tx("need")); return; }
      const at = el.dataset.at;
      change(x, (parts) => { if (at === "new") parts.push({ title, items: [] }); else parts[at].title = title; });
    }
    else if (action === "part-up") { const i = Number(el.dataset.at); change(x, (parts) => { if (i > 0) parts.splice(i - 1, 0, parts.splice(i, 1)[0]); }); }
    else if (action === "part-del") { if (window.confirm(tx("sureDel"))) change(x, (parts) => parts.splice(Number(el.dataset.at), 1)); }
    else if (action === "item-save") {
      const one = (id) => clean(document.getElementById(id).value).replace(/\s*\n\s*/g, ", ").replace(/\s*\|\s*/g, " ");
      const title = one("ep-ititle").replace(/^#+\s*/, ""), who = one("ep-iwho"), note = one("ep-inote");
      if (!title) { toast(tx("need")); return; }
      const [pi, i] = el.dataset.at.split(":");
      change(x, (parts) => { const line = title + (who ? " — " + who : "") + (note ? " | " + note : ""); if (i === "") parts[pi].items.push(line); else parts[pi].items[i] = line; });
    }
    else if (action === "item-del") {
      const [pi, i] = el.dataset.at.split(":");
      if (window.confirm(tx("delItem") + "?")) change(x, (parts) => parts[pi].items.splice(i, 1));
    }
    else if (action === "prev") { const p = previous(x); if (p) document.getElementById("ep-text").value = p.text || ""; }
    else if (action === "base") document.getElementById("ep-text").value = Plan.draft(x.date);
    else if (action === "del") { if (window.confirm(tx("sure"))) store(x, null); }
    else if (action === "save") {
      const kind = document.getElementById("ep-kind").value === "service" ? "service" : "own";
      const text = kind === "own" ? clean(document.getElementById("ep-text").value) : "";
      const fresh = kind === "own" && !text && !plans()[x.key];
      if (kind === "own" && !text && !fresh) { toast(tx("need")); return; }
      const doc = { kind, text: fresh ? "# " + tx("firstPart") : text, title: x.title, eventId: x.eventId, date: x.date, visibility: x.visibility, dept: x.dept, updated: Date.now() };
      store(x, doc).then((ok) => {
        // новый пустой план: сразу включаем правку и открываем окно первого пункта
        if (ok && fresh) { editing.add(x.key); render(); setTimeout(() => itemEditor(x, "0:"), 80); }
      });
    }
  });

  document.addEventListener("plansort", (ev) => {
    const box = ev.target, x = targets[box.dataset.key];
    if (box.dataset.sortable !== "own" || !x) return;
    change(x, (parts) => {
      const lines = parts.map((p) => p.items.slice());
      ev.detail.forEach((o) => { parts[o.part].items = o.ids.map((id) => { const [pi, i] = id.split(":"); return lines[pi][i]; }); });
    });
  });

  return { watch, clear, target, fromEvent, block, has, tapAttrs };
})();
