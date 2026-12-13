/* =========================================================================
   access.js — вход, заявки на вступление, пароль и вход по отпечатку / Face ID.

   Как это работает:
   1. Новый человек сам создаёт аккаунт (имя, фамилия, email, пароль) и сразу подаёт
      заявку: communities/{cid}/joinRequests/{email}. Доступа к общине пока нет —
      видно только «ожидайте приглашения от администратора».
   2. Администратор видит заявку в приложении (значок на «Профиле» и окно), выбирает
      роль и подтверждает. Это сразу создаёт участника общины с выбранной ролью —
      никакого письма ждать не нужно, доступ открывается тут же, пока человек в приложении.
   3. Дальше человек входит обычным образом — по email и паролю, который задал при заявке.
   4. В настройках профиля можно включить блокировку приложения отпечатком / Face ID
      (WebAuthn, только на этом устройстве; пароль остаётся запасным способом).
   Создавать новые общины нельзя: используется одна община из firebase-config.js (communityId).
   ========================================================================= */
const Access = (function () {
  const L = {
    ru: {
      loginHint: "Входите email и паролем, который вы указали при подаче заявки.", loginTitle: "Вход", email: "Email", password: "Пароль", login: "Войти", forgot: "Забыли пароль?",
      googleBtn: "Войти через Google", googleHint: "Если ваш email уже разрешён — доступ откроется сразу. Если нет — заявка уйдёт администратору.", or: "или",
      noAccount: "Ещё не в общине?", requestBtn: "Подать заявку на вступление", requestTitle: "Заявка на вступление",
      requestHint: "Придумайте пароль — он понадобится для входа. Администратор подтвердит заявку и назначит роль, после этого откроется доступ к общине.",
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
      allowedTitle: "Разрешённые email (вход через Google)", allowedAdd: "Добавить", allowedAdded: "Email добавлен в список",
      allowedHint: "Если email человека есть в этом списке, вход через Google сразу откроет доступ с указанной ролью — без заявки. Список дублируется в Google Таблице (если она подключена).",
      allowedClaimed: "Уже вошёл", allowedPending: "Ожидает входа", syncNow: "Синхронизировать с таблицей сейчас",
      syncDone: "Готово: подхвачено из таблицы — {n}", noSheet: "Таблица не подключена (sheetUrl в firebase-config.js)", syncSkipped: "пропущено",
      setPwTitle: "Придумайте пароль", setPwHint: "Он нужен, чтобы входить без письма. Минимум 6 символов.", pw1: "Новый пароль", pw2: "Повторите пароль",
      pwShort: "Пароль — минимум 6 символов", pwDiff: "Пароли не совпадают", pwSaved: "Пароль сохранён", pwNextApp: "Здесь, в браузере, вы уже вошли. Если приложение установлено на главный экран, откройте его и войдите там с email и этим паролем.", pwRecent: "Для смены пароля выйдите и воспользуйтесь «Забыли пароль?».", save: "Сохранить",
      secTitle: "Безопасность", pwSet: "Пароль задан", pwNotSet: "Пароль не задан", pwChange: "Сменить пароль", pwCreate: "Задать пароль",
      bioTitle: "Отпечаток / Face ID", bioHint: "Приложение будет запрашивать отпечаток или Face ID при открытии на этом устройстве. Пароль остаётся запасным способом входа.",
      bioOn: "Включено на этом устройстве", bioEnable: "Включить", bioDisable: "Выключить", bioEnabled: "Вход по отпечатку / Face ID включён", bioDisabled: "Выключено", bioFail: "Не удалось включить. Проверьте, что на телефоне настроен отпечаток или Face ID.",
      locked: "Приложение заблокировано", unlock: "Разблокировать", logout: "Выйти", unlockFail: "Не удалось подтвердить. Попробуйте ещё раз или выйдите и войдите с паролем.",
    },
    ua: {
      loginHint: "Входьте email і паролем, який ви вказали під час подання заявки.", loginTitle: "Вхід", email: "Email", password: "Пароль", login: "Увійти", forgot: "Забули пароль?",
      googleBtn: "Увійти через Google", googleHint: "Якщо ваш email уже дозволений — доступ відкриється одразу. Якщо ні — заявка піде адміністратору.", or: "або",
      noAccount: "Ще не в громаді?", requestBtn: "Подати заявку на вступ", requestTitle: "Заявка на вступ",
      requestHint: "Придумайте пароль — він знадобиться для входу. Адміністратор підтвердить заявку і призначить роль, після цього відкриється доступ до громади.",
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
      allowedTitle: "Дозволені email (вхід через Google)", allowedAdd: "Додати", allowedAdded: "Email додано до списку",
      allowedHint: "Якщо email людини є в цьому списку, вхід через Google одразу відкриє доступ з указаною роллю — без заявки. Список дублюється в Google Таблиці (якщо вона підключена).",
      allowedClaimed: "Вже увійшов", allowedPending: "Очікує входу", syncNow: "Синхронізувати з таблицею зараз",
      syncDone: "Готово: підхоплено з таблиці — {n}", noSheet: "Таблицю не підключено (sheetUrl у firebase-config.js)", syncSkipped: "пропущено",
      setPwTitle: "Придумайте пароль", setPwHint: "Він потрібен, щоб входити без листа. Мінімум 6 символів.", pw1: "Новий пароль", pw2: "Повторіть пароль",
      pwShort: "Пароль — мінімум 6 символів", pwDiff: "Паролі не збігаються", pwSaved: "Пароль збережено", pwNextApp: "Тут, у браузері, ви вже увійшли. Якщо застосунок встановлено на головний екран, відкрийте його й увійдіть там з email і цим паролем.", pwRecent: "Щоб змінити пароль, вийдіть і скористайтеся «Забули пароль?».", save: "Зберегти",
      secTitle: "Безпека", pwSet: "Пароль задано", pwNotSet: "Пароль не задано", pwChange: "Змінити пароль", pwCreate: "Задати пароль",
      bioTitle: "Відбиток / Face ID", bioHint: "Застосунок запитуватиме відбиток або Face ID під час відкриття на цьому пристрої. Пароль залишається запасним способом входу.",
      bioOn: "Увімкнено на цьому пристрої", bioEnable: "Увімкнути", bioDisable: "Вимкнути", bioEnabled: "Вхід за відбитком / Face ID увімкнено", bioDisabled: "Вимкнено", bioFail: "Не вдалося увімкнути. Перевірте, що на телефоні налаштовано відбиток або Face ID.",
      locked: "Застосунок заблоковано", unlock: "Розблокувати", logout: "Вийти", unlockFail: "Не вдалося підтвердити. Спробуйте ще раз або вийдіть і увійдіть із паролем.",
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
  function openLogin() {
    openModal(`
      <h2 class="modal-title">${tx("loginTitle")}</h2>
      <div class="form-stack">
        <button class="btn btn-primary btn-full" data-action="ac-google">${tx("googleBtn")}</button>
        <p class="hint-text">${tx("googleHint")}</p>
      </div>
      <p class="hint-text">${tx("or")}</p>
      <p class="hint-text">${tx("loginHint")}</p>
      <div class="form-stack">
        <input class="input" id="ac-email" type="email" autocomplete="username" placeholder="${tx("email")}">
        <input class="input" id="ac-pass" type="password" autocomplete="current-password" placeholder="${tx("password")}">
        <button class="btn btn-ghost btn-full" data-action="ac-login">${tx("login")}</button>
        <button class="btn btn-ghost btn-full" data-action="ac-forgot">${tx("forgot")}</button>
        <p class="hint-text">${tx("noAccount")}</p>
        <button class="btn btn-ghost btn-full" data-action="ac-open-request">${tx("requestBtn")}</button>
      </div>`);
  }

  /* ---------------- Вход через Google ---------------- */
  // Новый email → либо сразу участник (если есть в allowedEmails), либо заявка администратору.
  async function handleGoogleCred(cred) {
    const isNewUser = !!(cred && cred.additionalUserInfo && cred.additionalUserInfo.isNewUser);
    const user = (cred && cred.user) || auth().currentUser;
    if (!user || !user.email) { toast(tx("needEmail")); return; }
    const email = user.email.toLowerCase();
    const parts = (user.displayName || "").trim().split(/\s+/).filter(Boolean);
    const first = parts[0] || email.split("@")[0] || "User";
    const last = parts.slice(1).join(" ") || "-";
    const fullName = `${first} ${last}`.trim();
    await db().doc("users/" + user.uid).set({ email, name: fullName, communityId: null, pwSet: true }, { merge: true });
    if (Cloud.S.profile) Cloud.S.profile = Object.assign({}, Cloud.S.profile, { name: fullName });
    if (!isNewUser) return; // уже бывал здесь — дальше решает слушатель профиля (community.js)
    try {
      const allowedRef = db().doc(`communities/${cid()}/allowedEmails/${email}`);
      const snap = await allowedRef.get();
      if (snap.exists) {
        const d = snap.data();
        await db().doc(`communities/${cid()}/members/${user.uid}`).set({
          name: fullName, email, role: d.role, departments: d.departments || [], unavailable: [],
          joinedAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
        await db().doc("users/" + user.uid).set({ communityId: cid() }, { merge: true });
        await allowedRef.set({ claimedUid: user.uid, claimedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
      } else {
        await db().doc(`communities/${cid()}/joinRequests/${email}`).set({
          first, last, email, uid: user.uid, status: "pending", created: Date.now(),
        });
        toast(tx("sent"));
      }
    } catch (e) {
      console.warn(e);
      toast(tx("fail"));
    }
  }

  async function loginWithGoogle() {
    if (!cid()) { toast(tx("noCid")); return; }
    const provider = new firebase.auth.GoogleAuthProvider();
    try {
      const cred = await auth().signInWithPopup(provider);
      closeModal();
      await handleGoogleCred(cred);
    } catch (e) {
      if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment", "auth/cancelled-popup-request"].includes(e.code)) {
        try { await auth().signInWithRedirect(provider); } catch (e2) { console.warn(e2); toast(tx("fail")); }
        return;
      }
      if (e.code !== "auth/popup-closed-by-user") { console.warn(e); toast(tx("fail")); }
    }
  }

  // если вход был через переадресацию (signInWithRedirect, например в установленном PWA), подхватываем результат
  // (выполняем после запуска Firebase в community.js — он стартует на DOMContentLoaded, а этот файл грузится раньше)
  document.addEventListener("DOMContentLoaded", () => {
    if (!Cloud.enabled) return;
    auth().getRedirectResult().then((cred) => { if (cred && cred.user) return handleGoogleCred(cred); }).catch((e) => console.warn(e));
  });

  async function login() {
    const email = val("ac-email").toLowerCase(), pass = document.getElementById("ac-pass").value;
    if (!validEmail(email) || !pass) { toast(tx("badLogin")); return; }
    try {
      const cred = await auth().signInWithEmailAndPassword(email, pass);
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
  function openRequest() {
    const already = !!Cloud.S.user;
    const email = already ? Cloud.S.user.email : "";
    openModal(`
      <h2 class="modal-title">${tx("requestTitle")}</h2>
      <p class="hint-text">${tx("requestHint")}</p>
      <div class="form-stack">
        <input class="input" id="ac-first" maxlength="60" autocomplete="given-name" placeholder="${tx("first")}">
        <input class="input" id="ac-last" maxlength="60" autocomplete="family-name" placeholder="${tx("last")}">
        <input class="input" id="ac-remail" type="email" maxlength="120" autocomplete="email" placeholder="${tx("email")}" value="${esc(email)}" ${already ? "readonly" : ""}>
        ${already ? "" : `
        <input class="input" id="ac-rpass" type="password" autocomplete="new-password" placeholder="${tx("pw1")}">
        <input class="input" id="ac-rpass2" type="password" autocomplete="new-password" placeholder="${tx("pw2")}">`}
        <button class="btn btn-primary btn-full" data-action="ac-send-request">${tx("send")}</button>
      </div>`);
  }

  async function sendRequest() {
    if (!cid()) { toast(tx("noCid")); return; }
    const already = !!Cloud.S.user;
    const first = val("ac-first"), last = val("ac-last");
    const email = (already ? Cloud.S.user.email : val("ac-remail")).toLowerCase();
    if (!first || !last || !validEmail(email)) { toast(tx("fillAll")); return; }
    let pass = "";
    if (!already) {
      pass = document.getElementById("ac-rpass").value;
      const pass2 = document.getElementById("ac-rpass2").value;
      if (pass.length < 6) { toast(tx("pwShort")); return; }
      if (pass !== pass2) { toast(tx("pwDiff")); return; }
    }
    const fName = first.replace(/[<>"]/g, ""), lName = last.replace(/[<>"]/g, "");
    try {
      let uid;
      if (already) {
        uid = Cloud.S.user.uid;
      } else {
        const cred = await auth().createUserWithEmailAndPassword(email, pass);
        uid = cred.user.uid;
        // имя сохраняем сразу, чтобы оно не потерялось в гонке с созданием профиля при входе
        await db().doc("users/" + uid).set({ email, name: `${fName} ${lName}`.trim(), communityId: null, pwSet: true }, { merge: true });
        if (Cloud.S.profile) Cloud.S.profile = Object.assign({}, Cloud.S.profile, { name: `${fName} ${lName}`.trim(), pwSet: true });
      }
      await db().doc(`communities/${cid()}/joinRequests/${email}`).set({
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
    const myRole = Cloud.S.member && Cloud.S.member.role;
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
    const myRole2 = Cloud.S.member && Cloud.S.member.role;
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
        <button class="btn btn-ghost btn-full" data-action="ac-ae-sync">${tx("syncNow")}</button>
      </div>
      ${allowed.map((a) => `
        <div class="card">
          <p class="task-sub">${esc(a.id)} · ${esc(tx("role_" + a.role))}${a.departments && a.departments[0] ? " · " + esc(deptLabel(a.departments[0])) : ""}</p>
          <p class="task-sub">${a.claimedUid ? tx("allowedClaimed") : tx("allowedPending")}</p>
          <button class="btn btn-ghost btn-sm" data-action="ac-ae-remove" data-id="${esc(a.id)}">${tx("reject")}</button>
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
    await db().doc(`communities/${cid()}/allowedEmails/${email}`).set({
      role, departments, addedBy: Cloud.S.user.uid, addedAt: firebase.firestore.FieldValue.serverTimestamp(),
      claimedUid: null, claimedAt: null, source: "app",
    });
    document.getElementById("ac-ae-email").value = "";
    toast(tx("allowedAdded"));
  }

  async function removeAllowed(email) {
    await db().doc(`communities/${cid()}/allowedEmails/${email}`).delete();
  }

  async function syncNow() {
    if (!Sheet.on()) { toast(tx("noSheet")); return; }
    const res = await Sheet.pull(cid());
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
    // роль (и отдел для руководителя) выбирает администратор — доступ открывается сразу, без письма
    await db().doc(`communities/${cid()}/members/${r.uid}`).set({
      name: `${r.first} ${r.last}`.trim(), email: r.email, role, departments, unavailable: [],
      joinedAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    await db().doc("users/" + r.uid).set({ communityId: cid() }, { merge: true });
    await db().doc(`communities/${cid()}/joinRequests/${id}`).delete();
    // зеркалим в allowedEmails — попадёт и в Google Таблицу (см. push-backend)
    await db().doc(`communities/${cid()}/allowedEmails/${r.email}`).set({
      role, departments, addedBy: Cloud.S.user.uid, addedAt: firebase.firestore.FieldValue.serverTimestamp(),
      claimedUid: r.uid, claimedAt: firebase.firestore.FieldValue.serverTimestamp(), source: "app",
    }, { merge: true });
    toast(tx("approved"));
  }
  async function reject(id) {
    await db().doc(`communities/${cid()}/joinRequests/${id}`).delete();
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

  async function unlock() {
    try {
      await navigator.credentials.get({ publicKey: {
        challenge: rand(), userVerification: "required", timeout: 60000,
        allowCredentials: [{ type: "public-key", id: unb64(localStorage.getItem(bioKey())) }],
      } });
      unlocked = true;
      removeLock();
    } catch (e) { console.warn(e); toast(tx("unlockFail")); }
  }
  function removeLock() { const el = document.getElementById("ac-lock"); if (el) el.remove(); }
  function showLock() {
    if (document.getElementById("ac-lock")) return;
    const el = document.createElement("div");
    el.id = "ac-lock";
    el.className = "ac-lock";
    el.innerHTML = `
      <div class="ac-lock-box">
        <div class="prayer-popup-icon">🔒</div>
        <h2 class="modal-title">${tx("locked")}</h2>
        <button class="btn btn-primary btn-full" data-action="ac-unlock">${tx("unlock")}</button>
        <button class="btn btn-ghost btn-full" data-action="ac-logout">${tx("logout")}</button>
      </div>`;
    document.body.appendChild(el);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000 && bioOn()) { unlocked = false; showLock(); }
  });

  function security() {
    if (!Cloud.S.member) return "";
    const pwSet = !!(Cloud.S.profile && Cloud.S.profile.pwSet);
    const canBio = bioAvail && window.isSecureContext;
    return `
      <h3 class="section-subtitle">${tx("secTitle")}</h3>
      <div class="card">
        <p class="task-sub">${pwSet ? tx("pwSet") : tx("pwNotSet")}</p>
        <button class="btn btn-ghost btn-full" data-action="ac-open-pw">${pwSet ? tx("pwChange") : tx("pwCreate")}</button>
      </div>
      ${canBio ? `
      <div class="card">
        <p class="task-title">${tx("bioTitle")}</p>
        <p class="hint-text">${bioOn() ? tx("bioOn") : tx("bioHint")}</p>
        ${bioOn()
          ? `<button class="btn btn-ghost btn-full" data-action="ac-bio-off">${tx("bioDisable")}</button>`
          : `<button class="btn btn-primary btn-full" data-action="ac-bio-on">${tx("bioEnable")}</button>`}
      </div>` : ""}`;
  }

  // вызывается после каждой отрисовки
  function refresh() {
    if (typeof Cloud === "undefined" || !Cloud.enabled) return;
    const btn = document.querySelector('.nav-btn[data-tab="profile"]');
    if (btn) {
      let badge = btn.querySelector(".nav-badge");
      if (!badge) { badge = document.createElement("span"); badge.className = "nav-badge"; btn.appendChild(badge); }
      badge.textContent = reqs.length;
      badge.hidden = !reqs.length;
    }
    if (window.Badge) Badge.update();
    if (Cloud.S.user && Cloud.S.member && bioOn() && !unlocked) showLock();
    setTimeout(() => {
      if (Cloud.S.user && Cloud.S.member && Cloud.S.profile && !Cloud.S.profile.pwSet && !asked && !(bioOn() && !unlocked)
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
      else if (a === "ac-send-request") { el.disabled = true; try { await sendRequest(); } finally { el.disabled = false; } }
      else if (a === "ac-approve") { el.disabled = true; await approve(el.dataset.id); }
      else if (a === "ac-reject") { if (confirm(tx("sureReject"))) await reject(el.dataset.id); }
      else if (a === "ac-ae-add") { el.disabled = true; try { await addAllowed(); } finally { el.disabled = false; } }
      else if (a === "ac-ae-remove") { if (confirm(tx("sureReject"))) await removeAllowed(el.dataset.id); }
      else if (a === "ac-ae-sync") { el.disabled = true; try { await syncNow(); } finally { el.disabled = false; } }
      else if (a === "ac-open-pw") openSetPassword();
      else if (a === "ac-set-pw") { el.disabled = true; try { await setPassword(); } finally { el.disabled = false; } }
      else if (a === "ac-bio-on") await enableBio();
      else if (a === "ac-bio-off") disableBio();
      else if (a === "ac-unlock") await unlock();
      else if (a === "ac-logout") { removeLock(); await Cloud.logout(); }
      else if (a === "ac-close") closeModal();
      else if (a === "ac-open-profile") { closeModal(); AppState.tab = "profile"; AppState.activeDepartment = null; render(); }
    } catch (e) {
      console.warn(e);
      toast(tx("fail"));
      el.disabled = false;
    }
  });

  return { count: () => reqs.length, openLogin, watch, clear, requests, allowedEmails: allowedEmailsSection, security, refresh, t: tx };
})();
