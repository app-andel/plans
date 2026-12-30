/* =========================================================================
   rosters.js — графики служения в отделах (дьяконы, музыка и любые другие).
   Работает по образцу вкладки «График» (субботняя школа), но для каждого отдела
   свой набор строк, а ещё все графики связаны между собой: когда человека
   назначают на день, показывается, где он в этот день уже задействован
   (в любом отделе и в графике субботней школы), и ставится предупреждение.
   Облако: communities/{cid}/rosterDays/{отдел}_{ГГГГ-ММ-ДД}, rosterMeta/{отдел}.
   Смотрят все участники общины; меняют руководитель отдела и администраторы
   (проверяет firestore.rules).
   ========================================================================= */
const Roster = (function () {
  const L = {
    ru: { nav: "График служения", title: "График служения", empty: "На этот месяц дней ещё нет.",
      addTitle: "Добавить дни", date: "Дата", addOne: "Добавить этот день", orMonth: "Или сразу все дни месяца:", createMonth: "Создать дни: {m}",
      wd: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"], pickDays: "Выберите хотя бы один день недели", repeatDays: "Повторять по дням недели (если нужно):", badDate: "Выберите дату",
      noSlot: "—", edit: "Заметка и песни", editNote: "Заметка", note: "Заметка", songs: "Список песен", songsHint: "По одной песне в строке. Можно с тональностью: Великий Бог — G",
      delDay: "Убрать день", sureDay: "Убрать этот день из графика?", done: "Готово", save: "Сохранить", settings: "Настройки графика", rows: "Названия строк",
      newRow: "Новая строка (например, второй вход)", moreRow: "＋ Ещё строка", withSongs: "Показывать список песен в днях",
      search: "Найти или написать имя", add: "Добавить", clear: "Убрать из графика", already: "уже", anyway: "Всё равно назначить?",
      conflict: "Этот человек в этот день занят ещё:", free: "Свободен", filled: "заполнено", fail: "Не сохранилось. Проверьте права и интернет.",
      away: "отметил(а), что его/её не будет в этот день", awayHint: "Если человек отметил в профиле, что его не будет в этот день, у имени появится предупреждение.",
      hint: "Нажмите на имя или прочерк, чтобы назначить человека. Если он в этот день уже занят в другом графике, это будет показано.",
      viewHint: "Здесь график служения этого отдела.", mine: "Ваше служение", school: "Субботняя школа", clash: "Совпадения в этом дне", today: "Сегодня",
      live: "🎸 вживую", kara: "🎤 караоке", noBand: "Состав на этот день ещё не назначен", songNames: ["Песня в начале 1", "Песня в начале 2", "После субботней школы", "Начало 2 части", "Перед проповедью", "Песня в конце"], moreSong: "Ещё песня",
      tabDays: "Дни", tabCal: "Календарь", myDuty: "Моё участие", noMine: "В ближайшие три месяца вас нет в графиках.", toCal: "⏰ Добавить в календарь телефона", toCalHint: "Добавит все ваши служения с напоминанием накануне. После изменений в графике нажмите ещё раз.", noEvents: "В этот день мероприятий нет.", addHere: "➕ Создать график служения", addEvent: "📅 Создать мероприятие", library: "Список песен", libraryHint: "Вставьте все песни, по одной в строке. Потом их можно выбирать нажатием.", songSearch: "Найти или написать песню", songClear: "Убрать песню" },
    ua: { nav: "Графік служіння", title: "Графік служіння", empty: "На цей місяць днів ще немає.",
      addTitle: "Додати дні", date: "Дата", addOne: "Додати цей день", orMonth: "Або одразу всі дні місяця:", createMonth: "Створити дні: {m}",
      wd: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"], pickDays: "Оберіть хоча б один день тижня", repeatDays: "Повторювати по днях тижня (якщо потрібно):", badDate: "Оберіть дату",
      noSlot: "—", edit: "Примітка і пісні", editNote: "Примітка", note: "Примітка", songs: "Список пісень", songsHint: "По одній пісні в рядку. Можна з тональністю: Великий Бог — G",
      delDay: "Прибрати день", sureDay: "Прибрати цей день з графіка?", done: "Готово", save: "Зберегти", settings: "Налаштування графіка", rows: "Назви рядків",
      newRow: "Новий рядок (наприклад, другий вхід)", moreRow: "＋ Ще рядок", withSongs: "Показувати список пісень у днях",
      search: "Знайти або написати імʼя", add: "Додати", clear: "Прибрати з графіка", already: "вже", anyway: "Все одно призначити?",
      conflict: "Ця людина в цей день зайнята ще:", free: "Вільний", filled: "заповнено", fail: "Не збереглося. Перевірте права та інтернет.",
      away: "відзначив(ла), що його/її не буде в цей день", awayHint: "Якщо людина відзначила в профілі, що її не буде в цей день, біля імені з'явиться попередження.",
      hint: "Натисніть на імʼя або риску, щоб призначити людину. Якщо вона в цей день уже зайнята в іншому графіку, це буде показано.",
      viewHint: "Тут графік служіння цього відділу.", mine: "Ваше служіння", school: "Суботня школа", clash: "Збіги в цей день", today: "Сьогодні",
      live: "🎸 наживо", kara: "🎤 караоке", noBand: "Склад на цей день ще не призначений", songNames: ["Пісня на початок 1", "Пісня на початок 2", "Після суботньої школи", "Початок 2 частини", "Спів перед проповіддю", "Пісня на кінець"], moreSong: "Ще пісня",
      tabDays: "Дні", tabCal: "Календар", myDuty: "Моя участь", noMine: "У найближчі три місяці вас немає в графіках.", toCal: "⏰ Додати в календар телефона", toCalHint: "Додасть усі ваші служіння з нагадуванням напередодні. Після змін у графіку натисніть ще раз.", noEvents: "У цей день заходів немає.", addHere: "➕ Створити графік служіння", addEvent: "📅 Створити захід", library: "Список пісень", libraryHint: "Вставте всі пісні, по одній в рядку. Потім їх можна обирати натисканням.", songSearch: "Знайти або написати пісню", songClear: "Прибрати пісню" },
  };
  const tx = (k) => L[lang()][k];
  const locale = () => (lang() === "ua" ? "uk-UA" : "ru-RU");

  // строки по умолчанию для известных отделов; для остальных — две общие
  const R = (id, ru, ua) => ({ id, ru, ua });
  const DEFAULTS = {
    deacon: [R("door", "Вход / двери", "Вхід / двері"), R("guests", "Встреча гостей", "Зустріч гостей"), R("offering", "Сбор пожертвований", "Збір пожертв"), R("order", "Порядок в зале", "Порядок у залі")],
    music: [R("worship", "Ведущий прославления", "Ведучий прославлення"), R("vocal1", "Вокал 1", "Вокал 1"), R("vocal2", "Вокал 2", "Вокал 2"), R("keys", "Клавиши", "Клавіші"), R("guitar", "Гитара", "Гітара"), R("bass", "Бас", "Бас"), R("drums", "Барабаны", "Барабани"), R("sound", "Звук", "Звук")],
  };
  const GENERIC = [R("lead", "Ответственный", "Відповідальний"), R("helper", "Помощник", "Помічник")];

  const S = { m: null, open: {} };
  let cloudDays = {}, cloudMeta = {};

  /* ---------------- данные ---------------- */
  const clean = (v) => String(v == null ? "" : v).replace(/[<>"]/g, "").trim().slice(0, 200);
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  const local = () => { const d = Data.get(); d.rosters = d.rosters || { days: {}, meta: {} }; return d.rosters; };
  const allDays = () => (cloudOn() ? cloudDays : local().days);
  const metaOf = (deptId) => (cloudOn() ? cloudMeta : local().meta)[deptId] || {};
  const roles = (deptId) => { const m = metaOf(deptId); return Array.isArray(m.roles) && m.roles.length ? m.roles : (DEFAULTS[deptId] || GENERIC); };
  const hasSongs = (deptId) => (metaOf(deptId).songs === undefined ? deptId === "music" : !!metaOf(deptId).songs);
  const rName = (r) => r[lang()] || r.ru || r.ua || "";
  const dayOf = (deptId, date) => allDays()[deptId + "_" + date] || null;
  const rawSlot = (deptId, date, roleId) => ((((dayOf(deptId, date) || {}).slots) || {})[roleId]) || null;
  // классы субботней школы: если в отделе пусто, берём запись из общего графика.
  // Пустое имя в отделе значит «очистили» — тогда общий график не подставляем
  const shared = (deptId, date, roleId) => (typeof Duty !== "undefined" && Duty.classSlot ? Duty.classSlot(deptId, date, roleId) : null);
  const slot = (deptId, date, roleId) => { const p = rawSlot(deptId, date, roleId) || shared(deptId, date, roleId); return p && p.n ? p : null; };
  // названия песен на дату из графиков отделов (без тональности)
  const KEY_RE = /\s+[—–-]\s*[A-H](#|b|♯|♭)?(m|maj|min)?7?\s*$/;
  // песни стоят по местам (как строки с людьми): пустое место — пустая строка
  const songsOfDay = (deptId, date) => (dayOf(deptId, date) || {}).songs || [];
  const songNames = () => tx("songNames");
  const songsOn = (date) => {
    const out = songNames().map(() => "");
    (Data.get().departments || []).filter((d) => hasSongs(d.id)).forEach((d) => {
      songsOfDay(d.id, date).forEach((s, i) => { if (!out[i]) out[i] = String(s || "").replace(KEY_RE, "").trim(); });
    });
    return Array.from(out, (s) => s || "");
  };
  // список для выбора: вставленный список и всё, что уже пели
  const library = (deptId) => {
    const used = Object.values(allDays()).filter((d) => d.dept === deptId).reduce((l, d) => l.concat(d.songs || []), []);
    return [...new Set((metaOf(deptId).library || []).concat(used).filter(Boolean))];
  };
  // пометка у каждой песни: "live" (играет группа) | "kara" | ""
  const songKind = (deptId, date, i) => (slot(deptId, date, "_song" + i) || {}).v || "";
  const songKindOn = (date, i) => {
    const d = (Data.get().departments || []).find((x) => hasSongs(x.id) && songKind(x.id, date, i));
    return d ? songKind(d.id, date, i) : "";
  };
  // кто поет и играет в этот день; оператор, помощник и прочие строки не показываются
  const BAND_IDS = ["worship", "vocal1", "vocal2", "keys", "guitar", "bass", "drums"];
  const BAND_RE = /вокал|спів|пени|прославл|клав|гитар|гітар|бас|барабан|ударн|скрипк|флейт|укулел|фортеп|піан|пиан|кахон|саксоф|труб/i;
  const SKIP_RE = /звук|оператор|помощ|поміч/i;
  const inBand = (r) => (BAND_IDS.includes(r.id) || BAND_RE.test(rName(r))) && !SKIP_RE.test(rName(r));
  const bandOn = (date) => (Data.get().departments || []).filter((d) => hasSongs(d.id)).reduce((list, d) => list.concat(
    roles(d.id).filter((r) => inBand(r) && slot(d.id, date, r.id)).map((r) => ({ role: rName(r), n: slot(d.id, date, r.id).n }))), []);
  const col = (name) => firebase.firestore().collection(`communities/${Cloud.S.community.id}/${name}`);

  const visible = () => (cloudOn() ? !!Cloud.S.member : currentUser().role !== "guest");
  const canEdit = (deptId) => visible() && Dept.canManage(deptId, "roster");

  function ping() {
    const a = document.activeElement;
    if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) return;
    render();
  }
  function watch(cid) {
    const warn = (e) => console.warn("Графики отделов:", e);
    return [
      firebase.firestore().collection(`communities/${cid}/rosterDays`).onSnapshot((s) => {
        cloudDays = {}; s.docs.forEach((d) => { const x = d.data(); if (x && x.dept && x.date) cloudDays[d.id] = x; }); ping();
      }, warn),
      firebase.firestore().collection(`communities/${cid}/rosterMeta`).onSnapshot((s) => {
        cloudMeta = {}; s.docs.forEach((d) => { cloudMeta[d.id] = d.data(); }); ping();
      }, warn),
    ];
  }
  function clear() { cloudDays = {}; cloudMeta = {}; }

  // patch: { note, songs, slots: { roleId: {n,u} | null } }
  function save(deptId, date, patch) {
    if (!canEdit(deptId)) return;
    const id = deptId + "_" + date;
    if (patch.slots) {
      const slots = Object.assign({}, patch.slots);
      Object.keys(slots).forEach((k) => { if (!slots[k] && shared(deptId, date, k)) slots[k] = { n: "", u: "" }; });
      patch = Object.assign({}, patch, { slots });
    }
    if (cloudOn()) {
      const data = Object.assign({}, patch, { dept: deptId, date, updated: Date.now() });
      if (patch.slots) {
        data.slots = {};
        Object.keys(patch.slots).forEach((k) => { data.slots[k] = patch.slots[k] || firebase.firestore.FieldValue.delete(); });
        if (!Object.keys(data.slots).length) delete data.slots;
      }
      // без await: без интернета запись уйдёт позже, а экран обновится сразу
      col("rosterDays").doc(id).set(data, { merge: true }).catch((e) => { console.warn(e); toast(tx("fail")); });
    } else {
      const d = local().days[id] = local().days[id] || { dept: deptId, date, slots: {} };
      Object.keys(patch).forEach((k) => { if (k !== "slots") d[k] = patch[k]; });
      Object.entries(patch.slots || {}).forEach(([k, v]) => { d.slots = d.slots || {}; if (v) d.slots[k] = v; else delete d.slots[k]; });
      Data.save();
      render();
    }
  }
  function removeDay(deptId, date) {
    if (!canEdit(deptId)) return;
    const id = deptId + "_" + date;
    if (cloudOn()) col("rosterDays").doc(id).delete().catch((e) => { console.warn(e); toast(tx("fail")); });
    else { delete local().days[id]; Data.save(); render(); }
  }
  function saveMeta(deptId, patch) {
    if (!canEdit(deptId)) return;
    if (cloudOn()) col("rosterMeta").doc(deptId).set(patch, { merge: true }).catch((e) => { console.warn(e); toast(tx("fail")); });
    else { local().meta[deptId] = Object.assign(local().meta[deptId] || {}, patch); Data.save(); render(); }
  }

  /* ---------------- даты ---------------- */
  const pad = (n) => String(n).padStart(2, "0");
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => key(new Date());
  const toDate = (k) => new Date(k + "T12:00:00");
  const fmt = (k, o) => toDate(k).toLocaleDateString(locale(), o || { day: "numeric", month: "long" });
  function month() { if (!S.m) { const d = new Date(); S.m = { y: d.getFullYear(), m: d.getMonth() }; } return S.m; }
  const monthLabel = () => { const { y, m } = month(); const s = new Date(y, m, 1, 12).toLocaleDateString(locale(), { month: "long", year: "numeric" }); return s.charAt(0).toUpperCase() + s.slice(1); };
  function monthDays(deptId) {
    const { y, m } = month(), pre = `${y}-${pad(m + 1)}-`;
    const out = new Set(Object.values(allDays()).filter((d) => d.dept === deptId && String(d.date).startsWith(pre)).map((d) => d.date));
    if (typeof Duty !== "undefined" && Duty.classDates) Duty.classDates(deptId).forEach((k) => { if (k.startsWith(pre)) out.add(k); });
    return [...out].sort();
  }

  /* ---------------- кто где занят (между всеми графиками) ---------------- */
  const norm = (s) => (typeof Duty !== "undefined" && Duty.norm ? Duty.norm(s) : String(s || "").toLowerCase().trim());
  const same = (a, b) => !!((a.u && b.u && a.u === b.u) || (a.n && b.n && norm(a.n) === norm(b.n)));
  function deptShort(id) {
    const dep = typeof deptById === "function" ? deptById(id) : null;
    const name = dep ? (shown(dep) || dep).name || id : id;
    return ((dep && dep.icon) ? dep.icon + " " : "") + String(name).replace(/\s*\(.*?\)\s*/g, " ").trim();
  }
  // все назначения на день: из графиков всех отделов и из графика субботней школы
  function assignmentsOn(date) {
    const out = [];
    Object.values(allDays()).forEach((d) => {
      if (d.date !== date) return;
      const ro = roles(d.dept);
      Object.entries(d.slots || {}).forEach(([rid, p]) => {
        if (!p || !p.n) return;
        const r = ro.find((x) => x.id === rid);
        out.push({ n: p.n, u: p.u || "", dept: d.dept, role: rid, where: deptShort(d.dept) + " · " + (r ? rName(r) : rid) });
      });
    });
    if (typeof Duty !== "undefined" && Duty.assignmentsOn) Duty.assignmentsOn(date).forEach((a) => out.push(Object.assign({ dept: "_duty" }, a)));
    return out;
  }
  // где человек занят в этот день; skip — ячейка, которую сейчас меняем
  function busyFor(person, date, skip) {
    return assignmentsOn(date).filter((a) => same(a, person) && !(skip && a.dept === skip.dept && a.role === skip.role));
  }

  /* ---------------- люди ---------------- */
  function people(deptId, roleId) {
    const map = new Map();
    const put = (n, u, w) => {
      if (!n) return null;
      const k = norm(n), x = map.get(k) || { n, u: u || "", w: 0, team: false, away: [] };
      x.u = x.u || u || ""; x.w += w; map.set(k, x);
      return x;
    };
    allUsers().filter((u) => u.role !== "guest").forEach((u) => {
      const x = put(tr(u.name), u.id, 0);
      if (x) {
        if ((u.departments || []).includes(deptId)) x.team = true;
        if ((u.unavailable || []).length) x.away = u.unavailable;
      }
    });
    const aliases = allUsers().filter((u) => u.dutyName && (u.unavailable || []).length);
    Object.values(allDays()).forEach((d) => Object.entries(d.slots || {}).forEach(([rid, p]) => p && put(p.n, p.u, d.dept === deptId ? (rid === roleId ? 50 : 5) : 0)));
    if (typeof Duty !== "undefined" && Duty.people) Duty.people("").forEach((p) => put(p.n, p.u, 0));
    aliases.forEach((u) => { const x = map.get(norm(u.dutyName)); if (x) x.away = u.unavailable; });
    return [...map.values()];
  }
  function isMe(p) {
    if (!p) return false;
    if (p.me) return true; // отметка из графика субботней школы (там можно выбрать «своё имя»)
    const u = currentUser();
    return !!((p.u && p.u === u.id) || (!p.u && u.name && norm(p.n) === norm(u.name)));
  }

  /* ---------------- отрисовка ---------------- */
  // отмечен ли человек недоступным на эту дату (в своём профиле)
  function awayOn(p, date) {
    if (typeof Duty !== "undefined") return Duty.awayOn(p, date);
    if (!p || !p.n) return false;
    const u = allUsers().find((x) => (p.u && x.id === p.u) || (!p.u && norm(tr(x.name)) === norm(p.n)));
    return !!(u && (u.unavailable || []).includes(date));
  }
  function slotButton(deptId, date, r, asg) {
    const p = slot(deptId, date, r.id), ed = canEdit(deptId);
    const clash = p ? asg.filter((a) => same(a, p) && !(a.dept === deptId && a.role === r.id)) : [];
    const away = p ? awayOn(p, date) : false;
    const warn = clash.length || away;
    const titleParts = [clash.length ? tx("conflict") + " " + clash.map((a) => a.where).join("; ") : "", away ? tx("away") : ""].filter(Boolean);
    return `<button class="du-slot du-class${isMe(p) ? " du-me" : ""}${warn ? " rs-conflict" : ""}" ${ed ? `data-action="rs-pick" data-dept="${esc(deptId)}" data-date="${date}" data-role="${esc(r.id)}"` : "disabled"}${titleParts.length ? ` title="${esc(titleParts.join(" · "))}"` : ""}>
      <span>${esc(rName(r))}</span><b class="${p ? "" : "du-none"}">${p ? esc(p.n) : tx("noSlot")}</b>${clash.length ? `<small class="rs-warn">⚠ ${esc(clash.map((a) => a.where).join("; "))}</small>` : ""}${away ? `<small class="rs-warn">⚠ ${esc(tx("away"))}</small>` : ""}</button>`;
  }

  function dayCard(deptId, date, open) {
    const d = dayOf(deptId, date) || {};
    const ro = roles(deptId), asg = assignmentsOn(date);
    const filled = ro.filter((r) => slot(deptId, date, r.id)).length;
    const clashes = ro.filter((r) => { const p = slot(deptId, date, r.id); return p && (asg.some((a) => same(a, p) && !(a.dept === deptId && a.role === r.id)) || awayOn(p, date)); }).length;
    const mine = ro.some((r) => isMe(slot(deptId, date, r.id)));
    const head = `<button class="du-head" data-action="rs-toggle" data-dept="${esc(deptId)}" data-date="${date}" aria-expanded="${open}">
      <span class="du-date"><b>${toDate(date).getDate()}</b><small>${esc(toDate(date).toLocaleDateString(locale(), { month: "short" }).replace(".", ""))}</small></span>
      <span class="du-sum"><b>${esc(fmt(date, { weekday: "long" }))}</b><span>${filled}/${ro.length} ${tx("filled")}${d.note ? " · " + esc(d.note) : ""}</span></span>
      ${clashes ? `<span class="rs-badge" title="${esc(tx("clash"))}">⚠ ${clashes}</span>` : ""}${mine ? `<span class="du-dot"></span>` : ""}<span class="du-chev">${open ? "▴" : "▾"}</span></button>`;
    if (!open) return `<div class="du-day card${date < today() ? " du-old" : ""}">${head}</div>`;
    const songs = Array.isArray(d.songs) ? d.songs : [];
    const places = Array.from({ length: Math.max(songNames().length, songs.length) }, (_, i) => i);
    const songButton = (i) => `<button class="du-slot du-class" ${canEdit(deptId) ? `data-action="rs-song" data-dept="${esc(deptId)}" data-date="${date}" data-i="${i}"` : "disabled"}>
      <span>${esc(songNames()[i] || tx("moreSong"))}${songKind(deptId, date, i) ? " · " + tx(songKind(deptId, date, i)) : ""}</span><b class="${songs[i] ? "" : "du-none"}">${songs[i] ? esc(songs[i]) : tx("noSlot")}</b></button>`;
    return `<div class="du-day du-open card">${head}
      <div class="du-grid">${ro.map((r) => slotButton(deptId, date, r, asg)).join("")}</div>
      ${hasSongs(deptId) ? `<h3 class="section-subtitle rs-songs-title">🎼 ${tx("songs")}</h3>
        <div class="du-grid">${places.filter((i) => canEdit(deptId) || songs[i]).map(songButton).join("")}</div>` : ""}
      ${canEdit(deptId) ? `<div class="du-actions"><button class="btn btn-sm btn-ghost" data-action="rs-edit" data-dept="${esc(deptId)}" data-date="${date}">✏️ ${tx("editNote")}</button>
        <button class="btn btn-sm btn-ghost" data-action="rs-del" data-dept="${esc(deptId)}" data-date="${date}">🗑 ${tx("delDay")}</button>
        <button class="btn btn-ghost" data-action="rs-settings" data-dept="${esc(deptId)}">⚙️ ${lang() === "ua" ? "Налаштувати" : "Настроить"}</button></div>` : ""}
    </div>`;
  }

  /* ---------------- календарь отдела и моё участие ---------------- */
  // только мероприятия этого отдела, доступные этому человеку (общие — в общем календаре)
  function monthEvents(deptId) {
    const { y, m } = month(), first = key(new Date(y, m, 1, 12)), last = key(new Date(y, m + 1, 0, 12)), map = {};
    Dept.events().filter((e) => e.department === deptId && canSeeVisibility(e.visibility)).forEach((e) => {
      const dates = Repeat.isRepeating(e) ? Repeat.dates(e, first, 45) : [e.date];
      dates.filter((d) => d >= first && d <= last).forEach((d) => { (map[d] = map[d] || []).push(e); });
    });
    return map;
  }
  // мои роли на три месяца вперёд из всех графиков
  function myDuties() {
    const out = [], d = new Date();
    for (let i = 0; i < 92; i++) {
      const k = key(d); d.setDate(d.getDate() + 1);
      const mine = assignmentsOn(k).filter(isMe);
      if (mine.length) out.push({ k, mine });
    }
    return out;
  }
  // при автосинхронизации (google-sync/RosterSync.gs) файл скачивать не нужно
  // в отделе — только участие в нём; всё вместе — на главной и в «Графике»
  const inDept = (a, deptId) => a.dept === deptId || (a.dept === "_duty" && typeof Duty !== "undefined" && !!Duty.isSchool && Duty.isSchool(deptId));
  const dutyList = (list) => list.map(({ k, mine }) => `<div class="rs-mine-day"><p class="rs-mine-date">${esc(fmt(k, { weekday: "short", day: "numeric", month: "long" }))}</p>
    ${mine.map((a) => `<p class="du-tag du-class">${esc(a.where)}</p>`).join("")}</div>`).join("");
  // вкладка «Графік → Моє»: служения в отделах (субботнюю школу и проповедь там показывает сам график)
  function otherDuties() {
    const list = myDuties().map((x) => ({ k: x.k, mine: x.mine.filter((a) => a.dept !== "_duty") })).filter((x) => x.mine.length);
    return list.length ? `<section class="card rs-mine"><h2 class="section-title">${tx("nav") === "График" ? "Служение в отделах" : "Служіння у відділах"}</h2>${dutyList(list)}</section>` : "";
  }
  const autoCalendar = () => !!(window.FIREBASE_CONFIG || {}).rosterCalendar && cloudOn() && !!Cloud.S.member;
  const eventRow = (e) => `<div data-ep-wrap><p><b>${esc(e.time || "")}</b> ${esc(loc(e, "title"))}</p>${Dept.eventButtons(e)}</div>`;
  function calendarView(deptId) {
    const { y, m } = month(), events = monthEvents(deptId), duties = myDuties().map((x) => ({ k: x.k, mine: x.mine.filter((a) => inDept(a, deptId)) })).filter((x) => x.mine.length);
    const mineOn = (k) => assignmentsOn(k).filter((a) => isMe(a) && inDept(a, deptId));
    let cells = "";
    for (let i = 0; i < (new Date(y, m, 1).getDay() + 6) % 7; i++) cells += `<span class="cal-cell cal-empty"></span>`;
    for (let n = 1; n <= new Date(y, m + 1, 0).getDate(); n++) {
      const k = key(new Date(y, m, n, 12));
      cells += `<button class="cal-cell${mineOn(k).length ? " rs-cal-mine" : ""}${k === today() ? " cal-today" : ""}${k === S.day ? " cal-selected" : ""}" data-action="rs-day" data-date="${k}">
        <span class="cal-num">${n}</span><span class="cal-dots">${events[k] || dayOf(deptId, k) ? "<i></i>" : ""}</span></button>`;
    }
    // окно дня — только когда в нём что-то есть
    const picked = S.day ? events[S.day] || [] : [];
    const school = S.day ? mineOn(S.day).filter((a) => a.dept === "_duty") : [];
    const day = picked.length || school.length ? `<div class="card rs-cal-info"><h3 class="section-subtitle">${esc(fmt(S.day, { weekday: "long", day: "numeric", month: "long" }))}</h3>
      ${picked.map(eventRow).join("")}
      ${school.map((a) => `<p class="du-tag du-class">${esc(a.where)}</p>`).join("")}</div>` : "";
    const ed = canEdit(deptId);
    // выбранный день: состав (и песни) заполняются прямо здесь; мероприятие создаётся от этого отдела
    const tools = !S.day ? "" : `${dayOf(deptId, S.day) ? dayCard(deptId, S.day, true)
      : ed ? `<button class="btn btn-primary btn-full" data-action="rs-cal-add" data-dept="${esc(deptId)}" data-date="${S.day}">${tx("addHere")}</button>` : ""}
      ${Dept.canManage(deptId, "events") ? `<button class="btn btn-ghost btn-full" data-action="dp-event" data-dept="${esc(deptId)}" data-date="${S.day}">${tx("addEvent")}</button>` : ""}`;
    return `<div class="card rs-cal"><div class="cal-grid">${tx("wd").map((w) => `<span class="rs-cal-wd">${w}</span>`).join("")}${cells}</div></div>
      ${day}
      ${tools}
      ${duties.length ? `<section class="card rs-mine"><h2 class="section-title">${tx("myDuty")}</h2>${dutyList(duties)}</section>` : ""}`;
  }
  // весь день без времени: точное время служения в графиках не записано
  function icsText() {
    const x = (s) => String(s).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
    const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//church-app//roster//UA"];
    myDuties().forEach(({ k, mine }) => {
      const next = toDate(k); next.setDate(next.getDate() + 1);
      const title = "⛪ " + mine.map((a) => a.where).join("; ");
      lines.push("BEGIN:VEVENT", `UID:roster-${k}-${currentUser().id}@church-app`, "DTSTAMP:" + stamp, "SEQUENCE:" + Math.floor(Date.now() / 1000),
        "DTSTART;VALUE=DATE:" + k.replace(/-/g, ""), "DTEND;VALUE=DATE:" + key(next).replace(/-/g, ""), "SUMMARY:" + x(title),
        "BEGIN:VALARM", "TRIGGER:-PT6H", "ACTION:DISPLAY", "DESCRIPTION:" + x(title), "END:VALARM", "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
  }
  function downloadIcs() {
    const url = URL.createObjectURL(new Blob([icsText()], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "my-service.ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  function page(deptId) {
    if (!visible()) return "";
    const switcher = `<div class="calendar-switch">${[["days", "tabDays"], ["cal", "tabCal"]].map(([v, l]) => `<button class="switch-btn ${(S.view || "days") === v ? "active" : ""}" data-action="rs-view" data-view="${v}">${tx(l)}</button>`).join("")}</div>`;
    const list = monthDays(deptId), ed = canEdit(deptId);
    const up = list.find((k) => k >= today()) || list[0];
    if (S.open[deptId] === undefined) S.open[deptId] = up || "";
    const nav = `${switcher}
      <div class="du-quarter card">
        <button data-action="rs-month" data-d="-1" aria-label="‹">‹</button><b>${esc(monthLabel())}</b><button data-action="rs-month" data-d="1" aria-label="›">›</button>
      </div>`;
    if (S.view === "cal") return nav + calendarView(deptId);
    const events = monthEvents(deptId);
    const dates = [...new Set(list.concat(Object.keys(events)))].sort();
    const item = (k) => {
      const card = dayOf(deptId, k) ? dayCard(deptId, k, S.open[deptId] === k) : "";
      if (!events[k]) return card;
      return `${card}<div class="card rs-cal-info"><h3 class="section-subtitle">${esc(fmt(k, { weekday: "long", day: "numeric", month: "long" }))}</h3>${events[k].map(eventRow).join("")}</div>`;
    };
    return `${nav}
      <p class="hint-text tip">${tx(ed ? "hint" : "viewHint")}</p>
      ${dates.length ? `<div class="stack">${dates.map(item).join("")}</div>`
        : `<div class="card du-empty"><p class="empty-note">${tx("empty")}</p></div>`}`;
  }

  // карточка на главной: все мои роли за ближайшие 2 недели из всех графиков (отделы и субботняя школа)
  function homeCard() {
    if (!visible()) return "";
    const out = [], d = new Date();
    // на главной — только ближайшие 6 дней (сегодня и ещё 6)
    for (let i = 0; i <= 6 && out.length < 4; i++) {
      const k = key(d); d.setDate(d.getDate() + 1);
      const mine = assignmentsOn(k).filter(isMe);
      if (mine.length) out.push({ k, mine });
    }
    const note = typeof Duty !== "undefined" && Duty.staleNote ? Duty.staleNote() : "";
    if (!out.length && !note) return "";
    const ua = lang() === "ua";
    const when = (k) => {
      const n = Math.round((new Date(k + "T12:00") - new Date(today() + "T12:00")) / 86400000);
      if (n === 0) return tx("today").toLowerCase();
      if (n === 1) return "завтра";
      return "через " + n + (n < 5 ? (ua ? " дні" : " дня") : (ua ? " днів" : " дней"));
    };
    return `<section class="card rs-mine rs-duty">
      <div class="rs-duty-head"><h2>${tx("mine")}</h2></div>
      ${out.map(({ k, mine }) => `<div class="rs-duty-day">
        <div class="rs-duty-date"><b>${new Date(k + "T12:00").getDate()}</b><span>${esc(fmt(k, { day: "numeric", month: "short" }).replace(/[\d.]/g, "").trim())}</span></div>
        <div class="rs-duty-info">
          <p class="rs-duty-when">${esc(fmt(k, { weekday: "long" }))} · ${when(k)}</p>
          ${mine.map((a) => `<p class="rs-duty-role">${esc(a.where)}</p>`).join("")}
          ${(currentUser().unavailable || []).includes(k) ? `<small class="rs-warn">⚠ ${ua ? "Вас не буде в цей день — потрібна заміна" : "Вас не будет в этот день — нужна замена"}</small>` : ""}
        </div></div>`).join("")}
      ${note}
    </section>`;
  }

  /* ---------------- окна ---------------- */
  function pickModal(deptId, date, roleId) {
    const r = roles(deptId).find((x) => x.id === roleId);
    if (!r || !canEdit(deptId)) return;
    const cur = slot(deptId, date, roleId), asg = assignmentsOn(date), skip = { dept: deptId, role: roleId };
    const rows = people(deptId, roleId).map((p) => Object.assign(p, {
      busy: asg.filter((a) => same(a, p) && !(a.dept === skip.dept && a.role === skip.role)),
      away: (p.away || []).includes(date),
    }));
    rows.sort((a, b) => ((a.busy.length || a.away) ? 1 : 0) - ((b.busy.length || b.away) ? 1 : 0) || (a.team ? 0 : 1) - (b.team ? 0 : 1) || b.w - a.w || a.n.localeCompare(b.n, "uk"));
    openModal(`
      <h2 class="modal-title">${esc(rName(r))}</h2>
      <p class="modal-sub">${esc(fmt(date, { weekday: "long", day: "numeric", month: "long" }))} · ${esc(deptShort(deptId))}</p>
      <input class="input" id="rs-search" placeholder="${tx("search")}" autocomplete="off" maxlength="80">
      <button class="btn btn-primary btn-full" id="rs-add-name" data-action="rs-set" data-dept="${esc(deptId)}" data-date="${date}" data-role="${esc(roleId)}" hidden></button>
      <div class="du-people">${rows.map((p) => `
        <button class="du-person rs-person${cur && norm(cur.n) === norm(p.n) ? " on" : ""}${(p.busy.length || p.away) ? " rs-busy" : ""}" data-action="rs-set" data-dept="${esc(deptId)}" data-date="${date}" data-role="${esc(roleId)}" data-name="${esc(p.n)}" data-uid="${esc(p.u)}">
          ${esc(p.n)}${p.busy.length ? `<small>⚠ ${tx("already")}: ${esc(p.busy.map((a) => a.where).join("; "))}</small>` : ""}${p.away ? `<small>⚠ ${esc(p.n)} ${tx("away")}</small>` : ""}</button>`).join("")}</div>
      ${cur ? `<button class="btn btn-ghost btn-full" data-action="rs-set" data-dept="${esc(deptId)}" data-date="${date}" data-role="${esc(roleId)}" data-name="">${tx("clear")}</button>` : ""}`);
  }

  function editModal(deptId, date) {
    const d = dayOf(deptId, date) || {};
    openModal(`
      <h2 class="modal-title">${esc(fmt(date))}</h2>
      <div class="form-stack">
        <label>${tx("note")}<input class="input" id="rs-note" maxlength="200" value="${esc(d.note || "")}"></label>
        <button class="btn btn-primary btn-full" data-action="rs-edit-save" data-dept="${esc(deptId)}" data-date="${date}">${tx("save")}</button>
      </div>`);
  }

  function songModal(deptId, date, i) {
    if (!canEdit(deptId)) return;
    const cur = songsOfDay(deptId, date)[i] || "";
    const attr = `data-action="rs-song-set" data-dept="${esc(deptId)}" data-date="${date}" data-i="${i}"`;
    openModal(`
      <h2 class="modal-title">${esc(songNames()[i] || tx("moreSong"))}</h2>
      <p class="modal-sub">${esc(fmt(date, { weekday: "long", day: "numeric", month: "long" }))}</p>
      <div class="rs-mode">${["live", "kara"].map((v) => `<button type="button" class="btn btn-sm ${songKind(deptId, date, i) === v ? "btn-primary" : "btn-ghost"}" data-action="rs-kind" data-dept="${esc(deptId)}" data-date="${date}" data-i="${i}" data-v="${v}" aria-pressed="${songKind(deptId, date, i) === v}">${tx(v)}</button>`).join("")}</div>
      <input class="input" id="rs-song-search" placeholder="${tx("songSearch")}" autocomplete="off" maxlength="120">
      <button class="btn btn-primary btn-full" id="rs-song-add" ${attr} hidden></button>
      <div class="du-people">${library(deptId).sort((a, b) => a.localeCompare(b, "uk", { numeric: true })).map((s) =>
        `<button class="du-person rs-song${s === cur ? " on" : ""}" ${attr} data-name="${esc(s)}">${esc(s)}</button>`).join("")}</div>
      ${cur ? `<button class="btn btn-ghost btn-full" ${attr} data-name="">${tx("songClear")}</button>` : ""}`);
  }

  function setSong(deptId, date, i, value) {
    const old = songsOfDay(deptId, date);
    const next = Array.from({ length: Math.max(old.length, i + 1) }, (_, k) => old[k] || "");
    next[i] = value;
    save(deptId, date, { songs: next });
  }

  const canLibrary = (deptId) => hasSongs(deptId) && canEdit(deptId) && Dept.canManage(deptId);
  function libraryModal(deptId) {
    if (!canLibrary(deptId)) return;
    openModal(`
      <h2 class="modal-title">${tx("library")}</h2>
      <p class="modal-sub">${tx("libraryHint")}</p>
      <textarea class="input" id="rs-lib" rows="12">${esc(library(deptId).join("\n"))}</textarea>
      <button class="btn btn-primary btn-full" data-action="rs-library-save" data-dept="${esc(deptId)}">${tx("save")}</button>`);
  }

  function settingsModal(deptId) {
    if (!canEdit(deptId)) return;
    openModal(`
      <h2 class="modal-title">${tx("settings")}</h2>
      <p class="modal-sub">${esc(deptShort(deptId))}</p>
      <div class="form-stack">
        <p class="section-subtitle">${tx("rows")}</p>
        <div id="rs-rows">${roles(deptId).map((r) => `<input class="input rs-row" data-id="${esc(r.id)}" maxlength="40" value="${esc(rName(r))}">`).join("")}
          <input class="input rs-row-new" maxlength="40" placeholder="${tx("newRow")}"></div>
        <button class="btn btn-ghost btn-full" data-action="rs-row-more">${tx("moreRow")}</button>
        <label class="checkbox-row"><input type="checkbox" id="rs-songs-on" ${hasSongs(deptId) ? "checked" : ""}> ${tx("withSongs")}</label>
        <button class="btn btn-primary btn-full" data-action="rs-settings-save" data-dept="${esc(deptId)}">${tx("save")}</button>
        <p class="section-subtitle">${tx("repeatDays")}</p>
        <div class="rs-wd">${[1, 2, 3, 4, 5, 6, 0].map((wd, i) => `<label class="rs-chip"><input type="checkbox" class="rs-wdc" value="${wd}"> ${tx("wd")[i]}</label>`).join("")}</div>
        <button class="btn btn-ghost btn-full" data-action="rs-add-month" data-dept="${esc(deptId)}">${tx("createMonth").replace("{m}", esc(monthLabel()))}</button>
        ${canLibrary(deptId) ? `<button class="btn btn-ghost btn-full" data-action="rs-library" data-dept="${esc(deptId)}">🎼 ${tx("library")}</button>` : ""}
      </div>`);
  }

  function saveSettings(deptId) {
    const cur = roles(deptId), other = lang() === "ua" ? "ru" : "ua";
    // пустое название убирает строку
    const next = [...document.querySelectorAll(".rs-row")].map((input) => {
      const r = cur.find((x) => x.id === input.dataset.id), name = clean(input.value);
      if (!name || !r) return null;
      if (name === rName(r)) return r;
      return { id: r.id, [lang()]: name, [other]: r[other] || name };
    }).filter(Boolean);
    [...document.querySelectorAll(".rs-row-new")].forEach((input, i) => {
      const name = clean(input.value);
      if (name) next.push({ id: "r" + Date.now().toString(36) + i, ru: name, ua: name });
    });
    saveMeta(deptId, { roles: next, songs: !!document.getElementById("rs-songs-on").checked });
    closeModal();
    toast(t("savedOk"));
  }

  /* ---------------- события ---------------- */
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest('[data-action^="rs-"]');
    if (!el) return;
    const { action, dept, date, role, name, uid, d } = el.dataset;
    if (action === "rs-month") {
      const m = month(), n = m.m + Number(d);
      S.m = { y: m.y + Math.floor(n / 12), m: (n + 12) % 12 };
      S.open = {}; S.day = ""; render();
    }
    else if (action === "rs-view") { S.view = el.dataset.view; render(); }
    else if (action === "rs-day") { S.day = date; render(); }
    else if (action === "rs-ics") downloadIcs();
    else if (action === "rs-toggle") { S.open[dept] = S.open[dept] === date ? "" : date; render(); }
    else if (action === "rs-cal-add") { if (!dayOf(dept, date)) save(dept, date, { slots: {} }); render(); }
    else if (action === "rs-add-month") {
      const wds = [...document.querySelectorAll(".rs-wdc:checked")].map((c) => Number(c.value));
      if (!wds.length) { toast(tx("pickDays")); return; }
      const { y, m } = month(), dt = new Date(y, m, 1, 12);
      while (dt.getMonth() === m) {
        const k = key(dt);
        if (wds.includes(dt.getDay()) && !dayOf(dept, k)) { save(dept, k, { slots: {} }); }
        dt.setDate(dt.getDate() + 1);
      }
      S.open[dept] = undefined;
      closeModal();
    }
    else if (action === "rs-pick") pickModal(dept, date, role);
    else if (action === "rs-set") {
      const n = el.id === "rs-add-name" ? clean(document.getElementById("rs-search").value) : clean(name);
      const known = people(dept, role).find((p) => norm(p.n) === norm(n));
      const person = n ? { n, u: uid || (known && known.u) || "" } : null;
      if (person) {
        const clash = busyFor(person, date, { dept, role });
        if (clash.length && !window.confirm(`${tx("already")}: ${clash.map((a) => a.where).join("; ")}.\n${tx("anyway")}`)) return;
      }
      closeModal();
      save(dept, date, { slots: { [role]: person } });
    }
    else if (action === "rs-edit") editModal(dept, date);
    else if (action === "rs-kind") {
      const i = el.dataset.i, v = songKind(dept, date, i) === el.dataset.v ? "" : el.dataset.v;
      el.parentNode.querySelectorAll("button").forEach((b) => { const on = b === el && !!v; b.classList.toggle("btn-primary", on); b.classList.toggle("btn-ghost", !on); b.setAttribute("aria-pressed", String(on)); });
      save(dept, date, { slots: { ["_song" + i]: v ? { v } : null } });
    }
    else if (action === "rs-song") songModal(dept, date, Number(el.dataset.i));
    else if (action === "rs-song-set") {
      const value = clean(el.id === "rs-song-add" ? document.getElementById("rs-song-search").value : name);
      closeModal();
      setSong(dept, date, Number(el.dataset.i), value);
    }
    else if (action === "rs-library") libraryModal(dept);
    else if (action === "rs-library-save") {
      const list = [...new Set(document.getElementById("rs-lib").value.split("\n").map(clean).filter(Boolean))].slice(0, 1000);
      closeModal();
      saveMeta(dept, { library: list });
      toast(t("savedOk"));
    }
    else if (action === "rs-edit-save") {
      const patch = { note: clean(document.getElementById("rs-note").value) };
      closeModal();
      save(dept, date, patch);
    }
    else if (action === "rs-del") { if (window.confirm(tx("sureDay"))) removeDay(dept, date); }
    else if (action === "rs-settings") settingsModal(dept);
    else if (action === "rs-row-more") {
      const box = document.getElementById("rs-rows");
      if (box) { const i = document.createElement("input"); i.className = "input rs-row-new"; i.maxLength = 40; i.placeholder = tx("newRow"); box.appendChild(i); i.focus(); }
    }
    else if (action === "rs-settings-save") saveSettings(dept);
  });

  document.addEventListener("input", (ev) => {
    if (ev.target.id === "rs-song-search") {
      const v = clean(ev.target.value), q = v.toLowerCase();
      let exact = false;
      document.querySelectorAll(".rs-song").forEach((b) => {
        b.hidden = !!q && !b.dataset.name.toLowerCase().includes(q);
        if (b.dataset.name.toLowerCase() === q) exact = true;
      });
      const add = document.getElementById("rs-song-add");
      add.hidden = !v || exact;
      add.textContent = `${tx("add")}: ${v}`;
      return;
    }
    if (ev.target.id !== "rs-search") return;
    const v = clean(ev.target.value), q = v.toLowerCase();
    let exact = false;
    document.querySelectorAll(".rs-person").forEach((b) => {
      b.hidden = !!q && !b.dataset.name.toLowerCase().includes(q);
      if (norm(b.dataset.name) === norm(v)) exact = true;
    });
    const add = document.getElementById("rs-add-name");
    add.hidden = !v || exact;
    add.textContent = `${tx("add")}: ${v}`;
  });

  const datesOf = (deptId) => Object.values(allDays()).filter((d) => d.dept === deptId).map((d) => d.date);
  // правка из общего графика субботней школы пишется в график отдела
  const setSlot = (deptId, date, roleId, value) => { if (!canEdit(deptId)) return false; save(deptId, date, { slots: { [roleId]: value } }); return true; };
  /* ---- напоминание руководителю отдела: в плане служения на субботу не заполнено то, за что отвечает отдел ---- */
  // Показывается за неделю (с воскресенья по саму субботу) и пропадает, когда всё заполнено.
  function fillReminder() {
    const u = currentUser();
    // роль у человека одна: администратор, который сам ведёт отдел, отмечен в его команде («Люди»)
    const admin = isAdminUser();
    if (!visible() || (u.role !== "leader" && !admin) || typeof Plan === "undefined") return "";
    const team = admin && cloudOn() ? (Cloud.S.member.teams || []) : [];
    const mine = Array.from(new Set((u.departments || []).concat(team)));
    const sat = new Date();
    sat.setDate(sat.getDate() + ((6 - sat.getDay() + 7) % 7));
    const date = key(sat), all = Plan.missing(date), ua = lang() === "ua";
    return mine.filter((id) => canEdit(id)).map((id) => {
      // песни спрашиваем с отдела, в графике которого они ведутся
      const list = all.filter((m) => (m.songs ? hasSongs(id) : m.dept === id));
      if (!list.length) return "";
      return `<section class="card rs-mine rs-fill">
        <h2 class="section-title">${ua ? "Заповніть графік" : "Заполните график"}</h2>
        <p class="rs-mine-date">${esc(deptShort(id))} · ${esc(fmt(date, { weekday: "long", day: "numeric", month: "long" }))}</p>
        <p>${ua ? "У плані не заповнено" : "В плане не заполнено"}:</p>
        <ul>${list.map((m) => `<li>${esc(m.what)}</li>`).join("")}</ul>
        <button type="button" class="btn btn-primary btn-full" data-fill="${esc(id)}">${ua ? "Відкрити графік" : "Открыть график"}</button>
      </section>`;
    }).join("");
  }
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest && ev.target.closest("[data-fill]");
    if (!b) return;
    AppState.tab = "departments";
    AppState.activeDepartment = b.dataset.fill;
    AppState.deptSubtab = "roster";
    render();
  });

  return { fillReminder, myOn: (date) => {
      // субботнюю школу берём так же, как вкладка «Моє» (с выбранным там именем)
      const school = typeof Duty !== "undefined" && Duty.mineOn ? Duty.mineOn(date) : [];
      return school.concat(assignmentsOn(date).filter((a) => a.dept !== "_duty" && !(school.length && Duty.isSchool(a.dept)) && isMe(a)));
    }, icsText, datesOf, rawSlot, setSlot, songsOn, songNames, songKindOn, bandOn, kindLabel: (v) => tx(v), noBand: () => tx("noBand"), page, homeCard, otherDuties, autoCalendar, watch, clear, visible, label: () => tx("nav"), assignmentsOn, busyFor, slotOf: slot, roleList: (deptId) => roles(deptId).map((r) => ({ id: r.id, name: rName(r) })), deptShort };
})();
