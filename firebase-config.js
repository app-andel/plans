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
  communityId: "",
  // Для уведомлений при закрытом приложении: Project settings → Cloud Messaging →
  // Web Push certificates → Generate key pair → вставьте сюда «Key pair» (длинная строка).
  vapidKey: ""
};
