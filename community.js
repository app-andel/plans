/* =========================================================================
   community.js — община, доступ и роли (Firebase).
   Все права проверяются на сервере правилами из firestore.rules,
   поэтому обойти их через консоль браузера нельзя.
   Если firebase-config.js не заполнен — приложение работает в демо-режиме.
   ========================================================================= */
const Cloud = (function () {
  const cfg = window.FIREBASE_CONFIG || {};
  const enabled = !!(cfg.apiKey && window.firebase);
  const CID = cfg.communityId || ""; // единственная община этого приложения (создавать новые нельзя)
  const MANAGERS = ["owner", "admin", "secretary", "pastor", "presbyter"];

  const S = {
    ready: !enabled, user: null, profile: null, community: null, member: null,
    members: [], leaderRequests: [], message: "",
    access: "loading", // пока не участник: loading | none | pending | rejected
  };
  let auth = null, db = null, unsubs = [], gateUnsubs = [], cu = null;

  /* ---------------- Тексты ---------------- */
  const CT = {
    ru: {
      community: "Община", loading: "Загрузка…",
      role_owner: "Основатель", role_admin: "Администратор", role_secretary: "Секретарь",
      role_pastor: "Пастор", role_presbyter: "Пресвитер",
      role_leader: "Руководитель отдела", role_volunteer: "Служитель", role_member: "Член общины",
      loginBtn: "Войти",
      onlyInvite: "Войдите через Google или по email и паролю. Если вас здесь ещё нет — подайте заявку.",
      wait_none: "Вы вошли, но ещё не в общине. Отправьте заявку, и администратор её подтвердит.",
      wait_verify: "Вас пригласили. Подтвердите email: откройте письмо и нажмите ссылку (проверьте «Спам»), затем вернитесь сюда.", resend: "Отправить письмо ещё раз", verified: "Я подтвердил email", resent: "Письмо отправлено", notVerified: "Email ещё не подтверждён", wait_pending: "Заявка отправлена. Как только администратор её подтвердит, доступ откроется здесь сам.",
      wait_rejected: "Заявку отклонили. Если это ошибка, свяжитесь с администратором или отправьте заявку снова.",
      createTitle: "Создать общину", namePh: "Название общины", create: "Создать",
      rename: "Переименовать", save: "Сохранить", yourName: "Ваше имя",
      members: "Участники", editMember: "Редактировать", cancel: "Отмена", search: "Поиск", allRoles: "Все роли", colName: "Имя", colRole: "Роль", nobody: "Никого не найдено", remove: "Удалить", leave: "Выйти из общины", confirmRemove: "Удалить участника из общины?", confirmLeave: "Выйти из общины?",
      leaderReqs: "Заявки на руководителя отдела", becomeLeader: "Стать руководителем отдела",
      chooseDept: "Выберите отдел", sendReq: "Подать заявку", reqSent: "Заявка отправлена секретарю и администратору",
      secretary: "Секретарь", administrator: "Администратор", approve: "Подтвердить", reject: "Отклонить",
      leaderHint: "Роль руководителя назначается только после подтверждения секретарём и администратором (или пастором/пресвитером).",
      logout: "Выйти", denied: "Недостаточно прав для этого действия.", errorGeneric: "Не удалось выполнить. Попробуйте ещё раз.",
      fillName: "Введите название", saved: "Сохранено", changeRole: "Роль",
      editLabels: "Названия меню", editDept: "Изменить блок", lName: "Название", lDesc: "Описание", lIcon: "Значок", resetHint: "Пустое поле вернёт стандартное название.",
      badLink: "Не похоже на аккаунт Instagram", socialTitle: "Соцсети", instagramLabel: "Instagram: ссылка или @имя", socialHint: "Значок Instagram появится вверху, рядом с кружком профиля, у всех участников. Пустое поле уберёт его.",
      communitySettings: "Настройки общины",
    },
    ua: {
      community: "Громада", loading: "Завантаження…",
      role_owner: "Засновник", role_admin: "Адміністратор", role_secretary: "Секретар",
      role_pastor: "Пастор", role_presbyter: "Пресвітер",
      role_leader: "Керівник відділу", role_volunteer: "Служитель", role_member: "Член громади",
      loginBtn: "Увійти",
      onlyInvite: "Увійдіть через Google або за email і паролем. Якщо вас тут ще немає — подайте заявку.",
      wait_none: "Ви увійшли, але ще не в громаді. Надішліть заявку, і адміністратор її підтвердить.",
      wait_verify: "Вас запросили. Підтвердьте email: відкрийте лист і натисніть посилання (перевірте «Спам»), потім поверніться сюди.", resend: "Надіслати лист ще раз", verified: "Я підтвердив email", resent: "Лист надіслано", notVerified: "Email ще не підтверджено", wait_pending: "Заявку надіслано. Щойно адміністратор її підтвердить, доступ відкриється тут сам.",
      wait_rejected: "Заявку відхилили. Якщо це помилка, зв'яжіться з адміністратором або надішліть заявку знову.",
      createTitle: "Створити громаду", namePh: "Назва громади", create: "Створити",
      rename: "Перейменувати", save: "Зберегти", yourName: "Ваше ім'я",
      members: "Учасники", editMember: "Редагувати", cancel: "Скасувати", search: "Пошук", allRoles: "Усі ролі", colName: "Імʼя", colRole: "Роль", nobody: "Нікого не знайдено", remove: "Видалити", leave: "Вийти з громади", confirmRemove: "Видалити учасника з громади?", confirmLeave: "Вийти з громади?",
      leaderReqs: "Заявки на керівника відділу", becomeLeader: "Стати керівником відділу",
      chooseDept: "Оберіть відділ", sendReq: "Подати заявку", reqSent: "Заявку надіслано секретарю та адміністратору",
      secretary: "Секретар", administrator: "Адміністратор", approve: "Підтвердити", reject: "Відхилити",
      leaderHint: "Роль керівника призначається лише після підтвердження секретарем та адміністратором (або пастором/пресвітером).",
      logout: "Вийти", denied: "Недостатньо прав для цієї дії.", errorGeneric: "Не вдалося виконати. Спробуйте ще раз.",
      fillName: "Введіть назву", saved: "Збережено", changeRole: "Роль",
      editLabels: "Назви меню", editDept: "Змінити блок", lName: "Назва", lDesc: "Опис", lIcon: "Значок", resetHint: "Порожнє поле поверне стандартну назву.",
      badLink: "Не схоже на акаунт Instagram", socialTitle: "Соцмережі", instagramLabel: "Instagram: посилання або @ім’я", socialHint: "Значок Instagram з’явиться вгорі, поруч із кружком профілю, у всіх учасників. Порожнє поле прибере його.",
      communitySettings: "Налаштування громади",
    },
  };
  function c(key) {
    const lang = (Data.get().settings.language) || "ru";
    return (CT[lang] && CT[lang][key]) || CT.ru[key] || key;
  }
  function esc(s) { return escapeHtml(String(s == null ? "" : s)); }

  /* ---------------- Вспомогательное ---------------- */
  const serverTs = () => firebase.firestore.FieldValue.serverTimestamp();
  const myRole = () => (S.member ? effRole(S.member.role) : null);
  const isManager = () => MANAGERS.includes(myRole());
  const isAdminLevel = () => ["owner", "admin", "pastor", "presbyter"].includes(myRole());
  const errMsg = (e) => (e && e.code === "permission-denied" ? c("denied") : c("errorGeneric") + (e && e.code ? " (" + e.code + ")" : ""));

  function ping() {
    S.ready = true;
    const a = document.activeElement;
    // не стираем то, что человек сейчас вводит (ни на странице, ни в открытой модалке)
    if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName) && a.closest && (a.closest("#main-content") || a.closest("#modal-root"))) return;
    if (typeof render === "function") render();
    if (typeof checkSplash === "function") checkSplash();
    const body = document.getElementById("cm-settings-body");
    if (body) body.innerHTML = renderCommunitySettingsBody();
  }

  /* ---------------- Инициализация, вход и доступ ---------------- */
  // Один путь для всех: вошёл → есть запись участника? открываем.
  // Нет → есть неиспользованное приглашение на подтверждённый email? вступаем.
  // Нет → заявка администратору. Экран обновляется сам, без повторного входа.
  function init() {
    if (!enabled) return;
    firebase.initializeApp(cfg);
    auth = firebase.auth();
    db = firebase.firestore();
    auth.onAuthStateChanged(onUser);
  }

  function detach() {
    unsubs.forEach((f) => f());
    Photos.clear();
    Prayers.clear();
    Dept.clear();
    Duty.clear();
    Roster.clear();
    Plan.clear();
    EventPlan.clear();
    Access.clear();
    unsubs = [];
  }

  function dropCommunity() {
    detach();
    cu = null;
    Object.assign(S, { community: null, member: null, members: [], leaderRequests: [] });
  }

  function onUser(user) {
    gateUnsubs.forEach((f) => f());
    gateUnsubs = [];
    dropCommunity();
    Object.assign(S, { user, authKnown: true, profile: null, access: "loading", message: "" });
    if (user) {
      watchProfile(user);
      watchAccess(user);
    }
    ping();
    if (!user) {
      // гость без входа видит только каталог домашних групп (он открыт правилами)
      if (CID) gateUnsubs.push(db.doc(`communities/${CID}/content/homeGroups`).onSnapshot((s) => {
        if (s.exists) { Admin.apply("homeGroups", s.data().items); ping(); }
      }, (e) => console.warn(e)));
      setTimeout(() => Access.openInvite(), 300);
    }
  }

  // Профиль хранит только имя и настройки. На доступ он не влияет.
  function watchProfile(user) {
    const uref = db.doc("users/" + user.uid);
    const google = (user.providerData || []).some((p) => p.providerId === "google.com");
    gateUnsubs.push(uref.onSnapshot((snap) => {
      if (snap.exists) { S.profile = snap.data(); cu = null; ping(); return; }
      const fresh = { email: user.email, communityId: null };
      if (user.displayName) fresh.name = user.displayName;
      if (google) fresh.pwSet = true;
      uref.set(fresh, { merge: true }).catch((e) => console.warn(e));
    }, (e) => console.warn(e)));
  }

  // Firebase сам не узнаёт, что ссылку в письме нажали: перечитываем аккаунт и берём новый токен
  async function checkVerified(silent) {
    const u = auth.currentUser;
    if (!u) return;
    try {
      await u.reload();
      if (!auth.currentUser.emailVerified) { if (!silent) toast(c("notVerified")); return; }
      await auth.currentUser.getIdToken(true);
      location.reload();
    } catch (e) { console.warn(e); }
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && S.access === "verify") checkVerified(true); });
  document.addEventListener("click", async (ev) => {
    const el = ev.target.closest('[data-action="cm-verified"], [data-action="cm-resend"]');
    if (!el) return;
    if (el.dataset.action === "cm-verified") { checkVerified(false); return; }
    el.disabled = true;
    try { await auth.currentUser.sendEmailVerification(); toast(c("resent")); }
    catch (e) { console.warn(e); toast(errMsg(e)); el.disabled = false; }
  });

  function watchAccess(user) {
    if (!CID) { S.access = "none"; return; }
    const email = (user.email || "").toLowerCase();
    const memberRef = db.doc(`communities/${CID}/members/${user.uid}`);
    const inviteRef = db.doc(`communities/${CID}/allowedEmails/${email}`);
    const requestRef = db.doc(`communities/${CID}/joinRequests/${email}`);
    // undefined — ещё не загружено, null — такого документа нет
    let member, invite, request, joinTried = false, attached = false;
    // ждём подтверждения сервера: локальная запись может быть ещё отклонена правилами
    const listen = (ref, set) => gateUnsubs.push(ref.onSnapshot({ includeMetadataChanges: true }, (s) => {
      if (s.metadata.hasPendingWrites || (!s.exists && s.metadata.fromCache)) return;
      set(s.exists ? s.data() : null);
      decide();
    }, (e) => { console.warn(e); set(null); decide(); }));

    function decide() {
      if (member === undefined) return;
      const usable = !!invite && !invite.claimedUid && user.emailVerified;
      if (member) {
        Access.takeJoin();
        Access.clearCode();
        if (!attached) { attached = true; attach(CID); }
        // приглашение одноразовое: гасим, чтобы удалённый участник не вернулся по нему сам
        if (usable && !joinTried) inviteRef.update(claim()).catch((e) => console.warn(e));
        return;
      }
      if (attached) { attached = false; dropCommunity(); }
      if (invite === undefined || request === undefined) return;
      if (usable && !joinTried) { joinTried = true; join(); return; }
      const code = Access.pendingCode();
      if (code && !joinTried) { joinTried = true; joinByCode(code); return; }
      // приглашён, но вошёл по паролю: ждём подтверждения email по письму, админ не нужен
      if (invite && !invite.claimedUid) {
        const first = S.access !== "verify";
        S.access = "verify";
        Access.takeJoin();
        ping();
        if (first) checkVerified(true);
        return;
      }
      S.access = !request ? "none" : request.status === "rejected" ? "rejected" : "pending";
      ping();
      if (Access.takeJoin() && S.access === "none") Access.autoRequest();
    }

    const claim = () => ({ claimedUid: user.uid, claimedAt: serverTs() });

    async function join() {
      const name = (S.profile && S.profile.name) || user.displayName || email.split("@")[0];
      const batch = db.batch();
      batch.set(memberRef, {
        name, email, role: invite.role, departments: invite.departments || [], unavailable: [], joinedAt: serverTs(),
      });
      batch.update(inviteRef, claim());
      if (request && request.uid === user.uid) batch.delete(requestRef);
      batch.set(db.doc("users/" + user.uid), { email, name, communityId: CID }, { merge: true });
      try { await batch.commit(); }
      catch (e) { console.warn(e); S.message = () => errMsg(e); decide(); }
    }

    async function joinByCode(code) {
      const name = (Access.typedName() || (S.profile && S.profile.name) || user.displayName || email.split("@")[0]).slice(0, 130);
      const codeRef = db.doc(`communities/${CID}/inviteCodes/${code}`);
      const batch = db.batch();
      batch.update(codeRef, { usedBy: user.uid, usedAt: serverTs() });
      if (request && request.uid === user.uid) batch.delete(requestRef);
      batch.set(db.doc("users/" + user.uid), { email, name, communityId: CID }, { merge: true });
      try {
        // роль записана в самом коде, правила не дадут взять другую
        const { role, departments } = (await codeRef.get()).data();
        batch.set(memberRef, { name, email, role, departments, unavailable: [], joinedAt: serverTs(), inviteCode: code });
        await batch.commit();
        Access.clearCode();
      }
      catch (e) { console.warn(e); Access.clearCode(); toast(Access.t("codeFail")); decide(); }
    }

    listen(memberRef, (v) => { member = v; });
    listen(inviteRef, (v) => { invite = v; });
    listen(requestRef, (v) => { request = v; });
  }

  function attach(cid) {
    unsubs.push(() => stopPeople());
    const uid = auth.currentUser.uid;
    const warn = (e) => console.warn(e);
    watchContent(cid);
    unsubs.push(Photos.watch(cid));
    unsubs.push(...Dept.watch(cid));
    unsubs.push(...Duty.watch(cid));
    unsubs.push(...Roster.watch(cid));
    unsubs.push(...Plan.watch(cid));
    unsubs.push(db.doc("communities/" + cid).onSnapshot((s) => {
      S.community = s.exists ? Object.assign({ id: s.id }, s.data()) : null;
      ping();
    }, warn));
    unsubs.push(db.doc(`communities/${cid}/members/${uid}`).onSnapshot((s) => {
      const prev = myRole();
      S.member = s.exists ? Object.assign({ id: s.id }, s.data()) : null;
      cu = null;
      if (myRole() !== prev) { Prayers.watch(cid, myRole()); Dept.watchEvents(cid, myRole()); EventPlan.watch(cid, myRole()); Access.watch(cid, myRole()); watchPeople(cid); }
      ping();
    }, warn));
  }

  // Список людей видят все участники общины. Заявки на руководителя — всем, кроме простого члена.
  // При смене роли подписки открываются заново.
  let peopleUnsubs = [];
  function stopPeople() { peopleUnsubs.forEach((off) => off()); peopleUnsubs = []; }
  function watchPeople(cid) {
    stopPeople();
    S.leaderRequests = [];
    S.members = S.member ? [S.member] : [];
    cu = null;
    if (!S.member) return;
    const warn = (e) => console.warn(e);
    peopleUnsubs.push(db.collection(`communities/${cid}/members`).onSnapshot((s) => {
      S.members = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      cu = null;
      ping();
    }, warn));
    if (S.member.role === "member") return;
    peopleUnsubs.push(db.collection(`communities/${cid}/leaderRequests`).onSnapshot((s) => {
      S.leaderRequests = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      ping();
    }, warn));
  }

  function watchContent(cid) {
    unsubs.push(db.collection(`communities/${cid}/content`).onSnapshot((s) => {
      s.docs.forEach((d) => Admin.apply(d.id, d.data().items));
      ping();
    }, (e) => console.warn(e)));
  }

  /* ---------------- Интеграция с приложением ---------------- */
  function currentUser() {
    if (cu) return cu;
    const u = S.user, m = S.member;
    if (!u) return (cu = { id: "guest", name: "", phone: "", role: "guest", departments: [], unavailable: [] });
    return (cu = {
      id: u.uid,
      name: (m && m.name) || (S.profile && S.profile.name) || u.email || "",
      phone: u.email || "",
      role: m ? m.role : "guest",
      departments: (m && m.departments) || [],
      unavailable: (m && m.unavailable) || [],
    });
  }

  function usersList() {
    return S.members.map((m) => ({
      id: m.id, name: m.name, phone: m.email, role: m.role,
      departments: m.departments || [], unavailable: m.unavailable || [], dutyName: m.dutyName || "",
    }));
  }

  /* ---------------- Свои названия (меняет только основатель) ---------------- */
  const UI_KEYS = ["appName", "tabHome", "tabCalendar", "tabDepartments", "tabProfile", "homeGroups"];
  const clean = (v) => String(v || "").replace(/[<>"]/g, "").trim().slice(0, 200);
  const labels = () => (S.community && S.community.labels) || {};
  const lang = () => Data.get().settings.language || "ru";
  const isOwner = () => myRole() === "owner";

  function uiLabel(key) { return clean(((labels().ui || {})[lang()] || {})[key]); }

  function dept(d) {
    if (!d) return d;
    const all = (labels().depts || {})[d.id] || {};
    const o = all[lang()] || {};   // своё название для текущего языка
    const own = Dept.info(d.id);   // то, что изменил руководитель отдела
    const mine = (f) => own[f + "_" + lang()] || own[f + "_ru"] || own[f + "_ua"];
    const name = mine("name") || clean(o.name) || clean(all.name) || loc(d, "name");
    const isPhoto = window.UiIcons ? window.UiIcons.isPhoto : () => false;
    const photo = isPhoto(own.icon) ? own.icon : "";   // фото руководителя хранится в поле icon
    const icon = (photo ? "" : own.icon) || clean(o.icon) || clean(all.icon) || (isPhoto(d.icon) ? "" : d.icon);
    return Object.assign({}, d, {
      photo,
      name,
      description: mine("description") || clean(o.description) || clean(all.description) || loc(d, "description"),
      icon: window.UiIcons ? window.UiIcons.pick(icon, name) : (icon || "⭐"),
    });
  }

  // переносит старые переопределения названий в поля формы админ-панели
  function withLabels(d) {
    const all = (labels().depts || {})[d.id] || {};
    const out = Object.assign({}, d);
    ["name", "description"].forEach((f) => ["ru", "ua"].forEach((l) => {
      const v = clean((all[l] || {})[f]) || clean(all[f]);
      if (v) out[f + "_" + l] = v;
    }));
    if (all.icon) out.icon = clean(all.icon);
    return Object.assign(out, Dept.info(d.id), { id: d.id });
  }

  // Instagram: принимаем @имя, имя или ссылку, хранится только имя аккаунта (буквы, цифры, точка, подчёркивание)
  function instagramHandle(v) {
    const m = String(v || "").trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").replace(/^@/, "").split(/[/?#\s]/)[0];
    return /^[A-Za-z0-9._]{1,30}$/.test(m) ? m : "";
  }
  const social = () => ({ instagram: instagramHandle(((S.community && S.community.social) || {}).instagram) });

  function renderLabelEditor() {
    if (!isOwner()) return "";
    return `
      <h3 class="section-subtitle">${c("socialTitle")}</h3>
      <p class="hint-text">${c("socialHint")}</p>
      <div class="form-stack">
        <input class="input" id="cm-social-instagram" maxlength="100" value="${esc(social().instagram)}" placeholder="${esc(c("instagramLabel"))}">
        <button class="btn btn-primary btn-full" data-action="cm-save-social">${c("save")}</button>
      </div>`
    + `
      <h3 class="section-subtitle">${c("editLabels")}</h3>
      <p class="hint-text">${c("resetHint")}</p>
      <div class="form-stack">
        ${UI_KEYS.map((k) => `<input class="input" id="cm-ui-${k}" maxlength="60" value="${esc(uiLabel(k))}" placeholder="${esc(I18N[lang()][k])}">`).join("")}
        <button class="btn btn-primary btn-full" data-action="cm-save-ui">${c("save")}</button>
      </div>`;
  }

  // путь labels.* внутри документа общины; права проверяет Firestore (только owner)
  const saveLabels = (path, value) => db.doc("communities/" + S.community.id).update({ [path]: value });

  /* ---------------- Действия ---------------- */
  const api = {
    renameCommunity(name) { return db.doc("communities/" + S.community.id).update({ name }); },
    setName(uid, name) { return db.doc(`communities/${S.community.id}/members/${uid}`).update({ name }); },
    setRole(uid, role, deptId) { return db.doc(`communities/${S.community.id}/members/${uid}`).update({ role, departments: role === "leader" && deptId ? [deptId] : [] }); },
    async removeMember(uid) {
      const me = auth.currentUser.uid;
      const m = S.members.find((x) => x.id === uid);
      // сначала убираем email из приглашений, чтобы человек не вернулся сам
      if (uid !== me && m && m.email) await db.doc(`communities/${S.community.id}/allowedEmails/${m.email.toLowerCase()}`).delete();
      await db.doc(`communities/${S.community.id}/contacts/${uid}`).delete().catch((e) => console.warn(e));
      await db.doc(`communities/${S.community.id}/members/${uid}`).delete();
    },
    requestLeader(deptId, deptName) {
      const u = currentUser();
      return db.collection(`communities/${S.community.id}/leaderRequests`).add({
        uid: u.id, name: u.name, deptId, deptName, secretaryId: null, adminId: null, createdAt: serverTs(),
      });
    },
    async approveLeader(id) {
      const cid = S.community.id, uid = auth.currentUser.uid;
      const ref = db.doc(`communities/${cid}/leaderRequests/${id}`);
      await ref.update(myRole() === "secretary" ? { secretaryId: uid } : { adminId: uid });
      const r = (await ref.get()).data();
      if (r.secretaryId && r.adminId) {
        await db.doc(`communities/${cid}/members/${r.uid}`).update({
          role: "leader", leaderRequestId: id,
          departments: firebase.firestore.FieldValue.arrayUnion(r.deptId),
        });
      }
    },
    rejectLeader(id) { return db.doc(`communities/${S.community.id}/leaderRequests/${id}`).delete(); },
    saveDutyName(name) {
      if (!S.member) return Promise.resolve();
      return db.doc(`communities/${S.community.id}/members/${auth.currentUser.uid}`).update({ dutyName: name });
    },
    saveUnavailable(list) {
      if (!S.member) return Promise.resolve();
      return db.doc(`communities/${S.community.id}/members/${auth.currentUser.uid}`).update({ unavailable: list });
    },
    async saveName(name) {
      const uid = auth.currentUser.uid;
      await db.doc("users/" + uid).set({ name }, { merge: true });
      S.profile = Object.assign({}, S.profile, { name });
      if (S.member) await db.doc(`communities/${S.community.id}/members/${uid}`).update({ name });
    },
    // личные даты лежат в users/{uid}: по правилам их читает только сам человек
    async savePersonal(data) {
      await db.doc("users/" + auth.currentUser.uid).set(data, { merge: true });
      S.profile = Object.assign({}, S.profile, data);
    },
    async logout() { PrivateChat.reset(); Groups.reset(); await E2E.forgetAll(); return auth.signOut(); },
  };

  /* ---------------- Интерфейс ---------------- */
  function openLogin() { Access.openLogin(); }

  function roleOptions(m) {
    const base = myRole() === "owner" ? ["member", "volunteer", "leader", "secretary", "admin", "pastor", "presbyter"] : ["member", "volunteer"];
    const list = base.includes(m.role) ? base : base.concat(m.role);
    return list.map((r) => `<option value="${r}" ${r === m.role ? "selected" : ""} ${base.includes(r) ? "" : "disabled"}>${c("role_" + r)}</option>`).join("");
  }

  function leaderDeptOptions(m) {
    const cur = (m.departments || [])[0];
    return (Data.get().departments || []).filter((d) => d.id !== "homegroups")
      .map((d) => `<option value="${esc(d.id)}" ${d.id === cur ? "selected" : ""}>${esc(dept(d).name)}</option>`).join("");
  }
  document.addEventListener("change", (ev) => {
    if (ev.target.id !== "cm-m-role") return;
    const wrap = document.getElementById("cm-m-dept-wrap");
    if (wrap) wrap.style.display = ev.target.value === "leader" ? "" : "none";
  });

  function canEdit(m) {
    if (m.id === S.user.uid || m.role === "owner") return false;
    return myRole() === "owner" || (isManager() && ["member", "volunteer", "leader"].includes(m.role));
  }

  function renderMembers() {
    const me = S.user.uid;
    const leave = myRole() !== "owner" ? `<button class="btn btn-ghost btn-full" data-action="cm-leave">${c("leave")}</button>` : "";
    if (myRole() === "member") return `<p class="hint-text">${c("community")}: ${S.community ? esc(S.community.name) : "…"}</p>${leave}`;
    return `
      <h3 class="section-subtitle">${c("members")} (${S.members.length})</h3>
      ${memberTable()}
      ${leave}
    `;
  }

  // поиск и фильтр запоминаются, чтобы не сбрасываться при обновлении списка
  let memberQuery = "", memberRole = "";
  const memberMatches = (name, email, role) =>
    (!memberRole || role === memberRole) && (name + " " + email).toLowerCase().includes(memberQuery.trim().toLowerCase());
  const ICON_EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>';
  const ICON_DELETE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';

  function memberTable() {
    const roles = [...new Set(S.members.map((m) => m.role))];
    if (memberRole && !roles.includes(memberRole)) memberRole = "";
    const list = S.members.slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "uk"));
    const none = !list.some((m) => memberMatches(m.name || "", m.email || "", m.role));
    return `
      <div class="ml-filters">
        <input class="input" id="cm-m-search" type="search" value="${esc(memberQuery)}" placeholder="${c("search")}" aria-label="${c("search")}">
        <select class="input" id="cm-m-filter" aria-label="${c("colRole")}">
          <option value="">${c("allRoles")}</option>
          ${roles.map((r) => `<option value="${esc(r)}" ${r === memberRole ? "selected" : ""}>${c("role_" + r)}</option>`).join("")}
        </select>
      </div>
      <div class="card ml-list">
        <div class="ml-head" aria-hidden="true"><span>${c("colName")}</span><span>Email</span><span>${c("colRole")}</span><span></span></div>
        ${list.map(memberRow).join("")}
        <p class="hint-text ml-none" ${none ? "" : "hidden"}>${c("nobody")}</p>
      </div>`;
  }

  function memberRow(m) {
    const show = memberMatches(m.name || "", m.email || "", m.role);
    return `
      <div class="ml-row" data-name="${esc(m.name)}" data-email="${esc(m.email)}" data-role="${esc(m.role)}" ${show ? "" : "hidden"}>
        <span class="ml-name">${esc(m.name)}</span>
        <span class="ml-email">${esc(m.email)}</span>
        <span class="ml-role"><span class="role-pill">${c("role_" + m.role)}</span></span>
        <span class="ml-actions">${canEdit(m) ? `
          <button type="button" data-action="cm-edit-member" data-uid="${esc(m.id)}" aria-label="${c("editMember")}: ${esc(m.name)}">${ICON_EDIT}</button>
          <button type="button" class="ml-danger" data-action="cm-remove" data-uid="${esc(m.id)}" aria-label="${c("remove")}: ${esc(m.name)}">${ICON_DELETE}</button>` : ""}
        </span>
      </div>`;
  }

  function openMemberEditor(uid) {
    const m = S.members.find((x) => x.id === uid);
    if (!m || !canEdit(m)) return;
    openModal(`
      <h2 class="modal-title">${c("editMember")}</h2>
      <p class="hint-text">${esc(m.email)}</p>
      <div class="form-stack">
        <input class="input" id="cm-m-name" maxlength="120" value="${esc(m.name)}" aria-label="${c("yourName")}">
        <select class="input" id="cm-m-role" aria-label="${c("changeRole")}">${roleOptions(m)}</select>
        <div class="form-stack" id="cm-m-dept-wrap" style="${m.role === "leader" ? "" : "display:none"}">
          <select class="input" id="cm-m-dept" aria-label="${c("chooseDept")}">${leaderDeptOptions(m)}</select>
        </div>
        <button class="btn btn-primary btn-full" data-action="cm-save-member" data-uid="${esc(m.id)}">${c("save")}</button>
        <button class="btn btn-ghost btn-full" data-action="cm-open-settings">${c("cancel")}</button>
      </div>`);
  }

  function renderLeaderRequests() {
    const me = S.user.uid, role = myRole();
    const pending = S.leaderRequests.filter((r) => !(r.secretaryId && r.adminId));
    const depts = Data.get().departments || [];
    const canRequest = role === "volunteer";
    if (!pending.length && !canRequest) return "";
    return `
      ${pending.length ? `
        <h3 class="section-subtitle">${c("leaderReqs")}</h3>
        ${pending.map((r) => {
          const canApprove = r.uid !== me && ((role === "secretary" && !r.secretaryId) || (isAdminLevel() && !r.adminId));
          const canReject = isManager() || r.uid === me;
          return `
            <div class="card">
              <p class="task-title">${esc(r.name)} → ${esc(depts.some((d) => d.id === r.deptId) ? dept(depts.find((d) => d.id === r.deptId)).name : r.deptName)}</p>
              <div class="chips-row">
                <span class="chip">${c("secretary")}: ${r.secretaryId ? "✔" : "—"}</span>
                <span class="chip">${c("administrator")}: ${r.adminId ? "✔" : "—"}</span>
              </div>
              <div class="row-buttons">
                ${canApprove ? `<button class="btn btn-primary btn-sm" data-action="cm-approve" data-id="${r.id}">${c("approve")}</button>` : ""}
                ${canReject ? `<button class="btn btn-ghost btn-sm" data-action="cm-reject" data-id="${r.id}">${c("reject")}</button>` : ""}
              </div>
            </div>`;
        }).join("")}` : ""}
      ${canRequest ? `
        <h3 class="section-subtitle">${c("becomeLeader")}</h3>
        <p class="hint-text">${c("leaderHint")}</p>
        <div class="form-stack">
          <select class="input" id="cm-dept">
            <option value="">${c("chooseDept")}</option>
            ${depts.map((d) => `<option value="${esc(d.id)}">${esc(dept(d).name)}</option>`).join("")}
          </select>
          <button class="btn btn-primary btn-full" data-action="cm-req-leader">${c("sendReq")}</button>
        </div>` : ""}
    `;
  }

  function renderSection() {
    if (!enabled) return "";
    if (!S.ready) return `<div class="card empty-state"><p>${c("loading")}</p></div>`;
    const msg = S.message ? `<p class="hint-text">${esc(S.message())}</p>` : "";

    if (!S.user) {
      return `
        <div class="card empty-state">
          <p>${c("onlyInvite")}</p>
          ${msg}
          <button class="btn btn-primary btn-full" data-action="cm-open-login">${c("loginBtn")}</button>
          <button class="btn btn-ghost btn-full" data-action="ac-open-request">${Access.t("requestBtn")}</button>
        </div>`;
    }

    if (!S.member) {
      const state = S.access;
      if (state === "loading") return `<div class="card empty-state"><p>${c("loading")}</p></div>`;
      return `
        <div class="card empty-state">
          <p>${esc(S.user.email)}</p>
          <p>${c("wait_" + state)}</p>
          ${msg}
          ${state === "verify" ? `<button class="btn btn-primary btn-full" data-action="cm-verified">${c("verified")}</button>
          <button class="btn btn-ghost btn-full" data-action="cm-resend">${c("resend")}</button>` : state === "pending" ? "" : `<button class="btn btn-primary btn-full" data-action="ac-open-request">${Access.t("requestBtn")}</button>`}
        </div>
        <button class="btn btn-ghost btn-full" data-action="cm-logout">${c("logout")}</button>`;
    }

    return ""; // участнику всё показывает profile.js
  }

  // отдельная "панель" (модалка): община, заявки, приглашения, безопасность, руководители, участники —
  // чтобы не загромождать сам профиль
  function renderCommunitySettingsBody() {
    if (!S.member) return "";
    return `
      ${myRole() === "owner" ? `
        <h3 class="section-subtitle">${c("community")}</h3>
        <div class="row-buttons">
          <input class="input" id="cm-comm-name" value="${S.community ? esc(S.community.name) : ""}">
          <button class="btn btn-ghost btn-sm" data-action="cm-rename">${c("rename")}</button>
        </div>` : ""}
      ${Access.requests()}
      ${Access.allowedEmails()}
      ${renderLeaderRequests()}
      ${renderMembers()}
    `;
  }

  function openCommunitySettings() {
    openModal(`<h2 class="modal-title">${myRole() === "member" ? Profile.title() : c("communitySettings")}</h2><div id="cm-settings-body">${renderCommunitySettingsBody()}</div>`);
  }

  /* ---------------- Обработчики ---------------- */
  const val = (id) => (document.getElementById(id) || { value: "" }).value.trim();
  async function run(fn, okMsg) {
    try { await fn(); if (okMsg) toast(okMsg); }
    catch (e) { console.warn(e); toast(errMsg(e)); }
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { return false; }
  }

  document.addEventListener("click", function (ev) {
    const el = ev.target.closest('[data-action^="cm-"]');
    if (!el || !enabled) return;
    const a = el.dataset.action;

    switch (a) {
      case "cm-open-login": openLogin(); break;
      case "cm-save-ui": {
        const value = {};
        UI_KEYS.forEach((k) => { const v = clean(val("cm-ui-" + k)); if (v) value[k] = v; });
        run(async () => { await saveLabels("labels.ui." + lang(), value); render(); }, c("saved"));
        break;
      }
      case "cm-save-social": {
        const raw = val("cm-social-instagram");
        const handle = instagramHandle(raw);
        if (raw && !handle) { toast(c("badLink")); return; }
        run(async () => { await saveLabels("social.instagram", handle); render(); }, c("saved"));
        break;
      }
      case "cm-rename": {
        const name = val("cm-comm-name");
        if (!name) { toast(c("fillName")); return; }
        run(() => api.renameCommunity(name), c("saved"));
        break;
      }
      case "cm-save-name": {
        const name = val("cm-my-name");
        if (!name) return;
        run(() => api.saveName(name), c("saved"));
        break;
      }
      case "cm-remove":
        if (confirm(c("confirmRemove"))) run(() => api.removeMember(el.dataset.uid));
        break;
      case "cm-edit-member": openMemberEditor(el.dataset.uid); break;
      case "cm-save-member": {
        const uid = el.dataset.uid, m = S.members.find((x) => x.id === uid);
        const name = val("cm-m-name"), role = val("cm-m-role");
        if (!m) return;
        if (!name) { toast(c("fillName")); return; }
        run(async () => {
          if (name !== m.name) await api.setName(uid, name);
          const deptId = role === "leader" ? val("cm-m-dept") : "";
          if (role === "leader" && !deptId) { toast(c("chooseDept")); return; }
          if (role && (role !== m.role || (role === "leader" && deptId !== (m.departments || [])[0]))) await api.setRole(uid, role, deptId);
          openCommunitySettings();
        }, c("saved"));
        break;
      }
      case "cm-leave":
        if (confirm(c("confirmLeave"))) run(() => api.removeMember(S.user.uid));
        break;
      case "cm-req-leader": {
        const id = val("cm-dept");
        if (!id) { toast(c("chooseDept")); return; }
        const dep = (Data.get().departments || []).find((d) => d.id === id);
        run(() => api.requestLeader(id, dep ? dept(dep).name : id), c("reqSent"));
        break;
      }
      case "cm-approve": run(() => api.approveLeader(el.dataset.id)); break;
      case "cm-reject": run(() => api.rejectLeader(el.dataset.id)); break;
      case "cm-logout": run(() => api.logout()); break;
      case "cm-open-settings": openCommunitySettings(); break;
      default: break;
    }
  });

  function filterMembers(ev) {
    const id = ev.target.id;
    if (id !== "cm-m-search" && id !== "cm-m-filter") return;
    if (id === "cm-m-search") memberQuery = ev.target.value; else memberRole = ev.target.value;
    let found = 0;
    document.querySelectorAll(".ml-row").forEach((row) => {
      row.hidden = !memberMatches(row.dataset.name, row.dataset.email, row.dataset.role);
      if (!row.hidden) found++;
    });
    const none = document.querySelector(".ml-none");
    if (none) none.hidden = found > 0;
  }
  document.addEventListener("input", filterMembers);
  document.addEventListener("change", filterMembers);

  document.addEventListener("DOMContentLoaded", init);

  return Object.assign({ enabled, S, uiLabel, social, dept, withLabels, currentUser, usersList, renderSection, openLogin, CID }, {
    saveUnavailable: api.saveUnavailable, saveDutyName: api.saveDutyName, logout: api.logout,
    labelEditor: renderLabelEditor, openCommunitySettings,
    saveName: api.saveName, savePersonal: api.savePersonal, logoutText: () => c("logout"),
  });
})();
