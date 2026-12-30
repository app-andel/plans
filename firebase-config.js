// Настройки Firebase-проекта (Project settings → Your apps → Web app).
// Эти ключи не секретные: защиту данных обеспечивают правила Firestore (firestore.rules).
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyB22R_A2Gpo833LdVkAU312PoaEADgX4KI",
  authDomain: "church-69db8.firebaseapp.com",
  projectId: "church-69db8",
  appId: "1:723721898938:web:1211e3758f81411f6c2b83",
  messagingSenderId: "723721898938",
  // ID вашей единственной общины: Firebase → Firestore → коллекция communities → ID документа.
  // Нужен, чтобы новые люди могли подать заявку. Создавать новые общины в приложении нельзя.
  communityId: "0qQeGhJgeucTGPvdwJNv",
  // Адрес скрипта Google Таблицы (https://script.google.com/macros/s/.../exec) — см. SETUP.md, шаг 3.
  // Нужен для таблицы с email и автоперевода. Пусто — таблица не подключена, остальное работает.
  // Адрес скрипта загрузки на Диск церкви (drive-script.gs), см. SETUP.md. Пусто — кнопка скрыта.
  driveScriptUrl: "https://script.google.com/macros/s/AKfycbwMPytVVP9--4vC4iYiqEEqybnMAOHJ1ZR8zUZ9SWnHj0Q8YRmdTA9v8D6TmXdm8llo-g/exec",
  // Адрес скрипта встреч Google Meet (google-sync/Meet.gs), см. SETUP.md. Пусто — ссылку вставляют вручную.
  meetScriptUrl: "",
  // Адрес скрипта входа по коду (google-sync/LoginCode.gs), см. SETUP.md. Пусто — прежний вход.
  loginScriptUrl: "",
  // служения из графиков в Google Календарь (см. google-sync/RosterSync.gs)
  rosterCalendar: true,
  sheetUrl: "https://script.google.com/macros/s/AKfycbwziSPBnVOVjolSiGII_eCjbz5492XMNPD0N4r-LssdYdyqNlIHjFX2wd1g54GELQI0/exec"
};
