/* =========================================================================
   plan.js — общий план служения (порядок богослужения): вкладка «План» в «Графике».
   Один шаблон (части и пункты) на всю общину. На каждую субботу план собирается сам:
   люди подтягиваются из графиков (субботняя школа и любые отделы), а то, чего в
   графиках нет, добавляется вручную. Облако: communities/{cid}/planMeta/template
   (шаблон) и planDays/{дата} (то, что вписано вручную). Смотрят все участники;
   меняют те же, кто меняет график субботней школы (проверяет firestore.rules).
   ========================================================================= */
const Plan = (function () {
  const L = {
    ru: { plan: "План", title: "План служения", copy: "Скопировать текст", copied: "План скопирован", tpl: "Шаблон", back: "‹ К плану", tplTitle: "Шаблон плана",
      tplHint: "Здесь собирается порядок служения. Каждому пункту можно привязать строку из графика — тогда имя подтянется само.",
      addPart: "＋ Часть", addItem: "＋ Пункт", reset: "Вернуть стандартный шаблон", sureReset: "Вернуть стандартный шаблон? Ваш шаблон будет заменён.", sureDel: "Удалить?",
      partTitle: "Название части (можно со временем)", itemTitle: "Название пункта", textLabel: "Подпись к тексту (например, Название или Объявления)", link: "Брать человека из графика",
      manual: "— вручную —", topicFrom: "Подтягивать название урока из графика", school: "Субботняя школа", save: "Сохранить", more: "Дополнительно люди (по одному в строке, «?» — пока не известно)",
      text: "Текст", from: "Подтягивается", empty: "пока никого", unknown: "?", fail: "Не сохранилось. Проверьте права и интернет.", today: "Сегодня",
      sat: "Суббота", hint: "Нажмите на пункт, чтобы дописать людей или текст. Имена из графиков подставляются сами.", name: "ПЛАН СЛУЖЕНИЯ" },
    ua: { plan: "План", title: "План служіння", copy: "Скопіювати текст", copied: "План скопійовано", tpl: "Шаблон", back: "‹ До плану", tplTitle: "Шаблон плану",
      tplHint: "Тут збирається порядок служіння. Кожному пункту можна привʼязати рядок із графіка — тоді імʼя підтягнеться саме.",
      addPart: "＋ Частина", addItem: "＋ Пункт", reset: "Повернути стандартний шаблон", sureReset: "Повернути стандартний шаблон? Ваш шаблон буде замінено.", sureDel: "Видалити?",
      partTitle: "Назва частини (можна з часом)", itemTitle: "Назва пункту", textLabel: "Підпис до тексту (наприклад, Назва або Оголошення)", link: "Брати людину з графіка",
      manual: "— вручну —", topicFrom: "Підтягувати назву уроку з графіка", school: "Суботня школа", save: "Зберегти", more: "Додатково люди (по одному в рядку, «?» — поки невідомо)",
      text: "Текст", from: "Підтягується", empty: "поки нікого", unknown: "?", fail: "Не збереглося. Перевірте права та інтернет.", today: "Сьогодні",
      sat: "Субота", hint: "Натисніть на пункт, щоб дописати людей або текст. Імена з графіків підставляються самі.", name: "ПЛАН СЛУЖІННЯ" },
  };
  const tx = (k) => L[lang()][k];
  const locale = () => (lang() === "ua" ? "uk-UA" : "ru-RU");

  /* ---------------- шаблон по умолчанию (по образцу плана общины) ---------------- */
  const uid = () => "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  function defaultTpl() {
    // id пунктов стандартного шаблона всегда одинаковые, иначе вписанное вручную не находило бы свой пункт
    let n = 0;
    const I = (title, extra) => Object.assign({ id: "d" + (++n), title }, extra || {});
    const L1 = { link: "duty:lead1" }, L2 = { link: "duty:lead2" }, BS = { link: "duty:intro" }, PR = { link: "duty:preacher" };
    return [
      { id: "dp1", title: "ПЕРША ЧАСТИНА (10:00)", items: [
        I("Привітання", L1), I("Заклик до тихої молитви", L1), I("Читання тексту Біблії", L1), I("Загальний спів (2 пісні)", L1), I("Молитва (стоячи)", L1),
        I("Вивчення Біблії", { link: "duty:intro", tl: "Назва", tf: "topic" }), I("Закінчення ВБ (11:15): висновок та молитва", BS),
        I("Служіння приношень"), I("Загальний спів", BS), I("Інформаційна частина", { tl: "Оголошення" }), I("Перерва (10 хв.)"),
      ] },
      { id: "dp2", title: "ДРУГА ЧАСТИНА (11:45)", items: [
        I("Заклик до тихої молитви", L2), I("Читання тексту Біблії", L2), I("Загальний спів", L2), I("Молитва (на колінах)", L2), I("Служіння приношень"),
        I("Дитяча історія"), I("Сцінка"), I("Пісня"), I("Молитва перед проповіддю", PR), I("Проповідь", { link: "duty:preacher", tl: "Назва" }), I("Молитва", PR),
        I("Загальний псалом (збір на церкву)", L2), I("Тиха молитва", L2), I("Читання тексту Біблії, слова благословіння", PR), I("Слова прощання", L2),
      ] },
    ];
  }

  const S = { date: null, tpl: false };
  let cloudTpl = null, cloudDays = {};

  /* ---------------- данные ---------------- */
  const clean = (v) => String(v == null ? "" : v).replace(/[<>"]/g, "").trim().slice(0, 300);
  const cleanLong = (v) => String(v == null ? "" : v).replace(/[<>"]/g, "").trim().slice(0, 3000);
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  const local = () => { const d = Data.get(); d.plan = d.plan || { days: {}, tpl: null }; return d.plan; };
  const tpl = () => { const t = cloudOn() ? cloudTpl : local().tpl; return Array.isArray(t) && t.length ? t : defaultTpl(); };
  const days = () => (cloudOn() ? cloudDays : local().days);
  const itemOf = (date, id) => ((((days()[date] || {}).items) || {})[id]) || {};
  const canEdit = () => typeof Duty !== "undefined" && Duty.canEdit();
  const visible = () => typeof Duty !== "undefined" && Duty.visible();
  const col = (name) => firebase.firestore().collection(`communities/${Cloud.S.community.id}/${name}`);

  function ping() {
    const a = document.activeElement;
    if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) return;
    render();
  }
  function watch(cid) {
    const warn = (e) => console.warn("План:", e);
    return [
      firebase.firestore().doc(`communities/${cid}/planMeta/template`).onSnapshot((s) => { cloudTpl = s.exists ? s.data().parts : null; ping(); }, warn),
      firebase.firestore().collection(`communities/${cid}/planDays`).onSnapshot((s) => {
        cloudDays = {}; s.docs.forEach((d) => { cloudDays[d.id] = d.data(); }); ping();
      }, warn),
    ];
  }
  function clear() { cloudTpl = null; cloudDays = {}; }

  function saveTpl(parts) {
    if (!canEdit()) return;
    if (cloudOn()) col("planMeta").doc("template").set({ parts, updated: Date.now() }).catch((e) => { console.warn(e); toast(tx("fail")); });
    else { local().tpl = parts; Data.save(); }
    render();
  }
  // val: { p: [имена], x: текст } или null (очистить)
  function saveItem(date, id, val) {
    if (!canEdit()) return;
    if (cloudOn()) {
      const data = { updated: Date.now(), items: { [id]: val || firebase.firestore.FieldValue.delete() } };
      col("planDays").doc(date).set(data, { merge: true }).catch((e) => { console.warn(e); toast(tx("fail")); });
    } else {
      const d = local().days[date] = local().days[date] || { items: {} };
      d.items = d.items || {};
      if (val) d.items[id] = val; else delete d.items[id];
      Data.save();
      render();
    }
  }

  /* ---------------- даты ---------------- */
  const pad = (n) => String(n).padStart(2, "0");
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toDate = (k) => new Date(k + "T12:00:00");
  const short = (k) => `${pad(toDate(k).getDate())}.${pad(toDate(k).getMonth() + 1)}.`;
  const fmt = (k, o) => toDate(k).toLocaleDateString(locale(), o || { day: "numeric", month: "long" });
  function cur() {
    if (!S.date) { const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7)); S.date = key(d); }
    return S.date;
  }

  /* ---------------- связь с графиками ---------------- */
  const parse = (link) => { const i = String(link || "").indexOf(":"); return i < 0 ? null : { src: link.slice(0, i), role: link.slice(i + 1) }; };
  function linkedPerson(link, date) {
    const l = parse(link);
    if (!l) return null;
    if (l.src === "duty") return typeof Duty !== "undefined" ? Duty.slotOf(date, l.role) : null;
    return typeof Roster !== "undefined" ? Roster.slotOf(l.src, date, l.role) : null;
  }
  function linkOptions() {
    const out = [{ v: "", l: tx("manual") }];
    if (typeof Duty !== "undefined") Duty.roleList().forEach((r) => out.push({ v: "duty:" + r.id, l: tx("school") + " · " + r.name }));
    if (typeof Roster !== "undefined") (Data.get().departments || []).filter((d) => d.id !== "homegroups").forEach((d) => {
      Roster.roleList(d.id).forEach((r) => out.push({ v: d.id + ":" + r.id, l: Roster.deptShort(d.id) + " · " + r.name }));
    });
    return out;
  }
  const linkLabel = (link) => { const o = linkOptions().find((x) => x.v === link); return o ? o.l : ""; };

  // что показывать в пункте на эту дату: люди (из графика + вручную) и текст
  function resolve(date, it) {
    const ov = itemOf(date, it.id), people = [];
    if (it.link) { const p = linkedPerson(it.link, date); people.push({ n: p ? p.n : "?", linked: true }); }
    (Array.isArray(ov.p) ? ov.p : []).forEach((n) => people.push({ n, linked: false }));
    const text = ov.x || (it.tf === "topic" && typeof Duty !== "undefined" ? Duty.topicOf(date) : "");
    return { people, text };
  }

  /* ---------------- отрисовка плана ---------------- */
  function itemRow(date, it, n) {
    const v = resolve(date, it), ed = canEdit();
    const inner = `<span class="pl-title">${n}. ${esc(it.title)}</span>
      ${v.people.map((p) => `<span class="pl-person${p.n === "?" ? " pl-q" : ""}">${esc(p.n)}</span>`).join("")}
      ${v.text ? `<span class="pl-text">${it.tl ? esc(it.tl) + ": " : ""}${esc(v.text).replace(/\n/g, "<br>")}</span>` : ""}`;
    return ed ? `<button class="pl-item" data-action="pl-item" data-date="${date}" data-id="${esc(it.id)}">${inner}</button>` : `<div class="pl-item">${inner}</div>`;
  }

  function planView() {
    const date = cur(), ed = canEdit();
    return `
      <div class="du-quarter card">
        <button data-action="pl-week" data-d="-1" aria-label="‹">‹</button>
        <b>${esc(fmt(date, { weekday: "long", day: "numeric", month: "long" }))}</b>
        <button data-action="pl-week" data-d="1" aria-label="›">›</button>
      </div>
      <div class="row-buttons">
        <button class="btn btn-ghost btn-sm" data-action="pl-copy">📋 ${tx("copy")}</button>
        ${ed ? `<button class="btn btn-ghost btn-sm" data-action="pl-tpl">⚙️ ${tx("tpl")}</button>` : ""}
      </div>
      ${ed ? `<p class="hint-text">${tx("hint")}</p>` : ""}
      ${tpl().map((part) => `<section class="card pl-part"><h3 class="pl-part-title">${esc(part.title)}</h3>
        ${(part.items || []).map((it, i) => itemRow(date, it, i + 1)).join("")}</section>`).join("")}`;
  }

  // общий план на дату — для карточки события
  function dayView(date) {
    return tpl().map((part) => `<div class="pl-part"><h3 class="pl-part-title">${esc(part.title)}</h3>
      ${(part.items || []).map((it, i) => itemRow(date, it, i + 1)).join("")}</div>`).join("");
  }
  // тот же план простым текстом — заготовка для своего плана
  function draft(date) {
    return tpl().map((part) => ["# " + part.title].concat((part.items || []).map((it) => {
      const names = resolve(date, it).people.map((p) => p.n).filter((n) => n !== "?").join(", ");
      return it.title + (names ? " — " + names : "");
    })).join("\n")).join("\n\n");
  }

  /* ---------------- шаблон ---------------- */
  function tplView() {
    const parts = tpl();
    const btn = (a, attrs, label, cls) => `<button class="${cls || "pl-mini"}" data-action="${a}" ${attrs}>${label}</button>`;
    return `
      <button class="btn btn-ghost btn-sm" data-action="pl-tpl-off">${tx("back")}</button>
      <h2 class="section-title">${tx("tplTitle")}</h2>
      <p class="hint-text">${tx("tplHint")}</p>
      ${parts.map((part, pi) => `<section class="card pl-part">
        <div class="pl-part-head"><h3 class="pl-part-title">${esc(part.title)}</h3>
          <span class="pl-tools">${btn("pl-part-edit", `data-p="${pi}"`, "✏️")}${btn("pl-part-up", `data-p="${pi}"`, "↑")}${btn("pl-part-down", `data-p="${pi}"`, "↓")}${btn("pl-part-del", `data-p="${pi}"`, "🗑")}</span></div>
        ${(part.items || []).map((it, ii) => `<div class="pl-trow">
          <span class="pl-tname">${ii + 1}. ${esc(it.title)}${it.link ? `<small>🔗 ${esc(linkLabel(it.link))}</small>` : ""}</span>
          <span class="pl-tools">${btn("pl-item-edit", `data-p="${pi}" data-i="${ii}"`, "✏️")}${btn("pl-item-up", `data-p="${pi}" data-i="${ii}"`, "↑")}${btn("pl-item-down", `data-p="${pi}" data-i="${ii}"`, "↓")}${btn("pl-item-del", `data-p="${pi}" data-i="${ii}"`, "🗑")}</span></div>`).join("")}
        <button class="btn btn-ghost btn-sm" data-action="pl-item-add" data-p="${pi}">${tx("addItem")}</button>
      </section>`).join("")}
      <button class="btn btn-primary btn-full" data-action="pl-part-add">${tx("addPart")}</button>
      <button class="btn btn-ghost btn-sm" data-action="pl-reset">${tx("reset")}</button>`;
  }

  function page() {
    if (!visible()) return "";
    return S.tpl && canEdit() ? tplView() : planView();
  }

  /* ---------------- окна ---------------- */
  function itemModal(date, id) {
    const it = tpl().flatMap((p) => p.items || []).find((x) => x.id === id);
    if (!it || !canEdit()) return;
    const ov = itemOf(date, id), p = it.link ? linkedPerson(it.link, date) : null;
    openModal(`
      <h2 class="modal-title">${esc(it.title)}</h2>
      <p class="modal-sub">${esc(fmt(date, { weekday: "long", day: "numeric", month: "long" }))}</p>
      <div class="form-stack">
        ${it.link ? `<p class="hint-text">${tx("from")}: ${esc(linkLabel(it.link))} → <b>${p ? esc(p.n) : tx("empty")}</b></p>` : ""}
        <label>${tx("more")}<textarea class="input" id="pl-people" rows="4" maxlength="800">${esc((ov.p || []).join("\n"))}</textarea></label>
        <label>${esc(it.tl || tx("text"))}<textarea class="input" id="pl-text" rows="3" maxlength="3000">${esc(ov.x || "")}</textarea></label>
        <button class="btn btn-primary btn-full" data-action="pl-item-save" data-date="${date}" data-id="${esc(id)}">${tx("save")}</button>
      </div>`);
  }

  function tplItemModal(pi, ii) {
    const part = tpl()[pi];
    if (!part) return;
    const it = ii === "" || ii == null ? {} : (part.items || [])[ii] || {};
    openModal(`
      <h2 class="modal-title">${esc(it.title || tx("addItem"))}</h2>
      <div class="form-stack">
        <label>${tx("itemTitle")}<input class="input" id="pl-ititle" maxlength="120" value="${esc(it.title || "")}"></label>
        <label>${tx("link")}<select class="input" id="pl-ilink">${linkOptions().map((o) => `<option value="${esc(o.v)}" ${o.v === (it.link || "") ? "selected" : ""}>${esc(o.l)}</option>`).join("")}</select></label>
        <label>${tx("textLabel")}<input class="input" id="pl-itl" maxlength="40" value="${esc(it.tl || "")}"></label>
        <label class="checkbox-row"><input type="checkbox" id="pl-itf" ${it.tf === "topic" ? "checked" : ""}> ${tx("topicFrom")}</label>
        <button class="btn btn-primary btn-full" data-action="pl-item-tsave" data-p="${pi}" data-i="${ii == null ? "" : ii}">${tx("save")}</button>
      </div>`);
  }

  function partModal(pi) {
    const part = pi === "" ? {} : tpl()[pi] || {};
    openModal(`
      <h2 class="modal-title">${esc(part.title || tx("addPart"))}</h2>
      <div class="form-stack">
        <label>${tx("partTitle")}<input class="input" id="pl-ptitle" maxlength="80" value="${esc(part.title || "")}"></label>
        <button class="btn btn-primary btn-full" data-action="pl-part-save" data-p="${pi}">${tx("save")}</button>
      </div>`);
  }

  /* ---------------- текст для чата ---------------- */
  function toText(date) {
    const lines = [`${tx("name")} (${short(date)})`, ""];
    tpl().forEach((part) => {
      lines.push(part.title, "");
      (part.items || []).forEach((it, i) => {
        const v = resolve(date, it);
        lines.push(`${i + 1}. ${it.title.toUpperCase()}`);
        v.people.forEach((p) => lines.push("     • " + p.n));
        if (v.text) v.text.split("\n").forEach((l, k) => lines.push("     " + (k === 0 && it.tl ? it.tl + ": " : "") + l));
        lines.push("");
      });
    });
    return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  async function copy() {
    const text = toText(cur());
    try {
      if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text);
      toast(tx("copied"));
    } catch (e) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
        toast(tx("copied"));
      } catch (e2) { console.warn(e2); }
    }
  }

  /* ---------------- события ---------------- */
  const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return; const x = arr[i]; arr[i] = arr[j]; arr[j] = x; };
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest('[data-action^="pl-"]');
    if (!el) return;
    const { action, date, id, d } = el.dataset;
    const pi = el.dataset.p === "" || el.dataset.p == null ? null : Number(el.dataset.p);
    const ii = el.dataset.i === "" || el.dataset.i == null ? null : Number(el.dataset.i);
    const parts = () => JSON.parse(JSON.stringify(tpl()));
    if (action === "pl-week") { const x = toDate(cur()); x.setDate(x.getDate() + 7 * Number(d)); S.date = key(x); render(); }
    else if (action === "pl-copy") copy();
    else if (action === "pl-tpl") { S.tpl = true; render(); }
    else if (action === "pl-tpl-off") { S.tpl = false; render(); }
    else if (action === "pl-item") itemModal(date, id);
    else if (action === "pl-item-save") {
      const p = document.getElementById("pl-people").value.split("\n").map(clean).filter(Boolean).slice(0, 10);
      const x = cleanLong(document.getElementById("pl-text").value);
      closeModal();
      saveItem(date, id, p.length || x ? { p, x } : null);
    }
    else if (action === "pl-part-add") partModal("");
    else if (action === "pl-part-edit") partModal(pi);
    else if (action === "pl-part-save") {
      const title = clean(document.getElementById("pl-ptitle").value);
      if (!title) return;
      const a = parts();
      if (pi == null) a.push({ id: uid(), title, items: [] }); else a[pi].title = title;
      closeModal(); saveTpl(a);
    }
    else if (action === "pl-part-up" || action === "pl-part-down") { const a = parts(); move(a, pi, action.endsWith("up") ? -1 : 1); saveTpl(a); }
    else if (action === "pl-part-del") { if (window.confirm(tx("sureDel"))) { const a = parts(); a.splice(pi, 1); saveTpl(a); } }
    else if (action === "pl-item-add") tplItemModal(pi, "");
    else if (action === "pl-item-edit") tplItemModal(pi, ii);
    else if (action === "pl-item-tsave") {
      const title = clean(document.getElementById("pl-ititle").value);
      if (!title) return;
      const a = parts(), item = ii == null ? { id: uid() } : a[pi].items[ii];
      item.title = title;
      const link = document.getElementById("pl-ilink").value, tl = clean(document.getElementById("pl-itl").value);
      if (link) item.link = link; else delete item.link;
      if (tl) item.tl = tl; else delete item.tl;
      if (document.getElementById("pl-itf").checked) item.tf = "topic"; else delete item.tf;
      if (ii == null) { a[pi].items = a[pi].items || []; a[pi].items.push(item); }
      closeModal(); saveTpl(a);
    }
    else if (action === "pl-item-up" || action === "pl-item-down") { const a = parts(); move(a[pi].items, ii, action.endsWith("up") ? -1 : 1); saveTpl(a); }
    else if (action === "pl-item-del") { if (window.confirm(tx("sureDel"))) { const a = parts(); a[pi].items.splice(ii, 1); saveTpl(a); } }
    else if (action === "pl-reset") { if (window.confirm(tx("sureReset"))) saveTpl(defaultTpl()); }
  });

  return { page, watch, clear, dayView, draft, label: () => tx("plan"), toText: () => toText(cur()) };
})();
