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
      partTitle: "Название части (можно со временем)", itemTitle: "Название пункта", textLabel: "Подпись к тексту (например, Название или Объявления)", link: "График отдела (откуда брать имя)", songs: "Песни музыкального отдела", sNo: "— не показывать —", sAll: "Все песни", sBoth: "Обе песни в начале", sN: "Песня",
      manual: "— вручную —", topicFrom: "Подтягивать название урока из графика", school: "Субботняя школа", save: "Сохранить", more: "Дополнительно люди (по одному в строке, «?» — пока не известно)",
      text: "Текст", from: "Подтягивается", empty: "пока никого", unknown: "?", fail: "Не сохранилось. Проверьте права и интернет.", today: "Сегодня",
      sat: "Суббота", name: "ПЛАН СЛУЖЕНИЯ", img: "🖼 Поделиться картинкой", making: "Готовлю картинку…", imgFail: "Не удалось создать картинку", imgSaved: "Картинка сохранена",
      edit: "✏️ Редактировать", done: "✓ Готово", hint: "Нажмите на пункт, чтобы изменить. Долгое нажатие — перетащить. Порядок и названия пунктов общие для всех суббот.",
      who: "Кто проводит (по одному в строке)", note: "Комментарий", inGraph: "По графику", more2: "Дополнительно", del: "Удалить пункт", sureItem: "Удалить пункт из плана всех суббот?", up: "↑ Часть выше", delPart: "Удалить часть", editPart: "✏️ Часть" },
    ua: { plan: "План", title: "План служіння", copy: "Скопіювати текст", copied: "План скопійовано", tpl: "Шаблон", back: "‹ До плану", tplTitle: "Шаблон плану",
      tplHint: "Тут збирається порядок служіння. Кожному пункту можна привʼязати рядок із графіка — тоді імʼя підтягнеться саме.",
      addPart: "＋ Частина", addItem: "＋ Пункт", reset: "Повернути стандартний шаблон", sureReset: "Повернути стандартний шаблон? Ваш шаблон буде замінено.", sureDel: "Видалити?",
      partTitle: "Назва частини (можна з часом)", itemTitle: "Назва пункту", textLabel: "Підпис до тексту (наприклад, Назва або Оголошення)", link: "Графік відділу (звідки брати імʼя)", songs: "Пісні музичного відділу", sNo: "— не показувати —", sAll: "Усі пісні", sBoth: "Обидві пісні на початок", sN: "Пісня",
      manual: "— вручну —", topicFrom: "Підтягувати назву уроку з графіка", school: "Суботня школа", save: "Зберегти", more: "Додатково люди (по одному в рядку, «?» — поки невідомо)",
      text: "Текст", from: "Підтягується", empty: "поки нікого", unknown: "?", fail: "Не збереглося. Перевірте права та інтернет.", today: "Сьогодні",
      sat: "Субота", name: "ПЛАН СЛУЖІННЯ", img: "🖼 Поділитися картинкою", making: "Готую картинку…", imgFail: "Не вдалося створити картинку", imgSaved: "Картинку збережено",
      edit: "✏️ Редагувати", done: "✓ Готово", hint: "Натисніть на пункт, щоб змінити. Довге натискання — перетягнути. Порядок і назви пунктів спільні для всіх субот.",
      who: "Хто проводить (по одному в рядку)", note: "Коментар", inGraph: "За графіком", more2: "Додатково", del: "Видалити пункт", sureItem: "Видалити пункт із плану всіх субот?", up: "↑ Частину вище", delPart: "Видалити частину", editPart: "✏️ Частина" },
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

  const S = { date: null };
  const editing = new Set(); // где сейчас включён карандаш
  let cloudTpl = null, cloudDays = {};

  /* ---------------- данные ---------------- */
  const clean = (v) => String(v == null ? "" : v).replace(/[<>"]/g, "").trim().slice(0, 300);
  const cleanLong = (v) => String(v == null ? "" : v).replace(/[<>"]/g, "").trim().slice(0, 3000);
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  const local = () => { const d = Data.get(); d.plan = d.plan || { days: {}, tpl: null }; return d.plan; };
  const tpl = () => { const t = cloudOn() ? cloudTpl : local().tpl; return Array.isArray(t) && t.length ? t : defaultTpl(); };
  const days = () => (cloudOn() ? cloudDays : local().days);
  const itemOf = (date, id) => ((((days()[date] || {}).items) || {})[id]) || {};
  const canEdit = () => typeof Duty !== "undefined" && Duty.canEditPlan();
  const visible = () => typeof Duty !== "undefined" && Duty.visible();
  const col = (name) => firebase.firestore().collection(`communities/${Cloud.S.community.id}/${name}`);

  function ping() {
    if (window.PlanDrag && window.PlanDrag.active()) return; // во время переноса не трогаем страницу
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

  function saveTpl(parts, skipRender) {
    if (!canEdit()) return;
    if (cloudOn()) {
      cloudTpl = parts; // сразу показываем новый порядок, не ждём ответа сервера
      col("planMeta").doc("template").set({ parts, updated: Date.now() }).catch((e) => { console.warn(e); toast(tx("fail")); });
    } else { local().tpl = parts; Data.save(); }
    if (!skipRender) render();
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
  // строки графиков по группам; классы субботней школы есть и в общем графике, и в отделе — показываем один раз
  function linkGroups(current) {
    const groups = [], aliases = {};
    if (typeof Duty !== "undefined") groups.push({ title: tx("school"), items: Duty.roleList().map((r) => {
      const l = Duty.linkOf(r.id), alias = l ? l.dept + ":" + l.role : "";
      if (alias) aliases[alias] = true;
      // если пункт уже привязан к строке отдела, она и остаётся выбранной
      return { v: alias && alias === current ? alias : "duty:" + r.id, l: r.name };
    }) });
    if (typeof Roster !== "undefined") (Data.get().departments || []).filter((d) => d.id !== "homegroups").forEach((d) => {
      const title = Roster.deptShort(d.id);
      const items = Roster.roleList(d.id).map((r) => ({ v: d.id + ":" + r.id, l: r.name })).filter((o) => !aliases[o.v]);
      if (!items.length) return;
      // отдел субботней школы объединяем с общим графиком
      if (Duty.isSchool(d.id) && groups[0]) groups[0].items.push(...items); else groups.push({ title, items });
    });
    return groups;
  }

  // свой выпадающий список вместо системного; значение лежит в скрытом поле
  function picker(id, value, first, groups) {
    const all = [first].concat(...groups.map((g) => g.items));
    const cur = all.find((o) => o.v === value) || first;
    const option = (o, label) => `<button type="button" class="pk-option${o.v === cur.v ? " on" : ""}" data-action="pl-choose" data-value="${esc(o.v)}" data-label="${esc(label)}">${esc(o.l)}</button>`;
    return `<div class="pk"><input type="hidden" id="${id}" value="${esc(cur.v)}">
      <details class="pk-box"><summary class="input pk-current">${esc((groups.find((g) => g.title && g.items.includes(cur)) || {}).title ? groups.find((g) => g.items.includes(cur)).title + " · " + cur.l : cur.l)}</summary>
        <div class="pk-list">${option(first, first.l)}${groups.map((g) => g.title
          ? `<details class="pk-group"${g.items.includes(cur) ? " open" : ""}><summary>${esc(g.title)}</summary>${g.items.map((o) => option(o, g.title + " · " + o.l)).join("")}</details>`
          : g.items.map((o) => option(o, o.l)).join("")).join("")}</div>
      </details></div>`;
  }

  // какие песни показывать в пункте; пока не выбрано — по местам стандартного шаблона
  const SONG_CHOICES = ["no", "all", "1-2", "1", "2", "3", "4", "5", "6"];
  const SONG_DEFAULT = { d4: "1-2", d9: "3", d14: "4", d19: "5", d23: "6" };
  const songMode = (it) => it.songs || SONG_DEFAULT[it.id] || "no";
  function songsFor(date, it) {
    const mode = songMode(it);
    if (mode === "no" || typeof Roster === "undefined") return [];
    const all = Roster.songsOn(date).map((s, i) => ({ s, kind: Roster.songKindOn(date, i) }));
    const [from, to] = mode.split("-").map(Number);
    return (mode === "all" ? all : all.slice(from - 1, to || from)).filter((x) => x.s);
  }
  const songText = (x) => "♪ " + x.s + (x.kind ? " · " + Roster.kindLabel(x.kind) : "");
  // живую песню можно раскрыть: кто играет и поет (при правке — обычная строка, нажатие открывает пункт)
  function songHtml(date, x, edit) {
    if (x.kind !== "live" || edit) return `<span class="pl-text">${esc(songText(x))}</span>`;
    const band = Roster.bandOn(date);
    return `<details class="pl-live"><summary class="pl-text">${esc(songText(x))} ▾</summary>${band.length
      ? band.map((p) => `<span class="pl-band">${esc(p.role)}: <b>${esc(p.n)}</b></span>`).join("")
      : `<span class="pl-band">${esc(Roster.noBand())}</span>`}</details>`;
  }
  const songLabel = (v) => {
    if (v === "no") return tx("sNo");
    if (v === "all") return tx("sAll");
    const names = typeof Roster !== "undefined" ? Roster.songNames() : [];
    if (v === "1-2") return tx("sBoth");
    return v.split("-").map((n) => names[n - 1] || tx("sN") + " " + n).join(" + ");
  };

  // незаполненное в плане на дату, за которое отвечает отдел: [{ dept, what }]
  function missing(date) {
    const out = [];
    if (typeof Roster === "undefined") return out;
    tpl().forEach((part) => (part.items || []).forEach((it) => {
      const ov = itemOf(date, it.id);
      let l = parse(it.link);
      // строка общего графика может быть связана с отделом (классы субботней школы)
      if (l && l.src === "duty") { const d = Duty.linkOf(l.role); l = d ? { src: d.dept, role: d.role } : null; }
      const manual = ov.r || (Array.isArray(ov.p) && ov.p.length);
      if (l && !manual && !(linkedPerson(it.link, date) || {}).n) {
        const row = Roster.roleList(l.src).find((r) => r.id === l.role);
        if (row) out.push({ dept: l.src, what: it.title + " (" + row.name + ")" });
      }
      const mode = songMode(it);
      if (mode === "no") return;
      const [from, to] = mode.split("-").map(Number);
      if (songsFor(date, it).length < (mode === "all" ? 1 : (to || from) - from + 1)) out.push({ dept: "", songs: true, what: it.title + " — " + (lang() === "ua" ? "пісні" : "песни") });
    }));
    return out;
  }

  // что показывать в пункте на эту дату: люди (из графика + вручную) и текст
  function resolve(date, it) {
    const ov = itemOf(date, it.id), people = [];
    // ov.r — имена вписаны вручную вместо имени из графика
    if (it.link && !ov.r) { const p = linkedPerson(it.link, date); people.push({ n: p ? p.n : "?", u: p && p.u, linked: true }); }
    (Array.isArray(ov.p) ? ov.p : []).forEach((n) => people.push({ n, linked: false }));
    const text = ov.x || (it.tf === "topic" && typeof Duty !== "undefined" ? Duty.topicOf(date) : "");
    return { people, text, songs: songsFor(date, it) };
  }

  /* ---------------- отрисовка плана ---------------- */
  const isAway = (p, date) => p.n !== "?" && typeof Duty !== "undefined" && Duty.awayOn(p, date);
  function itemRow(date, it, n, edit) {
    const v = resolve(date, it);
    const inner = `<span class="pl-title">${n}. ${esc(it.title)}</span>
      ${v.text ? `<span class="pl-text">${it.tl ? `<b class="pl-tl">${esc(it.tl)}:</b> ` : ""}${esc(v.text).replace(/\n/g, "<br>")}</span>` : ""}
      ${v.songs.map((x) => songHtml(date, x, edit)).join("")}
      ${v.people.map((p) => `<span class="pl-person${p.n === "?" ? " pl-q" : ""}">${esc(p.n)}</span>${isAway(p, date) ? `<small class="rs-warn">⚠ ${lang() === "ua" ? "не буде в цей день — потрібна заміна" : "не будет в этот день — нужна замена"}</small>` : ""}`).join("")}`;
    return edit ? `<div class="pl-item pl-drag" role="button" data-drag="${esc(it.id)}" data-action="pl-item" data-date="${date}" data-id="${esc(it.id)}">${inner}</div>` : `<div class="pl-item">${inner}</div>`;
  }

  // план на дату; scope — где он показан (вкладка или карточка), чтобы карандаш включался только там
  function dayView(date, scope, partClass) {
    const can = canEdit(), edit = can && editing.has(scope);
    const parts = tpl().map((part) => `<section class="pl-part ${partClass || ""}" data-part="${esc(part.id)}"><h3 class="pl-part-title">${esc(part.title)}</h3>
      ${(part.items || []).map((it, i) => itemRow(date, it, i + 1, edit)).join("")}
      ${edit ? `<div class="pl-add row-buttons">
        <button type="button" class="btn btn-ghost btn-sm" data-action="pl-item-add" data-date="${date}" data-part-id="${esc(part.id)}">${tx("addItem")}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="pl-part-edit" data-part-id="${esc(part.id)}">${tx("editPart")}</button></div>` : ""}
    </section>`).join("");
    if (!can) return parts;
    return `${edit ? `<p class="hint-text tip">${tx("hint")}</p>` : ""}
      <div ${edit ? 'data-sortable="service"' : ""}>${parts}</div>
      ${edit ? `<div class="row-buttons">
        <button type="button" class="btn btn-ghost btn-sm" data-action="pl-part-add">${tx("addPart")}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="pl-reset">${tx("reset")}</button></div>` : ""}
      <button type="button" class="btn ${edit ? "btn-primary" : "btn-ghost"} btn-full pl-pencil" data-action="pl-edit" data-scope="${esc(scope)}">${tx(edit ? "done" : "edit")}</button>`;
  }
  // тот же план простым текстом — заготовка для своего плана
  function draft(date) {
    return tpl().map((part) => ["# " + part.title].concat((part.items || []).map((it) => {
      const v = resolve(date, it), names = v.people.map((p) => p.n).filter((n) => n !== "?").join(", ");
      return it.title + (names ? " — " + names : "") + v.songs.map((x) => "\n" + songText(x)).join("");
    })).join("\n")).join("\n\n");
  }

  function planView() {
    const date = cur();
    return `
      <div class="du-quarter card">
        <button data-action="pl-week" data-d="-1" aria-label="‹">‹</button>
        <b>${esc(fmt(date, { weekday: "long", day: "numeric", month: "long" }))}</b>
        <button data-action="pl-week" data-d="1" aria-label="›">›</button>
      </div>
      <div class="row-buttons">
        <button class="btn btn-ghost btn-sm" data-action="pl-copy">📋 ${tx("copy")}</button>
        <button class="btn btn-ghost btn-sm" data-action="pl-image">${tx("img")}</button>
      </div>
      ${dayView(date, "tab", "card")}`;
  }

  const page = () => (visible() ? planView() : "");

  /* ---------------- окна ---------------- */
  // id пустой — новый пункт в части partId
  function itemModal(date, id, partId) {
    const found = tpl().flatMap((p) => p.items || []).find((x) => x.id === id);
    if ((id && !found) || !canEdit()) return;
    const it = found || {}, ov = id ? itemOf(date, id) : {};
    const p = it.link ? linkedPerson(it.link, date) : null;
    const names = (p && !ov.r ? [p.n] : []).concat(Array.isArray(ov.p) ? ov.p : []);
    const topic = it.tf === "topic" && typeof Duty !== "undefined" ? Duty.topicOf(date) : "";
    openModal(`
      <h2 class="modal-title">${esc(it.title || tx("addItem"))}</h2>
      <p class="modal-sub">${esc(fmt(date, { weekday: "long", day: "numeric", month: "long" }))}</p>
      <div class="form-stack">
        <label>${tx("itemTitle")}<input class="input" id="pl-ititle" maxlength="120" value="${esc(it.title || "")}"></label>
        <div>${tx("link")}${picker("pl-ilink", it.link || "", { v: "", l: tx("manual") }, linkGroups(it.link || ""))}</div>
        <label>${tx("who")}<textarea class="input" id="pl-people" rows="3" maxlength="800">${esc(names.join("\n"))}</textarea></label>
        ${namePicker("pl-people")}
        ${it.link ? `<p class="hint-text">${tx("inGraph")}: <b>${p ? esc(p.n) : tx("empty")}</b></p>` : ""}
        <label>${esc(it.tl || tx("note"))}<textarea class="input" id="pl-text" rows="3" maxlength="3000" placeholder="${esc(topic)}">${esc(ov.x || "")}</textarea></label>
        <details><summary>${tx("more2")}</summary><div class="form-stack">
          <div>${tx("songs")}${picker("pl-isongs", songMode(it), { v: "no", l: tx("sNo") }, [{ title: "", items: SONG_CHOICES.filter((c) => c !== "no").map((c) => ({ v: c, l: songLabel(c) })) }])}</div>
          <label>${tx("textLabel")}<input class="input" id="pl-itl" maxlength="40" value="${esc(it.tl || "")}"></label>
          <label class="checkbox-row"><input type="checkbox" id="pl-itf" ${it.tf === "topic" ? "checked" : ""}> ${tx("topicFrom")}</label>
        </div></details>
        <button class="btn btn-primary btn-full" data-action="pl-item-save" data-date="${date}" data-id="${esc(id || "")}" data-part-id="${esc(partId || "")}">${tx("save")}</button>
        ${id ? `<button class="btn btn-ghost btn-full" data-action="pl-item-del" data-id="${esc(id)}">${tx("del")}</button>` : ""}
      </div>`);
  }

  // имя, вписанное в связанный пункт, записываем в сам график (отдела или общий)
  function writeLinked(link, date, name) {
    const l = parse(link);
    if (!l) return false;
    const known = typeof Duty !== "undefined" ? Duty.people("").find((p) => Duty.norm(p.n) === Duty.norm(name)) : null;
    const person = { n: name.slice(0, 80), u: (known && known.u) || "" };
    if (l.src === "duty") return Duty.setSlot(date, l.role, person);
    return Roster.setSlot(l.src, date, l.role, person);
  }

  function saveFromModal(date, id, partId) {
    const val = (k) => document.getElementById(k).value;
    const title = clean(val("pl-ititle"));
    if (!title) return;
    const a = JSON.parse(JSON.stringify(tpl()));
    const part = a.find((p) => (id ? (p.items || []).some((x) => x.id === id) : p.id === partId));
    if (!part) return;
    part.items = part.items || [];
    const item = id ? part.items.find((x) => x.id === id) : { id: uid() };
    const before = JSON.stringify(item), oldLink = item.link || "";
    const link = val("pl-ilink"), tl = clean(val("pl-itl"));
    const old = id ? itemOf(date, id) : {};
    const auto = oldLink ? (linkedPerson(oldLink, date) || {}).n : "";
    let names = val("pl-people").split("\n").map(clean).filter(Boolean).slice(0, 10), replaced = false;
    const x = cleanLong(val("pl-text"));
    // имя из графика оставили первым — оно и дальше подтягивается; убрали или заменили — пишем вручную
    if (auto && names[0] === auto) names = names.slice(1);
    else if (link && link === oldLink) replaced = !!(names.length || (auto && !old.r) || old.r);
    // первое имя изменили — оно уходит в связанный график; нет прав — остаётся только в плане
    if (link && link === oldLink && names[0] && names[0] !== (old.r ? (old.p || [])[0] : auto)) {
      if (writeLinked(link, date, names[0])) { names = names.slice(1); replaced = false; }
      else toast(lang() === "ua" ? "Немає прав на графік: імʼя збережено лише в плані" : "Нет прав на график: имя сохранено только в плане");
    }
    item.title = title;
    if (val("pl-isongs") !== songMode(item)) item.songs = val("pl-isongs");
    if (link) item.link = link; else delete item.link;
    if (tl) item.tl = tl; else delete item.tl;
    if (document.getElementById("pl-itf").checked) item.tf = "topic"; else delete item.tf;
    if (!id) part.items.push(item);
    closeModal();
    if (JSON.stringify(item) !== before) saveTpl(a);
    const next = names.length || x || replaced ? { p: names, x, r: replaced } : null;
    if (next || (id && (old.p || old.x || old.r))) saveItem(date, item.id, next);
  }

  function partModal(id) {
    const i = tpl().findIndex((p) => p.id === id), part = i < 0 ? {} : tpl()[i];
    openModal(`
      <h2 class="modal-title">${esc(part.title || tx("addPart"))}</h2>
      <div class="form-stack">
        <label>${tx("partTitle")}<input class="input" id="pl-ptitle" maxlength="80" value="${esc(part.title || "")}"></label>
        <button class="btn btn-primary btn-full" data-action="pl-part-save" data-part-id="${esc(id || "")}">${tx("save")}</button>
        ${i > 0 ? `<button class="btn btn-ghost btn-full" data-action="pl-part-up" data-part-id="${esc(id)}">${tx("up")}</button>` : ""}
        ${i >= 0 ? `<button class="btn btn-ghost btn-full" data-action="pl-part-del" data-part-id="${esc(id)}">${tx("delPart")}</button>` : ""}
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
        if (v.text) v.text.split("\n").forEach((l, k) => lines.push("     " + (k === 0 && it.tl ? it.tl + ": " : "") + l));
        v.songs.forEach((x) => lines.push("     " + songText(x)));
        v.people.forEach((p) => lines.push("     • " + p.n));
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

  /* ---------------- картинка для отправки ---------------- */
  // model: { name, sub, parts: [{ title, items: [{ title, note, people: [] }] }] }
  function model(date) {
    return {
      name: tx("name"), sub: fmt(date, { weekday: "long", day: "numeric", month: "long" }),
      parts: tpl().map((part) => ({
        title: part.title,
        items: (part.items || []).map((it) => {
          const v = resolve(date, it);
          return { title: it.title, note: (v.text ? [(it.tl ? it.tl + ": " : "") + v.text] : []).concat(v.songs.map(songText)).join("\n"), people: v.people.map((p) => p.n).filter((n) => n !== "?") };
        }),
      })),
    };
  }

  function renderImage(m) {
    const W = 1080, P = 56, IND = 30, maxW = W - 2 * P;
    const fam = getComputedStyle(document.body).fontFamily || "sans-serif";
    const disp = (getComputedStyle(document.documentElement).getPropertyValue("--font-display") || "").trim() || "Georgia, serif";
    const c = document.createElement("canvas"), g = c.getContext("2d");
    const lines = (text, font, w) => {
      g.font = font;
      const out = [];
      String(text).split("\n").forEach((para) => {
        let cur = "";
        para.split(/\s+/).filter(Boolean).forEach((word) => {
          const t = cur ? cur + " " + word : word;
          if (g.measureText(t).width > w && cur) { out.push(cur); cur = word; } else cur = t;
        });
        out.push(cur);
      });
      return out;
    };
    const F = { part: `700 30px ${fam}`, title: `700 29px ${fam}`, note: `italic 400 27px ${fam}`, who: `600 30px ${fam}` };
    // один проход считает высоту, второй — рисует
    function layout(draw) {
      let y = 230;
      if (draw) {
        const grad = g.createLinearGradient(0, 0, W, 210);
        grad.addColorStop(0, "#6c79bd"); grad.addColorStop(1, "#8b78b3");
        g.fillStyle = grad; g.fillRect(0, 0, W, 210);
        g.fillStyle = "rgba(255,255,255,.85)"; g.font = `500 24px ${fam}`; g.textBaseline = "alphabetic";
        g.fillText((document.getElementById("app-title") || {}).textContent || "", P, 62);
        g.fillStyle = "#fff"; g.font = `700 28px ${fam}`; g.fillText(m.name, P, 112);
        g.font = `600 46px ${disp}`; g.fillText(m.sub.charAt(0).toUpperCase() + m.sub.slice(1), P, 170);
      }
      m.parts.forEach((part) => {
        y += 20;
        lines(part.title, F.part, maxW).forEach((l) => { y += 40; if (draw) { g.font = F.part; g.fillStyle = "#6c79bd"; g.fillText(l, P, y); } });
        y += 14;
        if (draw) { g.fillStyle = "#6c79bd"; g.fillRect(P, y, maxW, 3); }
        y += 10;
        part.items.forEach((it, i) => {
          y += 14;
          const t = lines(`${i + 1}. ${it.title}`.toUpperCase(), F.title, maxW);
          t.forEach((l) => { y += 40; if (draw) { g.font = F.title; g.fillStyle = "#1f2433"; g.fillText(l, P, y); } });
          if (it.note) lines(it.note, F.note, maxW - IND).forEach((l) => { y += 36; if (draw) { g.font = F.note; g.fillStyle = "#9a5b10"; g.fillText(l, P + IND, y); } });
          it.people.forEach((n) => lines(n, F.who, maxW - IND).forEach((l, k) => {
            y += 40;
            if (draw) {
              if (k === 0) { g.fillStyle = "#7c8ad6"; g.beginPath(); g.arc(P + 9, y - 10, 5, 0, Math.PI * 2); g.fill(); }
              g.font = F.who; g.fillStyle = "#3d4ea8"; g.fillText(l, P + IND, y);
            }
          }));
          y += 16;
          if (draw && i < part.items.length - 1) { g.fillStyle = "#e6e8f1"; g.fillRect(P, y, maxW, 2); }
        });
        y += 24;
      });
      return y + 30;
    }
    c.width = W; c.height = layout(false);
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, c.height);
    layout(true);
    return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/png"));
  }

  // на телефоне — окно «Поделиться» с картинкой, на компьютере — скачивание файла
  async function shareModel(m, fileName) {
    try {
      toast(tx("making"));
      const blob = await renderImage(m);
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: m.sub }); return; }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = fileName;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(tx("imgSaved"));
    } catch (e) {
      if (e && e.name === "AbortError") return; // человек закрыл окно «Поделиться»
      console.warn(e); toast(tx("imgFail"));
    }
  }

  /* ---------------- события ---------------- */
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest('[data-action^="pl-"]');
    if (!el) return;
    const { action, date, id, d, scope, partId } = el.dataset;
    const parts = () => JSON.parse(JSON.stringify(tpl()));
    if (action === "pl-week") { const x = toDate(cur()); x.setDate(x.getDate() + 7 * Number(d)); S.date = key(x); render(); }
    else if (action === "pl-copy") copy();
    else if (action === "pl-image") shareModel(model(cur()), `plan-${cur()}.png`);
    else if (action === "pl-edit") { if (editing.has(scope)) editing.delete(scope); else editing.add(scope); render(); }
    else if (action === "pl-choose") {
      const box = el.closest(".pk");
      box.querySelector("input").value = el.dataset.value;
      box.querySelector(".pk-current").textContent = el.dataset.label;
      box.querySelectorAll(".pk-option").forEach((b) => b.classList.toggle("on", b === el));
      box.querySelector(".pk-box").open = false;
    }
    else if (action === "pl-item") itemModal(date, id);
    else if (action === "pl-item-add") itemModal(date, "", partId);
    else if (action === "pl-item-save") saveFromModal(date, id, partId);
    else if (action === "pl-item-del") {
      if (!window.confirm(tx("sureItem"))) return;
      const a = parts(); a.forEach((p) => { p.items = (p.items || []).filter((x) => x.id !== id); });
      closeModal(); saveTpl(a);
    }
    else if (action === "pl-part-add") partModal("");
    else if (action === "pl-part-edit") partModal(partId);
    else if (action === "pl-part-save") {
      const title = clean(document.getElementById("pl-ptitle").value);
      if (!title) return;
      const a = parts(), p = a.find((x) => x.id === partId);
      if (p) p.title = title; else a.push({ id: uid(), title, items: [] });
      closeModal(); saveTpl(a);
    }
    else if (action === "pl-part-up") {
      const a = parts(), i = a.findIndex((x) => x.id === partId);
      if (i > 0) { a.splice(i - 1, 0, a.splice(i, 1)[0]); closeModal(); saveTpl(a); }
    }
    else if (action === "pl-part-del") {
      if (window.confirm(tx("sureDel"))) { const a = parts().filter((x) => x.id !== partId); closeModal(); saveTpl(a); }
    }
    else if (action === "pl-reset") { if (window.confirm(tx("sureReset"))) saveTpl(defaultTpl()); }
  });
  document.addEventListener("plansort", (ev) => {
    if (ev.target.dataset.sortable !== "service") return;
    const all = {};
    tpl().forEach((p) => (p.items || []).forEach((it) => { all[it.id] = it; }));
    saveTpl(tpl().map((p) => {
      const o = ev.detail.find((x) => x.part === p.id);
      return o ? Object.assign({}, p, { items: o.ids.map((i) => all[i]).filter(Boolean) }) : p;
    }), cloudOn());
  });

  return { missing, page, watch, clear, dayView, draft, model, share: shareModel, canEdit, editing: (scope) => editing.has(scope), label: () => tx("plan"), toText: () => toText(cur()) };
})();
