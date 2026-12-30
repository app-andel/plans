/* =========================================================================
   duty.js — вкладка «График»: субботняя школа и проповедь.
   Отдельно от общего календаря. Одна запись на субботу.
   Облако: communities/{cid}/duty/{ГГГГ-ММ-ДД}, настройки — dutyMeta/settings.
   Смотрят все участники общины; меняют администраторы, секретарь и те,
   кого администратор отметил в настройках графика (проверяет firestore.rules).
   ========================================================================= */
const Duty = (function () {
  const L = {
    ru: { nav: "График", title: "Субботняя школа и проповедь", week: "Субботы", table: "Таблица", mine: "Моё", q: "квартал",
      plan: "План", lesson: "Урок", topic: "Название урока", part1: "Первая часть", part2: "Вторая часть", school: "Субботняя школа", sermon: "Проповедь", leader: "Ведущий", also: "Также", note: "Заметка", empty: "На этот квартал графика ещё нет.", create: "Создать все субботы квартала", paste: "Вставить из таблицы",
      past: "Прошедшие", share: "Поделиться картинкой", send: "Отправить в чат", keep: "Сохранить картинку", nobody: "В этой субботе пока никого нет", noShot: "Не получилось сделать картинку", edit: "Нажмите на имя или прочерк, чтобы изменить",
      lessonEdit: "Урок, название, заметка", search: "Найти или написать имя", add: "Добавить", clear: "Убрать из графика", already: "уже", anyway: "Всё равно назначить?",
      away: "отметил(а), что его/её не будет в этот день",
      who: "Кто вы в графике?", you: "Вы в графике", change: "Изменить", notMe: "Выберите своё имя", noMine: "В ближайшее время вас нет в графике.", remind: "Напоминания в телефон",
      remindHint: "Откроется файл для календаря телефона. Напомнит за 3 дня и за день. После изменений в графике добавьте ещё раз.",
      stale: "Ваш график изменился после добавления напоминаний.", removed: "Удалите вручную из календаря телефона", update: "Обновить напоминания",
      google: "В Google Календарь", settings: "Настройки графика", editors: "Кто может менять график", editorsHint: "Администраторы и секретарь могут всегда.",
      time: "Начало собрания", rows: "Названия строк", newRow: "Новая строка (например, детский класс)", save: "Сохранить",
      pasteHint: "Выделите строки в Google Таблице, скопируйте и вставьте сюда. Порядок столбцов: дата, ведущий 1, представление, № урока, классы, ведущий 2, проповедующий. Год берётся из открытого квартала. Можно вставить и список: сначала дата, дальше строки «Роль: Имя».",
      load: "Загрузить", loaded: "Загружено суббот: {n}", noRows: "Не нашёл дату. Добавьте её первой строкой, например 2.01.2027", fail: "Не сохранилось. Проверьте права и интернет.",
      yours: "Ваше служение", meAway: "Вы отметили, что вас не будет — нужна замена", tableHint: "Листайте вбок. Нажмите на дату, чтобы открыть субботу.", tapName: "Нажмите на имя, чтобы подсветить все его даты." },
    ua: { nav: "Графік", title: "Суботня школа та проповідь", week: "Суботи", table: "Таблиця", mine: "Моє", q: "квартал",
      plan: "План", lesson: "Урок", topic: "Назва уроку", part1: "Перша частина", part2: "Друга частина", school: "Суботня школа", sermon: "Проповідь", leader: "Ведучий", also: "Також", note: "Примітка", empty: "На цей квартал графіка ще немає.", create: "Створити всі суботи кварталу", paste: "Вставити з таблиці",
      past: "Минулі", share: "Поділитися картинкою", send: "Надіслати в чат", keep: "Зберегти картинку", nobody: "У цій суботі поки нікого немає", noShot: "Не вдалося зробити картинку", edit: "Натисніть на імʼя або риску, щоб змінити",
      lessonEdit: "Урок, назва, примітка", search: "Знайти або написати імʼя", add: "Додати", clear: "Прибрати з графіка", already: "вже", anyway: "Все одно призначити?",
      away: "відзначив(ла), що його/її не буде в цей день",
      who: "Хто ви в графіку?", you: "Ви в графіку", change: "Змінити", notMe: "Оберіть своє імʼя", noMine: "Найближчим часом вас немає в графіку.", remind: "Нагадування в телефон",
      remindHint: "Відкриється файл для календаря телефона. Нагадає за 3 дні та за день. Після змін у графіку додайте ще раз.",
      stale: "Ваш графік змінився після додавання нагадувань.", removed: "Видаліть вручну з календаря телефона", update: "Оновити нагадування",
      google: "У Google Календар", settings: "Налаштування графіка", editors: "Хто може змінювати графік", editorsHint: "Адміністратори та секретар можуть завжди.",
      time: "Початок зібрання", rows: "Назви рядків", newRow: "Новий рядок (наприклад, дитячий клас)", save: "Зберегти",
      pasteHint: "Виділіть рядки в Google Таблиці, скопіюйте і вставте сюди. Порядок стовпців: дата, ведучий 1, представлення, № уроку, класи, ведучий 2, проповідуючий. Рік береться з відкритого кварталу. Можна вставити й список: спочатку дата, далі рядки «Роль: Ім'я».",
      load: "Завантажити", loaded: "Завантажено субот: {n}", noRows: "Не знайшов дату. Додайте її першим рядком, наприклад 2.01.2027", fail: "Не збереглося. Перевірте права та інтернет.",
      yours: "Ваше служіння", meAway: "Ви відмітили, що вас не буде — потрібна заміна", tableHint: "Гортайте вбік. Натисніть на дату, щоб відкрити суботу.", tapName: "Натисніть на імʼя, щоб підсвітити всі його дати." },
  };
  const tx = (k) => L[lang()][k];
  const locale = () => (lang() === "ua" ? "uk-UA" : "ru-RU");

  // g — группа (цвет): lead ведущие, word слово, class классы
  const DEFAULT_ROLES = [
    { id: "lead1", g: "lead", ru: "Ведущий 1 части", ua: "Ведучий 1 частини", sru: "Ведущий 1", sua: "Ведучий 1" },
    { id: "intro", g: "word", ru: "Представление СШ", ua: "Представлення СШ", sru: "Предст. СШ", sua: "Предст. СШ" },
    { id: "c1", g: "class", ru: "Класс у рояля", ua: "Клас біля рояля", sru: "Рояль", sua: "Рояль" },
    { id: "c2", g: "class", ru: "Класс в центре", ua: "Клас в центрі", sru: "Центр", sua: "Центр" },
    { id: "c3", g: "class", ru: "Класс у кухни", ua: "Клас біля кухні", sru: "Кухня", sua: "Кухня" },
    { id: "youth", g: "class", ru: "Молодёжный класс", ua: "Молодіжний клас", sru: "Молодёжь", sua: "Молодь" },
    { id: "lead2", g: "lead", ru: "Ведущий 2 части", ua: "Ведучий 2 частини", sru: "Ведущий 2", sua: "Ведучий 2" },
    { id: "preacher", g: "word", ru: "Проповедующий", ua: "Проповідуючий", sru: "Проповедь", sua: "Проповідь" },
  ];

  const S = { view: "week", q: null, open: null, hl: "", past: false, scroll: 0, rename: false };
  let cloudDays = {}, cloudMeta = {};

  /* ---------------- данные ---------------- */
  const clean = (v) => String(v == null ? "" : v).replace(/[<>"]/g, "").trim().slice(0, 200);
  const local = () => { const d = Data.get(); d.duty = d.duty || { days: {}, meta: {} }; return d.duty; };
  const days = () => (cloudOn() ? cloudDays : local().days);
  const meta = () => (cloudOn() ? cloudMeta : local().meta);
  const roles = () => (Array.isArray(meta().roles) && meta().roles.length ? meta().roles : DEFAULT_ROLES);
  const rName = (r) => r[lang()] || r.ru || r.ua || "";
  const rShort = (r) => r["s" + lang()] || rName(r);
  const ownSlot = (date, id) => (((days()[date] || {}).slots) || {})[id] || null;

  /* ---- классы берутся из графика отдела «Субботняя школа» (по названиям строк) ---- */
  const CLASS_RE = { c1: /роял|фортеп|піан|пиан/i, c2: /центр/i, c3: /кухн/i, youth: /молод|подрост|підліт/i };
  const SCHOOL_RE = /(суб+отн|суббот)\S*\s+школ/i;
  function schoolDept() {
    if (typeof Roster === "undefined") return "";
    const d = (Data.get().departments || []).find((x) => SCHOOL_RE.test([(shown(x) || {}).name, x.name, x.name_ru, x.name_ua].join(" ")));
    return d ? d.id : "";
  }
  // строка графика отдела, соответствующая классу в общем графике
  function linkOf(roleId) {
    const re = CLASS_RE[roleId], dept = re ? schoolDept() : "";
    const row = dept ? Roster.roleList(dept).find((r) => re.test(r.name)) : null;
    return row ? { dept, role: row.id } : null;
  }
  const fromDept = (date, id) => { const l = linkOf(id); return l ? Roster.rawSlot(l.dept, date, l.role) : null; };
  const slot = (date, id) => { const p = fromDept(date, id) || ownSlot(date, id); return p && p.n ? p : null; };
  // обратное направление: строка отдела берёт человека из общего графика
  const classOf = (dept, role) => Object.keys(CLASS_RE).find((id) => { const l = linkOf(id); return !!l && l.dept === dept && l.role === role; });
  const classSlot = (dept, date, role) => { const id = classOf(dept, role); return id ? ownSlot(date, id) : null; };
  const classDates = (dept) => Object.keys(days()).filter((k) => Object.keys(CLASS_RE).some((id) => { const l = linkOf(id), p = ownSlot(k, id); return !!l && l.dept === dept && !!p && !!p.n; }));
  // даты графика: свои и те, где в отделе уже кто-то назначен на класс
  function allDates() {
    const dept = schoolDept(), out = new Set(Object.keys(days()));
    if (dept) Roster.datesOf(dept).forEach((k) => { if (toDate(k).getDay() === 6 && Object.keys(CLASS_RE).some((id) => fromDept(k, id))) out.add(k); });
    return [...out];
  }
  const ref = (path) => firebase.firestore().doc(`communities/${Cloud.S.community ? Cloud.S.community.id : Cloud.CID}/${path}`);

  function ping() {
    const a = document.activeElement;
    if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) return;
    render();
  }
  function watch(cid) {
    const base = firebase.firestore().collection(`communities/${cid}/duty`);
    const warn = (e) => console.warn("График:", e);
    return [
      base.onSnapshot((s) => { cloudDays = {}; s.docs.forEach((d) => { cloudDays[d.id] = d.data(); }); ping(); }, warn),
      firebase.firestore().doc(`communities/${cid}/dutyMeta/settings`).onSnapshot((s) => { cloudMeta = s.exists ? s.data() : {}; ping(); }, warn),
    ];
  }
  function clear() { cloudDays = {}; cloudMeta = {}; }

  const visible = () => (cloudOn() ? !!Cloud.S.member : currentUser().role !== "guest");
  const usual = () => isAdminUser() || currentUser().role === "secretary" || (meta().editors || []).includes(currentUser().id);
  const allowed = (key) => visible() && !viewMasked() && Perms.can(key, usual());
  const canEdit = () => allowed("duty_e");
  const canEditPlan = () => allowed("program_e");

  // patch: { lesson, note, slots: { id: {n,u} | null } }
  function save(date, patch) {
    if (!canEdit()) return;
    if (cloudOn()) {
      const data = Object.assign({}, patch, { updated: Date.now() });
      if (patch.slots) {
        data.slots = {};
        Object.keys(patch.slots).forEach((k) => { data.slots[k] = patch.slots[k] || firebase.firestore.FieldValue.delete(); });
        if (!Object.keys(data.slots).length) delete data.slots;
      }
      // без await: без интернета запись уйдёт позже, а экран обновится сразу
      ref("duty/" + date).set(data, { merge: true }).catch((e) => { console.warn(e); toast(tx("fail")); });
    } else {
      const d = local().days[date] = local().days[date] || { slots: {} };
      Object.keys(patch).forEach((k) => { if (k !== "slots") d[k] = patch[k]; });
      Object.entries(patch.slots || {}).forEach(([k, v]) => { d.slots = d.slots || {}; if (v) d.slots[k] = v; else delete d.slots[k]; });
      Data.save();
      render();
    }
  }
  function saveMeta(patch) {
    if (!isAdminUser()) return;
    if (cloudOn()) ref("dutyMeta/settings").set(patch, { merge: true }).catch((e) => { console.warn(e); toast(tx("fail")); });
    else { Object.assign(local().meta, patch); Data.save(); render(); }
  }

  /* ---------------- даты ---------------- */
  const pad = (n) => String(n).padStart(2, "0");
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => key(new Date());
  const toDate = (k) => new Date(k + "T12:00:00");
  const fmt = (k, o) => toDate(k).toLocaleDateString(locale(), o || { day: "numeric", month: "long" });
  const short = (k) => `${toDate(k).getDate()}.${pad(toDate(k).getMonth() + 1)}`;
  function nextSaturday() { const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7)); return d; }
  function quarter() {
    if (!S.q) { const d = nextSaturday(); S.q = { y: d.getFullYear(), n: Math.floor(d.getMonth() / 3) }; }
    return S.q;
  }
  function saturdays({ y, n }) {
    const out = [], d = new Date(y, n * 3, 1, 12);
    d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7));
    while (d.getMonth() < n * 3 + 3 && d.getFullYear() === y) { out.push(key(d)); d.setDate(d.getDate() + 7); }
    return out;
  }
  const inQuarter = () => { const { y, n } = quarter(); return allDates().filter((k) => toDate(k).getFullYear() === y && Math.floor(toDate(k).getMonth() / 3) === n).sort(); };

  /* ---------------- «это я» ---------------- */
  // порядок слов, мягкий знак и апострофы не важны
  const norm = (s) => String(s || "").toLowerCase().replace(/[ʼ'’ь]/g, "").replace(/ё/g, "е").split(/\s+/).filter(Boolean).sort().join(" ");
  const myKey = () => "duty_me_" + currentUser().id;
  function chosen() {
    const cloud = cloudOn() && Cloud.S.profile && Cloud.S.profile.dutyName;
    if (cloud) return cloud;
    try { return localStorage.getItem(myKey()) || ""; } catch (e) { return ""; }
  }
  function remember(name) {
    try { localStorage.setItem(myKey(), name); } catch (e) { /* не запомнится на устройстве */ }
    if (!cloudOn()) return;
    if (Cloud.S.profile) Cloud.S.profile.dutyName = name;
    Cloud.saveDutyName(name).catch((e) => console.warn(e));
    firebase.firestore().doc("users/" + currentUser().id).set({ dutyName: name }, { merge: true })
      .catch((e) => { console.warn(e); toast(tx("fail")); });
  }
  function isMe(p) {
    if (!p) return false;
    const u = currentUser();
    if (p.u && p.u === u.id) return true;
    const n = norm(p.n);
    const own = chosen();
    // имя выбрано — ищем по нему, пока не выбрано — по имени в профиле
    return own ? n === norm(own) : !p.u && n === norm(u.name);
  }
  const myRoles = (date) => roles().filter((r) => isMe(slot(date, r.id)));
  const myDates = () => allDates().filter((k) => k >= today() && myRoles(k).length).sort();

  // все имена: из графика и из списка участников
  function people(roleId) {
    const map = new Map();
    const put = (n, u, w) => {
      if (!n) return null;
      const k = norm(n), x = map.get(k) || { n, u: u || "", w: 0, away: [] };
      x.u = x.u || u || ""; x.w += w; map.set(k, x);
      return x;
    };
    Object.values(days()).forEach((d) => Object.entries(d.slots || {}).forEach(([id, p]) => put(p.n, p.u, id === roleId ? 100 : 1)));
    allUsers().filter((u) => u.role !== "guest").forEach((u) => {
      const x = put(tr(u.name), u.id, 0);
      if (x && (u.unavailable || []).length) x.away = u.unavailable;
      const y = u.dutyName && map.get(norm(u.dutyName));
      if (y && (u.unavailable || []).length) y.away = u.unavailable;
    });
    return [...map.values()].sort((a, b) => b.w - a.w || a.n.localeCompare(b.n, "uk"));
  }
  // отмечен ли человек недоступным на эту дату (в своём профиле).
  // Имя в графике («Сергій Орел») может не совпадать с именем аккаунта («Serhii Orel»),
  // поэтому для себя смотрим выбранное «это я», для остальных — ещё и u.dutyName.
  function awayOn(p, date) {
    if (!p || !p.n) return false;
    if (iAmAway(date) && isMe(p)) return true;
    return allUsers().some((u) => (u.unavailable || []).includes(date) &&
      (p.u ? u.id === p.u : [tr(u.name), u.dutyName].filter(Boolean).map(norm).includes(norm(p.n))));
  }
  const iAmAway = (date) => (currentUser().unavailable || []).includes(date);

  // выбранное имя кладём и в карточку участника, чтобы предупреждение видели другие
  let nameSynced = "";
  function syncName() {
    const m = cloudOn() && Cloud.S.member, name = chosen();
    if (!m || !name || m.dutyName === name || nameSynced === name) return;
    nameSynced = name;
    Cloud.saveDutyName(name).catch((e) => console.warn(e));
  }

  /* ---------------- отрисовка ---------------- */
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  const two = (n) => { const i = n.indexOf(" "); return i < 0 ? `<b>${esc(n)}</b>` : `<small>${esc(n.slice(0, i))}</small><b>${esc(n.slice(i + 1))}</b>`; };

  function personButton(date, r) {
    const p = slot(date, r.id), ed = canEdit();
    const away = p ? awayOn(p, date) : false;
    return `<button class="du-slot du-${r.g}${isMe(p) ? " du-me" : ""}${away ? " rs-conflict" : ""}" ${ed ? `data-action="du-pick" data-date="${date}" data-role="${esc(r.id)}"` : "disabled"}${away ? ` title="${esc(tx("away"))}"` : ""}>
      <span>${esc(rName(r))}</span><b class="${p ? "" : "du-none"}">${p ? esc(p.n) : "—"}</b>${away ? `<small class="rs-warn">⚠ ${esc(tx("away"))}</small>` : ""}</button>`;
  }

  function dayCard(date, open) {
    const d = days()[date] || {};
    const preacher = slot(date, "preacher");
    const mine = myRoles(date).length;
    const head = `<button class="du-head" data-action="du-toggle" data-date="${date}" aria-expanded="${open}">
      <span class="du-date"><b>${toDate(date).getDate()}</b><small>${esc(toDate(date).toLocaleDateString(locale(), { month: "short" }).replace(".", ""))}</small></span>
      <span class="du-sum"><b>${d.lesson ? tx("lesson") + " " + esc(d.lesson) : esc(fmt(date, { weekday: "long" }))}</b>
        <span>${esc([preacher && preacher.n, d.note].filter(Boolean).join(", ") || "—")}</span></span>
      ${mine ? `<span class="du-dot" title="${tx("yours")}"></span>` : ""}<span class="du-chev">${open ? "▴" : "▾"}</span></button>`;
    if (!open) return `<div class="du-day card${date < today() ? " du-old" : ""}">${head}</div>`;
    const list = roles();
    return `<div class="du-day du-open card">${head}
      ${d.topic ? `<p class="du-topic">«${esc(d.topic)}»</p>` : ""}
      <div class="du-grid">${list.map((r) => personButton(date, r)).join("")}</div>
      <div class="du-actions">
        <button class="btn btn-sm btn-ghost" data-action="du-share" data-date="${date}">➤ ${tx("share")}</button>
        ${canEdit() ? `<button class="btn btn-sm btn-ghost" data-action="du-lesson" data-date="${date}">✏️ ${tx("lessonEdit")}</button>` : ""}
      </div>
    </div>`;
  }

  function weekView(list) {
    const past = list.filter((k) => k < today()), future = list.filter((k) => k >= today());
    if (S.open === null && future[0]) S.open = future[0];
    const pastOpen = S.past || !future.length;
    return `${canEdit() ? `<p class="hint-text tip">${tx("edit")}</p>` : ""}
      ${past.length && future.length ? `<button class="btn btn-ghost btn-sm du-past" data-action="du-past">${pastOpen ? "▴" : "▾"} ${tx("past")} (${past.length})</button>` : ""}
      <div class="stack">${(pastOpen ? past : []).concat(future).map((k) => dayCard(k, S.open === k)).join("")}</div>`;
  }

  function tableView(list) {
    const rs = roles();
    return `<div class="du-scroll card"><table class="du-table">
      <thead><tr><th></th>${rs.map((r) => `<th class="du-${r.g}">${esc(rShort(r))}</th>`).join("")}</tr></thead>
      <tbody>${list.map((k) => {
        const d = days()[k] || {};
        return `<tr class="${k < today() ? "du-old" : ""}${k === list.find((x) => x >= today()) ? " du-next" : ""}">
          <th><button data-action="du-goto" data-date="${k}">${short(k)}${d.lesson ? `<small>№${esc(d.lesson)}</small>` : ""}</button></th>
          ${rs.map((r) => {
            const p = slot(k, r.id), hl = p && S.hl && norm(p.n) === S.hl;
            const act = canEdit() ? `data-action="du-pick" data-date="${k}" data-role="${esc(r.id)}"` : p ? `data-action="du-hl" data-name="${esc(p.n)}"` : "";
            return `<td class="${isMe(p) ? "du-me" : ""}${hl ? " du-hl" : ""}"><button ${act}>${p ? two(p.n) : "<b class='du-none'>—</b>"}${p && awayOn(p, k) ? `<small class="rs-warn" title="${esc(tx("away"))}">⚠</small>` : ""}</button></td>`;
          }).join("")}</tr>`;
      }).join("")}</tbody></table></div>
      <p class="hint-text tip">${tx("tableHint")}${canEdit() ? "" : " " + tx("tapName")}</p>`;
  }

  // что именно ушло в календарь телефона — чтобы заметить изменения
  const sentKey = () => "duty_sent_" + currentUser().id;
  const sent = () => { try { return JSON.parse(localStorage.getItem(sentKey()) || "null"); } catch (e) { return null; } };
  const signature = () => Object.fromEntries(myDates().map((k) => [k, myRoles(k).map((r) => r.id).join(",") + "|" + ((days()[k] || {}).lesson || "") + ((days()[k] || {}).topic || "")]));
  function staleInfo() {
    const old = sent();
    if (!old) return null;
    const now = signature();
    const removed = Object.keys(old).filter((k) => k >= today() && !now[k]);
    const changed = Object.keys(now).some((k) => now[k] !== old[k]);
    return removed.length || changed ? { removed } : null;
  }

  function mineView() {
    const names = people("").map((p) => p.n).sort((a, b) => a.localeCompare(b, "uk"));
    const list = myDates(), st = staleInfo();
    const auto = names.find((n) => Object.values(days()).some((d) => Object.values(d.slots || {}).some((p) => norm(p.n) === norm(n) && isMe(p))));
    const own = chosen() || auto || "";
    const who = own && !S.rename
      ? `<div class="me-row"><div class="me-text"><span class="me-label">${tx("you")}</span><b class="me-name">${esc(own)}</b></div><button class="me-change" data-action="du-rename">${tx("change")}</button></div>`
      : `<label class="me-pick"><span class="me-label">${tx("who")}</span>
        <select class="input" id="du-me"><option value="">${tx("notMe")}</option>
        ${names.map((n) => `<option value="${esc(n)}" ${norm(n) === norm(own) ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
    const roster = typeof Roster !== "undefined";
    const other = roster ? Roster.otherDuties() : "", auto2 = roster && Roster.autoCalendar();
    return `<div class="card me-card">${who}</div>
      ${st && !auto2 ? `<div class="card du-stale">${tx("stale")}${st.removed.length ? ` ${tx("removed")}: ${st.removed.map(short).join(", ")}.` : ""}</div>` : ""}
      ${list.length ? `<div class="stack">${list.map((k) => `
        <div class="card du-mine">
          <p class="du-mine-date">${esc(fmt(k))}${(days()[k] || {}).lesson ? ` <small>${tx("lesson")} ${esc((days()[k] || {}).lesson)}</small>` : ""}</p>
          ${(days()[k] || {}).topic ? `<p class="du-topic">«${esc((days()[k] || {}).topic)}»</p>` : ""}
          ${myRoles(k).map((r) => `<p class="du-tag du-${r.g}">${esc(rName(r))}</p>`).join("")}
          ${iAmAway(k) ? `<small class="rs-warn">⚠ ${esc(tx("meAway"))}</small>` : ""}
          ${auto2 && Cloud.S.member.calendarSync ? "" : `<a class="map-link" href="${esc(googleUrl(k))}" target="_blank" rel="noopener">${tx("google")}</a>`}
        </div>`).join("")}</div>
        ${auto2 ? "" : `<button class="btn btn-primary btn-full du-remind" data-action="du-ics">⏰ ${tx(st ? "update" : "remind")}</button>
        <p class="hint-text">${tx("remindHint")}</p>`}`
      : other ? "" : `<div class="card"><p class="empty-note">${tx("noMine")}</p></div>`}
      ${other}
      `;
  }

  function page() {
    syncName();
    const { y, n } = quarter();
    const list = inQuarter();
    const tab = (v) => `<button class="switch-btn ${S.view === v ? "active" : ""}" data-action="du-view" data-view="${v}">${tx(v)}</button>`;
    const empty = `<div class="card du-empty"><p class="empty-note">${tx("empty")}</p>
      ${canEdit() ? `<button class="btn btn-primary btn-full" data-action="du-create">${tx("create")}</button>
      <button class="btn btn-ghost btn-full" data-action="du-paste">${tx("paste")}</button>` : ""}</div>`;
    return `
      <div class="calendar-switch">${tab("week")}${tab("table")}${tab("mine")}${typeof Plan !== "undefined" ? tab("plan") : ""}</div>
      ${S.view === "plan" && typeof Plan !== "undefined" ? Plan.page() : S.view === "mine" ? mineView() : `
        <div class="du-quarter card">
          <button data-action="du-q" data-d="-1" aria-label="‹">‹</button>
          <b>${["I", "II", "III", "IV"][n]} ${tx("q")} ${y}</b>
          <button data-action="du-q" data-d="1" aria-label="›">›</button>
        </div>
        ${!list.length ? empty : S.view === "table" ? tableView(list) : weekView(list)}
        ${list.length && canEdit() || isAdminUser() ? `<div class="du-actions du-actions-page">
          ${list.length && canEdit() ? `<button class="btn btn-ghost" data-action="du-paste">📋 ${tx("paste")}</button>` : ""}
          ${isAdminUser() ? `<button class="btn btn-ghost" data-action="du-settings">⚙️ ${lang() === "ua" ? "Налаштувати" : "Настроить"}</button>` : ""}
        </div>` : ""}`}`;
  }

  // перерисовка не должна сбрасывать прокрутку таблицы
  function after() {
    const box = document.querySelector(".du-scroll");
    if (!box) return;
    box.scrollLeft = S.scroll;
    box.addEventListener("scroll", () => { S.scroll = box.scrollLeft; }, { passive: true });
  }

  // предупреждение внутри общей карточки «Ваше служение» (рисует rosters.js)
  function staleNote() {
    if (!visible() || !staleInfo()) return "";
    return `<button type="button" class="du-stale" data-action="du-open">${tx("stale")} <b>${tx("update")} ›</b></button>`;
  }

  /* ---------------- напоминания ---------------- */
  const startTime = () => (/^\d\d:\d\d$/.test(meta().time) ? meta().time : "10:00");
  const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  function eventOf(k) {
    const start = new Date(`${k}T${startTime()}:00`);
    const d = days()[k] || {};
    return {
      start: stamp(start), end: stamp(new Date(start.getTime() + 2 * 3600000)),
      title: "⛪ " + myRoles(k).map(rName).join(", "),
      text: [d.lesson ? tx("lesson") + " " + d.lesson : "", d.topic || "", d.note || ""].filter(Boolean).join(". "),
    };
  }
  function googleUrl(k) {
    const e = eventOf(k);
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(e.title) +
      "&dates=" + e.start + "/" + e.end + "&details=" + encodeURIComponent(e.text);
  }
  function downloadIcs() {
    const x = (s) => String(s).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
    const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//church-app//duty//UA"];
    myDates().forEach((k) => {
      const e = eventOf(k);
      lines.push("BEGIN:VEVENT", "UID:duty-" + k + "@church-app", "DTSTAMP:" + now, "SEQUENCE:" + Math.floor(Date.now() / 1000),
        "DTSTART:" + e.start, "DTEND:" + e.end, "SUMMARY:" + x(e.title), "DESCRIPTION:" + x(e.text));
      ["-P3D", "-P1D"].forEach((t0) => lines.push("BEGIN:VALARM", "TRIGGER:" + t0, "ACTION:DISPLAY", "DESCRIPTION:" + x(e.title), "END:VALARM"));
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "schedule.ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    try { localStorage.setItem(sentKey(), JSON.stringify(signature())); } catch (e) { /* без отметки */ }
  }

  /* ---------------- картинка для чата: порядок субботы сверху вниз ---------------- */
  const W = 1080, PAD = 70, LEFT = 158;
  const SERIF = 'Fraunces, Georgia, serif', SANS = 'Inter, Roboto, sans-serif';
  const INK = "#1f2440", MUTED = "#70768f", BLUE = "#3d4ea8", GREEN = "#2f8a68", CLAY = "#b7652f";
  const TINT = { [BLUE]: "#e9ebf8", [GREEN]: "#e6f2ec", [CLAY]: "#f9ede3", [MUTED]: "#f0f1f5" };
  function box(c, x, y, w, h, r, fill) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    c.closePath(); c.fillStyle = fill; c.fill();
  }

  // длинный текст уменьшаем, пока не поместится в ширину
  function write(c, text, x, y, max, size, weight, color, family) {
    c.fillStyle = color;
    do { c.font = `${weight} ${size}px ${family || SANS}`; } while (c.measureText(text).width > max && --size > 18);
    c.fillText(text, x, y, max);
  }
  function wrap(c, text, max) {
    const lines = [""];
    text.split(/\s+/).filter(Boolean).forEach((word) => {
      const i = lines.length - 1, next = lines[i] ? lines[i] + " " + word : word;
      if (lines[i] && c.measureText(next).width > max) lines.push(word); else lines[i] = next;
    });
    return lines.filter(Boolean);
  }

  // разделы субботы; свои добавленные строки попадают в «Классы»
  function sections(date) {
    const has = roles().filter((r) => slot(date, r.id));
    const one = (id) => has.filter((r) => r.id === id);
    const classes = has.filter((r) => r.g === "class");
    return [
      { title: tx("part1"), color: GREEN, wide: one("lead1"), label: () => tx("leader") },
      { title: tx("school"), color: CLAY, lesson: true, wide: one("intro"), pairs: classes, label: (r) => rName(r).replace(/^(Класс|Клас) /, "") },
      { title: tx("part2"), color: GREEN, wide: one("lead2"), label: () => tx("leader") },
      { title: tx("sermon"), color: BLUE, wide: one("preacher"), big: true },
      { title: tx("also"), color: MUTED, wide: has.filter((r) => r.g !== "class" && !["lead1", "intro", "lead2", "preacher"].includes(r.id)), label: rName },
    ].filter((x) => x.wide.length || (x.pairs || []).length || (x.lesson && ((days()[date] || {}).lesson || (days()[date] || {}).topic)));
  }

  async function picture(date) {
    const d = days()[date] || {};
    const parts = sections(date);
    const sample = "Суббота Проповідь Církev 0123456789";
    if (document.fonts) {
      await Promise.race([
        Promise.all(["600 54px Fraunces", "400 30px Inter", "700 40px Inter"].map((f) => document.fonts.load(f, sample))).catch(() => {}),
        new Promise((done) => setTimeout(done, 1500)),
      ]);
    }
    const canvas = document.createElement("canvas");
    let c = canvas.getContext("2d");
    const full = W - PAD * 2;
    c.font = `700 40px ${SANS}`;
    const topic = d.topic ? wrap(c, "«" + d.topic + "»", W - PAD - LEFT) : [];
    const lessonLabel = d.lesson ? tx("lesson") + " " + d.lesson : d.topic ? tx("lesson") : "";
    const lessonHeight = !lessonLabel ? 0 : topic.length ? 46 + topic.length * 50 + 24 : 74;
    const HEAD = 290;
    const heightOf = (p) => 62 + (p.lesson ? lessonHeight : 0) + (p.big ? p.wide.length * 112 : (p.wide.length + Math.ceil((p.pairs || []).length / 2)) * 104) + 30;
    canvas.width = W;
    canvas.height = HEAD + 56 + parts.reduce((sum, p) => sum + heightOf(p), 0) + 80;
    c = canvas.getContext("2d");
    c.textBaseline = "alphabetic";
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, canvas.height);

    // шапка: большое число, месяц и заметка
    const day = String(toDate(date).getDate());
    c.fillStyle = BLUE; c.font = `700 200px ${SANS}`; c.fillText(day, PAD, 224);
    const x = PAD + c.measureText(day).width + 40;
    const month = fmt(date).replace(/^\d+\s*/, "") + ", " + fmt(date, { weekday: "long" });
    write(c, month, x, 140, W - PAD - x, 56, 600, INK, SERIF);
    if (d.note) write(c, d.note, x, 196, W - PAD - x, 32, 400, MUTED);
    c.fillStyle = INK; c.fillRect(PAD, HEAD - 6, full, 6);

    let y = HEAD + 56;
    const person = (p, r, px, py, max) => {
      box(c, px, py, max, p.big ? 100 : 92, 18, TINT[p.color]);
      if (!p.big) write(c, p.label(r), px + 20, py + 34, max - 40, 26, 400, MUTED);
      write(c, slot(date, r.id).n, px + 20, py + (p.big ? 72 : 75), max - 40, p.big ? 60 : 38, 700, INK);
    };
    parts.forEach((p, i) => {
      if (i < parts.length - 1) { c.fillStyle = "#dfe2ef"; c.fillRect(PAD + 16, y, 5, heightOf(p)); }
      c.beginPath(); c.arc(PAD + 18, y + 18, 18, 0, Math.PI * 2); c.fillStyle = p.color; c.fill();
      write(c, p.title, LEFT, y + 30, W - PAD - LEFT, 37, 700, p.color);
      let row = y + 62;
      if (p.lesson && lessonHeight) {
        // без названия крупно пишем только номер урока
        if (!topic.length) write(c, lessonLabel, LEFT, row + 40, W - PAD - LEFT, 40, 700, INK);
        else {
          write(c, lessonLabel, LEFT, row + 26, W - PAD - LEFT, 27, 400, MUTED);
          topic.forEach((line, k) => write(c, line, LEFT, row + 70 + k * 50, W - PAD - LEFT, 40, 700, INK));
        }
        row += lessonHeight;
      }
      p.wide.forEach((r) => { person(p, r, LEFT, row, W - PAD - LEFT); row += p.big ? 112 : 104; });
      const half = (W - PAD - LEFT - 12) / 2;
      (p.pairs || []).forEach((r, k) => person(p, r, LEFT + (k % 2) * (half + 12), row + Math.floor(k / 2) * 104, half));
      y += heightOf(p);
    });
    c.textAlign = "right";
    write(c, (document.getElementById("app-title") || {}).textContent || t("appName"), W - PAD, canvas.height - 40, full, 28, 400, MUTED);
    return new Promise((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error("canvas"))), "image/png"));
  }

  // сначала показываем картинку: так человек видит, что отправляет, а окно отправки открывается по нажатию
  let shot = null;
  async function share(date) {
    if (!roles().some((r) => slot(date, r.id))) { toast(tx("nobody")); return; }
    try {
      const blob = await picture(date);
      if (shot) URL.revokeObjectURL(shot.url);
      shot = { url: URL.createObjectURL(blob), name: `grafik-${date}.png`, file: null };
      try { shot.file = new File([blob], shot.name, { type: "image/png" }); } catch (e) { /* только сохранение */ }
      const canSend = !!(shot.file && navigator.canShare && navigator.canShare({ files: [shot.file] }));
      openModal(`
        <img class="du-shot" src="${shot.url}" alt="${esc(tx("title") + ", " + fmt(date))}">
        ${canSend ? `<button class="btn btn-primary btn-full" data-action="du-send">${tx("send")}</button>` : ""}
        <button class="btn btn-ghost btn-full" data-action="du-save">${tx("keep")}</button>`);
    } catch (e) { console.warn(e); toast(tx("noShot")); }
  }
  async function send() {
    try { await navigator.share({ files: [shot.file] }); closeModal(); }
    catch (e) { if (e.name !== "AbortError") { console.warn(e); download(); } }
  }
  function download() {
    const a = document.createElement("a");
    a.href = shot.url; a.download = shot.name;
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------------- окна редактирования ---------------- */
  function pickModal(date, roleId) {
    const r = roles().find((x) => x.id === roleId);
    if (!r || !canEdit()) return;
    const cur = slot(date, roleId);
    // занят: в других строках этого графика и в графиках отделов в тот же день
    const busy = (n, u) => roles().filter((x) => x.id !== roleId && slot(date, x.id) && norm(slot(date, x.id).n) === norm(n)).map(rShort)
      .concat(typeof Roster !== "undefined" ? Roster.busyFor({ n, u: u || "" }, date).map((a) => a.where) : []).join("; ");
    openModal(`
      <h2 class="modal-title">${esc(rName(r))}</h2>
      <p class="modal-sub">${esc(fmt(date))}</p>
      <input class="input" id="du-search" placeholder="${tx("search")}" autocomplete="off" maxlength="80">
      <button class="btn btn-primary btn-full" id="du-add" data-action="du-set" data-date="${date}" data-role="${esc(roleId)}" hidden></button>
      <div class="du-people">${people(roleId).map((p) => {
        const away = (p.away || []).includes(date);
        return `<button class="du-person${cur && norm(cur.n) === norm(p.n) ? " on" : ""}${(busy(p.n, p.u) || away) ? " rs-busy" : ""}" data-action="du-set" data-date="${date}" data-role="${esc(roleId)}" data-name="${esc(p.n)}" data-uid="${esc(p.u)}">
          ${esc(p.n)}${busy(p.n, p.u) ? `<small>⚠ ${tx("already")}: ${esc(busy(p.n, p.u))}</small>` : ""}${away ? `<small>⚠ ${esc(tx("away"))}</small>` : ""}</button>`;
      }).join("")}</div>
      ${cur ? `<button class="btn btn-ghost btn-full" data-action="du-set" data-date="${date}" data-role="${esc(roleId)}" data-name="">${tx("clear")}</button>` : ""}`);
  }

  function lessonModal(date) {
    const d = days()[date] || {};
    openModal(`
      <h2 class="modal-title">${esc(fmt(date))}</h2>
      <div class="form-stack">
        <label>${tx("lesson")}<input class="input" id="du-lesson" inputmode="numeric" maxlength="10" value="${esc(d.lesson || "")}"></label>
        <label>${tx("topic")}<input class="input" id="du-topic" maxlength="120" value="${esc(d.topic || "")}"></label>
        <label>${tx("note")}<input class="input" id="du-note" maxlength="200" value="${esc(d.note || "")}"></label>
        <button class="btn btn-primary btn-full" data-action="du-lesson-save" data-date="${date}">${tx("save")}</button>
      </div>`);
  }

  function pasteModal() {
    openModal(`
      <h2 class="modal-title">${tx("paste")}</h2>
      <p class="modal-sub">${tx("pasteHint")}</p>
      <textarea class="input du-area" id="du-text" rows="8"></textarea>
      <button class="btn btn-primary btn-full" data-action="du-load">${tx("load")}</button>`);
  }

  // строки из таблицы (через Tab). Порядок столбцов как в графике общины, номер урока — третьим после даты
  function parse(text, q) {
    const cols = roles().map((r) => r.id);
    cols.splice(2, 0, "lesson");
    const known = new Map(people("").map((p) => [norm(p.n), p]));
    const out = {};
    String(text).split(/\r?\n/).forEach((line) => {
      const cells = line.split("\t").map((c) => clean(c.replace(/\s+/g, " ")));
      const m = /^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?$/.exec(cells[0]);
      if (!m || +m[2] < 1 || +m[2] > 12) return;
      const date = `${m[3] || q.y}-${pad(+m[2])}-${pad(+m[1])}`;
      if (key(toDate(date)) !== date) return;
      const day = { lesson: "", note: "", slots: {} };
      cols.forEach((id, i) => {
        let v = cells[i + 1] || "";
        if (!v || v === "-" || v === "—") return;
        if (id === "lesson") { day.lesson = v.slice(0, 10); return; }
        const extra = /\s*\(([^)]*)\)\s*$/.exec(v);
        if (extra) { day.note = extra[1]; v = v.slice(0, extra.index); }
        const p = known.get(norm(v));
        day.slots[id] = { n: v.slice(0, 80), u: (p && p.u) || "" };
      });
      out[date] = day;
    });
    return out;
  }

  // список из сообщения: строка с датой, дальше «Роль: Имя»
  const MONTHS = ["янв|січ", "фев|лют", "мар|берез", "апр|квіт", "ма[йя]|трав", "июн|черв", "июл|лип", "авг|серп", "сен|верес", "окт|жовт", "ноя|листоп", "дек|груд"];
  const ROLE_RE = [["intro", /представл/i], ["c1", /роял/i], ["c2", /центр/i], ["c3", /кухн/i], ["youth", /мол/i], ["lead2", /вед.*(2|друг|втор)/i], ["lead1", /вед/i], ["preacher", /пропов/i]];
  function lineDate(line, year) {
    let m = /(?:^|\D)(\d{1,2})\.(\d{1,2})(?:\.(\d{4}|\d{2}))?(?!\d)/.exec(line), d, mo, y;
    if (m) { d = +m[1]; mo = +m[2]; y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : year; }
    else {
      m = /(?:^|\D)(\d{1,2})\s+([а-яіїє]{3,})\s*(\d{4})?/i.exec(line);
      if (!m) return "";
      mo = MONTHS.findIndex((re) => new RegExp("^(" + re + ")", "i").test(m[2])) + 1; d = +m[1]; y = m[3] ? +m[3] : year;
    }
    if (mo < 1 || mo > 12) return "";
    const date = `${y}-${pad(mo)}-${pad(d)}`;
    return key(toDate(date)) === date ? date : "";
  }
  function parseList(text, q) {
    const out = {}, known = new Map(people("").map((p) => [norm(p.n), p]));
    let day = null;
    String(text).split(/\r?\n/).forEach((line) => {
      const at = line.indexOf(":"), label = at > 0 ? line.slice(0, at).trim() : "", value = clean(line.slice(at + 1).replace(/\s+/g, " "));
      const helper = /помі|помощ/i.test(label);
      const own = label && roles().find((r) => [r.ru, r.ua].some((n) => n && norm(n) === norm(label)));
      const hit = label && !helper && !own && ROLE_RE.find(([id, re]) => re.test(label) && roles().some((r) => r.id === id));
      const id = own ? own.id : hit ? hit[0] : "";
      if (!id && !helper) {
        const date = lineDate(line, q.y);
        if (date) day = out[date] = out[date] || { lesson: "", note: "", slots: {} };
        const lesson = /урок\D{0,4}(\d{1,2})/i.exec(line);
        if (day && lesson) day.lesson = lesson[1];
        return;
      }
      if (!day || !value || value === "-" || value === "—") return;
      if (helper && !id) { day.note = clean(`${label}: ${value}`); return; }
      const p = known.get(norm(value));
      day.slots[id] = { n: value.slice(0, 80), u: (p && p.u) || "" };
    });
    Object.keys(out).forEach((k) => { if (!Object.keys(out[k].slots).length) delete out[k]; });
    return out;
  }

  function load() {
    const text = document.getElementById("du-text").value;
    let found = parse(text, quarter());
    const asList = !Object.keys(found).length;
    if (asList) found = parseList(text, quarter());
    const dates = Object.keys(found).sort();
    if (!dates.length) { toast(tx("noRows")); return; }
    dates.forEach((date) => {
      const slots = {};
      // из списка меняем только названные роли, остальное в этой субботе не трогаем
      const old = asList ? days()[date] || {} : {};
      roles().forEach((r) => { slots[r.id] = found[date].slots[r.id] || (old.slots || {})[r.id] || null; });
      save(date, { lesson: found[date].lesson || old.lesson || "", note: found[date].note || old.note || "", slots });
    });
    const first = toDate(dates[0]);
    S.q = { y: first.getFullYear(), n: Math.floor(first.getMonth() / 3) };
    S.open = null;
    closeModal();
    render();
    toast(tx("loaded").replace("{n}", dates.length));
  }

  function settingsModal() {
    if (!isAdminUser()) return;
    const eds = meta().editors || [];
    const users = allUsers().filter((u) => !["guest", "owner", "admin", "pastor", "presbyter", "secretary"].includes(u.role));
    openModal(`
      <h2 class="modal-title">${tx("settings")}</h2>
      <div class="form-stack">
        <label>${tx("time")}<input class="input" type="time" id="du-time" value="${startTime()}"></label>
        <p class="section-subtitle">${tx("editors")}</p>
        <p class="hint-text">${tx("editorsHint")}</p>
        <div class="du-checks">${users.map((u) => `<label class="checkbox-row"><input type="checkbox" class="du-ed" value="${esc(u.id)}" ${eds.includes(u.id) ? "checked" : ""}> ${esc(tr(u.name))}</label>`).join("")}</div>
        <p class="section-subtitle">${tx("rows")}</p>
        ${roles().map((r) => `<input class="input du-row" data-id="${esc(r.id)}" maxlength="40" value="${esc(rName(r))}">`).join("")}
        <input class="input" id="du-newrow" maxlength="40" placeholder="${tx("newRow")}">
        <button class="btn btn-primary btn-full" data-action="du-settings-save">${tx("save")}</button>
      </div>`);
  }

  function saveSettings() {
    const cur = roles(), other = lang() === "ua" ? "ru" : "ua";
    // пустое название убирает строку; короткий заголовок переименованной строки = новое название
    const next = [...document.querySelectorAll(".du-row")].map((input) => {
      const r = cur.find((x) => x.id === input.dataset.id), name = clean(input.value);
      if (!name) return null;
      if (name === rName(r)) return r;
      return { id: r.id, g: r.g, [lang()]: name, [other]: r[other] || name, ["s" + lang()]: name, ["s" + other]: r["s" + other] || name };
    }).filter(Boolean);
    const extra = clean(document.getElementById("du-newrow").value);
    if (extra) next.push({ id: "r" + Date.now().toString(36), g: "class", ru: extra, ua: extra, sru: extra, sua: extra });
    saveMeta({ roles: next, time: document.getElementById("du-time").value, editors: [...document.querySelectorAll(".du-ed:checked")].map((c) => c.value) });
    closeModal();
    toast(t("savedOk"));
  }

  /* ---------------- события ---------------- */
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest('[data-action^="du-"]');
    if (!el) return;
    const { action, date, role, view, name, uid, d } = el.dataset;
    if (action === "du-view") { S.view = view; render(); }
    else if (action === "du-rename") { S.rename = true; render(); }
    else if (action === "du-q") {
      const q = quarter(), n = q.n + Number(d);
      S.q = { y: q.y + Math.floor(n / 4), n: (n + 4) % 4 };
      S.open = null; S.past = false; S.scroll = 0; render();
    }
    else if (action === "du-toggle") { S.open = S.open === date ? "" : date; render(); }
    else if (action === "du-past") { S.past = !S.past; render(); }
    else if (action === "du-goto") { S.view = "week"; S.open = date; S.past = date < today(); render(); }
    else if (action === "du-hl") { S.hl = S.hl === norm(name) ? "" : norm(name); render(); }
    else if (action === "du-open") { AppState.tab = "duty"; AppState.activeDepartment = null; S.view = "mine"; render(); }
    else if (action === "du-pick") pickModal(date, role);
    else if (action === "du-set") {
      const n = el.id === "du-add" ? clean(document.getElementById("du-search").value) : clean(name);
      const known = people(role).find((p) => norm(p.n) === norm(n));
      const clash = n && typeof Roster !== "undefined" ? Roster.busyFor({ n, u: uid || (known && known.u) || "" }, date) : [];
      if (clash.length && !window.confirm(`${tx("already")}: ${clash.map((a) => a.where).join("; ")}.\n${tx("anyway")}`)) return;
      const link = linkOf(role);
      // если имя пришло из отдела, менять нужно там же, иначе правка не будет видна
      if (link && fromDept(date, role) && !Roster.setSlot(link.dept, date, link.role, n ? { n, u: uid || (known && known.u) || "" } : null)) {
        closeModal();
        toast(lang() === "ua" ? "Це імʼя з графіка відділу «Суботня школа». Змініть його там." : "Это имя из графика отдела «Субботняя школа». Измените его там.");
        return;
      }
      closeModal();
      save(date, { slots: { [role]: n ? { n, u: uid || (known && known.u) || "" } : null } });
    }
    else if (action === "du-lesson") lessonModal(date);
    else if (action === "du-lesson-save") {
      const patch = { lesson: clean(document.getElementById("du-lesson").value), note: clean(document.getElementById("du-note").value), topic: clean(document.getElementById("du-topic").value) };
      closeModal();
      save(date, patch);
    }
    else if (action === "du-create") saturdays(quarter()).forEach((k, i) => save(k, { lesson: String(i + 1), note: "", slots: {} }));
    else if (action === "du-paste") pasteModal();
    else if (action === "du-load") load();
    else if (action === "du-share") share(date);
    else if (action === "du-send") send();
    else if (action === "du-save") download();
    else if (action === "du-ics") { downloadIcs(); render(); }
    else if (action === "du-settings") settingsModal();
    else if (action === "du-settings-save") saveSettings();
  });

  document.addEventListener("input", (ev) => {
    if (ev.target.id !== "du-search") return;
    const v = clean(ev.target.value), q = v.toLowerCase();
    let exact = false;
    document.querySelectorAll(".du-person").forEach((b) => {
      b.hidden = !!q && !b.dataset.name.toLowerCase().includes(q);
      if (norm(b.dataset.name) === norm(v)) exact = true;
    });
    const add = document.getElementById("du-add");
    add.hidden = !v || exact;
    add.textContent = `${tx("add")}: ${v}`;
  });

  document.addEventListener("change", (ev) => {
    if (ev.target.id !== "du-me") return;
    remember(ev.target.value);
    S.rename = false;
    ev.target.blur();
    render();
  });

  // для графиков отделов: кто занят в субботней школе в этот день
  function assignmentsOn(date) {
    if (!visible()) return [];
    return roles().map((r) => ({ r, p: fromDept(date, r.id) ? null : ownSlot(date, r.id) })).filter((x) => x.p && x.p.n)
      .map((x) => ({ n: x.p.n, u: x.p.u || "", me: isMe(x.p), role: x.r.id, where: tx("school") + " · " + rShort(x.r) }));
  }

  // запись имени из плана: в отдел (для классов) или в общий график; false — нет прав
  function setSlot(date, role, value) {
    const l = linkOf(role);
    if (l && (fromDept(date, role) || !canEdit())) return Roster.setSlot(l.dept, date, l.role, value);
    if (!canEdit()) return false;
    save(date, { slots: { [role]: value } });
    return true;
  }
  return { setSlot, linkOf, classSlot, classDates, isSchool: (id) => id === schoolDept(), render: page, after, staleNote, watch, clear, visible, label: () => tx("nav"), assignmentsOn, people, norm, awayOn, canEdit, canEditPlan, slotOf: slot, mineOn: (date) => (visible() ? myRoles(date).map((r) => ({ dept: "_duty", where: tx("school") + " · " + rName(r) })) : []), roleList: () => roles().map((r) => ({ id: r.id, name: rName(r) })), topicOf: (date) => (days()[date] || {}).topic || "" };
})();

/* «＋ имя из графика»: выбранное имя добавляется новой строкой в поле */
function namePicker(target) {
  if (typeof Duty === "undefined") return "";
  const names = Duty.people("").map((p) => p.n).filter(Boolean).sort((a, b) => a.localeCompare(b, "uk"));
  if (!names.length) return "";
  const title = lang() === "ua" ? "＋ Вибрати з графіка" : "＋ Выбрать из графика";
  return `<select class="input" data-name-pick="${target}" aria-label="${title}"><option value="">${title}</option>${names.map((n) => `<option>${escapeHtml(n)}</option>`).join("")}</select>`;
}
document.addEventListener("change", (e) => {
  const id = e.target.dataset && e.target.dataset.namePick;
  if (!id) return;
  const box = document.getElementById(id), name = e.target.value;
  e.target.value = "";
  if (!box || !name) return;
  const lines = box.value.split("\n").map((s) => s.trim()).filter((s) => s && s !== "?");
  if (!lines.includes(name)) lines.push(name);
  box.value = lines.join("\n");
  box.dispatchEvent(new Event("input", { bubbles: true }));
});
