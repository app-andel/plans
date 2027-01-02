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
    tabTeam: "Команда",
    demoLabel: "Демо-режим (роль)",
    roleGuest: "Гость",
    roleMember: "Член церкви",
    roleVolunteer: "Служитель",
    roleLeader: "Руководитель отдела",
    rolePresbyter: "Пресвитер",
    rolePastor: "Пастор",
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
    joinHint: "Уже в общине — войдите. Впервые здесь — подайте заявку.", joinBtn: "Войти",
    prayerRequest: "Подать молитвенную нужду",
    wantToServe: "Хочу служить в отделе",
    calendarGeneral: "Общий календарь",
    calendarMembers: "Для членов церкви",
    calendarLeaders: "Для руководителей",
    visLeaders: "Только для руководителей",
    createEvent: "＋ Создать мероприятие",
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
    newDepartment: "＋ Новый отдел",
    tabSchedule: "Планирование",
    tabChat: "Чат",
    tabTeam: "Команда",
    notifyTelegram: "Оповестить всех в Telegram",
    remindUnanswered: "Напомнить тем, кто не ответил",
    homeGroups: "Домашние церкви",
    homeGroupsCatalog: "Каталог домашних групп",
    homeGroupsAbout: "Малые группы по районам города для общения и изучения Слова.",
    socialTitle: "Мы в соцсетях",
    tabCatalog: "Каталог",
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
    addDate: "＋ Добавить дату",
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
    addSong: "＋ Добавить песню",
    addStep: "＋ Добавить пункт плана",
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
    bgTitle: "Фон приложения", bgHint: "Фото за всем приложением — карточки лежат поверх него, как матовое стекло. Его видят все участники общины.",
    bgChoose: "Выбрать фото", bgChange: "Заменить фото", bgRemove: "Убрать фон",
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
    editEvent: "Изменить мероприятие", evTitle: "Название", evDate: "Дата (первая)", evTime: "Время", evPlace: "Место", evDesc: "Описание", evWho: "Кто видит", evPublic: "Все",
    loginTitleBtn: "Вход",
  },
  ua: {
    appName: "Церква | Життя громади",
    tabHome: "Головна",
    tabCalendar: "Календар",
    tabDepartments: "Відділи",
    tabProfile: "Профіль",
    tabTeam: "Команда",
    demoLabel: "Демо-режим (роль)",
    roleGuest: "Гість",
    roleMember: "Член церкви",
    roleVolunteer: "Служитель",
    roleLeader: "Керівник відділу",
    rolePresbyter: "Пресвітер",
    rolePastor: "Пастор",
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
    joinHint: "Уже в громаді — увійдіть. Вперше тут — подайте заявку.", joinBtn: "Увійти",
    prayerRequest: "Подати молитовну потребу",
    wantToServe: "Хочу служити у відділі",
    calendarGeneral: "Загальний календар",
    calendarMembers: "Для членів церкви",
    calendarLeaders: "Для керівників",
    visLeaders: "Тільки для керівників",
    createEvent: "＋ Створити захід",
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
    newDepartment: "＋ Новий відділ",
    tabSchedule: "Планування",
    tabChat: "Чат",
    tabTeam: "Команда",
    notifyTelegram: "Сповістити всіх у Telegram",
    remindUnanswered: "Нагадати тим, хто не відповів",
    homeGroups: "Домашні церкви",
    homeGroupsCatalog: "Каталог домашніх груп",
    homeGroupsAbout: "Малі групи за районами міста для спілкування та вивчення Слова.",
    socialTitle: "Ми в соцмережах",
    tabCatalog: "Каталог",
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
    addDate: "＋ Додати дату",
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
    addSong: "＋ Додати пісню",
    addStep: "＋ Додати пункт плану",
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
    bgTitle: "Фон застосунку", bgHint: "Фото за всім застосунком — картки лежать поверх нього, як матове скло. Його бачать усі учасники громади.",
    bgChoose: "Обрати фото", bgChange: "Замінити фото", bgRemove: "Прибрати фон",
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
    editEvent: "Змінити захід", evTitle: "Назва", evDate: "Дата (перша)", evTime: "Час", evPlace: "Місце", evDesc: "Опис", evWho: "Хто бачить", evPublic: "Усі",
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
  ['Финансовый отдел', 'Фінансовий відділ'],
  ['Учёт пожертвований, поддержка проектов церкви, финансовая отчётность.', 'Облік пожертв, підтримка проєктів церкви, фінансова звітність.'],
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

// запоминание адресов на этом устройстве — подсказки при вводе (см. biInputs ниже)
const ADDR_KEY = "church_addr_book";
function rememberAddress(addr) {
  const a = String(addr || "").trim();
  if (!a) return;
  let list = [];
  try { list = JSON.parse(localStorage.getItem(ADDR_KEY) || "[]"); } catch (e) { list = []; }
  list = [a].concat(list.filter((x) => x.toLowerCase() !== a.toLowerCase())).slice(0, 30);
  try { localStorage.setItem(ADDR_KEY, JSON.stringify(list)); } catch (e) { /* хранилище недоступно — не страшно */ }
}
function addressOptions() {
  let list = [];
  try { list = JSON.parse(localStorage.getItem(ADDR_KEY) || "[]"); } catch (e) { list = []; }
  return list.map((a) => `<option value="${escapeHtml(a)}"></option>`).join("");
}

// одно поле ввода для текста на текущем языке приложения; второй язык подставляется
// автоматическим переводом при сохранении (см. readBi) — отдельных полей RU/UA больше нет.
// Для полей адреса/локации добавляются подсказки из ранее введённых адресов (datalist).
function biInputs(prefix, field, label, item, multiline) {
  const cur = lang();
  const pair = PAIR_MAP.get(item[field]);
  const value = item[field + "_" + cur] || (pair ? pair[cur === "ru" ? 0 : 1] : "") || item[field] || "";
  const id = `${prefix}-${field}`;
  const isAddr = field === "location" || field === "address";
  const listAttr = isAddr ? ` list="${id}-dl"` : "";
  const datalist = isAddr ? `<datalist id="${id}-dl">${addressOptions()}</datalist>` : "";
  return `<label>${label}${multiline
    ? `<textarea class="input" id="${id}">${escapeHtml(value)}</textarea>`
    : `<input class="input" id="${id}"${listAttr} value="${escapeHtml(value)}">`}${datalist}</label>`;
}

// переводит текст через скрипт Google Таблицы (см. sheet.js); без него — дублирует как есть
async function translateField(text, to) {
  if (!text || !cloudOn() || !Sheet.on()) return text;
  try {
    return (await Sheet.translate(text, to)) || text;
  } catch (e) {
    console.warn(e);
    return text;
  }
}

async function readBi(prefix, field) {
  const el = document.getElementById(`${prefix}-${field}`);
  const text = (el ? el.value : "").replace(/[<>"]/g, "").trim().slice(0, 1000);
  const cur = lang(), other = cur === "ru" ? "ua" : "ru";
  const out = { [field]: text, [field + "_" + cur]: text };
  out[field + "_" + other] = text ? await translateField(text, other) : "";
  return out;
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
  return ["admin", "owner", "pastor", "presbyter"].includes(currentUser().role);
}
// объявления на главной: ручной порядок хранится отдельно (HomeCards.annKeys), без него — по дате; новые идут сверху
function annKeyOf(a) { return typeof HomeCards !== "undefined" ? HomeCards.annKey(a) : String(a.id || a.title); }
function sortAnnouncements(list) {
  const keys = typeof HomeCards !== "undefined" ? HomeCards.annKeys() : null;
  const byDate = (a, b) => new Date(b.date) - new Date(a.date);
  if (!keys || !keys.length) return list.slice().sort(byDate);
  const pos = (a) => keys.indexOf(annKeyOf(a));
  return list.slice().sort((a, b) => (pos(a) - pos(b)) || byDate(a, b));
}
function allAnnouncements() {
  return Data.get().announcements.concat(typeof Dept !== "undefined" ? Dept.announcements() : []);
}
function annDeptName(a) {
  if (!a.deptAnn || !a.department) return "";
  const dep = deptById(a.department);
  if (!dep) return "";
  return (typeof Cloud !== "undefined" && cloudOn() && Cloud.dept ? Cloud.dept(dep).name : dep.name) || "";
}
function annCanEdit(a) {
  try {
    if (a.deptAnn) return Dept.canAnn(a.department);
    return !!(a.id && typeof Admin !== "undefined" && Admin.canEdit());
  } catch (e) { return false; }
}
// меню «⋮» в шапке блока оголошень: добавить, архив, сортировка по дате
function annMenuHtml(canAdd, archiveCount, canSort, list, canDate) {
  const ua = lang() === "ua";
  const ic = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const items = [
    canAdd ? `<button class="dm-item" data-action="ann-add">${ic('<path d="M12 5v14M5 12h14"/>')}${ua ? "Додати оголошення" : "Добавить объявление"}</button>` : "",
    archiveCount ? `<button class="dm-item" data-action="ann-archive">${ic('<path d="M4 7h16v3H4zM6 10v9h12v-9M10 14h4"/>')}${ua ? "Архів оголошень" : "Архив объявлений"} (${archiveCount})</button>` : "",
    canSort ? `<button class="dm-item" data-action="ann-reset">${ic('<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/>')}${ua ? "Сортувати за датою" : "Сортировать по дате"}</button>` : "",
  ].concat((list || []).map((a, i) => {
    // дата и редактирование объявления; при нескольких — с названием
    const name = list.length > 1 ? ": " + escapeHtml(loc(a, "title") || "") : "";
    const move = (dir, label, d) => `<button class="dm-item" data-action="ann-${dir}" data-key="${escapeHtml(annKeyOf(a))}">${ic(d)}${label}${name}</button>`;
    return (canDate && i > 0 ? move("up", ua ? "Вище" : "Выше", '<path d="M12 19V5M6 11l6-6 6 6"/>') : "") +
      (canDate && i < list.length - 1 ? move("down", ua ? "Нижче" : "Ниже", '<path d="M12 5v14M6 13l6 6 6-6"/>') : "") +
      (canDate && !a.deptAnn ? `<button class="dm-item" data-action="ann-date" data-key="${escapeHtml(annKeyOf(a))}">${ic('<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/>')}${ua ? "Дата" : "Дата"}${name}</button>` : "") +
      (annCanEdit(a) ? `<button class="dm-item" data-action="ann-edit" data-id="${escapeHtml(a.id)}"${a.deptAnn ? ' data-da="1"' : ""}>${ic('<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>')}${ua ? "Змінити" : "Изменить"}${name}</button>` : "");
  })).join("");
  if (!items) return "";
  return `<button class="ann-menu-btn" aria-label="${ua ? "Налаштування блоку" : "Настройки блока"}"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg></button>
      <div class="ann-menu" hidden>${items}</div>`;
}
// плитка «до 5 лют» слева от объявления (как в карточке «Ваше служение»)
function annDateTile(until) {
  if (!until) return "";
  const d = new Date(until + "T12:00");
  const month = d.toLocaleDateString(lang() === "ua" ? "uk-UA" : "ru-RU", { day: "numeric", month: "short" }).replace(/[\d.]/g, "").trim();
  return `<div class="ann-date"><span>до</span><b>${d.getDate()}</b><span>${escapeHtml(month)}</span></div>`;
}
function annCanAdd() {
  try { return typeof Dept !== "undefined" && Dept.canAddAnn(); } catch (e) { return false; }
}
function annUntilOf(a) {
  if (a.deptAnn) return a.until || "";
  return (typeof HomeCards !== "undefined" && HomeCards.annUntilMap()[annKeyOf(a)]) || "";
}
function annExpired(a) {
  const u = annUntilOf(a);
  return !!u && u < new Date().toLocaleDateString("sv-SE");
}
// событие в календаре церкви для даты «актуально до» (id «ann_…», чтобы не путать с обычными мероприятиями)
function annEventId(key) {
  let x = 0;
  for (const ch of String(key)) x = (x * 31 + ch.charCodeAt(0)) >>> 0;
  return "ann_" + x.toString(36);
}
async function syncAnnEvent(a, date, on, time) {
  const id = annEventId(annKeyOf(a));
  const build = () => {
    const e = { id, date, time: time || "09:00", location: "", department: null, participants: [], join: "no",
      visibility: a.visibility === "members" ? "members" : "public" };
    ["title", "title_ru", "title_ua"].forEach((f) => { if (a[f]) e[f] = "⏰ " + a[f]; });
    ["text", "text_ru", "text_ua"].forEach((f) => { if (a[f]) e[f.replace("text", "description")] = a[f]; });
    if (!e.title) e.title = "⏰ " + (loc(a, "title") || "");
    return e;
  };
  if (cloudOn()) {
    const db = firebase.firestore();
    const ref = db.doc("communities/" + Cloud.CID + "/content/events");
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      let items = ((snap.exists && snap.data().items) || []).filter((e) => e.id !== id);
      if (on && date) items.push(build());
      tx.set(ref, { items }, { merge: true });
    });
  } else {
    const d = Data.get();
    d.events = d.events.filter((e) => e.id !== id);
    if (on && date) d.events.push(build());
    Data.save();
    render();
  }
}
// файл-напоминание (.ics): откроется в календаре телефона, напомнит за день и в день даты
function downloadAnnReminder(a, date, time) {
  const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  const t0 = time || "09:00";
  const start = new Date(date + "T" + t0 + ":00");
  const end = new Date(start.getTime() + 30 * 60000);
  const fmt = (dt) => dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, "0") + String(dt.getDate()).padStart(2, "0") + "T" + String(dt.getHours()).padStart(2, "0") + String(dt.getMinutes()).padStart(2, "0") + "00";
  const title = "⏰ " + (loc(a, "title") || "");
  const body = loc(a, "text") || "";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//church-app//UA", "BEGIN:VEVENT",
    "UID:" + annEventId(annKeyOf(a)) + "@church-app", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
    "DTSTART:" + fmt(start), "DTEND:" + fmt(end), "SUMMARY:" + esc(title), "DESCRIPTION:" + esc(body),
    "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:" + esc(title), "END:VALARM",
    "BEGIN:VALARM", "TRIGGER:PT0S", "ACTION:DISPLAY", "DESCRIPTION:" + esc(title), "END:VALARM",
    "END:VEVENT", "END:VCALENDAR"];
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "reminder.ics";
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
function openAnnDate(key) {
  const d = Data.get();
  const a = d.announcements.find((x) => annKeyOf(x) === key);
  if (!a || !canOrderAnnouncements()) return;
  const ua = lang() === "ua";
  const evId = annEventId(key);
  const hasEvent = (d.events || []).some((e) => e.id === evId);
  openModal(`
    <h2 class="modal-title">${escapeHtml(loc(a, "title"))}</h2>
    <p class="modal-sub">${ua ? "Актуально до: після цієї дати оголошення зникне з головної. Без дати — показується завжди, без підпису." : "Актуально до: после этой даты объявление уйдёт с главной. Без даты — показывается всегда, без подписи."}</p>
    <div class="form-stack">
      <label>Актуально до<input type="date" class="input" id="ann-until" value="${escapeHtml(annUntilOf(a))}"></label>
      <label>${ua ? "Час нагадування" : "Время напоминания"}<input type="time" class="input" id="ann-time" value="09:00"></label>
      ${canEditEvents() ? `<label class="checkbox-row"><input type="checkbox" id="ann-cal"${hasEvent ? " checked" : ""}> 📅 ${ua ? "Створити подію в календарі церкви" : "Создать событие в календаре церкви"}</label>` : ""}
      <button class="btn btn-ghost btn-full" data-action="ann-ics" data-key="${escapeHtml(key)}">⏰ ${ua ? "Нагадування в телефон (за день і в день)" : "Напоминание в телефон (за день и в день)"}</button>
      <button class="btn btn-primary btn-full" data-action="ann-until-save" data-key="${escapeHtml(key)}">${t("save")}</button>
      <button class="btn btn-ghost btn-full" data-action="ann-until-clear" data-key="${escapeHtml(key)}">${ua ? "Без дати" : "Без даты"}</button>
    </div>`);
}
// прошедшие объявления (после даты «актуально до»): с главной уходят у всех, руководители видят их в архиве
function annCanWrite() {
  try { return typeof Admin !== "undefined" && !!Admin.canEdit(); } catch (e) { return false; }
}
function annArchiveList() {
  return allAnnouncements()
    .filter((a) => (a.visibility === "public" || hasAtLeast("member")) && annExpired(a))
    .filter((a) => canOrderAnnouncements() || annCanEdit(a))
    .sort((x, y) => (annUntilOf(y) || "").localeCompare(annUntilOf(x) || ""));
}
function openAnnArchive() {
  const ua = lang() === "ua";
  const list = annArchiveList();
  openModal(`
    <h2 class="modal-title">${ua ? "Архів оголошень" : "Архив объявлений"}</h2>
    <p class="modal-sub">${ua ? "Оголошення, у яких минула дата «Актуально до». Усім іншим вони вже не показуються." : "Объявления, у которых прошла дата «Актуально до». Остальным они уже не показываются."}</p>
    <div class="form-stack">
      ${list.length ? list.map((a) => `
        <div class="card">
          <p class="task-title">${escapeHtml(loc(a, "title"))}</p>
          ${loc(a, "text") ? `<p class="task-sub">${escapeHtml(loc(a, "text"))}</p>` : ""}
          <p class="ann-meta">${[annDeptName(a) ? (ua ? "Відділ: " : "Отдел: ") + escapeHtml(annDeptName(a)) : "", "Актуально до " + formatDateHuman(annUntilOf(a))].filter(Boolean).join(" · ")}</p>
          <div class="row-buttons">
            ${!a.deptAnn && canOrderAnnouncements() ? `<button class="btn btn-ghost btn-sm" data-action="ann-date" data-key="${escapeHtml(annKeyOf(a))}">${ua ? "Нова дата" : "Новая дата"}</button>` : ""}
            ${annCanEdit(a) ? `<button class="btn btn-ghost btn-sm" data-action="ann-edit" data-id="${escapeHtml(a.id)}"${a.deptAnn ? ' data-da="1"' : ""}>${ua ? "Змінити (і дата)" : "Изменить (и дата)"}</button>
            <button class="btn btn-ghost btn-sm" data-action="ann-del" data-id="${escapeHtml(a.id)}"${a.deptAnn ? ' data-da="1"' : ""}>${ua ? "Видалити" : "Удалить"}</button>` : ""}
          </div>
        </div>`).join("") : `<p class="empty-note">${ua ? "Архів порожній." : "Архив пуст."}</p>`}
    </div>`);
}
function canOrderAnnouncements() {
  return isAdminUser() && typeof HomeCards !== "undefined";
}
function moveAnnouncement(key, dir) {
  if (!canOrderAnnouncements()) return;
  const visible = allAnnouncements().filter((a) => a.visibility === "public" || hasAtLeast("member")).filter((a) => !annExpired(a));
  const keys = sortAnnouncements(visible).map(annKeyOf);
  const i = keys.indexOf(key), j = i + dir;
  if (i < 0 || j < 0 || j >= keys.length) return;
  [keys[i], keys[j]] = [keys[j], keys[i]];
  HomeCards.setAnnKeys(keys);
}

function canEditEvents() {
  return cloudOn() && currentUser().role === "owner";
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
    { id: "u-leader", name: "Андрій Бойко", phone: "+380931112244", role: "leader", departments: ["music", "deacon"], unavailable: [] },
    { id: "u-presbyter", name: "Пресвітер Петро Мельник", phone: "+380931112255", role: "presbyter", departments: [], unavailable: [] },
    { id: "u-pastor", name: "Пастор Андрій Бойко", phone: "+380931112266", role: "pastor", departments: [], unavailable: [] },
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
    const c = load();
    if (c.departments && !c.departments.some((d) => d.id === "finance")) {
      c.departments.push({
        id: "finance", name: "Финансовый отдел", icon: "💰",
        description: "Учёт пожертвований, поддержка проектов церкви, финансовая отчётность.",
        leaderId: "", members: [], schedule: [], announcements: [], applications: [],
      });
    }
    return c;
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

function rawUser() {
  if (cloudOn()) return Cloud.currentUser();
  const d = Data.get();
  return d.users.find((u) => u.id === d.demoRole) || d.users[0];
}

/* «Вигляд учасника»: руководство может на время увидеть приложение глазами обычного участника —
   без кнопок правки и пунктов управления. Права на сервере не меняются, это только вид. */
var VIEW_AS_MEMBER = (function () { try { return localStorage.getItem("viewAsMember") === "1"; } catch (e) { return false; } })();
function realRole() { return cloudOn() ? (Cloud.S.member ? Cloud.S.member.role : "guest") : rawUser().role; }
function canViewAsMember() { return roleRank(realRole()) >= 3; }
function viewMasked() { return VIEW_AS_MEMBER && canViewAsMember(); }
function effRole(role) { return viewMasked() ? "member" : role; }
function setViewAsMember(on) {
  VIEW_AS_MEMBER = !!on;
  try { localStorage.setItem("viewAsMember", on ? "1" : "0"); } catch (e) { /* без сохранения */ }
  render();
}
function renderViewPill() {
  let el = document.getElementById("view-pill");
  if (!viewMasked()) { if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement("button");
    el.id = "view-pill"; el.type = "button"; el.className = "view-pill"; el.dataset.viewToggle = "off";
    document.querySelector(".header-actions").prepend(el);
  }
  el.textContent = lang() === "ua" ? "👁 Учасник ✕" : "👁 Участник ✕";
  const hint = lang() === "ua" ? "Вигляд учасника. Натисніть, щоб повернутися" : "Вид участника. Нажмите, чтобы вернуться";
  el.title = hint;
  el.setAttribute("aria-label", hint);
}
document.addEventListener("click", (ev) => {
  const el = ev.target.closest && ev.target.closest("[data-view-toggle]");
  if (el) setViewAsMember(el.dataset.viewToggle === "on");
});

function currentUser() {
  const u = rawUser();
  if (!viewMasked()) return u;
  return Object.assign({}, u, { role: "member", departments: [], groupLeads: [] });
}

function setDemoRole(roleId) {
  const d = Data.get();
  d.demoRole = roleId;
  Data.save();
  render();
}

function roleRank(role) {
  return { guest: 0, member: 1, volunteer: 2, leader: 3, secretary: 3, admin: 4, pastor: 4, presbyter: 4, owner: 5 }[role] || 0;
}

function hasAtLeast(role) {
  return roleRank(currentUser().role) >= roleRank(role);
}

// Кто какие мероприятия видит — определяется ролью автоматически:
// гость — общие; член церкви и выше — ещё «для членов»; руководитель и выше — ещё «для руководителей».
function canSeeVisibility(v) {
  if (!v || v === "public") return true;
  if (v === "members" || v === "team") return hasAtLeast("member"); // «team» дополнительно отбирает Dept.events()
  if (v === "leaders") return hasAtLeast("leader");
  return false;
}
// вошёл ли человек в аккаунт (в облаке — по email, в демо — не гость)
function isSignedIn() {
  return cloudOn() ? !!Cloud.S.user : currentUser().role !== "guest";
}

/* ---------------------------------------------------------------------
   4. СОСТОЯНИЕ ПРИЛОЖЕНИЯ (навигация)
   --------------------------------------------------------------------- */
const AppState = {
  tab: "home",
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
  const s = cloudOn() ? Cloud.dept(dep) : Object.assign({}, dep, { name: loc(dep, "name"), description: loc(dep, "description") });
  // «Домашние церкви» — обычный отдел; если название и описание не меняли, показываем их на языке приложения
  if (dep.id === "homegroups") {
    if (s.name === loc(dep, "name")) s.name = t("homeGroups");
    if (s.description === loc(dep, "description")) s.description = t("homeGroupsAbout");
  }
  return s;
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
  const visible = Dept.events().filter((e) => canSeeVisibility(e.visibility) && !String(e.id).startsWith("ann_")); // события-напоминания из объявлений не «ближайшее богослужение»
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
    Dept.plan(dep).forEach((task) => {
      if (task.personId === u.id) out.push({ dep, task });
    });
  });
  return out.sort((a, b) => new Date(a.task.date) - new Date(b.task.date));
}

function renderHome() {
  const u = currentUser();
  const d = Data.get();
  const next = nextUpcomingEvent();
  // на главной только сегодняшние, будущие и без даты: прошедшие не нужны
  const todayLocal = new Date().toLocaleDateString("sv-SE");
  const assignments = u.role !== "guest" ? myAssignments().filter(({ task }) => !task.date || task.date >= todayLocal) : [];

  const feed = allAnnouncements()
    .filter((a) => a.visibility === "public" || hasAtLeast("member"))
    .filter((a) => !annExpired(a)); // после даты «актуально до» объявление уходит с главной у всех, оно остаётся в архиве
  const feedSorted = sortAnnouncements(feed);
  const canOrderAnn = canOrderAnnouncements();
  const canAddAnn = annCanAdd();
  const annArchived = annArchiveList();

  return `
    ${Photos.cover()}
    ${cloudOn() ? Groups.home() : ""}
    ${cloudOn() && Cloud.S.authKnown && !Cloud.S.user ? `
    <div class="card">
      <p class="hint-text">${t("joinHint")}</p>
      <button class="btn btn-primary btn-full" data-action="open-login">${t("joinBtn")}</button>
      <button class="btn btn-ghost btn-full" data-action="ac-open-request">${Access.t("requestBtn")}</button>
    </div>` : ""}
    ${Roster.homeCard()}

    ${next && !(typeof HomeCards !== "undefined" && HomeCards.isPinned(next.id)) ? (() => {
        const parts = formatDateParts(next.date);
        const dep = shown(deptById(next.department));
        const x = EventPlan.fromEvent(next, next.date), planned = EventPlan.has(x);
        // ✎ — тем, кто может менять это мероприятие
        const editAttrs = next.deptEvent
          ? (typeof Dept !== "undefined" && Dept.eventButtons(next) ? `data-action="dp-event" data-id="${escapeHtml(next.id)}"` : "")
          : (canEditEvents() ? `data-action="open-edit-event" data-event="${escapeHtml(next.id)}"` : "");
        const tap = !planned && typeof HomeCards !== "undefined" && HomeCards.eventTappable(next.id);
        return `
    <section class="card hero-card${planned || tap ? " hc-tap" : ""}" data-ep-wrap ${planned ? EventPlan.tapAttrs(x) : tap ? `data-hc="openev" data-event="${escapeHtml(next.id)}"` : ""}>
        ${typeof AnnChat !== "undefined" ? AnnChat.eventBanner(next.id) : ""}
        <div class="hero-next">
          <div class="hero-ticket-date">
            <span class="hero-ticket-day">${parts.day}</span>
            <span class="hero-ticket-month">${parts.month}</span>
          </div>
          <div class="hero-ticket-info">
            <p class="hero-next-label">${t("nextService")} · ${next.time}</p>
            <p class="hero-next-value">${escapeHtml(loc(next, "title"))}</p>
            <p class="hero-next-meta">📍 <a class="map-link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc(next, "location") || "")}" target="_blank" rel="noopener">${escapeHtml(loc(next, "location"))}</a>${dep ? " · " + dep.icon : ""}</p>
          </div>
          ${editAttrs ? `<button type="button" class="hc-btn hero-edit" ${editAttrs} aria-label="${escapeHtml(t("editEvent"))}">✎</button>` : ""}
        </div>
        ${EventPlan.block(x)}
    </section>`;
    })() : ""}

    ${Roster.fillReminder()}

    ${typeof HomeCards !== "undefined" ? HomeCards.render() : ""}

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
                ${task.status === "confirmed" ? "" : `<button class="btn btn-sm btn-primary" data-action="dp-status" data-status="confirmed" data-dept="${dep.id}" data-id="${task.id}">${t("confirm")}</button>`}
                <button class="btn btn-sm btn-ghost" data-action="dp-status" data-status="needReplace" data-dept="${dep.id}" data-id="${task.id}">${t("needReplace")}</button>
              </div>
            </div>
          `).join("")}
        </div>
      </section>` : ""}

    <section class="card panel panel-ann">
      ${annMenuHtml(canAddAnn, annArchived.length, canOrderAnn && (HomeCards.annKeys() || []).length > 0, feedSorted.slice(0, 6), canOrderAnn)}
      <h2 class="section-title">${t("announcementsFeed")}</h2>
      <div class="panel-list">
        ${feedSorted.length ? feedSorted.slice(0, 6).map((a, i, arr) => `
          <article data-ann-id="${escapeHtml(a.id || "")}" class="panel-item announcement-card${canOrderAnn ? " ann-admin" : ""}${canOrderAnn && annExpired(a) ? " ann-past" : ""}">
            ${typeof AnnChat !== "undefined" ? AnnChat.banner(a) : ""}
            <div class="ann-head">
              ${annDateTile(annUntilOf(a))}
              <div>
                <p class="ann-title">${escapeHtml(loc(a, "title"))}</p>
                <p class="ann-text">${escapeHtml(loc(a, "text"))}</p>
              </div>
            </div>
            ${typeof AnnChat !== "undefined" ? AnnChat.button(a) : ""}
            ${annExpired(a) || a.visibility === "members" || annDeptName(a) ? `<p class="ann-meta">${[
              annDeptName(a) ? (lang() === "ua" ? "Відділ: " : "Отдел: ") + escapeHtml(annDeptName(a)) : "",
              annExpired(a) ? (lang() === "ua" ? "Дата минула" : "Дата прошла") : "",
              a.visibility === "members" ? t("filterMembers") : "",
            ].filter(Boolean).join(" · ")}</p>` : ""}
          </article>
        `).join("") : `<p class="empty-note">${t("noAnnouncements")}</p>`}
      </div>
    </section>

    <div class="card panel panel-prayers">${Prayers.block()}</div>

    <div class="card panel panel-photos">${Photos.block("gallery", t("photosTitle"))}</div>

    <div class="home-actions">
      <button class="btn btn-quick" data-action="open-prayer-modal">🙏 ${t("prayerRequest")}</button>
      ${typeof Support !== "undefined" ? Support.homeButtons() : ""}
    </div>

  `;
}

/* ---------------------------------------------------------------------
   7. РЕНДЕРИНГ: КАЛЕНДАРЬ
   --------------------------------------------------------------------- */
function renderCalendar() {
  return Cal.render();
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
    <div class="card event-card" data-ep-wrap>
      ${AnnChat.eventBanner(e.id)}
      <div class="date-chip">
        <span class="date-chip-day">${parts.day}</span>
        <span class="date-chip-month">${parts.month}</span>
      </div>
      <div class="event-card-body">
        <span class="event-time">${e.time}${e.visibility === "members" ? " · 👥 " + t("calendarMembers") : ""}${e.visibility === "leaders" ? " · 🔑 " + t("calendarLeaders") : ""}</span>
        <h3 class="event-title">${escapeHtml(loc(e, "title"))}</h3>
        <p class="event-meta">📍 ${escapeHtml(loc(e, "location"))}${dep ? " · " + dep.icon + " " + escapeHtml(dep.name.split(" (")[0]) : ""}</p>
        ${Dept.meetLine(e)}
        <p class="event-desc">${escapeHtml(loc(e, "description"))}</p>
        ${Repeat.cardInfo(e, date)}
        ${AnnChat.eventLink(e.id)}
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
        ${EventPlan.block(EventPlan.fromEvent(e, date))}
        ${Dept.eventButtons(e)}
        <div class="row-buttons">
        ${canEditEvents() && !e.deptEvent ? `<button class="btn btn-ghost btn-sm" data-action="open-edit-event" data-event="${e.id}">✏️ ${t("editEvent")}</button>` : ""}
        ${canEditEvents() && !e.deptEvent ? `<button class="btn btn-ghost btn-sm" data-action="open-join-settings" data-event="${e.id}">⚙️ ${t("joinSettings")}</button>` : ""}
        </div>
        ${typeof HomeCards !== "undefined" ? HomeCards.pinButton(e) : ""}
      </div>
    </div>
  `;
}

/* ---------------------------------------------------------------------
   8. РЕНДЕРИНГ: ОТДЕЛЫ
   --------------------------------------------------------------------- */
function renderDepartmentsList() {
  const d = Data.get();
  // свой порядок отделов (долгое нажатие и перетаскивание); новые отделы — в конце
  const order = d.settings.deptOrder || [];
  const pos = (dep) => (order.indexOf(dep.id) + 1) || order.length + 1;
  return `
    <div data-sortable="depts"><div class="stack" data-part="depts">
      ${d.departments.slice().sort((x, y) => pos(x) - pos(y)).map(shown).map((dep) => `
        <div class="card dept-list-card" data-action="open-department" data-dept="${dep.id}" data-drag="${dep.id}">
          <span class="dept-icon">${UiIcons.face(dep)}</span>
          <div class="dept-link-main">
            <p class="dept-link-title">${escapeHtml(dep.name)}</p>
            <p class="dept-link-sub">${escapeHtml(dep.description)}</p>
          </div>
          <span class="chev">›</span>
        </div>
      `).join("")}
    </div></div>
    ${!cloudOn() && isAdminUser() ? `<button class="btn btn-primary btn-full" data-action="open-create-department">${t("newDepartment")}</button>` : annCanWrite() ? `<button class="btn btn-primary btn-full" data-action="new-dept">${t("newDepartment")}</button>` : ""}
  `;
}

// отделы переставили пальцем — запоминаем порядок на этом телефоне
document.addEventListener("plansort", (e) => {
  if (e.target.dataset.sortable !== "depts") return;
  Data.get().settings.deptOrder = e.detail[0].ids;
  Data.save();
});

function renderHomeGroups() {
  if (cloudOn()) return Groups.catalog();
  const d = Data.get();
  return `
    <div class="stack">
      ${d.homeGroups.map((g) => `
        <div class="card">
          <p class="event-title">${escapeHtml(loc(g, "district"))}</p>
          <p class="event-meta">📅 ${escapeHtml(loc(g, "day"))}, ${escapeHtml(g.time)}</p>
          <p class="event-desc">${t("deptLeader")}: ${escapeHtml(loc(g, "leader"))} · ${escapeHtml(loc(g, "topic"))}</p>
          <div class="event-footer">
            <span class="event-count">👥 ${g.members.length}</span>
            ${annCanWrite() ? `<button class="btn btn-sm btn-ghost" data-action="hg-edit" data-id="${escapeHtml(g.id)}" aria-label="edit">✎</button>` : ""}
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

function renderDepartmentDetail(deptId) {
  const dep = shown(deptById(deptId));
  if (!dep) return renderDepartmentsList();
  // внутри своей домашней группы — только «Встречи · Чат · Люди»
  if (deptId === "homegroups" && cloudOn() && Groups.isOpen()) return Groups.screen();
  // действия ниже ищут блок по id, поэтому копия нужна только для показа
  const isHG = dep.id === "homegroups";
  // у «Домашніх церков» главная — каталог, у остальных отделов — страница с плитками
  const sub = isHG ? (AppState.deptSubtab === "home" ? "catalog" : AppState.deptSubtab) : (AppState.deptSubtab === "catalog" ? "home" : AppState.deptSubtab);
  const hub = !isHG && sub === "home";
  const u = currentUser();
  const isLeaderHere = Dept.canManage(deptId);

  const ua = Data.get().settings.language === "ua";
  const editBtn = String(Dept.editButton(dep.id) || "").trim();
  // на главной отдела первое фото стоит обложкой, в сетке остальные
  const photosHtml = Photos.block(dep.id, t("deptPhotos"), 1);
  const sections = [
    { id: "schedule", icon: "📅", label: t("tabSchedule"), note: ua ? "Хто і коли служить" : "Кто и когда служит", cls: "chat" },
    Roster.visible() ? { id: "roster", icon: `<svg class="dp-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h6M9 4h6v3H9zM7 5H5v16h14V5h-2M8 12h1M12 12h4M8 16h1M12 16h4"/></svg>`, label: Roster.label(), note: ua ? "Склад і ролі" : "Состав и роли", cls: "plan" } : null,
    { id: "materials", icon: "📚", label: Materials.label(), note: ua ? "Плани та матеріали" : "Планы и материалы", cls: "meet" },
    { id: "team", icon: "👥", label: t("tabTeam"), note: ua ? "Люди відділу" : "Люди отдела", cls: "plan" },
  ].filter(Boolean);
  const menu = editBtn;
  const dayBlock = (d) => {
    const o = new Date(d + "T00:00:00"), lg = ua ? "uk" : "ru";
    return `<div class="gr-date"><span>${escapeHtml(o.toLocaleDateString(lg, { weekday: "short" }))}</span><b>${o.getDate()}</b><span>${escapeHtml(o.toLocaleDateString(lg, { month: "short" }))}</span></div>`;
  };
  let nextDuty = "";
  if (hub) {
    const today = new Date().toLocaleDateString("sv");
    const nt = Dept.plan(dep).filter((x) => x.date >= today).sort((p, q) => new Date(p.date) - new Date(q.date))[0];
    if (nt) {
      const who = nt.personId ? userById(nt.personId) : null;
      nextDuty = `<div class="gr-soft gr-soft-blue"><p class="gr-soft-title">📅 ${ua ? "Найближче служіння" : "Ближайшее служение"}</p>
        <div class="gr-meet">${dayBlock(nt.date)}<div><b>${escapeHtml(tr(nt.role))}</b>${nt.time ? `<p class="th-sub">${escapeHtml(nt.time)}</p>` : ""}${who ? `<p class="gr-text">${escapeHtml(tr(who.name))}</p>` : ""}</div></div></div>`;
    }
  }
  if (isHG) sections.unshift({ id: "catalog", icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5"/></svg>`, label: t("tabCatalog"), cls: "people" });
  // повторное нажатие на открытый значок закрывает раздел (в каталоге домашних церквей закрывать нечего)
  const header = `
    <div class="card dept-card dept-hero ${hub || isHG && sub === "catalog" ? "" : "dp-compact"}">
      ${menu}
      <div class="dp-cover">${Photos.deptCover(dep.id)}
        <button class="dept-back" data-action="back-to-departments">‹ ${t("departmentsTitle")}</button></div>
      <div class="dept-hero-body"><span class="dept-icon dept-icon-lg">${UiIcons.face(dep)}</span>
        <div><h2 class="dept-header-title">${escapeHtml(dep.name)}</h2><p class="dept-header-sub">${escapeHtml(dep.description)}</p></div></div>
    </div>
    <div class="gr-tiles dp-tiles${sections.length === 4 ? " gr-tiles-4" : ""}">${sections.map((x) => [x, x.id === "team" && sub === "chat" ? "chat" : x.id]).map(([x, id]) => `<button class="gr-tile gr-tile-${x.cls} ${sub === id ? "active" : ""}" aria-pressed="${sub === id}" data-action="set-dept-subtab" data-sub="${sub === id && !isHG ? "home" : x.id}"><span class="gr-tile-ic">${x.icon}</span><b>${escapeHtml(x.label)}</b></button>`).join("")}</div>
    ${nextDuty}`;

  return `
    ${header}

    ${sub === "catalog" && dep.id === "homegroups" ? renderHomeGroups() : ""}
    ${sub === "schedule" ? renderDeptSchedule(dep) : ""}
    ${sub === "roster" ? Roster.page(dep.id) : ""}
    ${sub === "materials" ? Materials.page(dep.id) : ""}
    ${sub === "team" || sub === "chat" ? teamSwitch(dep, sub) : ""}
    ${sub === "chat" ? renderDeptChat(dep) : ""}
    ${sub === "team" ? `<div class="dept-teamwrap">${renderDeptTeam(dep)}</div>` : ""}


    ${hub || isHG ? `<div class="dept-photos">${photosHtml}</div>` : ""}

    ${(hub || isHG) && !isLeaderHere && !u.departments.includes(dep.id) ? `
      <button class="btn btn-ghost btn-full" data-action="request-join-dept" data-dept="${dep.id}">${t("requestJoinDept")}</button>` : ""}
  `;
}

function renderDeptSchedule(dep) {
  const isLeaderHere = Dept.canManage(dep.id);
  const tasks = Dept.plan(dep).slice().sort((a, b) => new Date(a.date) - new Date(b.date));
  return `
    ${Dept.addPlanButton(dep.id)}
    ${isLeaderHere ? `<button class="btn btn-ghost btn-full" data-action="remind-unanswered" data-dept="${dep.id}">${t("remindUnanswered")}</button>` : ""}
    <div class="stack">
      ${tasks.length ? tasks.map((task) => {
        const person = task.personId ? userById(task.personId) : null;
        return `
        <div class="card task-card">
          <div class="task-card-main">
            <div>
              <p class="task-title">${escapeHtml(tr(task.role))}</p>
              <p class="task-sub">${formatDateHuman(task.date)}${task.time ? ", " + escapeHtml(task.time) : ""}${person ? " · " + escapeHtml(tr(person.name)) : ""}</p>
              ${task.note ? `<p class="task-sub">${escapeHtml(task.note)}</p>` : ""}
            </div>
          </div>
          <div class="task-status status-${task.status}">${t(task.status === "confirmed" ? "statusConfirmed" : task.status === "needReplace" ? "statusNeedReplace" : "statusPending")}</div>
          ${person && person.id === userById(currentUser().id)?.id ? `
          <div class="row-buttons">
            <button class="btn btn-sm btn-primary" data-action="dp-status" data-status="confirmed" data-dept="${dep.id}" data-id="${task.id}">${t("confirm")}</button>
            <button class="btn btn-sm btn-ghost" data-action="dp-status" data-status="needReplace" data-dept="${dep.id}" data-id="${task.id}">${t("needReplace")}</button>
          </div>` : ""}
          ${Dept.planButtons(dep.id, task.id)}
        </div>`;
      }).join("") : `<p class="empty-note">${t("noTasks")}</p>`}
    </div>
  `;
}

// «Команда»: люди и чат отдела в одном разделе
function teamSwitch(dep, sub) {
  const chat = cloudOn() ? TeamHub.chatLabel(dep.id) : t("tabChat");
  return `<div class="calendar-switch">${[["team", "Люди"], ["chat", chat]].map(([id, label]) => `<button class="switch-btn ${sub === id ? "active" : ""}" data-action="set-dept-subtab" data-sub="${id}">${escapeHtml(label)}</button>`).join("")}</div>`;
}

function renderDeptChat(dep) {
  if (cloudOn()) return TeamHub.deptChat(dep.id); // общий чат команды, тот же, что во вкладке «Команда»
  const isLeaderHere = Dept.canManage(dep.id);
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
  if (cloudOn()) return dep.id === "homegroups" ? Team.groupsView() : Team.view(dep.id);
  const apps = dep.applications || [];
  const isLeaderHere = Dept.canManage(dep.id);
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
          <p class="hint-text">${t("demoLabel")}</p>
        </div>
      </div>
      ${renderLanguageAndSettings()}
    `;
  }

  return `${Profile.render()}${cloudOn() ? "" : Style.block() + Photos.headerBlock() + Photos.backgroundBlock()}`;
}

function renderLanguageAndSettings() {
  const d = Data.get();
  return `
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
    { id: "u-presbyter", key: "rolePresbyter" },
    { id: "u-pastor", key: "rolePastor" },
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
function renderHeaderUser() {
  const el = document.getElementById("app-user");
  if (!el) return;
  const u = currentUser();
  if (u.role === "guest") { el.textContent = ""; return; }
  const name = u.name ? ", " + tr(u.name).split(" ")[0] : "";
  el.textContent = greetingByHour() + name + " · " + t("role" + u.role.charAt(0).toUpperCase() + u.role.slice(1));
}

/* Готова ли главная: облако ответило, фото пришли. Тогда заставка уходит (после того как обложка декодирована). */
function appReady() {
  if (!cloudOn()) return true;
  const S = Cloud.S;
  if (!S.authKnown) return false;
  if (!S.user) return true;
  if (S.member) return Photos.loaded() && !!S.community;
  return S.access !== "loading";
}
let splashDone = false;
function checkSplash() {
  if (splashDone || !window.Splash || !appReady()) return;
  splashDone = true;
  const im = document.querySelector(".photo-cover img");
  const go = () => window.Splash.hide();
  if (im && im.decode) Promise.race([im.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]).then(go);
  else go();
}

function render() {
  // обновление из облака во время перетаскивания подменило бы карточку под пальцем
  if (window.PlanDrag && window.PlanDrag.busy()) {
    clearTimeout(render.later);
    render.later = setTimeout(render, 400);
    return;
  }
  const d = Data.get();
  document.documentElement.lang = d.settings.language === "ua" ? "uk" : "ru";
  document.getElementById("app-title").textContent = t("appName");
  document.title = t("appName");
  Style.sync();
  document.querySelector('[data-action="open-login"].icon-btn').title = isSignedIn() ? t("tabProfile") : t("loginTitleBtn");
  document.getElementById("demo-bar-root").innerHTML = renderDemoBar();
  renderHeaderUser();
  // язык в шапке — для тех, кто ещё не участник; у участников он есть в профиле
  const langBtn = document.getElementById("header-lang");
  if (langBtn) {
    const ua = d.settings.language === "ua";
    langBtn.hidden = currentUser().role !== "guest";
    langBtn.textContent = ua ? "UA" : "RU";
    langBtn.dataset.lang = ua ? "ru" : "ua";
    langBtn.title = ua ? "Переключить на русский" : "Переключити на українську";
  }
  // значок Instagram в шапке; ссылку задаёт основатель в настройках общины
  const insta = cloudOn() ? Cloud.social().instagram : "";
  const instaBtn = document.getElementById("header-instagram");
  instaBtn.hidden = !insta;
  if (insta) instaBtn.href = "https://www.instagram.com/" + encodeURIComponent(insta) + "/";
  Gcal.check();

  // руководитель и администратор: вместо «Профиль» внизу кнопка «Команда» (профиль открывает кружок сверху)
  const me = cloudOn() ? Cloud.S.member : null;
  const leadsGroup = !!(me && !viewMasked() && me.role !== "member" && (me.groupLeads || []).length);
  const showTeam = cloudOn() && isSignedIn() && Perms.can("team_v", currentUser().role === "leader" || isAdminUser() || leadsGroup);
  document.querySelector('.nav-btn[data-tab="team"]').hidden = !showTeam;
  document.querySelector('.nav-btn[data-tab="profile"]').hidden = showTeam;
  Chats.nav(showTeam);
  if (AppState.tab === "team" && !showTeam && !Chats.has()) AppState.tab = "home";

  // график субботней школы — только участникам общины
  const dutyOn = Duty.visible() && Perms.can("duty_v", true);
  document.querySelector('.nav-btn[data-tab="duty"]').hidden = !dutyOn;
  document.getElementById("nav-duty-label").textContent = Duty.label();
  if (AppState.tab === "duty" && !dutyOn) AppState.tab = "home";
  ["calendar", "departments"].forEach((id) => {
    const on = Perms.can(id + "_v", true);
    document.querySelector(`.nav-btn[data-tab="${id}"]`).hidden = !on;
    if (AppState.tab === id && !on) AppState.tab = "home";
  });

  const nav = document.querySelectorAll(".nav-btn");
  nav.forEach((b) => b.classList.toggle("active", b.dataset.tab === AppState.tab));
  document.getElementById("nav-home-label").textContent = t("tabHome");
  document.getElementById("nav-calendar-label").textContent = t("tabCalendar");
  document.getElementById("nav-departments-label").textContent = t("tabDepartments");
  document.getElementById("nav-profile-label").textContent = t("tabProfile");
  Chats.nav(showTeam);

  const main = document.getElementById("main-content");
  if (AppState.tab === "home") main.innerHTML = renderHome();
  else if (AppState.tab === "calendar") main.innerHTML = renderCalendar();
  else if (AppState.tab === "duty") { main.innerHTML = Duty.render(); Duty.after(); }
  else if (AppState.tab === "departments") {
    if (AppState.activeDepartment) main.innerHTML = renderDepartmentDetail(AppState.activeDepartment);
    else main.innerHTML = renderDepartmentsList();
  } else if (AppState.tab === "team") main.innerHTML = cloudOn() ? Chats.page() : Team.tab();
  else if (AppState.tab === "profile") main.innerHTML = renderProfile();

  main.scrollTop = 0;
  Prayers.refresh();
  Access.refresh();
  Materials.refresh();
  Notify.refresh();
  Chats.refresh();
  renderViewPill();
}

/* ---------------------------------------------------------------------
   12. МОДАЛЬНЫЕ ОКНА
   --------------------------------------------------------------------- */
function modalParticipate(eventId) {
  const e = Dept.events().find((ev) => ev.id === eventId);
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
    case "demo-switch-role":
      setDemoRole(target.dataset.role);
      break;

    case "open-department":
      AppState.activeDepartment = target.dataset.dept;
      AppState.deptSubtab = target.dataset.dept === "homegroups" ? "catalog" : "home";
      render();
      break;

    case "open-homegroups":
      AppState.activeDepartment = "homegroups";
      AppState.deptSubtab = "catalog";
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
      const e = Dept.events().find((x) => x.id === eventId);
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

    case "ann-date": openAnnDate(target.dataset.key); break;
    case "new-dept": if (typeof Admin !== "undefined") Admin.deptForm(""); break;
    case "hg-edit": if (typeof Admin !== "undefined") Admin.hgForm(target.dataset.id); break;
    case "ann-add": if (typeof Dept !== "undefined") Dept.annForm(""); break;
    case "ann-edit":
      if (target.dataset.da) Dept.annForm(target.dataset.id);
      else if (typeof Admin !== "undefined") Admin.annForm(target.dataset.id);
      break;
    case "ann-del":
      if (target.dataset.da) { closeModal(); Dept.annDelete(target.dataset.id); }
      else if (typeof Admin !== "undefined") Admin.annDelete(target.dataset.id);
      break;
    case "ann-archive": openAnnArchive(); break;
    case "ann-until-save": {
      if (!canOrderAnnouncements()) return;
      const key = target.dataset.key;
      const date = document.getElementById("ann-until").value;
      const time = document.getElementById("ann-time").value || "09:00";
      const cb = document.getElementById("ann-cal");
      const ann = d.announcements.find((x) => annKeyOf(x) === key);
      HomeCards.setAnnUntil(key, date);
      closeModal();
      if (ann && cb) {
        syncAnnEvent(ann, date, cb.checked && !!date, time)
          .then(() => toast(t("savedOk")))
          .catch((err) => { console.warn(err); toast("⚠ " + (err && err.message ? err.message : err)); });
      }
      break;
    }
    case "ann-until-clear": {
      if (!canOrderAnnouncements()) return;
      const ann = d.announcements.find((x) => annKeyOf(x) === target.dataset.key);
      HomeCards.setAnnUntil(target.dataset.key, "");
      closeModal();
      if (ann && canEditEvents()) syncAnnEvent(ann, "", false).catch((err) => console.warn(err));
      break;
    }
    case "ann-ics": {
      const ann = d.announcements.find((x) => annKeyOf(x) === target.dataset.key);
      const date = document.getElementById("ann-until").value;
      if (!ann) return;
      if (!date) { toast(lang() === "ua" ? "Спочатку оберіть дату" : "Сначала выберите дату"); return; }
      downloadAnnReminder(ann, date, document.getElementById("ann-time").value || "09:00");
      break;
    }
    case "ann-up": moveAnnouncement(target.dataset.key, -1); break;
    case "ann-down": moveAnnouncement(target.dataset.key, 1); break;
    case "ann-reset": if (canOrderAnnouncements()) HomeCards.setAnnKeys(null); break;

    case "open-edit-event": {
      if (!canEditEvents()) return;
      const e = d.events.find((x) => x.id === target.dataset.event);
      if (!e) return;
      const vopt = (v, label) => `<option value="${v}"${(e.visibility || "public") === v ? " selected" : ""}>${label}</option>`;
      openModal(`
        <h2 class="modal-title">${t("editEvent")}</h2>
        <div class="form-stack">
          ${biInputs("ee", "title", t("evTitle"), e)}
          <label>${t("evDate")}<input type="date" class="input" id="ee-date" value="${escapeHtml(e.date || "")}"></label>
          <label>${t("evTime")}<input type="time" class="input" id="ee-time" value="${escapeHtml(e.time || "")}"></label>
          ${biInputs("ee", "location", t("evPlace"), e)}
          ${biInputs("ee", "description", t("evDesc"), e, true)}
          <label>${t("evWho")}<select class="input" id="ee-vis">${vopt("public", t("evPublic"))}${vopt("members", t("calendarMembers"))}${vopt("leaders", t("calendarLeaders"))}</select></label>
          ${AnnChat.field(e.id, true)}
          <button class="btn btn-primary btn-full" data-action="submit-edit-event" data-event="${e.id}">${t("save")}</button>
        </div>`);
      break;
    }

    case "submit-edit-event": {
      if (!canEditEvents()) return;
      const id = target.dataset.event;
      (async () => {
        const title = await readBi("ee", "title");
        if (!title.title) { toast(t("fillRequired")); return; }
        const place = await readBi("ee", "location");
        const desc = await readBi("ee", "description");
        const date = document.getElementById("ee-date").value;
        const time = document.getElementById("ee-time").value;
        const visibility = document.getElementById("ee-vis").value;
        if (place.location) rememberAddress(place.location);
        const patch = Object.assign({}, title, place, desc, { visibility });
        if (date) patch.date = date;
        patch.time = time;
        const extra = AnnChat.picked();
        Admin.patchEvent(id, patch)
          .then(() => AnnChat.saveEvent(id, extra, ""))
          .then(() => { closeModal(); toast(t("savedOk")); render(); })
          .catch((err) => { console.warn(err); toast(Admin.failText()); });
      })();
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
      Admin.patchEvent(id, joinSet).then(done).catch((err) => { console.warn(err); toast(Admin.failText()); });
      break;
    }

    case "open-create-department":
      if (!isAdminUser()) return;
      modalCreateDepartment();
      break;

    case "submit-create-department": {
      (async () => {
        const name = await readBi("cd", "name");
        if (!name.name) { toast(t("fillRequired")); return; }
        d.departments.push({
          id: Data.uid("dept"),
          ...name,
          icon: document.getElementById("cd-icon").value.trim() || "⭐",
          ...(await readBi("cd", "description")),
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
      })();
      break;
    }

    case "remind-unanswered": {
      const dep = deptById(target.dataset.dept);
      const pending = Dept.plan(dep).filter((x) => x.status === "pending");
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
      Prayers.openForm();
      break;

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

    case "save-gas-url": {
      if (!isAdminUser()) return;
      const val = document.getElementById("gas-url-input").value.trim();
      d.settings.gasUrl = val;
      Data.save();
      toast(t("savedOk"));
      break;
    }

    case "open-login":
      // уже вошёл — кружок открывает профиль, а не форму входа
      if (isSignedIn()) { Profile.expand(); AppState.tab = "profile"; AppState.activeDepartment = null; render(); }
      else modalLogin();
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
      Profile.close();
      AppState.activeDepartment = null; // в том числе повторное нажатие «Відділи»
      if (typeof Groups !== "undefined") Groups.leave();
      render();
    });
  });

  render();
  checkSplash();

  // Регистрация Service Worker для офлайн-работы и установки на главный экран
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {
        /* работа PWA без SW всё ещё возможна в браузере */
      });
    });
  }
});

/* ---------- фото общины на главной: одно окно, фото плавно сменяют друг друга ----------
   Каждые ~4.5 с следующее фото проявляется поверх предыдущего. Свайп влево/вправо
   листает вручную (после касания авто-смена ждёт 8 с). Внизу — точки-индикаторы.
   Не меняет фото, если вкладка скрыта, окно за экраном или включено «уменьшить движение». */
(function () {
  const SEL = ".panel-photos .photo-grid";
  const EVERY = 4500;
  let cur = 0, last = Date.now(), pausedUntil = 0, swipedAt = 0;

  function tilesOf(grid) { return Array.from(grid.querySelectorAll(".photo-tile")); }

  function sync(grid) {
    const tiles = tilesOf(grid);
    if (!tiles.length) return null;
    cur = ((cur % tiles.length) + tiles.length) % tiles.length;
    tiles.forEach((tl, i) => tl.classList.toggle("is-active", i === cur));
    let dots = grid.querySelector(".ss-dots");
    if (tiles.length > 1) {
      if (!dots || dots.children.length !== tiles.length) {
        if (dots) dots.remove();
        dots = document.createElement("div");
        dots.className = "ss-dots";
        tiles.forEach(() => dots.appendChild(document.createElement("i")));
        grid.appendChild(dots);
      }
      Array.from(dots.children).forEach((d, i) => d.classList.toggle("on", i === cur));
    } else if (dots) dots.remove();
    return tiles;
  }

  function go(grid, dir) {
    const tiles = tilesOf(grid);
    if (tiles.length < 2) return;
    cur = (cur + dir + tiles.length) % tiles.length;
    last = Date.now();
    sync(grid);
  }

  setInterval(() => {
    const grid = document.querySelector(SEL);
    if (!grid) return;
    const tiles = sync(grid);
    if (!tiles || tiles.length < 2) return;
    if (document.hidden || Date.now() < pausedUntil || Date.now() - last < EVERY) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = grid.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    go(grid, 1);
  }, 500);

  let x0 = null;
  document.addEventListener("pointerdown", (e) => {
    const g = e.target.closest && e.target.closest(SEL);
    x0 = g ? e.clientX : null;
    if (g) pausedUntil = Date.now() + 8000;
  }, true);
  document.addEventListener("pointerup", (e) => {
    const g = e.target.closest && e.target.closest(SEL);
    if (x0 == null || !g) { x0 = null; return; }
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) { go(g, dx < 0 ? 1 : -1); swipedAt = Date.now(); }
  }, true);
  // после свайпа не открываем фото на весь экран
  document.addEventListener("click", (e) => {
    if (Date.now() - swipedAt < 350 && e.target.closest && e.target.closest(SEL)) { e.stopPropagation(); e.preventDefault(); }
  }, true);
})();

/* «Додати людину» — внутрь карточки команды (одна карточка вместо двух блоков) */
function tidyTeamView() {
  const w = document.querySelector(".dept-teamwrap");
  if (!w) return;
  const btn = w.querySelector(":scope > button.btn-primary");
  const card = w.querySelector(":scope > .card");
  if (btn && card && !card.contains(btn)) { btn.classList.add("th-inline-add"); card.prepend(btn); }
}
new MutationObserver(() => tidyTeamView()).observe(document.getElementById("main-content"), { childList: true });


/* меню «⋮» блока оголошень */
document.addEventListener("click", (e) => {
  const menu = document.querySelector(".ann-menu");
  if (!menu) return;
  const b = e.target.closest && e.target.closest(".ann-menu-btn");
  if (b) { menu.hidden = !menu.hidden; return; }
  if (!menu.hidden) menu.hidden = true;
});

/* обложка на главной не открывается в отдельном окне */
window.addEventListener("click", (e) => {
  const c = e.target.closest && e.target.closest(".photo-cover:not(.photo-add)");
  if (c) { e.stopImmediatePropagation(); e.preventDefault(); }
}, true);

/* Подсказки .tip («нажмите…», «листайте…»): видны 6 секунд после первого показа и исчезают.
   Повторно появятся только после нового запуска приложения. */
(function () {
  const SHOW_MS = 6000, seen = new Map();
  function handle() {
    document.querySelectorAll(".tip:not([data-tip])").forEach((el) => {
      el.dataset.tip = "1";
      const key = el.textContent;
      if (!seen.has(key)) seen.set(key, Date.now());
      const left = SHOW_MS - (Date.now() - seen.get(key));
      if (left <= 0) return el.remove();
      setTimeout(() => {
        el.classList.add("tip-out");
        setTimeout(() => el.remove(), 500);
      }, left);
    });
  }
  new MutationObserver(handle).observe(document.body, { childList: true, subtree: true });
  handle();
})();
