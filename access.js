/* =========================================================================
   access.js — вход, заявки на вступление, пароль и вход по отпечатку / Face ID.

   Как это работает:
   1. Человек входит через Google или по email и паролю (новый — создаёт аккаунт в форме заявки).
   2. Если администратор заранее добавил его email в «Приглашения» и email подтверждён
      (вход через Google), доступ открывается сразу. Приглашение одноразовое.
   3. Иначе человек подаёт заявку, администратор выбирает роль и подтверждает.
   Само открытие доступа делает community.js — экран обновляется без повторного входа.
   В профиле можно включить блокировку приложения отпечатком / Face ID (только на этом устройстве).
   ========================================================================= */
const Access = (function () {
  const L = {
    ru: {
      loginHint: "Уже регистрировались по email?", loginTitle: "Вход", otherWay: "Другой способ входа", howLogin: "Как вам удобнее входить? Приложение запомнит этот способ на этом телефоне.", byEmail: "По email и паролю", byGoogle: "Через Google", email: "Email", password: "Пароль", login: "Войти", forgot: "Забыли пароль?",
      googleBtn: "Войти через Google", emailSignup: "Зарегистрироваться по email", fullName: "Имя и фамилия", showPw: "Показать пароль", needTwo: "Напишите имя и фамилию", googleHint: "Самый простой способ: пароль придумывать не нужно.", or: "или",
      noAccount: "Ещё не в общине?", requestBtn: "Подать заявку на вступление", requestTitle: "Заявка на вступление",
      requestHint: "Напишите настоящие имя и фамилию, чтобы администратор вас узнал. После подтверждения доступ откроется сам.",
      first: "Имя", last: "Фамилия", send: "Отправить заявку", later: "Позже", close: "Закрыть",
      sent: "Заявка отправлена. Ожидайте, пока администратор подтвердит заявку и назначит роль — тогда откроется доступ.",
      dup: "Заявка с этим email уже отправлена или данные неверны.", fillAll: "Заполните имя, фамилию, email и пароль",
      emailInUse: "Этот email уже зарегистрирован. Попробуйте войти.",
      noCid: "Приложение ещё не настроено (нет communityId в firebase-config.js).",
      badLogin: "Неверный email или пароль", tooMany: "Слишком много попыток. Попробуйте позже.", fail: "Не удалось. Попробуйте ещё раз.",
      resetSent: "Если этот email зарегистрирован, мы отправили письмо для создания пароля.", needEmail: "Введите email",
      reqTitle: "Заявки на вступление", approve: "Подтвердить", reject: "Отклонить", approved: "Участник добавлен в общину с выбранной ролью.",
      rejected: "Заявка отклонена", sureReject: "Отклонить заявку?", roleLabel: "Роль", deptLabel: "Отдел",
      deptRequired: "Выберите отдел для руководителя",
      role_member: "Член общины", role_volunteer: "Служитель", role_leader: "Руководитель отдела",
      role_secretary: "Секретарь", role_pastor: "Пастор", role_presbyter: "Пресвитер", role_admin: "Администратор",
      newReq: "Новая заявка на вступление", open: "Открыть",
      allowedTitle: "Приглашения", allowedAdd: "Пригласить", share: "Поделиться ссылкой", mailLang: "ru", qrBtn: "QR-код", codeBtn: "QR для нового человека", codeHint: "Покажите человеку лично. Код для одного человека, действует 1 час. Он получит эту роль.", codeErr: "Не удалось создать код. Проверьте, что новые правила опубликованы.", codeRole: "По QR можно выдать только роль: член общины, волонтёр или руководитель. Остальные — приглашением по email.", codeFail: "QR-код уже использован или просрочен. Попросите новый.", qrHint: "Пусть человек наведёт камеру телефона на код.", inviteTitle: "Вас пригласили", inviteHint: "Выберите, как войти. Ваш адрес:", register: "Зарегистрироваться", haveAcc: "У меня уже есть пароль", shareText: "Приглашение в приложение общины. Войдите через Google или зарегистрируйтесь по паролю и подтвердите письмо. Ваш адрес:", shareCopied: "Текст со ссылкой скопирован", linkCopied: "Приглашение сохранено, ссылка на приложение скопирована. Отправьте её человеку.", already: "Этот человек уже в общине", remove: "Убрать", sureRemove: "Убрать это приглашение?", allowedAdded: "Приглашение сохранено. Отправьте человеку ссылку на приложение.",
      allowedHint: "Добавьте email и отправьте человеку ссылку на приложение. Доступ откроется с этой ролью без вашего подтверждения: через Google сразу, по паролю после нажатия ссылки в письме. Приглашение одноразовое.",
      allowedClaimed: "Использовано", allowedPending: "Ожидает входа", syncNow: "Синхронизировать с таблицей сейчас",
      syncDone: "Готово: подхвачено из таблицы — {n}", noSheet: "Таблица не подключена (sheetUrl в firebase-config.js)", syncSkipped: "пропущено",
      setPwTitle: "Придумайте пароль", setPwHint: "Он нужен, чтобы входить по email. Минимум 6 символов.", pw1: "Новый пароль", pw2: "Повторите пароль",
      pwShort: "Пароль — минимум 6 символов", pwDiff: "Пароли не совпадают", pwSaved: "Пароль сохранён", pwNextApp: "Здесь, в браузере, вы уже вошли. Если приложение установлено на главный экран, откройте его и войдите там с email и этим паролем.", pwRecent: "Для смены пароля выйдите и воспользуйтесь «Забыли пароль?».", save: "Сохранить",
      secTitle: "Безопасность", pwSet: "Пароль задан", pwNotSet: "Пароль не задан", pwChange: "Сменить пароль", pwCreate: "Задать пароль",
      bioTitle: "Отпечаток / Face ID", bioShort: "Запрашивать при открытии приложения на этом телефоне.", pwOnly: "Пароль — ваш единственный способ входа, выключить его нельзя.", pwOffSure: "Выключить вход по паролю? Останется вход через Google.", bioHint: "Приложение будет запрашивать отпечаток или Face ID при открытии на этом устройстве.",
      bioOn: "Включено на этом устройстве", bioEnable: "Включить", bioDisable: "Выключить", bioEnabled: "Вход по отпечатку / Face ID включён", bioDisabled: "Выключено", bioFail: "Не удалось включить. Проверьте, что на телефоне настроен отпечаток или Face ID.",
      locked: "Приложение заблокировано", unlock: "Разблокировать", logout: "Выйти", unlockFail: "Не удалось подтвердить. Попробуйте ещё раз или выйдите и войдите заново.",
    },
    ua: {
      loginHint: "Вже реєструвалися за email?", loginTitle: "Вхід", otherWay: "Інший спосіб входу", howLogin: "Як вам зручніше входити? Застосунок запамʼятає цей спосіб на цьому телефоні.", byEmail: "За email і паролем", byGoogle: "Через Google", email: "Email", password: "Пароль", login: "Увійти", forgot: "Забули пароль?",
      googleBtn: "Увійти через Google", emailSignup: "Зареєструватися за email", fullName: "Імʼя та прізвище", showPw: "Показати пароль", needTwo: "Напишіть імʼя та прізвище", googleHint: "Найпростіший спосіб: пароль вигадувати не треба.", or: "або",
      noAccount: "Ще не в громаді?", requestBtn: "Подати заявку на вступ", requestTitle: "Заявка на вступ",
      requestHint: "Напишіть справжні імʼя та прізвище, щоб адміністратор вас упізнав. Після підтвердження доступ відкриється сам.",
      first: "Ім'я", last: "Прізвище", send: "Надіслати заявку", later: "Пізніше", close: "Закрити",
      sent: "Заявку надіслано. Зачекайте, поки адміністратор підтвердить заявку і призначить роль — тоді відкриється доступ.",
      dup: "Заявку з цим email уже надіслано або дані невірні.", fillAll: "Заповніть ім'я, прізвище, email та пароль",
      emailInUse: "Цей email вже зареєстровано. Спробуйте увійти.",
      noCid: "Застосунок ще не налаштований (немає communityId у firebase-config.js).",
      badLogin: "Невірний email або пароль", tooMany: "Забагато спроб. Спробуйте пізніше.", fail: "Не вдалося. Спробуйте ще раз.",
      resetSent: "Якщо цей email зареєстровано, ми надіслали лист для створення пароля.", needEmail: "Введіть email",
      reqTitle: "Заявки на вступ", approve: "Підтвердити", reject: "Відхилити", approved: "Учасника додано до громади з обраною роллю.",
      rejected: "Заявку відхилено", sureReject: "Відхилити заявку?", roleLabel: "Роль", deptLabel: "Відділ",
      deptRequired: "Оберіть відділ для керівника",
      role_member: "Член громади", role_volunteer: "Служитель", role_leader: "Керівник відділу",
      role_secretary: "Секретар", role_pastor: "Пастор", role_presbyter: "Пресвітер", role_admin: "Адміністратор",
      newReq: "Нова заявка на вступ", open: "Відкрити",
      allowedTitle: "Запрошення", allowedAdd: "Запросити", share: "Поділитися посиланням", mailLang: "uk", qrBtn: "QR-код", codeBtn: "QR для нової людини", codeHint: "Покажіть людині особисто. Код для однієї людини, діє 1 годину. Вона отримає цю роль.", codeErr: "Не вдалося створити код. Перевірте, що нові правила опубліковані.", codeRole: "За QR можна видати лише роль: член громади, волонтер або керівник. Інші — запрошенням на email.", codeFail: "QR-код уже використаний або прострочений. Попросіть новий.", qrHint: "Нехай людина наведе камеру телефона на код.", inviteTitle: "Вас запросили", inviteHint: "Оберіть, як увійти. Ваша адреса:", register: "Зареєструватися", haveAcc: "У мене вже є пароль", shareText: "Запрошення в застосунок громади. Увійдіть через Google або зареєструйтесь із паролем і підтвердьте лист. Ваша адреса:", shareCopied: "Текст із посиланням скопійовано", linkCopied: "Запрошення збережено, посилання на застосунок скопійовано. Надішліть його людині.", already: "Ця людина вже в громаді", remove: "Прибрати", sureRemove: "Прибрати це запрошення?", allowedAdded: "Запрошення збережено. Надішліть людині посилання на застосунок.",
      allowedHint: "Додайте email і надішліть людині посилання на застосунок. Доступ відкриється з цією роллю без вашого підтвердження: через Google одразу, за паролем після натискання посилання в листі. Запрошення одноразове.",
      allowedClaimed: "Використано", allowedPending: "Очікує входу", syncNow: "Синхронізувати з таблицею зараз",
      syncDone: "Готово: підхоплено з таблиці — {n}", noSheet: "Таблицю не підключено (sheetUrl у firebase-config.js)", syncSkipped: "пропущено",
      setPwTitle: "Придумайте пароль", setPwHint: "Він потрібен, щоб входити за email. Мінімум 6 символів.", pw1: "Новий пароль", pw2: "Повторіть пароль",
      pwShort: "Пароль — мінімум 6 символів", pwDiff: "Паролі не збігаються", pwSaved: "Пароль збережено", pwNextApp: "Тут, у браузері, ви вже увійшли. Якщо застосунок встановлено на головний екран, відкрийте його й увійдіть там з email і цим паролем.", pwRecent: "Щоб змінити пароль, вийдіть і скористайтеся «Забули пароль?».", save: "Зберегти",
      secTitle: "Безпека", pwSet: "Пароль задано", pwNotSet: "Пароль не задано", pwChange: "Змінити пароль", pwCreate: "Задати пароль",
      bioTitle: "Відбиток / Face ID", bioShort: "Запитувати під час відкриття застосунку на цьому телефоні.", pwOnly: "Пароль — ваш єдиний спосіб входу, вимкнути його не можна.", pwOffSure: "Вимкнути вхід за паролем? Залишиться вхід через Google.", bioHint: "Застосунок запитуватиме відбиток або Face ID під час відкриття на цьому пристрої.",
      bioOn: "Увімкнено на цьому пристрої", bioEnable: "Увімкнути", bioDisable: "Вимкнути", bioEnabled: "Вхід за відбитком / Face ID увімкнено", bioDisabled: "Вимкнено", bioFail: "Не вдалося увімкнути. Перевірте, що на телефоні налаштовано відбиток або Face ID.",
      locked: "Застосунок заблоковано", unlock: "Розблокувати", logout: "Вийти", unlockFail: "Не вдалося підтвердити. Спробуйте ще раз або вийдіть і увійдіть знову.",
    },
  };
  const tx = (k) => L[lang()][k];
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  const val = (id) => (document.getElementById(id) || { value: "" }).value.trim();
  const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  const db = () => firebase.firestore();
  const auth = () => firebase.auth();
  const cid = () => Cloud.CID;
  const isAdmin = (role) => ["owner", "admin", "pastor", "presbyter"].includes(role);

  const SEEN_KEY = "church_join_seen";
  let reqs = [], unsub = null, asked = false, unlocked = false, hiddenAt = 0, bioAvail = false;
  let allowed = [], allowedUnsub = null;

  /* ---------------- Вход ---------------- */
  // Запоминаем на этом телефоне, каким способом человек вошёл в прошлый раз ("google" | "password").
  // Это только подсказка для экрана: права доступа от неё не зависят.
  const METHOD_KEY = "church_login_method";
  const method = () => localStorage.getItem(METHOD_KEY) || "";
  const remember = (m) => localStorage.setItem(METHOD_KEY, m);
  const otherWayBtn = (from) => `<button class="btn btn-ghost btn-sm" data-action="ac-other-way" data-from="${from}">${tx("otherWay")}</button>`;

  function openLogin() {
    if (EmailCode.on()) { EmailCode.open(); return; }
    const m = method();
    const google = `<button class="btn btn-primary btn-full ac-google" data-action="ac-google"><img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" width="20" height="20" onerror="this.remove()"><span>${tx("googleBtn")}</span></button>`;
    const byPassword = `
        <input class="input" id="ac-email" type="email" autocomplete="username" placeholder="${tx("email")}">
        <input class="input" id="ac-pass" type="password" autocomplete="current-password" placeholder="${tx("password")}">
        <button class="btn ${m === "password" ? "btn-primary" : "btn-ghost"} btn-full" data-action="ac-login">${tx("login")}</button>
        <button class="btn btn-ghost btn-sm" data-action="ac-forgot">${tx("forgot")}</button>`;
    openModal(`
      <h2 class="modal-title">${tx("loginTitle")}</h2>
      <div class="form-stack">
        ${m === "password" ? "" : google}
        ${m === "google" ? "" : byPassword}
        ${m ? otherWayBtn("login") : ""}
      </div>`);
  }

  /* ---------------- Вход через Google ---------------- */
  async function loginWithGoogle() {
    if (!cid()) { toast(tx("noCid")); return; }
    const provider = new firebase.auth.GoogleAuthProvider();
    wantJoin = true;
    try {
      await auth().signInWithPopup(provider);
      remember("google");
      closeModal();
    } catch (e) {
      if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment", "auth/cancelled-popup-request"].includes(e.code)) {
        try { await auth().signInWithRedirect(provider); } catch (e2) { console.warn(e2); toast(tx("fail")); }
        return;
      }
      wantJoin = false;
      if (e.code !== "auth/popup-closed-by-user") { console.warn(e); toast(tx("fail")); }
    }
  }

  // если вход был через переадресацию (signInWithRedirect), показываем ошибку, когда она есть
  // (выполняем после запуска Firebase в community.js — он стартует на DOMContentLoaded, а этот файл грузится раньше)
  document.addEventListener("DOMContentLoaded", () => {
    if (!Cloud.enabled) return;
    auth().getRedirectResult().then((r) => { if (r && r.user) remember("google"); }).catch((e) => { console.warn(e); toast(tx("fail")); });
  });

  async function login() {
    const email = val("ac-email").toLowerCase(), pass = document.getElementById("ac-pass").value;
    if (!validEmail(email) || !pass) { toast(tx("badLogin")); return; }
    try {
      const cred = await auth().signInWithEmailAndPassword(email, pass);
      remember("password");
      closeModal();
      // вошёл с паролем — значит пароль уже есть, повторно предлагать не нужно
      db().doc("users/" + cred.user.uid).set({ pwSet: true }, { merge: true }).catch(() => {});
      if (Cloud.S.profile) Cloud.S.profile = Object.assign({}, Cloud.S.profile, { pwSet: true });
    } catch (e) {
      console.warn(e);
      toast(e.code === "auth/too-many-requests" ? tx("tooMany")
        : ["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-email"].includes(e.code) ? tx("badLogin") : tx("fail"));
    }
  }

  async function forgot() {
    const email = val("ac-email").toLowerCase();
    if (!validEmail(email)) { toast(tx("needEmail")); return; }
    try { await auth().sendPasswordResetEmail(email); } catch (e) { console.warn(e); }
    toast(tx("resetSent")); // одинаковый ответ всегда: не раскрываем, есть ли такой email
  }

  /* ---------------- Заявка на вступление ---------------- */
  // Новый человек сначала выбирает способ входа, потом подаёт заявку
  function openRequest() {
    if (!Cloud.S.user && EmailCode.on()) { EmailCode.open(invited); return; }
    if (Cloud.S.user || method() === "password") { openRequestForm(); return; }
    openModal(`
      <h2 class="modal-title">${tx("requestTitle")}</h2>
      <p class="hint-text">${tx("howLogin")}</p>
      <div class="form-stack">
        <button class="btn btn-primary btn-full" data-action="ac-google">${tx("byGoogle")}</button>
        <p class="hint-text">${tx("googleHint")}</p>
        ${method() === "google" ? otherWayBtn("request") : `<button class="btn btn-ghost btn-full" data-action="ac-request-email">${tx("byEmail")}</button>`}
      </div>`);
  }

  // ссылка из QR-кода или «Поделиться»: email стоит после #, на сервер он не уходит
  const inviteLink = (email) => `${location.origin}${location.pathname}#join=${encodeURIComponent(email)}`;
  let invited = "";
  const fromHash = /^#join=([^&]+)/.exec(location.hash);
  if (fromHash) {
    try { const e = decodeURIComponent(fromHash[1]).toLowerCase(); if (/^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']+$/.test(e)) invited = e; }
    catch (e) { console.warn(e); }
    history.replaceState(null, "", location.pathname + location.search);
  }
  // код переживает вход через Google и перезагрузку, пока открыта вкладка
  const codeHash = /^#code=([0-9a-f]{32})$/.exec(location.hash);
  if (codeHash) {
    sessionStorage.setItem("joinCode", codeHash[1]);
    history.replaceState(null, "", location.pathname + location.search);
  }
  const pendingCode = () => sessionStorage.getItem("joinCode");
  const clearCode = () => sessionStorage.removeItem("joinCode");
  let regName = "";
  const typedName = () => regName;

  async function showCodeQr() {
    // роль и отдел берутся из тех же списков, что и для приглашения по email
    const role = document.getElementById("ac-ae-role").value;
    if (!["member", "volunteer", "leader"].includes(role)) { toast(tx("codeRole")); return; }
    let departments = [];
    if (role === "leader") {
      const dsel = document.getElementById("ac-ae-dept");
      if (!dsel || !dsel.value) { toast(tx("deptRequired")); return; }
      departments = [dsel.value];
    }
    const roleText = tx("role_" + role) + (departments[0] ? " · " + deptLabel(departments[0]) : "");
    const code = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    try {
      await db().doc(`communities/${cid()}/inviteCodes/${code}`).set({
        role, departments, createdBy: Cloud.S.user.uid, createdAt: new Date(), expiresAt: new Date(Date.now() + 3600000),
      });
    } catch (e) { console.warn(e); toast(tx("codeErr")); return; }
    openModal(`
      <h2 class="modal-title">${tx("codeBtn")}</h2>
      <p class="hint-text"><b>${esc(roleText)}</b>. ${tx("codeHint")}</p>
      ${QR.svg(`${location.origin}${location.pathname}#code=${code}`)}`);
  }

  let inviteShown = false;
  function openInvite() {
    if ((!invited && !pendingCode()) || inviteShown) return;
    inviteShown = true;
    if (EmailCode.on()) { EmailCode.open(invited); return; }
    openModal(`
      <h2 class="modal-title">${tx("inviteTitle")}</h2>
      ${invited ? `<p class="hint-text">${tx("inviteHint")} <b>${esc(invited)}</b></p>` : ""}
      <div class="form-stack">
        <button class="btn btn-primary btn-full" data-action="ac-google">${tx("byGoogle")}</button>
        <button class="btn btn-ghost btn-full" data-action="ac-request-email">${tx("byEmail")}</button>
        <button class="btn btn-ghost btn-sm" data-action="ac-open-login">${tx("haveAcc")}</button>
      </div>`);
  }

  function showQr(email) {
    openModal(`
      <h2 class="modal-title">${tx("qrBtn")}</h2>
      <p class="hint-text">${esc(email)}. ${tx("qrHint")}</p>
      ${QR.svg(inviteLink(email))}`);
  }

  function openRequestForm() {
    const already = !!Cloud.S.user;
    const email = already ? Cloud.S.user.email : invited;
    const inv = !already && (!!invited || !!pendingCode());
    const known = already ? String((Cloud.S.profile && Cloud.S.profile.name) || Cloud.S.user.displayName || "").trim() : "";
    openModal(`
      <h2 class="modal-title">${tx(inv ? "inviteTitle" : "requestTitle")}</h2>
      ${inv ? "" : `<p class="hint-text">${tx("requestHint")}</p>`}
      <div class="form-stack">
        <input class="input" id="ac-name" maxlength="120" autocomplete="name" placeholder="${tx("fullName")}" value="${esc(known)}">
        <input class="input" id="ac-remail" type="email" maxlength="120" autocomplete="email" placeholder="${tx("email")}" value="${esc(email)}" ${already ? "readonly" : ""}>
        ${already ? "" : `
        <input class="input" id="ac-rpass" type="password" autocomplete="new-password" placeholder="${tx("pw1")}">
        <label class="hint-text"><input type="checkbox" onchange="document.getElementById('ac-rpass').type = this.checked ? 'text' : 'password'"> ${tx("showPw")}</label>`}
        <button class="btn btn-primary btn-full" data-action="ac-send-request">${tx(inv ? "register" : "send")}</button>
        ${!already && method() === "password" ? otherWayBtn("request") : ""}
      </div>`);
  }

  // «Войти через Google» у нового человека = сразу заявка, без лишних экранов
  let wantJoin = false;
  const wantsJoin = () => { wantJoin = true; };
  const takeJoin = () => { const w = wantJoin; wantJoin = false; return w; };
  const splitName = (v) => {
    const [first = "", ...rest] = String(v || "").replace(/[<>"]/g, "").trim().split(/\s+/);
    return [first.slice(0, 60), rest.join(" ").slice(0, 60)];
  };
  // Имя из Google только подставляем: там может быть прозвище, поэтому человек проверяет его сам
  function autoRequest() {
    AppState.tab = "profile"; render();
    openRequestForm();
  }

  async function sendRequest() {
    if (!cid()) { toast(tx("noCid")); return; }
    const already = !!Cloud.S.user;
    const [first, last] = splitName(val("ac-name"));
    const email = (already ? Cloud.S.user.email : val("ac-remail")).toLowerCase();
    if (!first || !last) { toast(tx("needTwo")); return; }
    if (!validEmail(email)) { toast(tx("fillAll")); return; }
    let pass = "";
    if (!already) {
      pass = document.getElementById("ac-rpass").value;
      if (pass.length < 6) { toast(tx("pwShort")); return; }
    }
    const fName = first.replace(/[<>"]/g, ""), lName = last.replace(/[<>"]/g, "");
    const viaCode = !!pendingCode();
    regName = `${fName} ${lName}`.trim();
    try {
      let uid;
      if (already) {
        uid = Cloud.S.user.uid;
      } else {
        const cred = await auth().createUserWithEmailAndPassword(email, pass);
        uid = cred.user.uid;
        remember("password");
        await cred.user.updateProfile({ displayName: `${fName} ${lName}`.trim() }).catch((e) => console.warn(e));
        auth().languageCode = tx("mailLang");
        if (!viaCode) await cred.user.sendEmailVerification().catch((e) => console.warn(e));
        // имя сохраняем сразу, чтобы оно не потерялось в гонке с созданием профиля при входе
        await db().doc("users/" + uid).set({ email, name: `${fName} ${lName}`.trim(), communityId: null, pwSet: true }, { merge: true });
        if (Cloud.S.profile) Cloud.S.profile = Object.assign({}, Cloud.S.profile, { name: `${fName} ${lName}`.trim(), pwSet: true });
      }
      // по QR-коду заявка не нужна: вступление уже идёт
      if (viaCode) { closeModal(); return; }
      // приглашённому заявка не нужна: доступ откроется после подтверждения email
      const invite = await db().doc(`communities/${cid()}/allowedEmails/${email}`).get().catch(() => null);
      if (invite && invite.exists && !invite.data().claimedUid) { closeModal(); return; }
      const ref = db().doc(`communities/${cid()}/joinRequests/${email}`);
      // после отказа старую заявку нужно убрать, потом создать новую
      if (already && Cloud.S.access === "rejected") await ref.delete();
      await ref.set({
        first: fName, last: lName, email, uid, status: "pending", created: Date.now(),
      });
      closeModal();
      toast(tx("sent"));
    } catch (e) {
      console.warn(e);
      toast(e.code === "auth/email-already-in-use" ? tx("emailInUse")
        : e.code === "permission-denied" ? tx("dup") : tx("fail"));
    }
  }

  /* ---------------- Заявки: для администратора ---------------- */
  function clear() {
    if (unsub) { unsub(); unsub = null; }
    if (allowedUnsub) { allowedUnsub(); allowedUnsub = null; }
    reqs = [];
    allowed = [];
    asked = false;
    unlocked = false;
    removeLock();
  }

  function watch(id, role) {
    if (unsub) { unsub(); unsub = null; }
    if (allowedUnsub) { allowedUnsub(); allowedUnsub = null; }
    reqs = [];
    allowed = [];
    if (!isAdmin(role)) return;
    unsub = db().collection(`communities/${id}/joinRequests`).onSnapshot((s) => {
      reqs = s.docs.map((d) => Object.assign({ id: d.id }, d.data())).filter((r) => r.status === "pending").sort((a, b) => a.created - b.created);
      const a = document.activeElement;
      if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) return;
      render();
    }, (e) => console.warn(e));
    allowedUnsub = db().collection(`communities/${id}/allowedEmails`).onSnapshot((s) => {
      allowed = s.docs.map((d) => Object.assign({ id: d.id }, d.data())).sort((a, b) => (a.id > b.id ? 1 : -1));
      Sheet.mirror(s.docChanges()); // дублируем изменения в Google Таблицу (если она подключена)
      const a = document.activeElement;
      if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) return;
      render();
    }, (e) => console.warn(e));
  }

  function deptOptions() {
    const list = (Data.get().departments || []).filter((d) => d.id !== "homegroups");
    return list.map((d) => `<option value="${esc(d.id)}">${esc(Cloud.dept(d).name)}</option>`).join("");
  }

  function requests() {
    const myRole = Cloud.S.member && effRole(Cloud.S.member.role);
    if (!isAdmin(myRole) || !reqs.length) return "";
    // Пастора, пресвитера, секретаря и администратора может назначить только основатель
    const roleIds = myRole === "owner"
      ? ["member", "volunteer", "leader", "secretary", "pastor", "presbyter", "admin"]
      : ["member", "volunteer", "leader"];
    const roleOpts = roleIds.map((r) => `<option value="${r}">${esc(tx("role_" + r))}</option>`).join("");
    const deptOpts = deptOptions();
    return `
      <h3 class="section-subtitle">${tx("reqTitle")} (${reqs.length})</h3>
      ${reqs.map((r) => `
        <div class="card">
          <p class="task-title">${esc(r.first)} ${esc(r.last)}</p>
          <p class="task-sub">${esc(r.email)}</p>
          <label class="hint-text" for="ac-role-${esc(r.id)}">${tx("roleLabel")}</label>
          <select class="input" id="ac-role-${esc(r.id)}">${roleOpts}</select>
          <div class="form-stack" id="ac-dept-wrap-${esc(r.id)}" style="display:none">
            <label class="hint-text" for="ac-dept-${esc(r.id)}">${tx("deptLabel")}</label>
            <select class="input" id="ac-dept-${esc(r.id)}">${deptOpts}</select>
          </div>
          <div class="row-buttons">
            <button class="btn btn-primary btn-sm" data-action="ac-approve" data-id="${esc(r.id)}">${tx("approve")}</button>
            <button class="btn btn-ghost btn-sm" data-action="ac-reject" data-id="${esc(r.id)}">${tx("reject")}</button>
          </div>
        </div>`).join("")}`;
  }

  // показываем выбор отдела, только когда выбрана роль «руководитель отдела»
  document.addEventListener("change", (ev) => {
    const sel = ev.target.closest('select[id^="ac-role-"]');
    if (sel) {
      const wrap = document.getElementById("ac-dept-wrap-" + sel.id.slice("ac-role-".length));
      if (wrap) wrap.style.display = sel.value === "leader" ? "" : "none";
      return;
    }
    if (ev.target.id === "ac-ae-role") {
      const wrap = document.getElementById("ac-ae-dept-wrap");
      if (wrap) wrap.style.display = ev.target.value === "leader" ? "" : "none";
    }
  });

  /* ---------------- Разрешённые email (вход через Google, зеркало Google Таблицы) ---------------- */
  function deptLabel(id) {
    const d = (Data.get().departments || []).find((x) => x.id === id);
    return d ? Cloud.dept(d).name : id;
  }

  function allowedEmailsSection() {
    const myRole2 = Cloud.S.member && effRole(Cloud.S.member.role);
    if (!isAdmin(myRole2)) return "";
    const roleIds = myRole2 === "owner"
      ? ["member", "volunteer", "leader", "secretary", "pastor", "presbyter", "admin"]
      : ["member", "volunteer", "leader"];
    const roleOpts = roleIds.map((r) => `<option value="${r}">${esc(tx("role_" + r))}</option>`).join("");
    return `
      <h3 class="section-subtitle">${tx("allowedTitle")}</h3>
      <p class="hint-text">${tx("allowedHint")}</p>
      <div class="form-stack">
        <input class="input" id="ac-ae-email" type="email" placeholder="${tx("email")}">
        <select class="input" id="ac-ae-role">${roleOpts}</select>
        <div class="form-stack" id="ac-ae-dept-wrap" style="display:none">
          <select class="input" id="ac-ae-dept">${deptOptions()}</select>
        </div>
        <button class="btn btn-primary btn-full" data-action="ac-ae-add">${tx("allowedAdd")}</button>
        <button class="btn btn-primary btn-full" data-action="ac-code-qr">${tx("codeBtn")}</button>
        <button class="btn btn-ghost btn-full" data-action="ac-ae-sync">${tx("syncNow")}</button>
      </div>
      ${allowed.filter((a) => !a.claimedUid && !Cloud.S.members.some((m) => String(m.email).toLowerCase() === a.id)).map((a) => `
        <div class="card">
          <p class="task-sub">${esc(a.id)} · ${esc(tx("role_" + a.role))}${a.departments && a.departments[0] ? " · " + esc(deptLabel(a.departments[0])) : ""}</p>
          <p class="task-sub">${a.claimedUid ? tx("allowedClaimed") : tx("allowedPending")}</p>
          <button class="btn btn-primary btn-sm" data-action="ac-ae-qr" data-id="${esc(a.id)}">${tx("qrBtn")}</button>
          <button class="btn btn-primary btn-sm" data-action="ac-ae-share" data-id="${esc(a.id)}">${tx("share")}</button>
          <button class="btn btn-ghost btn-sm" data-action="ac-ae-remove" data-id="${esc(a.id)}">${tx("remove")}</button>
        </div>`).join("")}
    `;
  }

  async function addAllowed() {
    const email = val("ac-ae-email").toLowerCase();
    if (!validEmail(email)) { toast(tx("fillAll")); return; }
    const role = document.getElementById("ac-ae-role").value;
    let departments = [];
    if (role === "leader") {
      const dsel = document.getElementById("ac-ae-dept");
      const deptId = dsel ? dsel.value : "";
      if (!deptId) { toast(tx("deptRequired")); return; }
      departments = [deptId];
    }
    if (Cloud.S.members.some((m) => String(m.email).toLowerCase() === email)) { toast(tx("already")); return; }
    // копируем сразу по нажатию: позже iPhone может не разрешить
    const copied = navigator.clipboard
      ? navigator.clipboard.writeText(location.origin + location.pathname).then(() => true, () => false)
      : Promise.resolve(false);
    await db().doc(`communities/${cid()}/allowedEmails/${email}`).set({
      role, departments, addedBy: Cloud.S.user.uid, addedAt: firebase.firestore.FieldValue.serverTimestamp(),
      claimedUid: null, claimedAt: null, source: "app",
    });
    document.getElementById("ac-ae-email").value = "";
    toast(tx((await copied) ? "linkCopied" : "allowedAdded"));
  }

  // открывает меню «Поделиться» телефона; если его нет, копирует текст
  async function shareInvite(email) {
    const url = inviteLink(email);
    const text = `${EmailCode.on() ? (lang() === "ua" ? "Запрошення в застосунок громади. Увійдіть за кодом із листа. Ваша адреса:" : "Приглашение в приложение общины. Войдите по коду из письма. Ваш адрес:") : tx("shareText")} ${email}`;
    if (navigator.share) {
      try { await navigator.share({ text, url }); return; }
      catch (e) { if (e.name === "AbortError") return; console.warn(e); }
    }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); toast(tx("shareCopied")); }
    catch (e) { console.warn(e); prompt(tx("share"), url); }
  }

  async function removeAllowed(email) {
    await db().doc(`communities/${cid()}/allowedEmails/${email}`).delete();
  }

  async function syncNow() {
    if (!Sheet.on()) { toast(tx("noSheet")); return; }
    let res;
    try { res = await Sheet.pull(cid()); }
    catch (e) { console.warn(e); toast("Таблица: " + e.message); return; } // показываем настоящую причину
    toast(tx("syncDone").replace("{n}", res.added) + (res.skipped ? " · " + tx("syncSkipped") + ": " + res.skipped : ""));
  }

  async function approve(id) {
    const r = reqs.find((x) => x.id === id);
    if (!r || !r.uid) return;
    const sel = document.getElementById("ac-role-" + id);
    const role = sel ? sel.value : "member";
    let departments = [];
    if (role === "leader") {
      const dsel = document.getElementById("ac-dept-" + id);
      const deptId = dsel ? dsel.value : "";
      if (!deptId) { toast(tx("deptRequired")); return; }
      departments = [deptId];
    }
    // всё одной операцией: либо участник создан и заявка закрыта, либо ничего не изменилось
    const mref = db().doc(`communities/${cid()}/members/${r.uid}`);
    const requestRef = db().doc(`communities/${cid()}/joinRequests/${id}`);
    const existing = await mref.get();
    if (existing.exists) {
      // человек уже участник: закрываем заявку и всё равно заносим его в список (и в таблицу)
      const m = existing.data(), at = firebase.firestore.FieldValue.serverTimestamp();
      try {
        await db().doc(`communities/${cid()}/allowedEmails/${r.email}`).set({
          role: m.role, departments: m.departments || [], addedBy: Cloud.S.user.uid, addedAt: at, claimedUid: r.uid, claimedAt: at, source: "app",
        }, { merge: true });
      } catch (e) { console.warn(e); } // роль выше прав того, кто подтверждает
      await requestRef.delete(); toast(tx("approved")); return;
    }
    const now = firebase.firestore.FieldValue.serverTimestamp();
    const batch = db().batch();
    batch.set(mref, { name: `${r.first} ${r.last}`.trim(), email: r.email, role, departments, unavailable: [], joinedAt: now });
    batch.delete(requestRef);
    // отметка «использовано» (она же попадает в Google Таблицу)
    batch.set(db().doc(`communities/${cid()}/allowedEmails/${r.email}`), {
      role, departments, addedBy: Cloud.S.user.uid, addedAt: now, claimedUid: r.uid, claimedAt: now, source: "app",
    }, { merge: true });
    await batch.commit();
    toast(tx("approved"));
  }
  async function reject(id) {
    // не удаляем, а помечаем: человек увидит, что ему отказали
    await db().doc(`communities/${cid()}/joinRequests/${id}`).update({ status: "rejected" });
    toast(tx("rejected"));
  }

  // значок на «Профиле» и окно о новой заявке (внутри приложения)
  function notify() {
    if (!reqs.length || document.getElementById("modal-root").innerHTML) return;
    const a = document.activeElement;
    if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) return;
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem(SEEN_KEY)) || []; } catch (e) { /* пусто */ }
    const r = reqs.find((x) => !seen.includes(x.id));
    if (!r) return;
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen.concat(r.id).slice(-200)));
    openModal(`
      <div class="prayer-popup">
        <div class="prayer-popup-icon">👋</div>
        <h2 class="modal-title">${tx("newReq")}</h2>
        <p class="modal-sub">${esc(r.first)} ${esc(r.last)}</p>
        <button class="btn btn-primary btn-full" data-action="ac-open-profile">${tx("open")}</button>
        <button class="btn btn-ghost btn-full" data-action="ac-close">${tx("later")}</button>
      </div>`);
  }

  /* ---------------- Пароль ---------------- */
  function openSetPassword() {
    openModal(`
      <h2 class="modal-title">${tx("setPwTitle")}</h2>
      <p class="hint-text">${tx("setPwHint")}</p>
      <div class="form-stack">
        <input class="input" id="ac-pw1" type="password" autocomplete="new-password" placeholder="${tx("pw1")}">
        <input class="input" id="ac-pw2" type="password" autocomplete="new-password" placeholder="${tx("pw2")}">
        <button class="btn btn-primary btn-full" data-action="ac-set-pw">${tx("save")}</button>
        <button class="btn btn-ghost btn-full" data-action="ac-close">${tx("later")}</button>
      </div>`);
  }
  async function setPassword() {
    const a = document.getElementById("ac-pw1").value, b = document.getElementById("ac-pw2").value;
    if (a.length < 6) { toast(tx("pwShort")); return; }
    if (a !== b) { toast(tx("pwDiff")); return; }
    try {
      const u = auth().currentUser;
      await u.updatePassword(a);
      await u.reload();
      await db().doc("users/" + u.uid).set({ pwSet: true }, { merge: true });
      Cloud.S.profile = Object.assign({}, Cloud.S.profile, { pwSet: true });
      closeModal();
      render();
      const installed = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
      if (installed) toast(tx("pwSaved"));
      else openModal(`
        <div class="prayer-popup">
          <div class="prayer-popup-icon">✅</div>
          <h2 class="modal-title">${tx("pwSaved")}</h2>
          <p class="modal-sub">${tx("pwNextApp")}</p>
          <button class="btn btn-primary btn-full" data-action="ac-close">${tx("close")}</button>
        </div>`);
    } catch (e) {
      console.warn(e);
      toast(e.code === "auth/requires-recent-login" ? tx("pwRecent") : e.code === "auth/weak-password" ? tx("pwShort") : tx("fail"));
    }
  }

  /* ---------------- Отпечаток / Face ID (блокировка приложения на устройстве) ---------------- */
  const bioKey = () => "church_bio_" + (Cloud.S.user ? Cloud.S.user.uid : "");
  const bioOn = () => !!Cloud.S.user && !!localStorage.getItem(bioKey());
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (ch) => ch.charCodeAt(0));
  const rand = () => crypto.getRandomValues(new Uint8Array(32));

  if (window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) {
    PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
      .then((ok) => { bioAvail = !!ok; if (ok && typeof render === "function") render(); }).catch(() => {});
  }

  async function enableBio() {
    try {
      const u = Cloud.S.user;
      const cred = await navigator.credentials.create({ publicKey: {
        challenge: rand(), rp: { name: "Church" },
        user: { id: new TextEncoder().encode(u.uid), name: u.email, displayName: u.email },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
        timeout: 60000, attestation: "none",
      } });
      localStorage.setItem(bioKey(), b64(cred.rawId));
      unlocked = true;
      toast(tx("bioEnabled"));
    } catch (e) { console.warn(e); toast(tx("bioFail")); }
    render();
  }
  function disableBio() {
    localStorage.removeItem(bioKey());
    toast(tx("bioDisabled"));
    render();
  }

  let asking = false;
  // auto = запрос сразу при открытии: если не вышло (или отменили), тихо показываем кнопки
  async function unlock(auto) {
    if (asking) return;
    asking = true;
    try {
      await navigator.credentials.get({ publicKey: {
        challenge: rand(), userVerification: "required", timeout: 60000,
        allowCredentials: [{ type: "public-key", id: unb64(localStorage.getItem(bioKey())), transports: ["internal"] }],
      } });
      unlocked = true;
      removeLock();
    } catch (e) {
      console.warn(e);
      revealLock();
      if (!auto) toast(tx("unlockFail"));
    } finally { asking = false; }
  }
  function revealLock() { const el = document.getElementById("ac-lock"); if (el) el.classList.remove("is-auto"); }
  function removeLock() { const el = document.getElementById("ac-lock"); if (el) el.remove(); }
  function showLock() {
    if (document.getElementById("ac-lock")) return;
    const el = document.createElement("div");
    el.id = "ac-lock";
    el.className = "ac-lock is-auto"; // сначала только значок приложения и системный запрос отпечатка
    el.innerHTML = `
      <img class="ac-lock-logo" src="icon-192.png" alt="">
      <div class="ac-lock-box">
        <div class="prayer-popup-icon">🔒</div>
        <h2 class="modal-title">${tx("locked")}</h2>
        <button class="btn btn-primary btn-full" data-action="ac-unlock">${tx("unlock")}</button>
        <button class="btn btn-ghost btn-full" data-action="ac-logout">${tx("logout")}</button>
      </div>`;
    el.addEventListener("click", revealLock); // запасной путь: касание экрана показывает кнопки
    document.body.appendChild(el);
    if (window.Splash) window.Splash.hide();
    if (!document.hidden) unlock(true);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000 && bioOn()) { unlocked = false; showLock(); }
  });

  const providers = () => ((auth().currentUser || {}).providerData || []).map((p) => p.providerId);
  const hasPassword = () => providers().includes("password") && !!(Cloud.S.profile && Cloud.S.profile.pwSet);

  // строки для блока профиля (profile.js)
  function security() {
    if (!Cloud.S.member) return "";
    const toggle = (icon, label, on, action) => Profile.row(icon, label,
      `<span class="pf-switch ${on ? "is-on" : ""}"></span>`, `data-action="${action}" role="switch" aria-checked="${on}"`);
    const pw = hasPassword();
    return `${EmailCode.on() ? "" : `<div class="pf-item">
        ${toggle("lock", tx("password"), pw, "ac-pw-toggle")}
        ${pw ? Profile.row("key", tx("pwChange"), Profile.chevron, 'data-action="ac-open-pw"') : ""}
      </div>`}
      ${bioAvail && window.isSecureContext ? `<div class="pf-item">
        ${toggle("finger", tx("bioTitle"), bioOn(), bioOn() ? "ac-bio-off" : "ac-bio-on")}
        <p class="pf-note pf-indent">${tx("bioShort")}</p>
      </div>` : ""}`;
  }

  // выключить пароль можно, только если остаётся другой способ входа
  async function togglePassword() {
    if (!hasPassword()) { openSetPassword(); return; }
    if (!providers().includes("google.com")) { toast(tx("pwOnly")); return; }
    if (!confirm(tx("pwOffSure"))) return;
    await auth().currentUser.unlink("password");
    toast(tx("bioDisabled"));
    render();
  }

  // вызывается после каждой отрисовки
  function refresh() {
    if (typeof Cloud === "undefined" || !Cloud.enabled) return;
    const navBtn = document.querySelector('.nav-btn[data-tab="profile"]');
    const topBtn = document.querySelector('.app-header [data-action="open-login"]');
    const target = navBtn && !navBtn.hidden ? navBtn : topBtn;
    [navBtn, topBtn].forEach((btn) => {
      if (!btn) return;
      let badge = btn.querySelector(".nav-badge");
      if (btn !== target) { if (badge) badge.hidden = true; return; }
      if (!badge) { badge = document.createElement("span"); badge.className = "nav-badge"; btn.appendChild(badge); }
      badge.textContent = reqs.length;
      badge.hidden = !reqs.length;
    });
    if (window.Badge) Badge.update();
    if (Cloud.S.user && Cloud.S.member && bioOn() && !unlocked) showLock();
    setTimeout(() => {
      if (!EmailCode.on() && Cloud.S.user && Cloud.S.member && Cloud.S.profile && !Cloud.S.profile.pwSet && !asked && !(bioOn() && !unlocked)
          && !document.getElementById("modal-root").innerHTML) {
        asked = true;
        openSetPassword();
      } else notify();
    }, 0);
  }

  document.addEventListener("click", async (ev) => {
    const el = ev.target.closest('[data-action^="ac-"]');
    if (!el) return;
    const a = el.dataset.action;
    try {
      if (a === "ac-google") { el.disabled = true; try { await loginWithGoogle(); } finally { el.disabled = false; } }
      else if (a === "ac-login") { el.disabled = true; try { await login(); } finally { el.disabled = false; } }
      else if (a === "ac-forgot") await forgot();
      else if (a === "ac-open-request") openRequest();
      else if (a === "ac-request-email") openRequestForm();
      else if (a === "ac-other-way") { localStorage.removeItem(METHOD_KEY); el.dataset.from === "request" ? openRequest() : openLogin(); }
      else if (a === "ac-send-request") { el.disabled = true; try { await sendRequest(); } finally { el.disabled = false; } }
      else if (a === "ac-approve") { el.disabled = true; await approve(el.dataset.id); }
      else if (a === "ac-reject") { if (confirm(tx("sureReject"))) await reject(el.dataset.id); }
      else if (a === "ac-ae-add") { el.disabled = true; try { await addAllowed(); } finally { el.disabled = false; } }
      else if (a === "ac-code-qr") await showCodeQr();
      else if (a === "ac-ae-qr") showQr(el.dataset.id);
      else if (a === "ac-open-login") openLogin();
      else if (a === "ac-ae-share") await shareInvite(el.dataset.id);
      else if (a === "ac-ae-remove") { if (confirm(tx("sureRemove"))) await removeAllowed(el.dataset.id); }
      else if (a === "ac-ae-sync") { el.disabled = true; try { await syncNow(); } finally { el.disabled = false; } }
      else if (a === "ac-open-pw") openSetPassword();
      else if (a === "ac-pw-toggle") await togglePassword();
      else if (a === "ac-set-pw") { el.disabled = true; try { await setPassword(); } finally { el.disabled = false; } }
      else if (a === "ac-bio-on") await enableBio();
      else if (a === "ac-bio-off") disableBio();
      else if (a === "ac-unlock") await unlock(false);
      else if (a === "ac-logout") { removeLock(); await Cloud.logout(); }
      else if (a === "ac-close") closeModal();
      else if (a === "ac-open-profile") { closeModal(); AppState.tab = "profile"; AppState.activeDepartment = null; render(); }
    } catch (e) {
      console.warn(e);
      toast(tx("fail"));
      el.disabled = false;
    }
  });

  return { count: () => reqs.length, wantsJoin, takeJoin, autoRequest, openLogin, openInvite, pendingCode, clearCode, typedName, watch, clear, requests, allowedEmails: allowedEmailsSection, security, refresh, t: tx };
})();
