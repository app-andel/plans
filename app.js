/* =========================================================================
   Церковное приложение — app.js
   Вся логика: словарь RU/UA, роли, DataService (localStorage + опциональный
   Google Apps Script), рендеринг экранов, модальные окна.
   ========================================================================= */

/* ---------------------------------------------------------------------
   1. СЛОВАРЬ ЛОКАЛИЗАЦИИ (RU / UA)
   --------------------------------------------------------------------- */
const I18N = {
  ru: {
    appName: "Церковь | Жизнь общины",
    tabHome: "Главная",
    tabCalendar: "Календарь",
    tabDepartments: "Отделы",
    tabProfile: "Профиль",
    demoLabel: "Демо-режим (роль)",
    roleGuest: "Гость",
    roleMember: "Член церкви",
    roleVolunteer: "Служитель",
    roleLeader: "Руководитель",
    roleSecretary: "Секретарь",
    roleAdmin: "Администратор",
    roleOwner: "Основатель",
    loginTitle: "Вход",
    loginPhone: "Номер телефона",
    loginName: "Ваше имя",
    loginButton: "Войти",
    loginHint: "Телефон — ваш уникальный идентификатор, чтобы не создавались дубли записей.",
    greetingMorning: "Доброе утро",
    greetingDay: "Добрый день",
    greetingEvening: "Добрый вечер",
    nextService: "Ближайшее богослужение",
    myUpcoming: "Мои ближайшие служения",
    confirm: "Подтвердить",
    needReplace: "Нужна замена",
    announcementsFeed: "Объявления церкви",
    filterAll: "Общие",
    filterMembers: "Для членов",
    quickActions: "Быстрые действия",
    prayerRequest: "Подать молитвенную нужду",
    wantToServe: "Хочу служить в отделе",
    calendarGeneral: "Общий календарь",
    calendarMembers: "Для членов церкви",
    createEvent: "+ Создать мероприятие",
    participate: "Принять участие",
    participantsList: "Записавшиеся",
    needTransport: "Нужен транспорт",
    canDrive: "Могу подвезти",
    willGo: "Пойду",
    comment: "Комментарий",
    save: "Сохранить",
    cancel: "Отмена",
    close: "Закрыть",
    departmentsTitle: "Отделы церкви",
    newDepartment: "+ Новый отдел",
    tabSchedule: "График и задачи",
    tabChat: "Объявления и чат",
    tabTeam: "Команда",
    notifyTelegram: "Оповестить всех в Telegram",
    remindUnanswered: "Напомнить тем, кто не ответил",
    homeGroups: "Домашние церкви",
    homeGroupsCatalog: "Каталог домашних групп",
    district: "Район",
    dayOfWeek: "День недели",
    joinGroup: "Записаться в группу",
    musicDept: "Музыкальный отдел",
    serviceOrder: "План служения",
    setlist: "Сет-лист песен",
    literatureDept: "Литературный отдел",
    familyDept: "Семейный отдел",
    youthDept: "Молодёжный отдел",
    deaconDept: "Дьяконский отдел",
    profileTitle: "Профиль",
    name: "Имя",
    phone: "Телефон",
    role: "Роль",
    myDepartments: "Мои отделы",
    myUnavailable: "Мои даты недоступности",
    addDate: "+ Добавить дату",
    notifSettings: "Настройки оповещений",
    language: "Язык интерфейса",
    gasUrlLabel: "URL базы данных (Google Apps Script)",
    gasUrlHint: "Если поле пустое — приложение работает на встроенных демо-данных с сохранением в этом браузере.",
    logout: "Выйти",
    addDepartment: "Добавить отдел",
    deptName: "Название отдела",
    deptIcon: "Иконка (эмодзи)",
    deptDescription: "Описание",
    deptLeader: "Руководитель",
    createEventTitle: "Новое мероприятие",
    eventTitle: "Название",
    eventDate: "Дата",
    eventTime: "Время",
    eventLocation: "Адрес / локация",
    eventOrganizer: "Отдел-организатор",
    eventDescription: "Описание и программа",
    eventVisibility: "Видимость",
    visPublic: "Для всех (общий)",
    visMembers: "Только для членов церкви",
    statusConfirmed: "Подтвердил(а)",
    statusNeedReplace: "Нужна замена",
    statusPending: "Ожидает ответа",
    reasonLabel: "Причина",
    assign: "Назначить",
    person: "Служитель",
    taskStatus: "Статус",
    requestJoinDept: "Подать заявку в отдел",
    yourApplicationSent: "Заявка отправлена руководителю отдела",
    noEvents: "Пока нет мероприятий в этой категории.",
    noAnnouncements: "Пока нет объявлений.",
    noTasks: "Пока нет назначений.",
    write: "Написать",
    send: "Отправить",
    availability: "Доступен(на)",
    unavailableNow: "Недоступен(на)",
    song: "Песня",
    key: "Тональность",
    bpm: "Темп (BPM)",
    link: "Ссылка",
    addSong: "+ Добавить песню",
    addStep: "+ Добавить пункт плана",
    time: "Время",
    stepTitle: "Пункт программы",
    deptApplications: "Заявки на вступление",
    approve: "Принять",
    reject: "Отклонить",
    savedOk: "Сохранено",
    thankYou: "Спасибо!",
    guestQuickJoinHint: "Укажите имя и телефон, чтобы записаться без создания аккаунта.",
    membersOnlyNotice: "Этот раздел доступен только авторизованным членам церкви.",
    switchToMember: "Войти как член церкви",
    fillRequired: "Заполните, пожалуйста, обязательные поля.",
    editing: "Редактирование",
    photosTitle: "Фотографии общины",
    deptPhotos: "Фото отдела",
    addPhoto: "Добавить фото",
    addCover: "Добавить обложку",
    replacePhoto: "Заменить фото",
    deletePhoto: "Удалить фото",
    photoCaption: "Подпись",
    choosePhoto: "Выберите фотографию",
    photoLimit: "Достигнут лимит фотографий. Удалите старые.",
    photoFail: "Не удалось сохранить или удалить фото",
    joinButton: "Кнопка «Принять участие»",
    joinShow: "Показывать",
    joinHide: "Не показывать",
    joinWho: "Кто может участвовать",
    joinAll: "Все, кто видит мероприятие",
    joinSelected: "Только выбранные участники",
    joinInvitedOnly: "Участие только для приглашённых",
    joinPick: "Выберите хотя бы одного участника",
    joinSettings: "Настроить участие и повтор",
    loginTitleBtn: "Вход",
  },
  ua: {
    appName: "Церква | Життя громади",
    tabHome: "Головна",
    tabCalendar: "Календар",
    tabDepartments: "Відділи",
    tabProfile: "Профіль",
    demoLabel: "Демо-режим (роль)",
    roleGuest: "Гість",
    roleMember: "Член церкви",
    roleVolunteer: "Служитель",
    roleLeader: "Керівник",
    roleSecretary: "Секретар",
    roleAdmin: "Адміністратор",
    roleOwner: "Засновник",
    loginTitle: "Вхід",
    loginPhone: "Номер телефону",
    loginName: "Ваше ім'я",
    loginButton: "Увійти",
    loginHint: "Телефон — ваш унікальний ідентифікатор, щоб не створювалися дублі записів.",
    greetingMorning: "Доброго ранку",
    greetingDay: "Доброго дня",
    greetingEvening: "Доброго вечора",
    nextService: "Найближче богослужіння",
    myUpcoming: "Мої найближчі служіння",
    confirm: "Підтвердити",
    needReplace: "Потрібна заміна",
    announcementsFeed: "Оголошення церкви",
    filterAll: "Загальні",
    filterMembers: "Для членів",
    quickActions: "Швидкі дії",
    prayerRequest: "Подати молитовну потребу",
    wantToServe: "Хочу служити у відділі",
    calendarGeneral: "Загальний календар",
    calendarMembers: "Для членів церкви",
    createEvent: "+ Створити захід",
    participate: "Взяти участь",
    participantsList: "Ті, хто записався",
    needTransport: "Потрібен транспорт",
    canDrive: "Можу підвезти",
    willGo: "Піду",
    comment: "Коментар",
    save: "Зберегти",
    cancel: "Скасувати",
    close: "Закрити",
    departmentsTitle: "Відділи церкви",
    newDepartment: "+ Новий відділ",
    tabSchedule: "Графік і завдання",
    tabChat: "Оголошення і чат",
    tabTeam: "Команда",
    notifyTelegram: "Сповістити всіх у Telegram",
    remindUnanswered: "Нагадати тим, хто не відповів",
    homeGroups: "Домашні церкви",
    homeGroupsCatalog: "Каталог домашніх груп",
    district: "Район",
    dayOfWeek: "День тижня",
    joinGroup: "Записатися до групи",
    musicDept: "Музичний відділ",
    serviceOrder: "План служіння",
    setlist: "Сет-лист пісень",
    literatureDept: "Літературний відділ",
    familyDept: "Сімейний відділ",
    youthDept: "Молодіжний відділ",
    deaconDept: "Дияконський відділ",
    profileTitle: "Профіль",
    name: "Ім'я",
    phone: "Телефон",
    role: "Роль",
    myDepartments: "Мої відділи",
    myUnavailable: "Мої дати недоступності",
    addDate: "+ Додати дату",
    notifSettings: "Налаштування сповіщень",
    language: "Мова інтерфейсу",
    gasUrlLabel: "URL бази даних (Google Apps Script)",
    gasUrlHint: "Якщо поле порожнє — застосунок працює на вбудованих демо-даних зі збереженням у цьому браузері.",
    logout: "Вийти",
    addDepartment: "Додати відділ",
    deptName: "Назва відділу",
    deptIcon: "Іконка (емодзі)",
    deptDescription: "Опис",
    deptLeader: "Керівник",
    createEventTitle: "Новий захід",
    eventTitle: "Назва",
    eventDate: "Дата",
    eventTime: "Час",
    eventLocation: "Адреса / локація",
    eventOrganizer: "Відділ-організатор",
    eventDescription: "Опис і програма",
    eventVisibility: "Видимість",
    visPublic: "Для всіх (загальний)",
    visMembers: "Тільки для членів церкви",
    statusConfirmed: "Підтвердив(ла)",
    statusNeedReplace: "Потрібна заміна",
    statusPending: "Очікує відповіді",
    reasonLabel: "Причина",
    assign: "Призначити",
    person: "Служитель",
    taskStatus: "Статус",
    requestJoinDept: "Подати заявку до відділу",
    yourApplicationSent: "Заявку надіслано керівнику відділу",
    noEvents: "Поки немає заходів у цій категорії.",
    noAnnouncements: "Поки немає оголошень.",
    noTasks: "Поки немає призначень.",
    write: "Написати",
    send: "Надіслати",
    availability: "Доступний(на)",
    unavailableNow: "Недоступний(на)",
    song: "Пісня",
    key: "Тональність",
    bpm: "Темп (BPM)",
    link: "Посилання",
    addSong: "+ Додати пісню",
    addStep: "+ Додати пункт плану",
    time: "Час",
    stepTitle: "Пункт програми",
    deptApplications: "Заявки на вступ",
    approve: "Прийняти",
    reject: "Відхилити",
    savedOk: "Збережено",
    thankYou: "Дякуємо!",
    guestQuickJoinHint: "Вкажіть ім'я і телефон, щоб записатися без створення акаунта.",
    membersOnlyNotice: "Цей розділ доступний лише авторизованим членам церкви.",
    switchToMember: "Увійти як член церкви",
    fillRequired: "Будь ласка, заповніть обов'язкові поля.",
    editing: "Редагування",
    photosTitle: "Фотографії громади",
    deptPhotos: "Фото відділу",
    addPhoto: "Додати фото",
    addCover: "Додати обкладинку",
    replacePhoto: "Замінити фото",
    deletePhoto: "Видалити фото",
    photoCaption: "Підпис",
    choosePhoto: "Оберіть фотографію",
    photoLimit: "Досягнуто ліміт фотографій. Видаліть старі.",
    photoFail: "Не вдалося зберегти або видалити фото",
    joinButton: "Кнопка «Взяти участь»",
    joinShow: "Показувати",
    joinHide: "Не показувати",
    joinWho: "Хто може брати участь",
    joinAll: "Усі, хто бачить захід",
    joinSelected: "Лише обрані учасники",
    joinInvitedOnly: "Участь лише для запрошених",
    joinPick: "Оберіть хоча б одного учасника",
    joinSettings: "Налаштувати участь і повтор",
    loginTitleBtn: "Вхід",
  },
};

function t(key) {
  const custom = typeof Cloud !== "undefined" && Cloud.enabled ? Cloud.uiLabel(key) : "";
  if (custom) return custom;
  const lang = Data.get().settings.language || "ru";
  return (I18N[lang] && I18N[lang][key]) || I18N.ru[key] || key;
}

/* ---------------------------------------------------------------------
   1a. ПЕРЕВОД СОДЕРЖИМОГО БЛОКОВ
   Стандартные тексты переводятся по словарю пар [RU, UA]. Свои тексты
   берутся из полей *_ru / *_ua, которые заполняются в формах.
   --------------------------------------------------------------------- */
const PAIRS = [
  ['Домашние церкви (Малые группы)', 'Домашні церкви (Малі групи)'],
  ['Малые группы по районам города для общения и изучения Слова.', 'Малі групи по районах міста для спілкування та вивчення Слова.'],
  ['Музыкальный отдел (Прославление и звук)', 'Музичний відділ (Прославлення та звук)'],
  ['Вокал, инструменты, звук и проекция на богослужениях.', 'Вокал, інструменти, звук і проєкція на богослужіннях.'],
  ['Литературный отдел', 'Літературний відділ'],
  ['Церковная газета, библиотека, обзоры книг, медиа-материалы.', 'Церковна газета, бібліотека, огляди книг, медіаматеріали.'],
  ['Семейный отдел', 'Сімейний відділ'],
  ['Семейные встречи, добрачные консультации, семинары для супругов.', 'Сімейні зустрічі, дошлюбні консультації, семінари для подружжя.'],
  ['Молодёжный отдел', 'Молодіжний відділ'],
  ['Молодёжные собрания, выезды, спортивные встречи.', 'Молодіжні зібрання, виїзди, спортивні зустрічі.'],
  ['Дьяконский отдел', 'Дияконський відділ'],
  ['Причастие, помощь нуждающимся, посещение больных, хозяйственные поручения.', 'Причастя, допомога нужденним, відвідування хворих, господарські доручення.'],
  ['Воскресное богослужение', 'Недільне богослужіння'],
  ['Главный зал церкви, ул. Соборна, 10', 'Головна зала церкви, вул. Соборна, 10'],
  ['Общее воскресное богослужение с прославлением и проповедью.', 'Спільне недільне богослужіння з прославленням і проповіддю.'],
  ['Молодёжный вечер прославления', 'Молодіжний вечір прославлення'],
  ['Молодёжный зал', 'Молодіжна зала'],
  ['Вечер прославления, игры и общение для молодёжи.', 'Вечір прославлення, ігри та спілкування для молоді.'],
  ['Членское собрание', 'Членські збори'],
  ['Главный зал церкви', 'Головна зала церкви'],
  ['Ежеквартальное членское собрание, отчёты отделов.', 'Щоквартальні членські збори, звіти відділів.'],
  ['Ночь молитвы', 'Ніч молитви'],
  ['Малый молитвенный зал', 'Мала молитовна зала'],
  ['Общецерковная ночь молитвы и поста.', 'Загальноцерковна ніч молитви та посту.'],
  ['Сбор одежды для нуждающихся', 'Збір одягу для нужденних'],
  ['Диаконский отдел собирает тёплые вещи до конца месяца.', 'Дияконський відділ збирає теплі речі до кінця місяця.'],
  ['Собрание лидеров отделов', 'Збори лідерів відділів'],
  ['Встреча всех лидеров в четверг после богослужения.', 'Зустріч усіх лідерів у четвер після богослужіння.'],
  ['Вступление / приветствие', 'Вступ / привітання'],
  ['Песни прославления', 'Пісні прославлення'],
  ['Проповедь', 'Проповідь'],
  ['Причастие — подготовка', 'Причастя — підготовка'],
  ['Приглашаем на новую домашнюю группу в центре города каждую среду!', 'Запрошуємо на нову домашню групу в центрі міста щосереди!'],
  ['Репетиция в субботу в 17:00, прошу всех быть вовремя.', 'Репетиція в суботу о 17:00, прошу всіх бути вчасно.'],
  ['Пастор Андрей', 'Пастор Андрій'],
  ['Пастор Андрей Бойко', 'Пастор Андрій Бойко'],
  ['Игорь Петренко', 'Ігор Петренко'],
  ['Елена Коваль', 'Олена Коваль'],
  ['Гитара', 'Гітара'],
  ['Центр', 'Центр'],
  ['Левый берег', 'Лівий берег'],
  ['Среда', 'Середа'],
  ["Пятница", "П'ятниця"],
  ['Евангелие от Иоанна', 'Євангеліє від Івана'],
  ['Притчи Соломона', 'Притчі Соломона'],
  ['ул. Соборная, 5', 'вул. Соборна, 5'],
  ['ул. Мира, 21', 'вул. Миру, 21'],
  ['Верстка номера газеты', 'Верстка номера газети']
];
const PAIR_MAP = new Map();
PAIRS.push(["Администратор", "Адміністратор"]);
PAIRS.forEach((p) => p.forEach((s) => PAIR_MAP.set(s, p)));

function lang() {
  return Data.get().settings.language === "ua" ? "ua" : "ru";
}
function tr(str) {
  const p = PAIR_MAP.get(str);
  return p ? p[lang() === "ua" ? 1 : 0] : str;
}
function loc(item, field) {
  return item[field + "_" + lang()] || tr(item[field] || "");
}

// два поля ввода (RU и UA) для одного текста
function biInputs(prefix, field, label, item, multiline) {
  return ["ru", "ua"].map((l, i) => {
    const pair = PAIR_MAP.get(item[field]);
    let value = item[field + "_" + l] || (pair ? pair[i] : "");
    if (!value && l === "ru" && !item[field + "_ua"]) value = item[field] || "";
    const id = `${prefix}-${field}-${l}`;
    const caption = `${label} (${l.toUpperCase()})`;
    return `<label>${caption}${multiline
      ? `<textarea class="input" id="${id}">${escapeHtml(value)}</textarea>`
      : `<input class="input" id="${id}" value="${escapeHtml(value)}">`}</label>`;
  }).join("");
}
function readBi(prefix, field) {
  const get = (l) => document.getElementById(`${prefix}-${field}-${l}`).value.replace(/[<>"]/g, "").trim().slice(0, 1000);
  const ru = get("ru"), ua = get("ua");
  return { [field]: ru || ua, [field + "_ru"]: ru, [field + "_ua"]: ua };
}

/* ---------------------------------------------------------------------
   1b. УЧАСТИЕ В МЕРОПРИЯТИИ
   --------------------------------------------------------------------- */
function canJoin(e) {
  if (e.join === "no") return false;
  return e.audience !== "selected" || (e.invited || []).includes(currentUser().id);
}
function joinFields(e) {
  const invited = e.invited || [];
  const opt = (v, key, cur) => `<option value="${v}" ${v === cur ? "selected" : ""}>${t(key)}</option>`;
  return `
    <label>${t("joinButton")}<select class="input" id="join-show">
      ${opt("yes", "joinShow", e.join || "yes")}${opt("no", "joinHide", e.join)}
    </select></label>
    <div class="join-options" ${e.join === "no" ? "hidden" : ""}>
      <label>${t("joinWho")}<select class="input" id="join-audience">
        ${opt("all", "joinAll", e.audience || "all")}${opt("selected", "joinSelected", e.audience)}
      </select></label>
      <div class="join-people" ${e.audience === "selected" ? "" : "hidden"}>
        ${allUsers().filter((u) => u.role !== "guest").map((u) => `
          <label class="checkbox-row"><input type="checkbox" class="join-person" value="${escapeHtml(u.id)}" ${invited.includes(u.id) ? "checked" : ""}> ${escapeHtml(tr(u.name))}</label>`).join("")}
      </div>
    </div>`;
}
// возвращает null, если выбраны «только выбранные», но никто не отмечен
function readJoin() {
  const join = document.getElementById("join-show").value;
  const audience = document.getElementById("join-audience").value;
  const invited = [...document.querySelectorAll(".join-person:checked")].map((x) => x.value);
  if (join === "yes" && audience === "selected" && !invited.length) { toast(t("joinPick")); return null; }
  return { join, audience, invited };
}
document.addEventListener("change", (ev) => {
  if (ev.target.id === "join-show") document.querySelector(".join-options").hidden = ev.target.value === "no";
  if (ev.target.id === "join-audience") document.querySelector(".join-people").hidden = ev.target.value !== "selected";
});

function isAdminUser() {
  return ["admin", "owner"].includes(currentUser().role);
}
function canEditEvents() {
  return cloudOn() ? currentUser().role === "owner" : hasAtLeast("leader");
}

/* ---------------------------------------------------------------------
   2. DATASERVICE — слой работы с данными (localStorage + опц. Google Apps Script)
   --------------------------------------------------------------------- */
const STORAGE_KEY = "church_app_data_v1";

const DEMO_SEED = {
  settings: { language: "ru", gasUrl: "" },
  currentUserId: null,
  demoRole: "guest", // guest | member | volunteer | leader
  users: [
    { id: "u-guest", name: "", phone: "", role: "guest", departments: [], unavailable: [] },
    { id: "u-member", name: "Олена Коваль", phone: "+380501112233", role: "member", departments: [], unavailable: [] },
    { id: "u-volunteer", name: "Ігор Петренко", phone: "+380671234567", role: "volunteer", departments: ["music"], unavailable: ["2026-12-20"] },
    { id: "u-leader", name: "Пастор Андрій Бойко", phone: "+380931112244", role: "leader", departments: ["music", "deacon"], unavailable: [] },
    { id: "u-admin", name: "Администратор", phone: "+380000000000", role: "admin", departments: [], unavailable: [] },
  ],
  departments: [
    {
      id: "homegroups", name: "Домашние церкви (Малые группы)", icon: "🏠",
      description: "Малые группы по районам города для общения и изучения Слова.",
      leaderId: "u-leader",
      members: [
        { id: "u-leader", name: "Пастор Андрій Бойко", phone: "+380931112244", available: true },
      ],
      schedule: [],
      announcements: [
        { id: "a1", author: "Пастор Андрій", text: "Запрошуємо на нову домашню групу в центрі міста щосереди!", date: "2026-12-08", comments: [] },
      ],
      applications: [],
    },
    {
      id: "music", name: "Музыкальный отдел (Прославление и звук)", icon: "🎸",
      description: "Вокал, инструменты, звук и проекция на богослужениях.",
      leaderId: "u-leader",
      members: [
        { id: "u-volunteer", name: "Ігор Петренко", phone: "+380671234567", available: true },
        { id: "u-leader", name: "Пастор Андрій Бойко", phone: "+380931112244", available: true },
      ],
      schedule: [
        { id: "s1", date: "2026-12-14", role: "Гітара", personId: "u-volunteer", status: "pending" },
      ],
      announcements: [
        { id: "a2", author: "Ігор Петренко", text: "Репетиція в суботу о 17:00, прошу всіх бути вчасно.", date: "2026-12-10", comments: [] },
      ],
      applications: [],
      serviceOrders: [
        {
          id: "so1", date: "2026-12-14",
          steps: [
            { time: "10:00", title: "Вступление / приветствие" },
            { time: "10:05", title: "Песни прославления" },
            { time: "10:30", title: "Проповедь" },
          ],
          setlist: [
            { title: "Свят, Свят, Свят", key: "G", bpm: "72", link: "" },
            { title: "Велич Твоя", key: "D", bpm: "96", link: "" },
          ],
        },
      ],
    },
    {
      id: "literature", name: "Литературный отдел", icon: "📚",
      description: "Церковная газета, библиотека, обзоры книг, медиа-материалы.",
      leaderId: "u-leader",
      members: [],
      schedule: [
        { id: "s2", date: "2026-12-25", role: "Верстка номера газети", personId: null, status: "pending" },
      ],
      announcements: [],
      applications: [],
    },
    {
      id: "family", name: "Семейный отдел", icon: "👨‍👩‍👧",
      description: "Семейные встречи, добрачные консультации, семинары для супругов.",
      leaderId: "u-leader",
      members: [],
      schedule: [],
      announcements: [],
      applications: [],
    },
    {
      id: "youth", name: "Молодёжный отдел", icon: "🔥",
      description: "Молодёжные собрания, выезды, спортивные встречи.",
      leaderId: "u-leader",
      members: [],
      schedule: [],
      announcements: [],
      applications: [],
    },
    {
      id: "deacon", name: "Дьяконский отдел", icon: "🤝",
      description: "Причастие, помощь нуждающимся, посещение больных, хозяйственные поручения.",
      leaderId: "u-leader",
      members: [
        { id: "u-leader", name: "Пастор Андрій Бойко", phone: "+380931112244", available: true },
      ],
      schedule: [
        { id: "s3", date: "2026-12-14", role: "Причастие — подготовка", personId: "u-leader", status: "confirmed" },
      ],
      announcements: [],
      applications: [],
    },
  ],
  homeGroups: [
    { id: "hg1", district: "Центр", day: "Середа", time: "19:00", leader: "Пастор Андрій Бойко", topic: "Євангеліє від Івана", address: "вул. Соборна, 5", members: [] },
    { id: "hg2", district: "Лівий берег", day: "П'ятниця", time: "18:30", leader: "Олена Коваль", topic: "Притчі Соломона", address: "вул. Миру, 21", members: [] },
  ],
  events: [
    {
      id: "e1", title: "Воскресное богослужение", date: "2026-12-14", time: "10:00",
      location: "Главный зал церкви, ул. Соборна, 10", department: "music",
      description: "Общее воскресное богослужение с прославлением и проповедью.",
      visibility: "public", participants: [],
    },
    {
      id: "e2", title: "Молодёжный вечер прославления", date: "2026-12-19", time: "18:00",
      location: "Молодёжный зал", department: "youth",
      description: "Вечер прославления, игры и общение для молодёжи.",
      visibility: "public", participants: [],
    },
    {
      id: "e3", title: "Членское собрание", date: "2026-12-21", time: "17:00",
      location: "Главный зал церкви", department: "deacon",
      description: "Ежеквартальное членское собрание, отчёты отделов.",
      visibility: "members", participants: [],
    },
    {
      id: "e4", title: "Ночь молитвы", date: "2026-12-26", time: "22:00",
      location: "Малый молитвенный зал", department: "deacon",
      description: "Общецерковная ночь молитвы и поста.",
      visibility: "members", participants: [],
    },
  ],
  announcements: [
    { id: "an1", title: "Сбор одежды для нуждающихся", text: "Диаконский отдел собирает тёплые вещи до конца месяца.", visibility: "public", date: "2026-12-09", department: "deacon" },
    { id: "an2", title: "Собрание лидеров отделов", text: "Встреча всех лидеров в четверг после богослужения.", visibility: "members", date: "2026-12-10", department: null },
  ],
  prayerRequests: [],
};

const Data = (function () {
  let cache = null;

  function load() {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      cache = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEMO_SEED));
    } catch (e) {
      cache = JSON.parse(JSON.stringify(DEMO_SEED));
    }
    // сохранённые ранее данные не содержат демо-администратора
    if (!cache.users.some((u) => u.id === "u-admin")) {
      cache.users.push(JSON.parse(JSON.stringify(DEMO_SEED.users.find((u) => u.id === "u-admin"))));
    }
    return cache;
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
    } catch (e) {
      console.warn("Не удалось сохранить данные в localStorage", e);
    }
    // Если указан URL Google Apps Script — отправляем снимок данных туда же
    const gasUrl = cache.settings && cache.settings.gasUrl;
    if (gasUrl && isAdminUser()) {
      fetch(gasUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync", data: cache }),
      }).catch(() => {
        /* тихо игнорируем сетевые ошибки в демо-режиме */
      });
    }
  }

  function get() {
    return load();
  }

  function save() {
    persist();
  }

  function reset() {
    cache = JSON.parse(JSON.stringify(DEMO_SEED));
    persist();
  }

  function uid(prefix) {
    return prefix + "-" + Math.random().toString(36).slice(2, 9);
  }

  return { get, save, reset, uid };
})();

/* ---------------------------------------------------------------------
   3. ПОЛЬЗОВАТЕЛЬ / РОЛИ
   --------------------------------------------------------------------- */
function cloudOn() {
  return typeof Cloud !== "undefined" && Cloud.enabled;
}

function allUsers() {
  return cloudOn() ? Cloud.usersList() : Data.get().users;
}

function currentUser() {
  if (cloudOn()) return Cloud.currentUser();
  const d = Data.get();
  return d.users.find((u) => u.id === d.demoRole) || d.users[0];
}

function setDemoRole(roleId) {
  const d = Data.get();
  d.demoRole = roleId;
  Data.save();
  render();
}

function roleRank(role) {
  return { guest: 0, member: 1, volunteer: 2, leader: 3, secretary: 3, admin: 4, owner: 5 }[role] || 0;
}

function hasAtLeast(role) {
  return roleRank(currentUser().role) >= roleRank(role);
}

/* ---------------------------------------------------------------------
   4. СОСТОЯНИЕ ПРИЛОЖЕНИЯ (навигация)
   --------------------------------------------------------------------- */
const AppState = {
  tab: "home",
  calendarMode: "public", // public | members
  activeDepartment: null,
  deptSubtab: "schedule", // schedule | chat | team
};

/* ---------------------------------------------------------------------
   5. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
   --------------------------------------------------------------------- */
function el(html) {
  const div = document.createElement("div");
  div.innerHTML = html.trim();
  return div.firstElementChild;
}

const MONTHS_RU = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const MONTHS_UA = ["січ", "лют", "бер", "кві", "тра", "чер", "лип", "сер", "вер", "жов", "лис", "гру"];

function formatDateHuman(dateStr) {
  const lang = Data.get().settings.language || "ru";
  const months = lang === "ua" ? MONTHS_UA : MONTHS_RU;
  const d = new Date(dateStr + "T00:00:00");
  if (isNaN(d.getTime())) return dateStr;
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function formatDateParts(dateStr) {
  const lang = Data.get().settings.language || "ru";
  const months = lang === "ua" ? MONTHS_UA : MONTHS_RU;
  const d = new Date(dateStr + "T00:00:00");
  if (isNaN(d.getTime())) return { day: "–", month: "" };
  return { day: d.getDate(), month: months[d.getMonth()] };
}

// блок с названием, которое задал основатель (только для показа)
function shown(dep) {
  if (!dep) return dep;
  if (cloudOn()) return Cloud.dept(dep);
  return Object.assign({}, dep, { name: loc(dep, "name"), description: loc(dep, "description") });
}

function deptById(id) {
  return Data.get().departments.find((dep) => dep.id === id);
}

function userById(id) {
  return allUsers().find((u) => u.id === id);
}

function escapeHtml(str) {
  return (str || "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function toast(msg) {
  const box = document.getElementById("toast");
  box.textContent = msg;
  box.classList.add("show");
  clearTimeout(box._timer);
  box._timer = setTimeout(() => box.classList.remove("show"), 2200);
}

function closeModal() {
  document.getElementById("modal-root").innerHTML = "";
}

function openModal(contentHtml) {
  const root = document.getElementById("modal-root");
  root.innerHTML = `
    <div class="modal-overlay" id="modal-overlay">
      <div class="modal-sheet">
        <button class="modal-close" id="modal-close-btn" aria-label="${t("close")}">✕</button>
        ${contentHtml}
      </div>
    </div>`;
  document.getElementById("modal-overlay").addEventListener("click", (e) => {
    if (e.target.id === "modal-overlay") closeModal();
  });
  document.getElementById("modal-close-btn").addEventListener("click", closeModal);
}

/* ---------------------------------------------------------------------
   6. РЕНДЕРИНГ: ГЛАВНАЯ (ХАБ)
   --------------------------------------------------------------------- */
function greetingByHour() {
  const h = new Date().getHours();
  if (h < 12) return t("greetingMorning");
  if (h < 18) return t("greetingDay");
  return t("greetingEvening");
}

function nextUpcomingEvent() {
  const d = Data.get();
  const now = new Date();
  const visible = d.events.filter((e) => e.visibility === "public" || hasAtLeast("member"));
  const upcoming = visible
    .map((e) => Object.assign({}, e, { date: Repeat.current(e, now) }))
    .filter((e) => new Date(e.date + "T" + (e.time || "00:00")) >= now)
    .sort((a, b) => new Date(a.date + "T" + a.time) - new Date(b.date + "T" + b.time));
  return upcoming[0] || null;
}

function myAssignments() {
  const u = currentUser();
  const d = Data.get();
  const out = [];
  d.departments.forEach((dep) => {
    (dep.schedule || []).forEach((task) => {
      if (task.personId === u.id) out.push({ dep, task });
    });
  });
  return out.sort((a, b) => new Date(a.task.date) - new Date(b.task.date));
}

function renderHome() {
  const u = currentUser();
  const d = Data.get();
  const next = nextUpcomingEvent();
  const assignments = hasAtLeast("volunteer") ? myAssignments() : [];

  const feed = d.announcements
    .filter((a) => a.visibility === "public" || hasAtLeast("member"))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  return `
    ${Photos.cover()}
    <section class="card hero-card">
      <p class="hero-greeting">${greetingByHour()}${u.name ? ", " + escapeHtml(tr(u.name).split(" ")[0]) : ""}</p>
      <h1 class="hero-role">${t("role" + u.role.charAt(0).toUpperCase() + u.role.slice(1))}</h1>
      ${next ? (() => {
        const parts = formatDateParts(next.date);
        const dep = shown(deptById(next.department));
        return `
        <div class="hero-next">
          <div class="hero-ticket-date">
            <span class="hero-ticket-day">${parts.day}</span>
            <span class="hero-ticket-month">${parts.month}</span>
          </div>
          <div class="hero-ticket-info">
            <p class="hero-next-label">${t("nextService")} · ${next.time}</p>
            <p class="hero-next-value">${escapeHtml(loc(next, "title"))}</p>
            <p class="hero-next-meta">📍 ${escapeHtml(loc(next, "location"))}${dep ? " · " + dep.icon : ""}</p>
          </div>
        </div>`;
      })() : ""}
    </section>

    ${assignments.length ? `
      <section>
        <h2 class="section-title">${t("myUpcoming")}</h2>
        <div class="stack">
          ${assignments.map(({ dep, task }) => `
            <div class="card task-card">
              <div class="task-card-main">
                <span class="dept-icon">${shown(dep).icon}</span>
                <div>
                  <p class="task-title">${escapeHtml(tr(task.role))}</p>
                  <p class="task-sub">${escapeHtml(shown(dep).name)} · ${formatDateHuman(task.date)}</p>
                </div>
              </div>
              <div class="task-status status-${task.status}">${t(task.status === "confirmed" ? "statusConfirmed" : task.status === "needReplace" ? "statusNeedReplace" : "statusPending")}</div>
              <div class="row-buttons">
                <button class="btn btn-sm btn-primary" data-action="confirm-task" data-dep="${dep.id}" data-task="${task.id}">${t("confirm")}</button>
                <button class="btn btn-sm btn-ghost" data-action="replace-task" data-dep="${dep.id}" data-task="${task.id}">${t("needReplace")}</button>
              </div>
            </div>
          `).join("")}
        </div>
      </section>` : ""}

    <section>
      <h2 class="section-title">${t("announcementsFeed")}</h2>
      <div class="stack">
        ${feed.length ? feed.slice(0, 6).map((a) => `
          <div class="card announcement-card">
            <p class="ann-title">${escapeHtml(loc(a, "title"))}</p>
            <p class="ann-text">${escapeHtml(loc(a, "text"))}</p>
            <p class="ann-meta">${formatDateHuman(a.date)}${a.visibility === "members" ? " · " + t("filterMembers") : ""}</p>
          </div>
        `).join("") : `<p class="empty-note">${t("noAnnouncements")}</p>`}
      </div>
    </section>

    ${Photos.block("gallery", t("photosTitle"))}

    <section>
      <h2 class="section-title">${t("quickActions")}</h2>
      <div class="quick-actions">
        <button class="btn btn-quick" data-action="open-prayer-modal">🙏 ${t("prayerRequest")}</button>
        <button class="btn btn-quick" data-action="open-serve-modal">🤲 ${t("wantToServe")}</button>
      </div>
    </section>
  `;
}

/* ---------------------------------------------------------------------
   7. РЕНДЕРИНГ: КАЛЕНДАРЬ
   --------------------------------------------------------------------- */
function renderCalendar() {
  const mode = AppState.calendarMode;
  const d = Data.get();
  const canSeeMembers = hasAtLeast("member");

  if (mode === "members" && !canSeeMembers) {
    return `
      <div class="calendar-switch">
        ${calendarSwitchHtml(mode)}
      </div>
      <div class="card empty-state">
        <p>${t("membersOnlyNotice")}</p>
        <button class="btn btn-primary" data-action="demo-switch-role" data-role="u-member">${t("switchToMember")}</button>
      </div>`;
  }

  const events = d.events
    .filter((e) => (mode === "public" ? e.visibility === "public" : e.visibility === "members"))
    .sort((a, b) => Repeat.current(a).localeCompare(Repeat.current(b)));

  return `
    <div class="calendar-switch">
      ${calendarSwitchHtml(mode)}
    </div>
    ${!cloudOn() && hasAtLeast("leader") ? `<button class="btn btn-primary btn-full" data-action="open-create-event">${t("createEvent")}</button>` : ""}
    <div class="stack">
      ${events.length ? events.map(renderEventCard).join("") : `<p class="empty-note">${t("noEvents")}</p>`}
    </div>
  `;
}

function calendarSwitchHtml(mode) {
  return `
    <button class="switch-btn ${mode === "public" ? "active" : ""}" data-action="set-calendar-mode" data-mode="public">${t("calendarGeneral")}</button>
    <button class="switch-btn ${mode === "members" ? "active" : ""}" data-action="set-calendar-mode" data-mode="members">${t("calendarMembers")}</button>
  `;
}

// у повторяющегося мероприятия запись своя на каждую дату
function participantsOn(e, date) {
  return Repeat.isRepeating(e) ? e.participants.filter((p) => p.date === date) : e.participants;
}

function renderEventCard(e) {
  const dep = shown(deptById(e.department));
  const date = Repeat.current(e);
  const people = participantsOn(e, date);
  const count = people.length;
  const u = currentUser();
  const already = people.find((p) => p.phone === u.phone && u.phone);
  const parts = formatDateParts(date);
  return `
    <div class="card event-card">
      <div class="date-chip">
        <span class="date-chip-day">${parts.day}</span>
        <span class="date-chip-month">${parts.month}</span>
      </div>
      <div class="event-card-body">
        <span class="event-time">${e.time}</span>
        <h3 class="event-title">${escapeHtml(loc(e, "title"))}</h3>
        <p class="event-meta">📍 ${escapeHtml(loc(e, "location"))}${dep ? " · " + dep.icon + " " + escapeHtml(dep.name.split(" (")[0]) : ""}</p>
        <p class="event-desc">${escapeHtml(loc(e, "description"))}</p>
        ${Repeat.cardInfo(e, date)}
        ${e.join === "no" ? "" : `
        <div class="event-footer">
          <span class="event-count">👥 ${count}</span>
          ${canJoin(e) ? `
          <button class="btn btn-sm ${already ? "btn-ghost" : "btn-primary"}" data-action="open-participate" data-event="${e.id}">
            ${already ? "✓ " + t("willGo") : t("participate")}
          </button>` : `<span class="event-count">🔒 ${t("joinInvitedOnly")}</span>`}
        </div>
        ${count ? `
          <details class="participants-details">
            <summary>${t("participantsList")} (${count})</summary>
            <ul class="participants-list">
              ${people.map((p) => `<li>${escapeHtml(tr(p.name))}${p.needTransport ? " 🚗" : ""}${p.canDrive ? " 🚙" : ""}</li>`).join("")}
            </ul>
          </details>` : ""}`}
        ${canEditEvents() ? `<button class="btn btn-ghost btn-sm" data-action="open-join-settings" data-event="${e.id}">⚙️ ${t("joinSettings")}</button>` : ""}
      </div>
    </div>
  `;
}

/* ---------------------------------------------------------------------
   8. РЕНДЕРИНГ: ОТДЕЛЫ
   --------------------------------------------------------------------- */
function renderDepartmentsList() {
  const d = Data.get();
  return `
    <div class="card homegroups-link" data-action="open-homegroups">
      <span class="dept-icon">🏠</span>
      <div class="dept-link-main">
        <p class="dept-link-title">${t("homeGroups")}</p>
        <p class="dept-link-sub">${t("homeGroupsCatalog")}</p>
      </div>
      <span class="chev">›</span>
    </div>
    <div class="stack">
      ${d.departments.filter((dep) => dep.id !== "homegroups").map(shown).map((dep) => `
        <div class="card dept-list-card" data-action="open-department" data-dept="${dep.id}">
          <span class="dept-icon">${dep.icon}</span>
          <div class="dept-link-main">
            <p class="dept-link-title">${escapeHtml(dep.name)}</p>
            <p class="dept-link-sub">${escapeHtml(dep.description)}</p>
          </div>
          <span class="chev">›</span>
        </div>
      `).join("")}
    </div>
    ${!cloudOn() && hasAtLeast("leader") ? `<button class="btn btn-primary btn-full" data-action="open-create-department">${t("newDepartment")}</button>` : ""}
  `;
}

function renderHomeGroups() {
  const d = Data.get();
  return `
    <button class="btn btn-ghost" data-action="back-to-departments">‹ ${t("departmentsTitle")}</button>
    <h2 class="section-title">${t("homeGroupsCatalog")}</h2>
    <div class="stack">
      ${d.homeGroups.map((g) => `
        <div class="card">
          <p class="event-title">${escapeHtml(loc(g, "district"))}</p>
          <p class="event-meta">📅 ${escapeHtml(loc(g, "day"))}, ${escapeHtml(g.time)} · 📍 ${escapeHtml(loc(g, "address"))}</p>
          <p class="event-desc">${t("deptLeader")}: ${escapeHtml(loc(g, "leader"))} · ${escapeHtml(loc(g, "topic"))}</p>
          <div class="event-footer">
            <span class="event-count">👥 ${g.members.length}</span>
            <button class="btn btn-sm btn-primary" data-action="join-homegroup" data-group="${g.id}">${t("joinGroup")}</button>
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

function renderDepartmentDetail(deptId) {
  const dep = shown(deptById(deptId));
  if (!dep) return renderDepartmentsList();
  // действия ниже ищут блок по id, поэтому копия нужна только для показа
  const sub = AppState.deptSubtab;
  const u = currentUser();
  const isLeaderHere = hasAtLeast("leader");

  return `
    <button class="btn btn-ghost" data-action="back-to-departments">‹ ${t("departmentsTitle")}</button>
    <div class="dept-header">
      <span class="dept-icon dept-icon-lg">${dep.icon}</span>
      <div>
        <h2 class="dept-header-title">${escapeHtml(dep.name)}</h2>
        <p class="dept-header-sub">${escapeHtml(dep.description)}</p>
      </div>
    </div>
    ${cloudOn() ? Cloud.editButton(dep.id) : ""}

    <div class="subtab-switch">
      <button class="switch-btn ${sub === "schedule" ? "active" : ""}" data-action="set-dept-subtab" data-sub="schedule">${t("tabSchedule")}</button>
      <button class="switch-btn ${sub === "chat" ? "active" : ""}" data-action="set-dept-subtab" data-sub="chat">${t("tabChat")}</button>
      <button class="switch-btn ${sub === "team" ? "active" : ""}" data-action="set-dept-subtab" data-sub="team">${t("tabTeam")}</button>
    </div>

    ${sub === "schedule" ? renderDeptSchedule(dep) : ""}
    ${sub === "chat" ? renderDeptChat(dep) : ""}
    ${sub === "team" ? renderDeptTeam(dep) : ""}

    ${dep.id === "music" ? renderMusicExtras(dep) : ""}

    ${Photos.block(dep.id, t("deptPhotos"))}

    ${!isLeaderHere && !u.departments.includes(dep.id) ? `
      <button class="btn btn-ghost btn-full" data-action="request-join-dept" data-dept="${dep.id}">${t("requestJoinDept")}</button>` : ""}
  `;
}

function renderDeptSchedule(dep) {
  const isLeaderHere = hasAtLeast("leader");
  const tasks = (dep.schedule || []).sort((a, b) => new Date(a.date) - new Date(b.date));
  return `
    ${isLeaderHere ? `
      <button class="btn btn-primary btn-full" data-action="open-assign-task" data-dept="${dep.id}">${t("assign")}</button>
      <button class="btn btn-ghost btn-full" data-action="remind-unanswered" data-dept="${dep.id}">${t("remindUnanswered")}</button>
    ` : ""}
    <div class="stack">
      ${tasks.length ? tasks.map((task) => {
        const person = task.personId ? userById(task.personId) : null;
        return `
        <div class="card task-card">
          <div class="task-card-main">
            <div>
              <p class="task-title">${escapeHtml(tr(task.role))}</p>
              <p class="task-sub">${formatDateHuman(task.date)}${person ? " · " + escapeHtml(tr(person.name)) : ""}</p>
            </div>
          </div>
          <div class="task-status status-${task.status}">${t(task.status === "confirmed" ? "statusConfirmed" : task.status === "needReplace" ? "statusNeedReplace" : "statusPending")}</div>
          ${person && person.id === userById(currentUser().id)?.id ? `
          <div class="row-buttons">
            <button class="btn btn-sm btn-primary" data-action="confirm-task" data-dep="${dep.id}" data-task="${task.id}">${t("confirm")}</button>
            <button class="btn btn-sm btn-ghost" data-action="replace-task" data-dep="${dep.id}" data-task="${task.id}">${t("needReplace")}</button>
          </div>` : ""}
        </div>`;
      }).join("") : `<p class="empty-note">${t("noTasks")}</p>`}
    </div>
  `;
}

function renderDeptChat(dep) {
  const isLeaderHere = hasAtLeast("leader");
  const items = (dep.announcements || []).slice().sort((a, b) => new Date(b.date) - new Date(a.date));
  return `
    ${isLeaderHere ? `
      <div class="card compose-card">
        <textarea id="dept-chat-input" class="input" placeholder="${t("write")}…"></textarea>
        <div class="row-buttons">
          <button class="btn btn-primary btn-sm" data-action="post-dept-announcement" data-dept="${dep.id}">${t("send")}</button>
          <button class="btn btn-ghost btn-sm" data-action="notify-telegram" data-dept="${dep.id}">📣 ${t("notifyTelegram")}</button>
        </div>
      </div>` : ""}
    <div class="stack">
      ${items.length ? items.map((a) => `
        <div class="card announcement-card">
          <p class="ann-title">${escapeHtml(tr(a.author))}</p>
          <p class="ann-text">${escapeHtml(tr(a.text))}</p>
          <p class="ann-meta">${formatDateHuman(a.date)}</p>
          ${(a.comments || []).length ? `
            <div class="comments-list">
              ${a.comments.map((c) => `<p class="comment-line"><b>${escapeHtml(tr(c.author))}:</b> ${escapeHtml(c.text)}</p>`).join("")}
            </div>` : ""}
          <div class="row-buttons">
            <input class="input input-sm" placeholder="${t("comment")}…" id="comment-input-${a.id}">
            <button class="btn btn-sm btn-ghost" data-action="add-comment" data-dept="${dep.id}" data-ann="${a.id}">${t("send")}</button>
          </div>
        </div>
      `).join("") : `<p class="empty-note">${t("noAnnouncements")}</p>`}
    </div>
  `;
}

function renderDeptTeam(dep) {
  const apps = dep.applications || [];
  const isLeaderHere = hasAtLeast("leader");
  return `
    ${isLeaderHere && apps.length ? `
      <h3 class="section-subtitle">${t("deptApplications")}</h3>
      <div class="stack">
        ${apps.map((a) => `
          <div class="card">
            <p class="task-title">${escapeHtml(a.name)}</p>
            <p class="task-sub">${escapeHtml(a.phone)}</p>
            <div class="row-buttons">
              <button class="btn btn-sm btn-primary" data-action="approve-application" data-dept="${dep.id}" data-app="${a.id}">${t("approve")}</button>
              <button class="btn btn-sm btn-ghost" data-action="reject-application" data-dept="${dep.id}" data-app="${a.id}">${t("reject")}</button>
            </div>
          </div>
        `).join("")}
      </div>` : ""}
    <h3 class="section-subtitle">${t("tabTeam")}</h3>
    <div class="stack">
      ${dep.members.length ? dep.members.map((m) => `
        <div class="card member-card">
          <div>
            <p class="task-title">${escapeHtml(tr(m.name))}</p>
            <p class="task-sub">${escapeHtml(m.phone)}</p>
          </div>
          <span class="avail-badge ${m.available ? "avail-yes" : "avail-no"}">${m.available ? t("availability") : t("unavailableNow")}</span>
        </div>
      `).join("") : `<p class="empty-note">—</p>`}
    </div>
  `;
}

function renderMusicExtras(dep) {
  const orders = dep.serviceOrders || [];
  if (!orders.length) return "";
  const order = orders[orders.length - 1];
  const isLeaderHere = hasAtLeast("leader");
  return `
    <h3 class="section-subtitle">${t("serviceOrder")} · ${formatDateHuman(order.date)}</h3>
    <div class="card">
      <ol class="order-steps">
        ${order.steps.map((s) => `<li><b>${s.time}</b> — ${escapeHtml(tr(s.title))}</li>`).join("")}
      </ol>
      ${isLeaderHere ? `<button class="btn btn-ghost btn-sm" data-action="add-order-step" data-dept="${dep.id}" data-order="${order.id}">${t("addStep")}</button>` : ""}
    </div>
    <h3 class="section-subtitle">${t("setlist")}</h3>
    <div class="stack">
      ${order.setlist.map((song) => `
        <div class="card song-card">
          <p class="task-title">${escapeHtml(song.title)}</p>
          <p class="task-sub">${t("key")}: ${escapeHtml(song.key)} · ${t("bpm")}: ${escapeHtml(song.bpm)}${song.link ? ` · <a href="${escapeHtml(song.link)}" target="_blank" rel="noopener">${t("link")}</a>` : ""}</p>
        </div>
      `).join("")}
      ${isLeaderHere ? `<button class="btn btn-ghost btn-sm" data-action="add-song" data-dept="${dep.id}" data-order="${order.id}">${t("addSong")}</button>` : ""}
    </div>
  `;
}

/* ---------------------------------------------------------------------
   9. РЕНДЕРИНГ: ПРОФИЛЬ
   --------------------------------------------------------------------- */
function renderProfile() {
  const u = currentUser();
  const d = Data.get();
  const isGuest = u.role === "guest";

  if (cloudOn() && isGuest) {
    return `${Cloud.renderSection()}${renderLanguageAndSettings()}`;
  }

  if (isGuest) {
    return `
      <div class="card empty-state">
        <p>${t("loginHint")}</p>
        <div class="demo-switch-hint">
          <p class="hero-next-label">${t("demoLabel")}</p>
        </div>
      </div>
      ${renderLanguageAndSettings()}
    `;
  }

  const depNames = u.departments.map((id) => shown(deptById(id))?.name).filter(Boolean);

  return `
    <div class="card profile-card">
      <div class="profile-avatar">${escapeHtml((u.name || "?").charAt(0))}</div>
      <div>
        <p class="profile-name">${escapeHtml(tr(u.name))}</p>
        <p class="profile-phone">${escapeHtml(u.phone)}</p>
        <span class="role-pill">${t("role" + u.role.charAt(0).toUpperCase() + u.role.slice(1))}</span>
      </div>
    </div>

    ${depNames.length ? `
      <h3 class="section-subtitle">${t("myDepartments")}</h3>
      <div class="chips-row">${depNames.map((n) => `<span class="chip">${escapeHtml(n)}</span>`).join("")}</div>
    ` : ""}

    ${hasAtLeast("volunteer") ? `
      <h3 class="section-subtitle">${t("myUnavailable")}</h3>
      <div class="chips-row">
        ${(u.unavailable || []).map((dt) => `<span class="chip chip-removable">${formatDateHuman(dt)} <button data-action="remove-unavailable" data-date="${dt}">✕</button></span>`).join("")}
      </div>
      <div class="row-buttons">
        <input type="date" id="unavail-date-input" class="input">
        <button class="btn btn-sm btn-primary" data-action="add-unavailable">${t("addDate")}</button>
      </div>
    ` : ""}

    ${cloudOn() ? Cloud.renderSection() : ""}

    ${renderLanguageAndSettings()}

    ${cloudOn() ? "" : `<button class="btn btn-ghost btn-full" data-action="logout">${t("logout")}</button>`}
  `;
}

function renderLanguageAndSettings() {
  const d = Data.get();
  const lang = d.settings.language || "ru";
  return `
    <h3 class="section-subtitle">${t("language")}</h3>
    <div class="switch-pair">
      <button class="switch-btn ${lang === "ru" ? "active" : ""}" data-action="set-language" data-lang="ru">RU</button>
      <button class="switch-btn ${lang === "ua" ? "active" : ""}" data-action="set-language" data-lang="ua">UA</button>
    </div>

    ${isAdminUser() ? `
    <h3 class="section-subtitle">${t("gasUrlLabel")}</h3>
    <input type="url" id="gas-url-input" class="input" placeholder="https://script.google.com/..." value="${escapeHtml(d.settings.gasUrl || "")}">
    <p class="hint-text">${t("gasUrlHint")}</p>
    <button class="btn btn-ghost btn-sm" data-action="save-gas-url">${t("save")}</button>` : ""}
  `;
}

/* ---------------------------------------------------------------------
   10. ДЕМО-ПАНЕЛЬ ПЕРЕКЛЮЧЕНИЯ РОЛЕЙ + ВХОД
   --------------------------------------------------------------------- */
function renderDemoBar() {
  if (cloudOn()) return "";
  const u = currentUser();
  const roles = [
    { id: "u-guest", key: "roleGuest" },
    { id: "u-member", key: "roleMember" },
    { id: "u-volunteer", key: "roleVolunteer" },
    { id: "u-leader", key: "roleLeader" },
    { id: "u-admin", key: "roleAdmin" },
  ];
  return `
    <div class="demo-bar">
      <span class="demo-label">${t("demoLabel")}:</span>
      <div class="demo-pills">
        ${roles.map((r) => `
          <button class="demo-pill ${u.id === r.id ? "active" : ""}" data-action="demo-switch-role" data-role="${r.id}">${t(r.key)}</button>
        `).join("")}
      </div>
    </div>
  `;
}

/* ---------------------------------------------------------------------
   11. ГЛАВНЫЙ render()
   --------------------------------------------------------------------- */
function render() {
  const d = Data.get();
  document.documentElement.lang = d.settings.language === "ua" ? "uk" : "ru";
  document.getElementById("app-title").textContent = t("appName");
  document.title = t("appName");
  document.querySelector('[data-action="open-login"].icon-btn').title = t("loginTitleBtn");
  document.getElementById("demo-bar-root").innerHTML = renderDemoBar();

  const nav = document.querySelectorAll(".nav-btn");
  nav.forEach((b) => b.classList.toggle("active", b.dataset.tab === AppState.tab));
  document.getElementById("nav-home-label").textContent = t("tabHome");
  document.getElementById("nav-calendar-label").textContent = t("tabCalendar");
  document.getElementById("nav-departments-label").textContent = t("tabDepartments");
  document.getElementById("nav-profile-label").textContent = t("tabProfile");

  const main = document.getElementById("main-content");
  if (AppState.tab === "home") main.innerHTML = renderHome();
  else if (AppState.tab === "calendar") main.innerHTML = renderCalendar();
  else if (AppState.tab === "departments") {
    if (AppState.activeDepartment === "homegroups") main.innerHTML = renderHomeGroups();
    else if (AppState.activeDepartment) main.innerHTML = renderDepartmentDetail(AppState.activeDepartment);
    else main.innerHTML = renderDepartmentsList();
  } else if (AppState.tab === "profile") main.innerHTML = renderProfile();

  main.scrollTop = 0;
}

/* ---------------------------------------------------------------------
   12. МОДАЛЬНЫЕ ОКНА
   --------------------------------------------------------------------- */
function modalParticipate(eventId) {
  const e = Data.get().events.find((ev) => ev.id === eventId);
  const u = currentUser();
  const isGuest = u.role === "guest";
  openModal(`
    <h2 class="modal-title">${escapeHtml(loc(e, "title"))}</h2>
    <p class="modal-sub">${formatDateHuman(Repeat.current(e))}, ${e.time} · ${escapeHtml(loc(e, "location"))}</p>
    ${isGuest ? `<p class="hint-text">${t("guestQuickJoinHint")}</p>` : ""}
    <div class="form-stack">
      ${isGuest ? `
        <input class="input" id="pj-name" placeholder="${t("loginName")}" value="">
        <input class="input" id="pj-phone" placeholder="${t("loginPhone")}" value="">
      ` : `
        <input class="input" id="pj-name" value="${escapeHtml(tr(u.name))}" readonly>
        <input class="input" id="pj-phone" value="${escapeHtml(u.phone)}" readonly>
      `}
      <label class="checkbox-row"><input type="checkbox" id="pj-willgo" checked> ${t("willGo")}</label>
      <label class="checkbox-row"><input type="checkbox" id="pj-transport"> ${t("needTransport")}</label>
      <label class="checkbox-row"><input type="checkbox" id="pj-drive"> ${t("canDrive")}</label>
      <textarea class="input" id="pj-comment" placeholder="${t("comment")}"></textarea>
      <button class="btn btn-primary btn-full" data-action="submit-participate" data-event="${eventId}" data-date="${Repeat.current(e)}">${t("save")}</button>
    </div>
  `);
}

function modalCreateEvent() {
  const d = Data.get();
  openModal(`
    <h2 class="modal-title">${t("createEventTitle")}</h2>
    <div class="form-stack">
      ${biInputs("ce", "title", t("eventTitle"), {})}
      <input class="input" id="ce-date" type="date">
      <input class="input" id="ce-time" type="time">
      ${biInputs("ce", "location", t("eventLocation"), {})}
      <select class="input" id="ce-dept">
        ${d.departments.map((dep) => `<option value="${dep.id}">${escapeHtml(shown(dep).name)}</option>`).join("")}
      </select>
      ${biInputs("ce", "description", t("eventDescription"), {}, true)}
      <select class="input" id="ce-visibility">
        <option value="public">${t("visPublic")}</option>
        <option value="members">${t("visMembers")}</option>
      </select>
      ${Repeat.fields({})}
      ${joinFields({})}
      <button class="btn btn-primary btn-full" data-action="submit-create-event">${t("save")}</button>
    </div>
  `);
}

function modalCreateDepartment() {
  const d = Data.get();
  openModal(`
    <h2 class="modal-title">${t("addDepartment")}</h2>
    <div class="form-stack">
      ${biInputs("cd", "name", t("deptName"), {})}
      <input class="input" id="cd-icon" placeholder="${t("deptIcon")}" value="⭐">
      ${biInputs("cd", "description", t("deptDescription"), {}, true)}
      <select class="input" id="cd-leader">
        ${allUsers().filter((u) => u.role !== "guest").map((u) => `<option value="${u.id}">${escapeHtml(tr(u.name))}</option>`).join("")}
      </select>
      <button class="btn btn-primary btn-full" data-action="submit-create-department">${t("save")}</button>
    </div>
  `);
}

function modalAssignTask(deptId) {
  const dep = deptById(deptId);
  const d = Data.get();
  openModal(`
    <h2 class="modal-title">${t("assign")}</h2>
    <div class="form-stack">
      <input class="input" id="at-role" placeholder="${t("stepTitle")}">
      <input class="input" id="at-date" type="date">
      <select class="input" id="at-person">
        <option value="">—</option>
        ${allUsers().filter((u) => u.role !== "guest").map((u) => `<option value="${u.id}">${escapeHtml(tr(u.name))}</option>`).join("")}
      </select>
      <button class="btn btn-primary btn-full" data-action="submit-assign-task" data-dept="${deptId}">${t("save")}</button>
    </div>
  `);
}

function modalPrayer() {
  openModal(`
    <h2 class="modal-title">${t("prayerRequest")}</h2>
    <div class="form-stack">
      <textarea class="input" id="pr-text" placeholder="${t("eventDescription")}"></textarea>
      <button class="btn btn-primary btn-full" data-action="submit-prayer">${t("send")}</button>
    </div>
  `);
}

function modalServe() {
  const d = Data.get();
  openModal(`
    <h2 class="modal-title">${t("wantToServe")}</h2>
    <div class="form-stack">
      <select class="input" id="sv-dept">
        ${d.departments.map((dep) => `<option value="${dep.id}">${escapeHtml(shown(dep).name)}</option>`).join("")}
      </select>
      <button class="btn btn-primary btn-full" data-action="submit-serve">${t("send")}</button>
    </div>
  `);
}

function modalAddSong(deptId, orderId) {
  openModal(`
    <h2 class="modal-title">${t("addSong")}</h2>
    <div class="form-stack">
      <input class="input" id="song-title" placeholder="${t("song")}">
      <input class="input" id="song-key" placeholder="${t("key")}">
      <input class="input" id="song-bpm" placeholder="${t("bpm")}">
      <input class="input" id="song-link" placeholder="${t("link")}">
      <button class="btn btn-primary btn-full" data-action="submit-add-song" data-dept="${deptId}" data-order="${orderId}">${t("save")}</button>
    </div>
  `);
}

function modalAddStep(deptId, orderId) {
  openModal(`
    <h2 class="modal-title">${t("addStep")}</h2>
    <div class="form-stack">
      <input class="input" id="step-time" type="time">
      <input class="input" id="step-title" placeholder="${t("stepTitle")}">
      <button class="btn btn-primary btn-full" data-action="submit-add-step" data-dept="${deptId}" data-order="${orderId}">${t("save")}</button>
    </div>
  `);
}

function modalLogin() {
  if (cloudOn()) { Cloud.openLogin(); return; }
  openModal(`
    <h2 class="modal-title">${t("loginTitle")}</h2>
    <p class="hint-text">${t("loginHint")}</p>
    <div class="form-stack">
      <input class="input" id="lg-name" placeholder="${t("loginName")}">
      <input class="input" id="lg-phone" placeholder="${t("loginPhone")}">
      <button class="btn btn-primary btn-full" data-action="submit-login">${t("loginButton")}</button>
    </div>
  `);
}

/* ---------------------------------------------------------------------
   13. ОБРАБОТКА ДЕЙСТВИЙ (делегирование кликов)
   --------------------------------------------------------------------- */
function findDeptByTaskId(taskId) {
  return Data.get().departments.find((dep) => (dep.schedule || []).some((task) => task.id === taskId));
}

document.addEventListener("click", function (ev) {
  const target = ev.target.closest("[data-action]");
  if (!target) return;
  const action = target.dataset.action;
  const d = Data.get();

  switch (action) {
    case "set-calendar-mode":
      AppState.calendarMode = target.dataset.mode;
      render();
      break;

    case "demo-switch-role":
      setDemoRole(target.dataset.role);
      break;

    case "open-department":
      AppState.activeDepartment = target.dataset.dept;
      AppState.deptSubtab = "schedule";
      render();
      break;

    case "open-homegroups":
      AppState.activeDepartment = "homegroups";
      render();
      break;

    case "back-to-departments":
      AppState.activeDepartment = null;
      render();
      break;

    case "set-dept-subtab":
      AppState.deptSubtab = target.dataset.sub;
      render();
      break;

    case "set-language":
      d.settings.language = target.dataset.lang;
      Data.save();
      render();
      break;

    case "open-participate":
      modalParticipate(target.dataset.event);
      break;

    case "submit-participate": {
      const eventId = target.dataset.event;
      const name = document.getElementById("pj-name").value.trim();
      const phone = document.getElementById("pj-phone").value.trim();
      if (!name || !phone) { toast(t("fillRequired")); return; }
      const e = d.events.find((x) => x.id === eventId);
      if (!e || !canJoin(e)) { closeModal(); render(); return; }
      const date = target.dataset.date;
      const existingIdx = e.participants.findIndex((p) => p.phone === phone && (!Repeat.isRepeating(e) || p.date === date));
      const entry = {
        name, phone, date,
        willGo: document.getElementById("pj-willgo").checked,
        needTransport: document.getElementById("pj-transport").checked,
        canDrive: document.getElementById("pj-drive").checked,
        comment: document.getElementById("pj-comment").value.trim(),
      };
      if (existingIdx >= 0) e.participants[existingIdx] = entry;
      else e.participants.push(entry);
      Data.save();
      closeModal();
      toast(t("thankYou"));
      render();
      break;
    }

    case "open-join-settings": {
      if (!canEditEvents()) return;
      const e = d.events.find((x) => x.id === target.dataset.event);
      openModal(`
        <h2 class="modal-title">${escapeHtml(loc(e, "title"))}</h2>
        <div class="form-stack">
          ${Repeat.fields(e)}
          ${joinFields(e)}
          <button class="btn btn-primary btn-full" data-action="submit-join-settings" data-event="${e.id}">${t("save")}</button>
        </div>`);
      break;
    }

    case "submit-join-settings": {
      if (!canEditEvents()) return;
      const id = target.dataset.event;
      const repeatSet = Repeat.read(d.events.find((x) => x.id === id).date);
      if (!repeatSet) return;
      const joinSet = readJoin();
      if (!joinSet) return;
      Object.assign(joinSet, repeatSet);
      const done = () => { closeModal(); toast(t("savedOk")); render(); };
      if (cloudOn()) {
        Admin.patchEvent(id, joinSet).then(done).catch((err) => { console.warn(err); toast(Admin.failText()); });
      } else {
        Object.assign(d.events.find((x) => x.id === id), joinSet);
        Data.save();
        done();
      }
      break;
    }

    case "open-create-event":
      modalCreateEvent();
      break;

    case "submit-create-event": {
      const title = readBi("ce", "title");
      const date = document.getElementById("ce-date").value;
      const time = document.getElementById("ce-time").value;
      if (!title.title || !date || !time) { toast(t("fillRequired")); return; }
      const repeatSet = Repeat.read(date);
      if (!repeatSet) return;
      const joinSet = readJoin();
      if (!joinSet) return;
      d.events.push({
        id: Data.uid("e"),
        ...title,
        ...joinSet,
        ...repeatSet,
        date,
        time,
        ...readBi("ce", "location"),
        department: document.getElementById("ce-dept").value,
        ...readBi("ce", "description"),
        visibility: document.getElementById("ce-visibility").value,
        participants: [],
      });
      Data.save();
      closeModal();
      toast(t("savedOk"));
      render();
      break;
    }

    case "open-create-department":
      modalCreateDepartment();
      break;

    case "submit-create-department": {
      const name = readBi("cd", "name");
      if (!name.name) { toast(t("fillRequired")); return; }
      d.departments.push({
        id: Data.uid("dept"),
        ...name,
        icon: document.getElementById("cd-icon").value.trim() || "⭐",
        ...readBi("cd", "description"),
        leaderId: document.getElementById("cd-leader").value,
        members: [],
        schedule: [],
        announcements: [],
        applications: [],
      });
      Data.save();
      closeModal();
      toast(t("savedOk"));
      render();
      break;
    }

    case "open-assign-task":
      modalAssignTask(target.dataset.dept);
      break;

    case "submit-assign-task": {
      const dep = deptById(target.dataset.dept);
      const role = document.getElementById("at-role").value.trim();
      const date = document.getElementById("at-date").value;
      if (!role || !date) { toast(t("fillRequired")); return; }
      dep.schedule.push({
        id: Data.uid("task"),
        role, date,
        personId: document.getElementById("at-person").value || null,
        status: "pending",
      });
      Data.save();
      closeModal();
      toast(t("savedOk"));
      render();
      break;
    }

    case "confirm-task": {
      const dep = deptById(target.dataset.dep);
      const task = dep.schedule.find((x) => x.id === target.dataset.task);
      task.status = "confirmed";
      Data.save();
      toast(t("savedOk"));
      render();
      break;
    }

    case "replace-task": {
      const dep = deptById(target.dataset.dep);
      const task = dep.schedule.find((x) => x.id === target.dataset.task);
      task.status = "needReplace";
      Data.save();
      toast(t("savedOk"));
      render();
      break;
    }

    case "remind-unanswered": {
      const dep = deptById(target.dataset.dept);
      const pending = (dep.schedule || []).filter((x) => x.status === "pending");
      toast(`${t("remindUnanswered")}: ${pending.length}`);
      break;
    }

    case "post-dept-announcement": {
      const dep = deptById(target.dataset.dept);
      const text = document.getElementById("dept-chat-input").value.trim();
      if (!text) return;
      dep.announcements.unshift({
        id: Data.uid("ann"), author: currentUser().name || "—", text,
        date: new Date().toISOString().slice(0, 10), comments: [],
      });
      Data.save();
      render();
      break;
    }

    case "notify-telegram": {
      // Хук для интеграции с Telegram-ботом отдела (при подключении реального бэкенда)
      toast("Telegram: " + t("savedOk")); // название сервиса не переводится
      break;
    }

    case "add-comment": {
      const dep = deptById(target.dataset.dept);
      const ann = dep.announcements.find((a) => a.id === target.dataset.ann);
      const input = document.getElementById("comment-input-" + target.dataset.ann);
      const text = input.value.trim();
      if (!text) return;
      ann.comments = ann.comments || [];
      ann.comments.push({ author: currentUser().name || "—", text });
      Data.save();
      render();
      break;
    }

    case "request-join-dept": {
      const dep = deptById(target.dataset.dept);
      const u = currentUser();
      dep.applications = dep.applications || [];
      dep.applications.push({ id: Data.uid("app"), name: u.name || "—", phone: u.phone || "—" });
      Data.save();
      toast(t("yourApplicationSent"));
      render();
      break;
    }

    case "approve-application": {
      const dep = deptById(target.dataset.dept);
      const app = dep.applications.find((a) => a.id === target.dataset.app);
      dep.members.push({ id: Data.uid("mem"), name: app.name, phone: app.phone, available: true });
      dep.applications = dep.applications.filter((a) => a.id !== app.id);
      Data.save();
      toast(t("savedOk"));
      render();
      break;
    }

    case "reject-application": {
      const dep = deptById(target.dataset.dept);
      dep.applications = dep.applications.filter((a) => a.id !== target.dataset.app);
      Data.save();
      render();
      break;
    }

    case "join-homegroup": {
      const g = d.homeGroups.find((x) => x.id === target.dataset.group);
      const u = currentUser();
      g.members.push({ name: u.name || "—", phone: u.phone || "—" });
      Data.save();
      toast(t("savedOk"));
      render();
      break;
    }

    case "add-order-step":
      modalAddStep(target.dataset.dept, target.dataset.order);
      break;

    case "submit-add-step": {
      const dep = deptById(target.dataset.dept);
      const order = dep.serviceOrders.find((o) => o.id === target.dataset.order);
      const time = document.getElementById("step-time").value;
      const title = document.getElementById("step-title").value.trim();
      if (!time || !title) { toast(t("fillRequired")); return; }
      order.steps.push({ time, title });
      Data.save();
      closeModal();
      render();
      break;
    }

    case "add-song":
      modalAddSong(target.dataset.dept, target.dataset.order);
      break;

    case "submit-add-song": {
      const dep = deptById(target.dataset.dept);
      const order = dep.serviceOrders.find((o) => o.id === target.dataset.order);
      const title = document.getElementById("song-title").value.trim();
      if (!title) { toast(t("fillRequired")); return; }
      order.setlist.push({
        title,
        key: document.getElementById("song-key").value.trim(),
        bpm: document.getElementById("song-bpm").value.trim(),
        link: document.getElementById("song-link").value.trim(),
      });
      Data.save();
      closeModal();
      render();
      break;
    }

    case "open-prayer-modal":
      modalPrayer();
      break;

    case "submit-prayer": {
      const text = document.getElementById("pr-text").value.trim();
      if (!text) return;
      d.prayerRequests.push({ id: Data.uid("pr"), text, name: currentUser().name || "—", date: new Date().toISOString().slice(0, 10) });
      Data.save();
      closeModal();
      toast(t("thankYou"));
      break;
    }

    case "open-serve-modal":
      modalServe();
      break;

    case "submit-serve": {
      const deptId = document.getElementById("sv-dept").value;
      const dep = deptById(deptId);
      const u = currentUser();
      dep.applications = dep.applications || [];
      dep.applications.push({ id: Data.uid("app"), name: u.name || "—", phone: u.phone || "—" });
      Data.save();
      closeModal();
      toast(t("yourApplicationSent"));
      break;
    }

    case "add-unavailable": {
      const input = document.getElementById("unavail-date-input");
      if (!input.value) return;
      const u = currentUser();
      u.unavailable = u.unavailable || [];
      if (!u.unavailable.includes(input.value)) u.unavailable.push(input.value);
      if (cloudOn()) { Cloud.saveUnavailable(u.unavailable); break; }
      Data.save();
      render();
      break;
    }

    case "remove-unavailable": {
      const u = currentUser();
      u.unavailable = (u.unavailable || []).filter((x) => x !== target.dataset.date);
      if (cloudOn()) { Cloud.saveUnavailable(u.unavailable); break; }
      Data.save();
      render();
      break;
    }

    case "save-gas-url": {
      if (!isAdminUser()) return;
      const val = document.getElementById("gas-url-input").value.trim();
      d.settings.gasUrl = val;
      Data.save();
      toast(t("savedOk"));
      break;
    }

    case "open-login":
      modalLogin();
      break;

    case "submit-login": {
      if (cloudOn()) return; // в облачном режиме вход только по email
      const name = document.getElementById("lg-name").value.trim();
      const phone = document.getElementById("lg-phone").value.trim();
      if (!name || !phone) { toast(t("fillRequired")); return; }
      let user = d.users.find((u) => u.phone === phone);
      if (!user) {
        user = { id: Data.uid("user"), name, phone, role: "member", departments: [], unavailable: [] };
        d.users.push(user);
      } else {
        user.name = name;
      }
      d.demoRole = user.id;
      Data.save();
      closeModal();
      render();
      break;
    }

    case "logout":
      if (cloudOn()) { Cloud.logout(); break; }
      d.demoRole = "u-guest";
      Data.save();
      render();
      break;

    default:
      break;
  }
});

/* ---------------------------------------------------------------------
   14. НАВИГАЦИЯ ПО ВКЛАДКАМ + ИНИЦИАЛИЗАЦИЯ
   --------------------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      AppState.tab = btn.dataset.tab;
      if (AppState.tab !== "departments") AppState.activeDepartment = null;
      render();
    });
  });

  render();

  // Регистрация Service Worker для офлайн-работы и установки на главный экран
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {
        /* работа PWA без SW всё ещё возможна в браузере */
      });
    });
  }
});
