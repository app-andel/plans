/* =========================================================================
   groups.js — домашние церкви: каталог, страница группы, заявки, встречи,
   служение, чат, люди. Хранилище: communities/{cid}/groups/{gid}/…
     public/profile, photos/*  — «визитка» группы (видна всем, в том числе гостям)
     requests/{uid|auto}       — заявки (член церкви — по uid, гость — автоid)
     people/*, phones/*        — состав группы (видит руководитель, пастор…)
     private/info|last         — адрес, служебное для уведомлений
     messages/*, meetings/*    — только участники группы
   Руководитель группы: members/{uid}.groupLeads. Права — в firestore.rules.
   ========================================================================= */
const Groups = (function () {
  const L = {
    ru: { plans: "Планы", addPlan: "＋ Пункт плана", editPlan: "Пункт плана", planTitle: "Что сделать", planNote: "Подробности", planPerson: "Ответственный", remind: "Напомнить тем, кто не ответил", noPlan: "Пока нет назначений.", stPending: "Ожидает ответа", stOk: "Подтвердил(а)", stReplace: "Нужна замена", okBtn: "Подтвердить", replaceBtn: "Нужна замена", change: "Изменить", fillReq: "Заполните обязательные поля", whoOther: "Другое имя", whoPh: "Кто проводит", songItem: "Песни", songPh: "Название песни или ссылка", planHint: "Нажимайте на пункты, они добавятся по порядку", ownItem: "Свой пункт", ready: ["Встреча и общение", "Молитва", "Песни", "Прославление", "Чтение Библии", "Обсуждение", "Свидетельства", "Молитвенные нужды", "Объявления", "Чаепитие"], newMeet: "Создать встречу", songs: "Песни", songsLabel: "Песни (каждая с новой строки, можно со ссылкой)", planT: "План", closeForm: "Отмена", emptyBlock: "Пока не добавлено. Нажмите «Изменить встречу».", emptyRead: "Пока не добавлено", want: "Хочу в группу", sent: "Заявка отправлена", openBtn: "Открыть", cancel: "Отозвать", phone: "Телефон", name: "Ваше имя", send: "Отправить заявку",
      phoneNote: "Телефон увидит только руководитель группы.", back: "Все группы", preview: "Посмотреть как участник", previewOn: "Предпросмотр: данных группы здесь нет, показан только вид страницы", previewOff: "Выйти из просмотра", home: "Главная", tileChat: "Обсуждения и поддержка", tileMeet: "Встречи", tilePlan: "Кто за что отвечает", nextMeet: "Ближайшая встреча", tasksTitle: "Служение", team: "Наша команда", viewAll: "Посмотреть всех", more: "Подробнее",
      verse: "Ибо где двое или трое собраны во имя Мое, там Я посреди них.", verseRef: "Матфея 18:20", about: "О группе", noLeader: "не указан", settings: "Настройки группы", gName: "Название группы", gDay: "День встречи", gTime: "Время", gLeader: "Имя лидера (как показывать)", saved: "Сохранено", addPerson: "Добавить человека", added: "Добавлен в группу", addFail: "Не удалось: возможно, человек уже в группе", noOne: "Все уже в группе", meet: "Встречи", plan: "Служение", chat: "Чат", people: "Люди",
      my: "Моя группа", noMeet: "Встреч пока не запланировано", planLabel: "План встречи (каждый пункт с новой строки)", planBtn: "Вставить шаблон", planTpl: "Знакомство и общение\nПрославление\nМолитва\nСлово и обсуждение\nМолитвенные нужды\nУгощение", free: "Не назначено", rota: "График служения", editMeet: "Изменить встречу", addMeet: "Запланировать встречу", date: "Дата", time: "Время", topic: "Тема", save: "Сохранить",
      go: "Приду", nogo: "Не смогу", coming: "Придут", addRole: "Своё служение", take: "Возьму", drop: "Отказаться", del: "Удалить", sure: "Вы уверены?",
      address: "Адрес встреч", noAddress: "Адрес не указан", requests: "Заявки", ok: "Принять", no: "Отклонить", done: "Связался", leader: "Руководитель", guest: "Гость",
      leave: "Выйти из группы", remove: "Убрать", write: "Сообщение группе…", noMsgs: "Сообщений пока нет", err: "Не удалось. Проверьте связь.", newMsg: "Новое сообщение в группе",
      newReq: "Заявка в группу", desc: "О группе", edit: "Редактировать страницу", photo: "Добавить фото", pending: "Ваша заявка ждёт ответа руководителя", pendingGuest: "Спасибо! Руководитель свяжется с вами по телефону.",
      who: "Имя и телефон нужны, чтобы руководитель мог с вами связаться", lockMembers: "Адрес и участников видят только члены группы", lockChat: "Чат видят только участники группы", closeEdit: "Закрыть редактирование",
      lockList: "Список видят руководитель группы, руководитель домашних церквей и пастор", planEmpty: "Служение на встречу ещё не распределено", members: "участников", short: "Укажите имя и телефон",
      roles: ["Прославление", "Слово", "Молитва", "Угощение"], fill: "Не заполнены день, время и руководитель. Страница показывает только то, что указано.", fillBtn: "Указать день, время и руководителя", share: "Показывать мой телефон группе", pubNote: "Эту страницу видят все, в том числе гости. Телефон сюда не вписывайте." },
    ua: { plans: "Плани", addPlan: "＋ Пункт плану", editPlan: "Пункт плану", planTitle: "Що зробити", planNote: "Подробиці", planPerson: "Відповідальний", remind: "Нагадати тим, хто не відповів", noPlan: "Поки немає призначень.", stPending: "Очікує відповіді", stOk: "Підтвердив(ла)", stReplace: "Потрібна заміна", okBtn: "Підтвердити", replaceBtn: "Потрібна заміна", change: "Змінити", fillReq: "Заповніть обовʼязкові поля", whoOther: "Інше ім'я", whoPh: "Хто проводить", songItem: "Пісні", songPh: "Назва пісні або посилання", planHint: "Натискайте на пункти, вони додадуться по порядку", ownItem: "Свій пункт", ready: ["Зустріч і спілкування", "Молитва", "Пісні", "Прославлення", "Читання Біблії", "Обговорення", "Свідчення", "Молитовні потреби", "Оголошення", "Чаювання"], newMeet: "Створити зустріч", songs: "Пісні", songsLabel: "Пісні (кожна з нового рядка, можна з посиланням)", planT: "План", closeForm: "Скасувати", emptyBlock: "Поки не додано. Натисніть «Змінити зустріч».", emptyRead: "Поки не додано", want: "Хочу до групи", sent: "Заявку надіслано", openBtn: "Відкрити", cancel: "Відкликати", phone: "Телефон", name: "Ваше ім'я", send: "Надіслати заявку",
      phoneNote: "Телефон побачить лише керівник групи.", back: "Усі групи", preview: "Подивитися як учасник", previewOn: "Попередній перегляд: даних групи тут немає, показано лише вигляд сторінки", previewOff: "Вийти з перегляду", home: "Головна", tileChat: "Обговорення та підтримка", tileMeet: "Зустрічі", tilePlan: "Хто за що відповідає", nextMeet: "Наступна зустріч", tasksTitle: "Служіння", team: "Наша команда", viewAll: "Переглянути всіх", more: "Докладніше",
      verse: "Бо де двоє чи троє зібрані в Ім'я Моє, там Я серед них.", verseRef: "Матвія 18:20", about: "Про групу", noLeader: "не вказано", settings: "Налаштування групи", gName: "Назва групи", gDay: "День зустрічі", gTime: "Час", gLeader: "Ім’я лідера (як показувати)", saved: "Збережено", addPerson: "Додати людину", added: "Додано до групи", addFail: "Не вдалося: можливо, людина вже в групі", noOne: "Усі вже в групі", meet: "Зустрічі", plan: "Служіння", chat: "Чат", people: "Люди",
      my: "Моя група", noMeet: "Зустрічей поки не заплановано", planLabel: "План зустрічі (кожен пункт з нового рядка)", planBtn: "Вставити шаблон", planTpl: "Знайомство та спілкування\nПрославлення\nМолитва\nСлово та обговорення\nМолитовні потреби\nЧастування", free: "Не призначено", rota: "Графік служіння", editMeet: "Змінити зустріч", addMeet: "Запланувати зустріч", date: "Дата", time: "Час", topic: "Тема", save: "Зберегти",
      go: "Прийду", nogo: "Не зможу", coming: "Прийдуть", addRole: "Власне служіння", take: "Візьму", drop: "Відмовитися", del: "Видалити", sure: "Ви впевнені?",
      address: "Адреса зустрічей", noAddress: "Адресу не вказано", requests: "Заявки", ok: "Прийняти", no: "Відхилити", done: "Зв'язався", leader: "Керівник", guest: "Гість",
      leave: "Вийти з групи", remove: "Прибрати", write: "Повідомлення групі…", noMsgs: "Повідомлень поки немає", err: "Не вдалося. Перевірте зв'язок.", newMsg: "Нове повідомлення в групі",
      newReq: "Заявка до групи", desc: "Про групу", edit: "Редагувати сторінку", photo: "Додати фото", pending: "Ваша заявка чекає відповіді керівника", pendingGuest: "Дякуємо! Керівник зв'яжеться з вами за телефоном.",
      who: "Ім'я та телефон потрібні, щоб керівник міг із вами зв'язатися", lockMembers: "Адресу й учасників бачать лише члени групи", lockChat: "Чат бачать лише учасники групи", closeEdit: "Закрити редагування",
      lockList: "Список бачать керівник групи, керівник домашніх церков і пастор", planEmpty: "Служіння на зустріч ще не розподілено", members: "учасників", short: "Вкажіть ім'я та телефон",
      roles: ["Прославлення", "Слово", "Молитва", "Частування"], fill: "Не вказано день, час і керівника. Сторінка показує лише те, що заповнено.", fillBtn: "Вказати день, час і керівника", share: "Показувати мій телефон групі", pubNote: "Цю сторінку бачать усі, зокрема гості. Телефон сюди не вписуйте." },
  };
  const t = (k) => L[Data.get().settings.language === "ua" ? "ua" : "ru"][k];
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  const db = () => firebase.firestore();
  const cid = () => Cloud.S.community.id;
  const gref = (g) => db().doc(`communities/${cid()}/groups/${g}`);
  const uid = () => Cloud.S.user.uid;
  // участник и община загружаются по отдельно: ждём, пока придут обе
  const member = () => (Cloud.S && Cloud.S.user && Cloud.S.community && Cloud.S.member) || null;
  const myName = () => String(member().name || Cloud.S.user.email || "—").slice(0, 120);
  const leads = (g) => !!member() && !viewMasked() && (member().groupLeads || []).includes(g);
  // то, что лидер изменил в своей группе (groups/{g}/public/profile), перекрывает карточку из каталога
  const profs = {};
  let profsFor = "";
  function all() {
    const list = Data.get().homeGroups || [];
    if (typeof cloudOn !== "function" || !cloudOn() || !Cloud.S.community) return list;
    if (profsFor !== cid()) { Object.keys(profs).forEach((k) => { if (profs[k].unsub) profs[k].unsub(); delete profs[k]; }); profsFor = cid(); }
    return list.map((x) => {
      if (!profs[x.id]) {
        const entry = profs[x.id] = { data: {} };
        entry.unsub = gref(x.id).collection("public").doc("profile").onSnapshot((s) => {
          entry.data = s.exists ? s.data() : {};
          if (room && document.getElementById("gr-root")) soft(); else render();
        }, (e) => console.warn(e));
      }
      const p = profs[x.id].data, out = Object.assign({}, x);
      ["district", "day", "leader"].forEach((k) => {
        const v = p[k === "district" ? "name" : k];
        if (v) out[k] = out[k + "_ru"] = out[k + "_ua"] = v;
      });
      if (p.time) out.time = p.time;
      return out;
    });
  }
  const group = (g) => all().find((x) => x.id === g);
  const title = (g) => (group(g) ? loc(group(g), "district") : "") || "—";
  const today = () => new Date().toLocaleDateString("sv");
  const m = () => member();
  const homeLead = () => !!m() && !viewMasked() && m().role === "leader" && (m().departments || []).includes("homegroups");
  const seesList = (g) => leads(g) || homeLead() || (!!m() && !viewMasked() && m().role === "pastor");
  const usual = () => homeLead() || (!!m() && !viewMasked() && ["owner", "admin"].includes(m().role));
  const canEdit = (g) => leads(g) || Perms.can("gpage_e", usual());
  const canAdd = (g) => leads(g) || Perms.can("gpeople_e", usual());
  const flagKey = (g) => "gr-req:" + g;
  const initials = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const tel = (s) => String(s || "").replace(/[^+0-9]/g, "");

  let slide = false, formOpen = false, editMeet = "", adding = false, owner = "", opened = "", tab = "about", asking = "", editing = false, preview = false;
  let cards = {}, room = null, drafts = {}, next = {};
  const off = (list) => list.forEach((f) => f());
  function closeRoom() { if (room) off(room.unsub.concat(Object.values(room.sub).flat())); room = null; }
  function reset() { closeRoom(); Object.values(cards).forEach((c) => off(c.unsub)); cards = {}; next = {}; meets = {}; owner = ""; opened = ""; asking = ""; editing = false; drafts = {}; }
  const sync = () => { const me = member() ? uid() : ""; if (owner !== me) { reset(); owner = me; } return !!me; };

  // моё положение в группе: person — я в ней, request — заявка отправлена
  function card(g) {
    if (cards[g]) return cards[g];
    const c = cards[g] = { person: null, request: null, unsub: [] };
    const watch = (ref, key) => c.unsub.push(ref.onSnapshot((s) => { c[key] = s.exists ? s.data() : null; refresh(); }, () => { c[key] = null; refresh(); }));
    watch(gref(g).collection("people").doc(uid()), "person");
    watch(gref(g).collection("requests").doc(uid()), "request");
    return c;
  }
  const inside = (g) => !!member() && (leads(g) || !!card(g).person);
  const requested = (g) => (member() ? !!card(g).request : false) || !!localStorage.getItem(flagKey(g));

  function refresh() {
    const el = document.getElementById("gr-root");
    if (el) {
      if (opened && room && room.inside !== inside(opened)) openRoom(opened); // приняли или убрали
      el.innerHTML = opened ? roomHtml() : catalogHtml();
      el.querySelectorAll("[data-draft]").forEach((i) => { if (drafts[i.dataset.draft] !== undefined) i.value = drafts[i.dataset.draft]; });
      const box = document.getElementById("gr-msgs");
      if (box) box.scrollTop = box.scrollHeight;
    }
    const home = document.getElementById("gr-home");
    if (home) home.innerHTML = homeHtml();
  }
  // во время набора поле под пальцами не перерисовываем
  function soft() {
    const a = document.activeElement, box = document.getElementById("gr-msgs");
    if (a && a.dataset && a.dataset.draft === "msg" && box) { box.innerHTML = msgsHtml(); box.scrollTop = box.scrollHeight; }
    else if (!(a && a.dataset && a.dataset.draft)) refresh();
  }

  /* ---------------- каталог ---------------- */
  function catalogHtml() {
    sync();
    return `<div class="stack">${all().map((g) => {
      const status = inside(g.id) ? t("my") : requested(g.id) ? t("sent") : "";
      const when = [loc(g, "day"), g.time].filter(Boolean).join(", ");
      return `<div class="card gr-card" data-gr="open" data-g="${esc(g.id)}" role="button" tabindex="0">
        <div class="gr-row"><span><span class="event-title">${esc(loc(g, "district"))}</span>
          ${when ? `<br><span class="event-meta">📅 ${esc(when)}</span>` : ""}
          ${loc(g, "leader") ? `<br><span class="event-meta">👤 ${esc(loc(g, "leader"))}</span>` : ""}
          ${status ? `<br><span class="role-pill">${status}</span>` : ""}</span>
          ${annCanWrite() ? `<button class="btn btn-sm btn-ghost" data-action="hg-edit" data-id="${esc(g.id)}" aria-label="edit">✎</button>` : ""}
          <span aria-hidden="true">›</span></div>
      </div>`;
    }).join("")}</div>`;
  }
  const catalog = () => { setTimeout(refresh, 0); return `<div id="gr-root">${catalogHtml()}</div>`; };

  /* ---------------- карточка на главной ---------------- */
  function homeHtml() {
    if (!sync()) return "";
    return all().filter((g) => inside(g.id)).map((g) => {
      if (!next[g.id]) {
        next[g.id] = { m: null };
        card(g.id).unsub.push(gref(g.id).collection("meetings").where("date", ">=", today()).orderBy("date").limit(1)
          .onSnapshot((s) => { next[g.id].m = s.empty ? null : s.docs[0].data(); refresh(); }, () => {}));
      }
      const x = next[g.id].m;
      const d = x ? new Date(x.date + "T00:00:00") : null, lg = lang() === "ua" ? "uk" : "ru";
      const side = d
        ? `<b>${d.getDate()}</b><span>${esc(d.toLocaleDateString(lg, { month: "short" }).replace(".", ""))}</span>`
        : ic(IC.people);
      const when = x ? [d.toLocaleDateString(lg, { weekday: "long" }), x.time].filter(Boolean).join(", ") : t("noMeet");
      return `<button type="button" class="gr-mine" data-gr="home-open" data-g="${esc(g.id)}">
        <span class="gr-mine-date">${side}</span>
        <span class="gr-mine-body">
          <span class="gr-mine-label">${esc((shown(deptById("homegroups")) || {}).name || "")} · ${t("my")}</span>
          <span class="gr-mine-name">${esc(loc(g, "district"))}</span>
          <span class="gr-mine-when">${esc(when)}</span>
          ${x && x.topic ? `<span class="gr-mine-topic">${esc(x.topic)}</span>` : ""}
        </span>
        <span class="gr-mine-go" aria-hidden="true">›</span>
      </button>`;
    }).join("");
  }
  const home = () => { setTimeout(refresh, 0); return `<div id="gr-home" class="stack">${homeHtml()}</div>`; };

  /* ---------------- комната группы ---------------- */
  const docs = (s) => s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
  function openRoom(g) {
    closeRoom();
    const r = room = { g, count: 0, inside: inside(g), profile: {}, photos: [], people: [], requests: [], phones: {}, info: {}, meetings: [], plans: [], rsvp: {}, msgs: [], unsub: [], sub: {} };
    const listen = (q, fn) => r.unsub.push(q.onSnapshot((s) => { if (room === r) { fn(s); soft(); } }, (e) => console.warn(e)));
    const ref = gref(g);
    listen(ref.collection("public").doc("profile"), (s) => { r.profile = s.exists ? s.data() : {}; });
    listen(ref.collection("photos").orderBy("ts"), (s) => { r.photos = docs(s); });
    if (!member()) return;
    listen(ref, (s) => { r.count = (s.exists && s.data().count) || 0; });
    if (seesList(g)) {
      listen(ref.collection("people"), (s) => {
        r.people = docs(s).sort((a, b) => String(a.name).localeCompare(String(b.name)));
        if (leads(g)) ref.set({ count: r.people.length }).catch(() => {});
      });
      listen(ref.collection("phones"), (s) => { r.phones = {}; docs(s).forEach((p) => { r.phones[p.id] = p.phone; }); });
    }
    if (leads(g)) listen(ref.collection("requests"), (s) => { r.requests = docs(s); });
    if (!r.inside) return;
    listen(ref.collection("private").doc("info"), (s) => { r.info = s.exists ? s.data() : {}; });
    listen(ref.collection("meetings").where("date", ">=", today()).orderBy("date").limit(20), (s) => {
      r.meetings = docs(s);
      r.meetings.forEach((x) => {
        if (r.sub[x.id]) return;
        const at = ref.collection("meetings").doc(x.id);
        const answers = leads(g)
          ? at.collection("rsvp").onSnapshot((y) => { r.rsvp[x.id] = docs(y); soft(); }, () => {})
          : at.collection("rsvp").doc(uid()).onSnapshot((y) => { r.rsvp[x.id] = y.exists ? [Object.assign({ id: uid() }, y.data())] : []; soft(); }, () => {});
        r.sub[x.id] = [answers];
      });
    });
    listen(ref.collection("plans").orderBy("date", "desc").limit(100), (s) => { r.plans = docs(s); });
    // новичок видит переписку только с момента вступления
    const since = leads(g) ? 0 : card(g).person.joinedAt;
    listen(ref.collection("messages").where("ts", ">=", since).orderBy("ts").limitToLast(100), (s) => { r.msgs = docs(s); });
    if (leads(g)) ref.collection("people").doc(uid()).get().then((s) => { if (!s.exists) return s.ref.set({ name: myName(), phone: "", joinedAt: Date.now() }); }).catch((e) => console.warn(e));
  }
  function open(g, to) { sync(); adding = false; editMeet = ""; formOpen = false; shownBlocks.clear(); planShown = false; menuShown = false; menuPlan = ""; opened = g; tab = to || (inside(g) ? "home" : "about"); asking = ""; editing = false; preview = false; drafts = {}; openRoom(g); render(); }

  const input = (key, ph, type, max) => `<input class="input" type="${type || "text"}" data-draft="${key}" placeholder="${ph}" maxlength="${max || 100}">`;
  const lock = (icon, text) => `<p class="gr-lock"><span aria-hidden="true">${icon}</span> ${text}</p>`;

  /* ---- обзор: визитка группы ---- */
  function aboutHtml() {
    const g = room.g, x = group(g) || {}, p = room.profile, mine = inside(g);
    const when = [loc(x, "day"), x.time].filter(Boolean).join(", "), lname = loc(x, "leader");
    const photos = room.photos.slice(1);
    // описание, которое лишь повторяет название, не показываем второй раз
    const raw = String(p.about || loc(x, "topic") || ""), desc = raw.trim().toLowerCase() === title(g).trim().toLowerCase() ? "" : raw;
    let join = "";
    if (!mine) {
      if (requested(g)) join = `<div class="card"><p>${t(member() ? "pending" : "pendingGuest")}</p>${member() && card(g).request ? `<button class="btn btn-ghost btn-full" data-gr="cancel">${t("cancel")}</button>` : ""}</div>`;
      else if (asking === g) join = `<div class="card form-stack">
          ${member() ? "" : input("gname", t("name"), "text", 120)}${input("phone", t("phone"), "tel", 30)}
          <p class="th-sub">${t("who")}</p>
          <button class="btn btn-primary btn-full" data-gr="request">${t("send")}</button></div>`;
      else join = `<button class="btn btn-primary btn-full" data-gr="ask">${t("want")}</button>`;
    }
    const editor = editing && canEdit(g) ? `<div class="card form-stack"><strong>${t("edit")}</strong><p class="th-sub">${t("pubNote")}</p>
        <textarea class="input" rows="5" maxlength="1500" data-draft="about" placeholder="${t("desc")}">${esc(p.about || "")}</textarea>
        <button class="btn btn-primary btn-full" data-gr="profile">${t("save")}</button>
        ${room.photos.length < 6 ? `<label class="btn btn-ghost btn-full">${t("photo")}<input type="file" accept="image/*" data-gr-file hidden></label>` : ""}
        ${room.photos.map((f) => `<div class="gr-row"><img class="gr-thumb" src="${esc(f.data)}" alt=""><button class="btn btn-sm btn-ghost" data-gr="photo-del" data-id="${esc(f.id)}">${t("del")}</button></div>`).join("")}</div>` : "";
    const chips = [when ? `📅 ${esc(when)}` : "", seesList(g) && room.people.length ? `👥 ${room.people.length} ${t("members")}` : ""].filter(Boolean);
    return `
      ${addHtml()}
      ${chips.length ? `<div class="gr-chips">${chips.map((c) => `<span class="gr-chip">${c}</span>`).join("")}</div>` : ""}
      ${lname || desc ? `<div class="card gr-lead-box">
        ${lname ? `<div class="gr-lead"><span class="gr-av">${esc(initials(lname))}</span><span><b>${esc(lname)}</b><br><span class="th-sub">${t("leader")}</span></span></div>` : ""}
        ${desc ? `<p class="gr-text">${esc(desc)}</p>` : ""}</div>` : ""}
      ${photos.length ? `<div class="gr-photos">${photos.map((f) => `<img src="${esc(f.data)}" alt="">`).join("")}</div>` : ""}
      ${annCanWrite() && (!when || !lname) ? `<div class="card form-stack"><p class="th-sub">${t("fill")}</p><button class="btn btn-primary btn-full" data-action="hg-edit" data-id="${esc(g)}">${t("fillBtn")}</button></div>` : ""}
      ${join}
      ${mine && !leads(g) ? `<div class="card form-stack">${input("myphone", t("phone"), "tel", 30)}
        <button class="btn btn-ghost btn-full" data-gr="share">${t("share")}</button>
        <button class="btn btn-ghost btn-full" data-gr="leave">${t("leave")}</button></div>` : ""}
      ${canEdit(g) && !mine ? `<button class="btn btn-ghost btn-full" data-gr="preview">👁 ${t("preview")}</button>` : ""}
      ${canEdit(g) && !editing ? `<button class="btn btn-ghost btn-full" data-gr="edit">✎ ${t("edit")}</button>` : ""}
      ${editor}
      ${mine ? "" : lock("🔒", t("lockMembers"))}`;
  }

  // фото уменьшаем на телефоне, чтобы оно помещалось в запись базы
  function shrink(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1200 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        let q = 0.8, data = c.toDataURL("image/jpeg", q);
        while (data.length > 400000 && q > 0.3) data = c.toDataURL("image/jpeg", (q -= 0.1));
        res(data);
      };
      img.onerror = rej;
      img.src = url;
    });
  }
  document.addEventListener("change", async (e) => {
    const inp = e.target;
    if (!inp.matches || !inp.matches("[data-gr-file]") || !inp.files[0] || !room) return;
    try { await gref(room.g).collection("photos").add({ data: await shrink(inp.files[0]), ts: Date.now() }); }
    catch (err) { console.warn(err); toast(t("err")); }
  });

  /* ---- главная группы (для участников) ---- */
  function dateBlock(d) {
    const o = new Date(d + "T00:00:00"), lg = Data.get().settings.language === "ua" ? "uk" : "ru";
    return `<div class="gr-date"><span>${esc(o.toLocaleDateString(lg, { weekday: "short" }))}</span><b>${o.getDate()}</b><span>${esc(o.toLocaleDateString(lg, { month: "short" }))}</span></div>`;
  }
  // линейные значки в одном стиле для плиток и заголовков
  const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const IC = {
    chat: "M4 5h16v11H10l-5 4v-4H4z", meet: "M5 6h14v14H5zM5 10h14M9 4v4M15 4v4",
    plan: "M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14l3 3 5-6",
    people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 5a3 3 0 0 1 0 6M17 14c2.5.5 4 2.8 4 6",
  };
  const head = (icon, text, to) => `<div class="gr-head">${ic(IC[icon])}<b>${text}</b>${to ? `<button class="gr-link" data-gr="tab" data-v="${to}">${t("viewAll")} ›</button>` : ""}</div>`;

  // значки группы остаются на месте, раздел открывается под ними
  function tilesHtml(g) {
    const list = ["chat", "meet", "plans"].concat(seesList(g) ? ["people"] : []);
    return `<div class="gr-tiles ${list.length > 3 ? "gr-tiles-4" : ""}">${list.map((id) => `<button class="gr-tile gr-tile-${id} ${tab === id ? "active" : ""}" aria-pressed="${tab === id}" data-gr="tab" data-v="${tab === id ? "home" : id}"><span class="gr-tile-ic">${ic(IC[id === "plans" ? "plan" : id])}</span><b>${t(id)}</b></button>`).join("")}</div>`;
  }

  function homeView() {
    const g = room.g, x = group(g) || {}, p = room.profile, nm = room.meetings[0];
    const lname = loc(x, "leader"), when = [loc(x, "day"), x.time].filter(Boolean).join(", ");
    const planAnim = unfold; unfold = false; // выезжает только при открытии
    const meet = nm ? `<button class="gr-next-toggle" data-gr="next-plan" aria-expanded="${planShown}"><span class="gr-next-when">${esc(formatDateHuman(nm.date))} · ${esc(nm.time)}</span>
        <span class="gr-next-topic">${esc(nm.topic)}</span><span class="gr-next-hint">${t("planT")} ${planShown ? "▴" : "▾"}</span></button>
        ${room.info.address ? `<p class="gr-next-place">${mapLink(room.info.address)}</p>` : ""}
        ${planShown && !formOpen ? `<div class="gr-next-plan${planAnim ? " gr-unfold" : ""}"><div>${extrasHtml(nm, true)}</div></div>` : ""}
        ${leads(g) ? `<button class="gr-next-menu" data-gr="next-menu" aria-expanded="${menuShown}" aria-label="${t("editMeet")}">⋯</button>` : ""}
        ${leads(g) && menuShown ? `<div class="gr-pop"><button data-gr="meet-edit" data-m="${esc(nm.id)}">${PENCIL}<span>${t("editMeet")}</span></button><button data-gr="meet-del" data-m="${esc(nm.id)}">${TRASH}<span>${t("del")}</span></button></div>` : ""}`
      : `<p class="gr-next-place">${t("noMeet")}</p>`;
    const reqs = leads(g) && room.requests.length ? `<div class="gr-soft gr-soft-peach"><p class="gr-soft-title">🔔 ${t("requests")}: ${room.requests.length}</p>
        <button class="btn btn-primary btn-full" data-gr="tab" data-v="people">${t("viewAll")} ›</button></div>` : "";
    const top = `
      ${reqs}
      <div class="gr-sum gr-sum-flat"><b class="gr-sum-name">${esc(title(g))}</b>
        <small>${t("leader")}: ${esc(lname || t("noLeader"))}</small>
        ${when ? `<small>📅 ${esc(when)}</small>` : ""}</div>
      ${tilesHtml(g)}`;
    const section = { chat: chatHtml, meet: meetHtml, plans: plansHtml, people: peopleHtml, settings: settingsHtml }[tab];
    if (section) {
      const ids = ["chat", "meet", "plans"].concat(seesList(g) ? ["people"] : []), anim = slide;
      slide = false; // анимация только при открытии, не при каждом обновлении данных
      return `${top}<div class="stack gr-section gr-section-${tab} ${anim ? "gr-slide" : ""}" style="--x:${((ids.includes(tab) ? (ids.indexOf(tab) + 0.5) / ids.length : 0.5)) * 100}%">${section()}</div>`;
    }
    return `${top}
      <div class="gr-next"><span class="gr-next-label">${t("nextMeet")}</span>${meet}</div>
      ${createHtml()}`;
  }

  /* ---- встречи: план, песни и служение лежат прямо в карточке встречи ---- */
  const mapLink = (a) => `📍 <a class="map-link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a)}" target="_blank" rel="noopener">${esc(a)}</a>`;
  let planShown = false, unfold = false, menuShown = false, menuPlan = ""; // план ближайшей встречи на главной свёрнут
  const shownBlocks = new Set();
  document.addEventListener("toggle", (e) => {
    const k = e.target.dataset && e.target.dataset.block;
    if (!k) return;
    if (e.target.open) shownBlocks.add(k); else shownBlocks.delete(k);
  }, true);
  const rows = (v) => String(v || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const linked = (v) => esc(v).replace(/https?:\/\/[^\s<]+/g, (u) => `<a class="map-link" href="${u}" target="_blank" rel="noopener noreferrer">▶</a>`);
  const fold = (key, label, count, body) => `<details class="gr-fold" data-block="${esc(key)}"${shownBlocks.has(key) ? " open" : ""}><summary><span>${label}</span>${count ? `<small>${count}</small>` : ""}</summary><div class="gr-fold-body">${body}</div></details>`;

  // пункты плана и песни под ними: строка «♪ …» — подпункт предыдущего пункта
  const SONG = "♪ ";
  const WHO = " | "; // «Пункт | Имя» — кто проводит
  function setWho(i, value) {
    const list = rows(drafts.plan), name = value.replace(/[|\n]/g, " ").trim().slice(0, 60);
    if (list[i] === undefined) return;
    list[i] = list[i].split(WHO)[0] + (name ? WHO + name : "");
    const next = list.join("\n");
    if (next.length <= 2000) drafts.plan = next;
  }
  document.addEventListener("change", (e) => {
    const i = e.target.dataset && e.target.dataset.who;
    if (i === undefined || i === "") return;
    let name = e.target.value;
    const other = name === "__other";
    if (other) name = prompt(t("whoOther")) || "";
    setWho(Number(i), name);
    delete drafts["who-" + i];
    if (other) { e.target.blur(); refresh(); }
  });
  // только участники этой группы и её руководитель
  const whoNames = () => [...new Set([(group(room.g) || {}).leader, ...room.people.map((p) => p.name)].filter(Boolean))];
  const SONG_ITEM = /пісн|песн|прославл/i;
  function planTree(text) {
    const tree = [];
    rows(text).forEach((r, i) => {
      if (r.startsWith(SONG) && tree.length) tree[tree.length - 1].songs.push({ text: r.slice(SONG.length), i });
      else {
        const [text, ...who] = r.split(WHO);
        tree.push({ text, who: who.join(WHO), i, songs: [] });
      }
    });
    return tree;
  }
  // песни из прежнего отдельного поля переносим в план
  const fullPlan = (x) => rows(x.plan).concat(rows(x.songs).length ? [t("songItem"), ...rows(x.songs).map((v) => SONG + v)] : []).join("\n");
  function extrasHtml(x, plain) {
    const lead = leads(room.g), empty = `<p class="th-sub">${t(lead ? "emptyBlock" : "emptyRead")}</p>`;
    const tree = planTree(fullPlan(x));
    if (plain) {
      const old = tree.length ? `<ol class="gr-plain">${tree.map((p) => `<li>${linked(p.text)}${p.who ? ` — <b>${esc(p.who)}</b>` : ""}${p.songs.length ? `<ul class="gr-songs">${p.songs.map((v) => `<li>♪ ${linked(v.text)}</li>`).join("")}</ul>` : ""}</li>`).join("")}</ol>` : empty;
      return `<div class="gr-plan-view"><strong>${t("planT")}</strong>${old}</div>`;
    }
    const plan = tree.length ? `<ol class="gr-program">${tree.map((p, n) => `<li><span class="gr-num">${n + 1}</span><span>${linked(p.text)}</span><span class="gr-resp">${esc(p.who)}</span>
      ${p.songs.length ? `<ul class="gr-songs">${p.songs.map((v) => `<li>♪ ${linked(v.text)}</li>`).join("")}</ul>` : ""}</li>`).join("")}</ol>` : empty;
    return `<div class="gr-plan-view"><p class="gr-plan-label">${t("planT")}</p>${plan}</div>`;
  }
  // дата плашкой: число и короткий месяц
  function dateBadge(date) {
    const d = new Date(date + "T12:00:00");
    const month = isNaN(d) ? "" : d.toLocaleDateString(lang() === "ua" ? "uk-UA" : "ru-RU", { day: "numeric", month: "short" }).replace(/^\d+\s*/, "").replace(/\./g, "");
    return `<span class="gr-date" aria-hidden="true"><b>${esc(String(date).slice(8, 10))}</b><small>${esc(month)}</small></span>`;
  }
  const PENCIL = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>`;
  const TRASH = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>`;
  const leadButtons = (x) => (leads(room.g) ? `<button class="gr-icon-btn" data-gr="meet-edit" data-m="${esc(x.id)}" aria-label="${t("editMeet")}">${PENCIL}</button>
    <details class="gr-more"><summary class="gr-icon-btn" aria-label="${t("del")}">⋯</summary><button class="btn btn-sm btn-ghost" data-gr="meet-del" data-m="${esc(x.id)}">${t("del")}</button></details>` : "");

  // план собирается нажатиями: готовые пункты и свои; ✕ убирает
  // обычный выпадающий список: подсказки datalist на Android не открываются
  function whoSelect(p) {
    const names = whoNames();
    if (p.who && !names.includes(p.who)) names.push(p.who);
    return `<select class="input gr-who" aria-label="${t("whoPh")}" data-who="${p.i}" data-draft="who-${p.i}">
      <option value="">${t("whoPh")}</option>${names.map((n) => `<option value="${esc(n)}"${n === p.who ? " selected" : ""}>${esc(n)}</option>`).join("")}
      <option value="__other">✎ ${t("whoOther")}</option></select>`;
  }
  function planEditor() {
    const tree = planTree(drafts.plan);
    const x = (i) => `<button type="button" class="gr-plan-x" data-gr="item-del" data-v="${i}" aria-label="${t("del")}">✕</button>`;
    return `<div class="gr-plan"><strong>${t("planT")}</strong>
      ${tree.length ? `<ol class="gr-plan-list">${tree.map((p, n) => `<li><div class="gr-plan-row"><span>${n + 1}. ${esc(p.text)}</span>${x(p.i)}</div>
          <div class="gr-plan-song">${whoSelect(p)}</div>
          ${p.songs.map((v) => `<div class="gr-plan-row gr-plan-song"><span>♪ ${esc(v.text)}</span>${x(v.i)}</div>`).join("")}
          ${SONG_ITEM.test(p.text) || p.songs.length ? `<div class="gr-row gr-plan-song">${input("song-" + p.i, t("songPh"), "text", 200)}<button type="button" class="btn btn-sm btn-ghost" data-gr="song-add" data-v="${p.i}" aria-label="＋">＋</button></div>` : ""}</li>`).join("")}</ol>` : `<p class="th-sub">${t("planHint")}</p>`}
      <div class="gr-chips">${t("ready").map((r) => `<button type="button" class="gr-chip gr-chip-btn" data-gr="item-add" data-title="${esc(r)}">＋ ${esc(r)}</button>`).join("")}</div>
      <div class="gr-row">${input("item", t("ownItem"))}<button type="button" class="btn btn-sm btn-ghost" data-gr="item-add" aria-label="＋">＋</button></div></div>`;
  }
  function addSong(i) {
    const v = take("song-" + i).replace(/\n/g, " "), list = rows(drafts.plan);
    let at = i + 1;
    while ((list[at] || "").startsWith(SONG)) at++;
    if (v) list.splice(at, 0, SONG + v);
    const next = list.join("\n");
    if (next.length <= 2000) drafts.plan = next;
  }
  // с конца, чтобы номера пунктов выше не сдвигались
  const flushSongs = () => Object.keys(drafts).filter((k) => k.startsWith("song-")).map((k) => Number(k.slice(5))).sort((a, b) => b - a).forEach(addSong);
  document.addEventListener("keydown", (e) => {
    const k = e.target.dataset && e.target.dataset.draft;
    if (e.key !== "Enter" || !k || !k.startsWith("song-")) return;
    e.preventDefault();
    addSong(Number(k.slice(5)));
    dropSongDrafts();
    e.target.blur();
    refresh();
  });
  // номера строк меняются, поэтому набранное в полях песен переносить нельзя
  const dropSongDrafts = () => Object.keys(drafts).filter((k) => k.startsWith("song-") || k.startsWith("who-")).forEach((k) => delete drafts[k]);

  // кнопка «Создать встречу»; форма открывается только по нажатию
  function createHtml() {
    if (!leads(room.g)) return "";
    if (!formOpen) return `<button class="btn btn-primary btn-full" data-gr="meet-new">＋ ${t("newMeet")}</button>`;
    const area = (key, label, n) => `<label class="th-sub">${label}<textarea class="input" rows="${n}" maxlength="2000" data-draft="${key}"></textarea></label>`;
    return `<div class="card form-stack"><strong>${t(editMeet ? "editMeet" : "newMeet")}</strong>${input("date", t("date"), "date")}${input("time", t("time"), "time")}${input("topic", t("topic"))}
      ${planEditor()}
      <button class="btn btn-primary btn-full" data-gr="meet-add">${t("save")}</button>
      <button class="btn btn-ghost btn-full" data-gr="meet-close">${t("closeForm")}</button></div>`;
  }

  // планирование, как в отделе: что сделать, когда, кто отвечает и его ответ
  const planList = () => room.plans.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  function plansHtml() {
    const lead = leads(room.g);
    const list = planList().map((x) => {
      const at = `data-id="${esc(x.id)}"`;
      const state = x.status === "confirmed" ? "stOk" : x.status === "needReplace" ? "stReplace" : "stPending";
      return `<div class="card task-card gr-plan-card">
        <div class="task-card-main"><div>
          <p class="task-title">${esc(x.role)}</p>
          <p class="task-sub">${esc(formatDateHuman(x.date))}${x.time ? ", " + esc(x.time) : ""}${x.name ? " · " + esc(x.name) : ""}</p>
          ${x.note ? `<p class="task-sub">${esc(x.note)}</p>` : ""}
        </div></div>
        <div class="task-status status-${esc(x.status)}">${t(state)}</div>
        ${x.personId === uid() ? `<div class="row-buttons">
          <button class="btn btn-sm btn-primary" data-gr="plan-status" data-v="confirmed" ${at}>${t("okBtn")}</button>
          <button class="btn btn-sm btn-ghost" data-gr="plan-status" data-v="needReplace" ${at}>${t("replaceBtn")}</button></div>` : ""}
        ${lead ? `<button class="gr-next-menu gr-card-menu" data-gr="plan-menu" ${at} aria-expanded="${menuPlan === x.id}" aria-label="${t("change")}">⋯</button>` : ""}
        ${lead && menuPlan === x.id ? `<div class="gr-pop"><button data-gr="plan-form" ${at}>${PENCIL}<span>${t("change")}</span></button><button data-gr="plan-del" ${at}>${TRASH}<span>${t("del")}</span></button></div>` : ""}
      </div>`;
    }).join("");
    const top = lead ? `<button class="btn btn-primary btn-full" data-gr="plan-form">${t("addPlan")}</button>
      <button class="btn btn-ghost btn-full" data-gr="plan-remind">${t("remind")}</button>` : "";
    return `${top}${list || `<p class="empty-note">${t("noPlan")}</p>`}`;
  }
  function planForm(id) {
    const x = room.plans.find((y) => y.id === id) || {};
    const people = room.people.map((p) => ({ id: p.id, name: p.name }));
    if (x.personId && !people.some((p) => p.id === x.personId)) people.push({ id: x.personId, name: x.name });
    openModal(`<h2 class="modal-title">${t("editPlan")}</h2>
      <div class="form-stack">
        <label>${t("planTitle")}<input class="input" id="gp-role" maxlength="200" value="${esc(x.role)}"></label>
        <label>${t("date")}<input class="input" id="gp-date" type="date" value="${esc(x.date)}"></label>
        <label>${t("time")}<input class="input" id="gp-time" type="time" value="${esc(x.time)}"></label>
        <label>${t("planNote")}<textarea class="input" id="gp-note" maxlength="1000">${esc(x.note)}</textarea></label>
        <label>${t("planPerson")}<select class="input" id="gp-person"><option value="">—</option>${people.map((p) => `<option value="${esc(p.id)}"${p.id === x.personId ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>
        <button class="btn btn-primary btn-full" data-gr="plan-save" data-id="${esc(id || "")}">${t("save")}</button>
      </div>`);
  }
  async function planSave(id) {
    const val = (k) => document.getElementById("gp-" + k).value.trim();
    const role = val("role").slice(0, 200), date = val("date"), personId = val("person");
    if (!role || !date) return toast(t("fillReq"));
    const old = room.plans.find((y) => y.id === id) || {};
    const person = room.people.find((p) => p.id === personId);
    const data = { role, date, time: val("time"), note: val("note").slice(0, 1000), personId,
      name: String((person && person.name) || (personId && personId === old.personId ? old.name : "") || "").slice(0, 120),
      status: personId === old.personId && old.status ? old.status : "pending" };
    const list = gref(room.g).collection("plans");
    if (id) await list.doc(id).set(data); else await list.add(data);
    closeModal(); toast(t("saved"));
  }

  function meetHtml() {
    const lead = leads(room.g);
    const address = lead
      ? `<div class="card form-stack"><label>${t("address")}${input("address", esc(room.info.address || t("address")), "text", 200)}</label><button class="btn btn-ghost btn-full" data-gr="address">${t("save")}</button>${room.info.address ? `<p class="event-meta">${mapLink(room.info.address)}</p>` : ""}</div>`
      : `<p class="event-meta">${room.info.address ? mapLink(room.info.address) : "📍 " + t("noAddress")}</p>`;
    const list = room.meetings.map((x) => {
      return `<div class="card gr-meeting">
        <div class="gr-meeting-head">${dateBadge(x.date)}<p class="gr-meeting-title">${esc(formatDateHuman(x.date))}, ${esc(x.time)}</p>${leadButtons(x)}</div>
        ${x.topic ? `<p class="event-desc">${esc(x.topic)}</p>` : ""}
        ${extrasHtml(x)}
      </div>`;
    }).join("");
    return `${createHtml()}${list || `<p class="empty-note">${t("noMeet")}</p>`}${address}`;
  }

  /* ---- чат ---- */
  function msgsHtml() {
    if (!room.msgs.length) return `<p class="empty-note">${t("noMsgs")}</p>`;
    return room.msgs.map((x) => MsgUI.bubble(x, { mine: x.uid === uid(), name: x.uid !== uid() })).join("");
  }
  const chatHtml = () => `<div class="th-chat"><div class="th-msgs" id="gr-msgs">${msgsHtml()}</div>
    ${MsgUI.replyBar("group")}<div class="th-compose"><textarea class="input" rows="1" maxlength="1000" data-draft="msg" placeholder="${t("write")}"></textarea><button class="th-send" data-gr="send" aria-label="send">➤</button></div></div>${lock("🔒", t("lockChat"))}`;

  /* ---- люди (руководитель группы, руководитель домашних церквей, пастор) ---- */
  // руководитель добавляет человека сам, без заявки (как в команде отдела)
  function addHtml() {
    if (!canAdd(room.g)) return "";
    const have = new Set(room.people.map((p) => p.id));
    const rest = adding ? (Cloud.S.members || []).filter((y) => y.name && !have.has(y.id)).sort((a, b) => String(a.name).localeCompare(String(b.name), "uk")) : [];
    return `<button class="btn btn-primary btn-full" data-gr="add-open" aria-expanded="${adding}">＋ ${t("addPerson")}</button>
      ${adding ? `<div class="card">${rest.map((y) => `<p class="gr-row"><span>${esc(y.name)}</span><button class="btn btn-sm btn-ghost" data-gr="add-one" data-id="${esc(y.id)}" aria-label="${t("addPerson")}">＋</button></p>`).join("") || t("noOne")}</div>` : ""}`;
  }

  // все параметры группы для лидера — в одном разделе
  const fields = () => {
    const x = group(room.g) || {};
    return { name: loc(x, "district"), day: loc(x, "day"), time: x.time || "", leader: loc(x, "leader"), about: room.profile.about || "" };
  };
  function settingsHtml() {
    const v = fields(), field = (id, label, max, type) => `<label class="th-sub">${label}<input class="input" type="${type || "text"}" maxlength="${max}" data-draft="set-${id}" value="${esc(v[id])}"></label>`;
    return `<div class="card form-stack">${field("name", t("gName"), 80)}${field("day", t("gDay"), 40)}${field("time", t("gTime"), 5, "time")}${field("leader", t("gLeader"), 120)}
        <label class="th-sub">${t("desc")}<textarea class="input" rows="4" maxlength="1500" data-draft="set-about">${esc(v.about)}</textarea></label>
        <button class="btn btn-primary btn-full" data-gr="settings-save">${t("save")}</button></div>
      <div class="card form-stack"><label>${t("address")}${input("address", esc(room.info.address || t("address")), "text", 200)}</label>
        <button class="btn btn-ghost btn-full" data-gr="address">${t("save")}</button></div>
      <div class="card form-stack">${room.photos.map((p) => `<div class="gr-shot"><img src="${esc(p.data)}" alt=""><button class="btn btn-sm btn-ghost" data-gr="photo-del" data-id="${esc(p.id)}">${t("del")}</button></div>`).join("")}
        ${room.photos.length < 6 ? `<label class="btn btn-ghost btn-full">${t("photo")}<input type="file" accept="image/*" data-gr-file hidden></label>` : ""}</div>`;
  }

  function peopleHtml() {
    const g = room.g, lead = leads(g);
    const requests = lead && room.requests.length ? `<div class="card"><p class="event-title">${t("requests")}: ${room.requests.length}</p>${room.requests.map((q) => `
      <p class="gr-row"><span>${esc(q.name)}${q.guest ? ` <span class="role-pill">${t("guest")}</span>` : ""}<br><a href="tel:${esc(tel(q.phone))}">${esc(q.phone)}</a></span>
      ${q.guest ? `<button class="btn btn-sm btn-ghost" data-gr="decline" data-id="${esc(q.id)}">${t("done")}</button>`
        : `<button class="btn btn-sm btn-primary" data-gr="accept" data-id="${esc(q.id)}">${t("ok")}</button><button class="btn btn-sm btn-ghost" data-gr="decline" data-id="${esc(q.id)}">${t("no")}</button>`}</p>`).join("")}</div>` : "";
    const isLeader = (p) => (Cloud.S.members || []).some((y) => y.id === p.id && (y.groupLeads || []).includes(g)) || (p.id === uid() && lead);
    const list = room.people.map((p) => {
      const phone = p.phone || room.phones[p.id] || "";
      return `<p class="gr-row"><span>${esc(p.name)}${isLeader(p) ? ` <span class="role-pill">${t("leader")}</span>` : ""}
        ${phone ? `<br><a href="tel:${esc(tel(phone))}">${esc(phone)}</a>` : ""}</span>
        ${lead && p.id !== uid() ? `<button class="btn btn-sm btn-ghost" data-gr="kick" data-id="${esc(p.id)}">${t("remove")}</button>` : ""}</p>`;
    }).join("");
    return `${requests}${addHtml()}<div class="card">${list || "—"}</div>${lock("👁", t("lockList"))}`;
  }

  function roomHtml() {
    if (!room) return "";
    const g = room.g, n = leads(g) && room.requests.length ? ` (${room.requests.length})` : "";
    const inn = inside(g) || (preview && canEdit(g));
    const tabs = (inn ? ["home", "meet", "plans", "chat", "about"] : ["about"]).concat(seesList(g) ? ["people"] : [], canEdit(g) ? ["settings"] : []);
    if (!tabs.includes(tab)) tab = tabs[0];
    const chip = (id) => `<button class="th-chip ${tab === id ? "active" : ""}" data-gr="tab" data-v="${id}">${t(id)}${id === "people" ? n : ""}</button>`;
    const view = { settings: homeView, home: homeView, chat: chatHtml, people: peopleHtml, meet: meetHtml, plans: plansHtml, about: aboutHtml }[tab];
    const cover = room.photos[0], hero = tab !== "about";
    return `<div class="card gr-page">
      ${preview && !inside(g) ? `<div class="gr-banner">${t("previewOn")} <button class="btn btn-sm btn-ghost" data-gr="preview">${t("previewOff")}</button></div>` : ""}
      <div class="gr-cover ${hero ? "gr-hero" : ""} ${hero && cover ? "gr-hero-photo" : ""}">${cover ? `<img src="${esc(cover.data)}" alt="">` : hero ? "" : `<span aria-hidden="true">🏠</span>`}
        ${hero && !cover ? `<blockquote class="gr-verse">«${t("verse")}»<cite>${t("verseRef")}</cite></blockquote>` : ""}
        <button class="gr-back" data-gr="back" aria-label="${t("back")}">‹</button>
        ${canEdit(g) && hero ? `<button class="gr-edit-toggle" data-gr="tab" data-v="${tab === "settings" ? "home" : "settings"}" aria-pressed="${tab === "settings"}" aria-label="${tab === "settings" ? t("closeEdit") : t("settings")}" title="${tab === "settings" ? t("closeEdit") : t("settings")}">${tab === "settings" ? "🔒" : "✎"}</button>` : ""}</div>
      ${tab === "about" ? `<h2 class="gr-title">${esc(title(g))}</h2>` : ""}
      <div class="stack">${hero ? homeView() : `${inn ? tilesHtml(g) : ""}${view()}`}</div></div>`;
  }
  const isOpen = () => !!opened;
  const screen = () => { if (!room) openRoom(opened); setTimeout(refresh, 0); return `<div id="gr-root">${roomHtml()}</div>`; };

  /* ---------------- действия ---------------- */
  const take = (k) => { const v = String(drafts[k] || "").trim(); delete drafts[k]; return v; };
  async function act(b) {
    const a = b.dataset.gr, g = b.dataset.g || (room && room.g), id = b.dataset.id, mid = b.dataset.m;
    const ref = g ? gref(g) : null;
    const meeting = () => ref.collection("meetings").doc(mid);
    switch (a) {
      case "ask": asking = g; return refresh();
      case "request": {
        const phone = take("phone").slice(0, 30), guest = !member();
        const name = guest ? take("gname").slice(0, 120) : myName();
        if (phone.replace(/\D/g, "").length < 6 || name.length < 2) return toast(t("short"));
        if (guest) {
          await ref.collection("requests").add({ name, phone, ts: Date.now(), guest: true });
          localStorage.setItem(flagKey(g), "1");
        } else await ref.collection("requests").doc(uid()).set({ name, phone, ts: Date.now() });
        asking = ""; return refresh();
      }
      case "cancel": return ref.collection("requests").doc(uid()).delete();
      case "open": return open(g);
      case "home-open": if (typeof closeModal === "function") closeModal(); AppState.tab = "departments"; AppState.activeDepartment = "homegroups"; AppState.deptSubtab = "catalog"; return open(g, "home");
      case "back": if (room && (inside(room.g) || (preview && canEdit(room.g))) && tab !== "home") { tab = "home"; return refresh(); } closeRoom(); opened = ""; preview = false; return render();
      case "tab": slide = b.dataset.v !== tab; tab = b.dataset.v; return refresh();
      case "edit": editing = true; return refresh();
      case "preview": preview = !preview; tab = preview ? "home" : "about"; return refresh();
      case "settings-save": {
        const v = fields();
        Object.keys(v).forEach((k) => { if (drafts["set-" + k] !== undefined) v[k] = drafts["set-" + k]; });
        Object.keys(v).forEach((k) => { v[k] = String(v[k] || "").trim().slice(0, k === "about" ? 1500 : k === "time" ? 5 : k === "day" ? 40 : k === "name" ? 80 : 120); });
        try {
          await ref.collection("public").doc("profile").set(v);
          Object.keys(v).forEach((k) => delete drafts["set-" + k]);
          toast(t("saved"));
          tab = "home";
        } catch (e) { console.warn(e); toast(t("err")); }
        return refresh();
      }
      case "profile": {
        const about = drafts.about !== undefined ? drafts.about : room.profile.about || "";
        delete drafts.about;
        await ref.collection("public").doc("profile").set({ about: String(about).trim().slice(0, 1500) }, { merge: true });
        editing = false; return refresh();
      }
      case "photo-del": if (confirm(t("sure"))) await ref.collection("photos").doc(id).delete(); return;
      case "accept": {
        const q = room.requests.find((y) => y.id === id);
        const batch = db().batch();
        batch.set(ref.collection("people").doc(id), { name: q.name, phone: "", joinedAt: Date.now() });
        batch.set(ref.collection("phones").doc(id), { phone: q.phone });
        batch.delete(ref.collection("requests").doc(id));
        return batch.commit();
      }
      case "decline": return ref.collection("requests").doc(id).delete();
      case "add-open": adding = !adding; return refresh();
      case "add-one": {
        const who = (Cloud.S.members || []).find((y) => y.id === id);
        if (!who) return;
        try {
          await ref.collection("people").doc(id).set({ name: String(who.name).slice(0, 120), phone: "", joinedAt: Date.now() });
          toast(t("added"));
        } catch (e) { console.warn(e); toast(t("addFail")); }
        return;
      }
      case "kick": case "leave": {
        if (!confirm(t("sure"))) return;
        const who = a === "leave" ? uid() : id, batch = db().batch();
        batch.delete(ref.collection("people").doc(who));
        batch.delete(ref.collection("phones").doc(who));
        return batch.commit();
      }
      case "share": return ref.collection("people").doc(uid()).update({ phone: take("myphone").slice(0, 30) }); // пустое поле — скрыть
      case "address": { const v = take("address"); if (v) await ref.collection("private").doc("info").set({ address: v.slice(0, 200) }); return; }
      case "meet-add": {
        const date = drafts.date, time = drafts.time || "", topic = String(drafts.topic || "").trim();
        if (!date || !topic) return toast(t("date") + " · " + t("topic"));
        delete drafts.date; delete drafts.time; delete drafts.topic;
        const songs = take("songs").slice(0, 2000);
        const data = { date, time, topic: topic.slice(0, 100) }, program = (flushSongs(), take("plan")).slice(0, 2000);
        if (program) data.plan = program;
        if (songs) data.songs = songs;
        if (editMeet) await ref.collection("meetings").doc(editMeet).set(data);
        else await ref.collection("meetings").add(data);
        editMeet = ""; formOpen = false;
        return refresh();
      }
      case "meet-new": formOpen = true; editMeet = ""; drafts.time = (group(room.g) || {}).time || ""; return refresh();
      case "meet-close": formOpen = false; editMeet = ""; ["date", "time", "topic", "plan", "songs"].forEach((k) => delete drafts[k]); return refresh();
      case "next-plan": planShown = !planShown; unfold = planShown; return refresh();
      case "next-menu": menuShown = !menuShown; return refresh();
      case "meet-edit": {
        menuShown = false;
        const x = room.meetings.find((y) => y.id === mid);
        if (!x) return;
        editMeet = mid; formOpen = true; Object.assign(drafts, { date: x.date, time: x.time, topic: x.topic, plan: fullPlan(x) });
        refresh();
        const form = document.querySelector('#gr-root [data-draft="date"]');
        if (form) form.scrollIntoView({ block: "center" });
        return;
      }
      case "item-add": {
        const v = (b.dataset.title || take("item")).replace(/[|\n]/g, " ").trim();
        const next = rows(drafts.plan).concat(v ? [v] : []).join("\n");
        if (next.length <= 2000) drafts.plan = next;
        return refresh();
      }
      case "item-del": {
        const list = rows(drafts.plan), i = Number(b.dataset.v);
        let n = 1; // вместе с пунктом убираем его песни
        if (list[i] && !list[i].startsWith(SONG)) while ((list[i + n] || "").startsWith(SONG)) n++;
        list.splice(i, n);
        drafts.plan = list.join("\n");
        dropSongDrafts();
        return refresh();
      }
      case "song-add": {
        addSong(Number(b.dataset.v));
        dropSongDrafts();
        return refresh();
      }
      case "meet-del": menuShown = false; refresh(); if (confirm(t("sure"))) await meeting().delete(); return;
      case "rsvp": return meeting().collection("rsvp").doc(uid()).set({ name: myName(), going: !!b.dataset.v });
      case "plan-menu": menuPlan = menuPlan === id ? "" : id; return refresh();
      case "plan-form": if (leads(g)) { menuPlan = ""; refresh(); planForm(id); } return;
      case "plan-save": {
        b.disabled = true;
        try { await planSave(id); } finally { b.disabled = false; }
        return;
      }
      case "plan-del": menuPlan = ""; refresh(); if (confirm(t("sure"))) await ref.collection("plans").doc(id).delete(); return;
      case "plan-status": await ref.collection("plans").doc(id).update({ status: b.dataset.v }); return toast(t("saved"));
      case "plan-remind": return toast(`${t("remind")}: ${room.plans.filter((x) => x.status === "pending").length}`);
      case "send": {
        const text = take("msg").slice(0, 1000);
        if (!text) return;
        const box = document.querySelector('[data-draft="msg"]');
        if (box) box.value = "";
        const reply = MsgUI.takeReply("group");
        const batch = db().batch();
        const mref = ref.collection("messages").doc();
        batch.set(mref, Object.assign({ uid: uid(), name: myName(), text, ts: Date.now() }, reply ? { reply } : {}));
        batch.set(ref.collection("private").doc("last"), { from: uid(), ts: Date.now() });
        try { await batch.commit(); } catch (e) { drafts.msg = text; refresh(); MsgUI.setReply("group", reply); throw e; }
        Push.chat("group", ref.id, mref.id);
        return;
      }
    }
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest && e.target.closest('[data-action="hg-edit"]')) return; // карандаш не открывает группу
    const b = e.target.closest && e.target.closest("[data-gr]");
    if ((menuShown || menuPlan) && !(e.target.closest && e.target.closest(".gr-pop, .gr-next-menu"))) { menuShown = false; menuPlan = ""; if (!b) refresh(); }
    if (b) act(b).catch((err) => { console.warn(err); toast(t("err")); });
  });
  document.addEventListener("input", (e) => { const k = e.target.dataset && e.target.dataset.draft; if (k) drafts[k] = e.target.value; });

  // уведомления: без текста сообщения
  function watch(put) {
    const unsub = [];
    if (!member()) return unsub;
    all().forEach((g) => {
      if (leads(g.id)) unsub.push(gref(g.id).collection("requests").onSnapshot((s) =>
        put("req-" + g.id, docs(s).map((q) => ({ icon: "🏠", head: `${t("newReq")}: ${title(g.id)}`, text: q.name, ts: q.ts, g: g.id }))), () => {}));
      unsub.push(gref(g.id).collection("private").doc("last").onSnapshot((s) => {
        const d = s.exists ? s.data() : null;
        put("msg-" + g.id, d && d.from !== uid() ? [{ icon: "💬", head: `${t("newMsg")}: ${title(g.id)}`, text: "", ts: d.ts, g: g.id }] : []);
      }, () => {}));
    });
    return unsub;
  }

  const leave = () => { closeRoom(); opened = ""; preview = false; adding = false; };

  /* ---- встречи своих групп для общего календаря ---- */
  let meets = {};
  function events() {
    if (!sync()) return [];
    const from = new Date(Date.now() - 90 * 864e5).toLocaleDateString("sv");
    return all().filter((g) => inside(g.id)).reduce((list, g) => {
      if (!meets[g.id]) {
        const entry = meets[g.id] = { list: [] };
        card(g.id).unsub.push(gref(g.id).collection("meetings").where("date", ">=", from)
          .onSnapshot((s) => { entry.list = s.docs.map((d) => Object.assign({ id: d.id }, d.data())); if (AppState.tab === "calendar") render(); }, () => {}));
      }
      const name = loc(g, "district");
      return list.concat(meets[g.id].list.map((m) => ({
        id: "gm_" + g.id + "_" + m.id, title: name + (m.topic ? ": " + m.topic : ""), date: m.date, time: m.time,
        department: "homegroups", visibility: "members", groupMeet: true,
      })));
    }, []);
  }

  MsgUI.register("group", {
    ref: () => (room && opened && room.inside ? gref(opened) : null),
    get: (id) => room && room.msgs.find((m) => m.id === id),
    author: () => "—",
    canDelete: (m) => m.uid === uid(),
    remove: async (id) => {
      if (!confirm(t("sure"))) return;
      try { await gref(opened).collection("messages").doc(id).delete(); }
      catch (err) { console.warn(err); toast(t("err")); }
    },
  });

  const openChat = (g) => open(g, "chat");
  return { events, catalog, home, screen, isOpen, reset, watch, leave, openChat, current: () => opened };
})();
