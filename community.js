/* =========================================================================
   community.js — общины, вход по email, приглашения и роли (Firebase).
   Все права проверяются на сервере правилами из firestore.rules,
   поэтому обойти их через консоль браузера нельзя.
   Если firebase-config.js не заполнен — приложение работает в демо-режиме.
   ========================================================================= */
const Cloud = (function () {
  const cfg = window.FIREBASE_CONFIG || {};
  const enabled = !!(cfg.apiKey && window.firebase);
  const CID = cfg.communityId || ""; // единственная община этого приложения (создавать новые нельзя)
  const EMAIL_KEY = "church_login_email";
  const PEND_KEY = "church_pending_invite";
  const MANAGERS = ["owner", "admin", "secretary", "pastor", "presbyter"];

  const S = {
    ready: !enabled, user: null, profile: null, community: null, member: null,
    members: [], invites: [], leaderRequests: [], message: "",
  };
  let auth = null, db = null, unsubs = [], invUnsub = null, cu = null, profileUnsub = null, attachedCid = null;

  /* ---------------- Тексты ---------------- */
  const CT = {
    ru: {
      community: "Община", loading: "Загрузка…",
      role_owner: "Основатель", role_admin: "Администратор", role_secretary: "Секретарь",
      role_pastor: "Пастор", role_presbyter: "Пресвитер",
      role_leader: "Руководитель отдела", role_volunteer: "Служитель", role_member: "Член общины",
      loginTitle: "Вход по email", loginHint: "Отправим ссылку для входа — пароль не нужен.",
      loginBtn: "Войти", getLink: "Получить ссылку", linkSent: "Ссылка отправлена на почту. Откройте письмо на этом устройстве.",
      onlyInvite: "Войдите через Google (быстрее всего) или email и паролем. Доступ откроется сразу, если ваш email уже разрешён, иначе заявку подтвердит администратор.",
      emailPh: "Ваш email", confirmEmail: "Подтвердите ваш email для входа",
      noCommunity: "Ожидайте приглашения от администратора. Если вы ещё не подавали заявку — сделайте это ниже; как только администратор её подтвердит и назначит роль, здесь откроется доступ ко всем мероприятиям общины.",
      createTitle: "Создать общину", namePh: "Название общины", create: "Создать",
      rename: "Переименовать", save: "Сохранить", yourName: "Ваше имя",
      members: "Участники", invite: "Пригласить участника", inviteDept: "В какой отдел", noDept: "Без отдела", invitePh: "Email приглашаемого", inviteBtn: "Отправить приглашение",
      inviteSent: "Приглашение отправлено. Ссылка скопирована.", pendingInvites: "Ожидают вступления",
      copyLink: "Ссылка", linkCopied: "Ссылка скопирована", revoke: "Отозвать",
      remove: "Удалить", leave: "Выйти из общины", confirmRemove: "Удалить участника из общины?", confirmLeave: "Выйти из общины?",
      leaderReqs: "Заявки на руководителя отдела", becomeLeader: "Стать руководителем отдела",
      chooseDept: "Выберите отдел", sendReq: "Подать заявку", reqSent: "Заявка отправлена секретарю и администратору",
      secretary: "Секретарь", administrator: "Администратор", approve: "Подтвердить", reject: "Отклонить",
      leaderHint: "Роль руководителя назначается только после подтверждения секретарём и администратором (или пастором/пресвитером).",
      logout: "Выйти", denied: "Недостаточно прав для этого действия.", errorGeneric: "Не удалось выполнить. Попробуйте ещё раз.",
      inviteFailed: "Приглашение недействительно: проверьте, что вошли с тем email, на который оно отправлено.",
      emailInvalid: "Введите корректный email", fillName: "Введите название", saved: "Сохранено", changeRole: "Роль",
      editLabels: "Названия меню", editDept: "Изменить блок", lName: "Название", lDesc: "Описание", lIcon: "Значок", resetHint: "Пустое поле вернёт стандартное название.",
    },
    ua: {
      community: "Громада", loading: "Завантаження…",
      role_owner: "Засновник", role_admin: "Адміністратор", role_secretary: "Секретар",
      role_pastor: "Пастор", role_presbyter: "Пресвітер",
      role_leader: "Керівник відділу", role_volunteer: "Служитель", role_member: "Член громади",
      loginTitle: "Вхід за email", loginHint: "Надішлемо посилання для входу — пароль не потрібен.",
      loginBtn: "Увійти", getLink: "Отримати посилання", linkSent: "Посилання надіслано на пошту. Відкрийте лист на цьому пристрої.",
      onlyInvite: "Увійдіть через Google (найшвидше) або email і паролем. Доступ відкриється одразу, якщо ваш email уже дозволений, інакше заявку підтвердить адміністратор.",
      emailPh: "Ваш email", confirmEmail: "Підтвердіть ваш email для входу",
      noCommunity: "Зачекайте на запрошення від адміністратора. Якщо ви ще не подавали заявку — зробіть це нижче; щойно адміністратор підтвердить її і призначить роль, тут відкриється доступ до всіх заходів громади.",
      createTitle: "Створити громаду", namePh: "Назва громади", create: "Створити",
      rename: "Перейменувати", save: "Зберегти", yourName: "Ваше ім'я",
      members: "Учасники", invite: "Запросити учасника", inviteDept: "У який відділ", noDept: "Без відділу", invitePh: "Email запрошуваного", inviteBtn: "Надіслати запрошення",
      inviteSent: "Запрошення надіслано. Посилання скопійовано.", pendingInvites: "Очікують вступу",
      copyLink: "Посилання", linkCopied: "Посилання скопійовано", revoke: "Відкликати",
      remove: "Видалити", leave: "Вийти з громади", confirmRemove: "Видалити учасника з громади?", confirmLeave: "Вийти з громади?",
      leaderReqs: "Заявки на керівника відділу", becomeLeader: "Стати керівником відділу",
      chooseDept: "Оберіть відділ", sendReq: "Подати заявку", reqSent: "Заявку надіслано секретарю та адміністратору",
      secretary: "Секретар", administrator: "Адміністратор", approve: "Підтвердити", reject: "Відхилити",
      leaderHint: "Роль керівника призначається лише після підтвердження секретарем та адміністратором (або пастором/пресвітером).",
      logout: "Вийти", denied: "Недостатньо прав для цієї дії.", errorGeneric: "Не вдалося виконати. Спробуйте ще раз.",
      inviteFailed: "Запрошення недійсне: перевірте, що увійшли з тим email, на який його надіслано.",
      emailInvalid: "Введіть коректний email", fillName: "Введіть назву", saved: "Збережено", changeRole: "Роль",
      editLabels: "Назви меню", editDept: "Змінити блок", lName: "Назва", lDesc: "Опис", lIcon: "Значок", resetHint: "Порожнє поле поверне стандартну назву.",
    },
  };
  function c(key) {
    const lang = (Data.get().settings.language) || "ru";
    return (CT[lang] && CT[lang][key]) || CT.ru[key] || key;
  }
  function esc(s) { return escapeHtml(String(s == null ? "" : s)); }

  /* ---------------- Вспомогательное ---------------- */
  const serverTs = () => firebase.firestore.FieldValue.serverTimestamp();
  const myRole = () => (S.member ? S.member.role : null);
  const isManager = () => MANAGERS.includes(myRole());
  const isAdminLevel = () => ["owner", "admin", "pastor", "presbyter"].includes(myRole());
  // Приглашать могут только администратор (и основатель) и руководитель отдела — в свой отдел
  const myDepts = () => ((S.member && S.member.departments) || []).filter((id) => id !== "homegroups");
  const canInvite = () => isAdminLevel() || (myRole() === "leader" && myDepts().length > 0);
  const baseUrl = () => location.origin + location.pathname;
  const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  const errMsg = (e) => (e && e.code === "permission-denied" ? c("denied") : c("errorGeneric") + (e && e.code ? " (" + e.code + ")" : ""));

  function ping() {
    S.ready = true;
    const a = document.activeElement;
    // не стираем то, что человек сейчас вводит
    if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName) && a.closest && a.closest("#main-content")) return;
    if (typeof render === "function") render();
  }

  /* ---------------- Инициализация и вход ---------------- */
  function init() {
    if (!enabled) return;
    firebase.initializeApp(cfg);
    auth = firebase.auth();
    db = firebase.firestore();

    const p = new URLSearchParams(location.search);
    if (p.get("cid") && p.get("inv")) {
      localStorage.setItem(PEND_KEY, JSON.stringify({ cid: p.get("cid"), inv: p.get("inv") }));
    }
    auth.onAuthStateChanged(onUser);

    if (auth.isSignInWithEmailLink(location.href)) {
      let email = localStorage.getItem(EMAIL_KEY) || p.get("e");
      if (!email) email = window.prompt(c("confirmEmail"));
      if (email) {
        auth.signInWithEmailLink(email.trim().toLowerCase(), location.href)
          .then(() => { localStorage.removeItem(EMAIL_KEY); history.replaceState({}, "", location.pathname); })
          .catch(() => { S.message = () => c("errorGeneric"); ping(); });
      }
    } else if (p.get("cid")) {
      history.replaceState({}, "", location.pathname);
    }
  }

  function detach() {
    unsubs.forEach((f) => f());
    Photos.clear();
    Prayers.clear();
    Dept.clear();
    Access.clear();
    unsubs = [];
    if (invUnsub) { invUnsub(); invUnsub = null; }
  }

  async function onUser(user) {
    detach();
    if (profileUnsub) { profileUnsub(); profileUnsub = null; }
    attachedCid = null;
    Object.assign(S, { user, profile: null, community: null, member: null, members: [], invites: [], leaderRequests: [] });
    cu = null;
    if (!user) { ping(); return; }

    const pend = JSON.parse(localStorage.getItem(PEND_KEY) || "null");
    let pendingDone = !pend;

    // Слушаем свой профиль постоянно: если человек ждёт на экране «ожидайте приглашения»,
    // а администратор в это время подтвердит заявку и назначит роль, доступ откроется
    // сразу же — без выхода и повторного входа.
    const uref = db.doc("users/" + user.uid);
    profileUnsub = uref.onSnapshot(async (snap) => {
      try {
        let profile = snap.exists ? snap.data() : null;
        if (!profile) {
          profile = { email: user.email, name: "", communityId: null };
          await uref.set(profile); // вызовет этот же снапшот ещё раз
          return;
        }
        S.profile = profile;

        if (!pendingDone) {
          pendingDone = true;
          if (!S.profile.communityId) {
            try { await acceptInvite(pend.cid, pend.inv); }
            catch (e) { console.warn(e); S.message = () => c("inviteFailed"); }
          }
          localStorage.removeItem(PEND_KEY);
          return; // acceptInvite обновит этот же документ, снапшот прилетит снова
        }

        if (S.profile.communityId && S.profile.communityId !== attachedCid) {
          attachedCid = S.profile.communityId;
          attach(attachedCid);
        } else if (!S.profile.communityId && attachedCid) {
          unsubs.forEach((f) => f());
          Photos.clear(); Prayers.clear(); Dept.clear(); Access.clear();
          unsubs = [];
          if (invUnsub) { invUnsub(); invUnsub = null; }
          S.community = null; S.member = null; S.members = []; S.leaderRequests = [];
          attachedCid = null;
        }
        ping();
      } catch (e) {
        console.warn(e);
        S.message = () => errMsg(e);
        ping();
      }
    }, (e) => { console.warn(e); S.message = () => errMsg(e); ping(); });
  }

  async function acceptInvite(cid, invId) {
    const u = auth.currentUser;
    const invRef = db.doc(`communities/${cid}/invites/${invId}`);
    const inv = await invRef.get();
    if (!inv.exists) throw new Error("no invite");
    const name = inv.data().name || (S.profile && S.profile.name) || (u.email || "").split("@")[0];
    const dep = inv.data().department || "";
    const batch = db.batch();
    batch.set(db.doc(`communities/${cid}/members/${u.uid}`), {
      name, email: u.email, role: "member", departments: dep ? [dep] : [], unavailable: [],
      inviteId: invId, joinedAt: serverTs(),
    });
    batch.update(invRef, { used: true, usedBy: u.uid });
    batch.set(db.doc("users/" + u.uid), { communityId: cid }, { merge: true });
    await batch.commit();
    S.profile = Object.assign({}, S.profile, { communityId: cid });
  }

  function attach(cid) {
    const uid = auth.currentUser.uid;
    const warn = (e) => console.warn(e);
    watchContent(cid);
    unsubs.push(Photos.watch(cid));
    unsubs.push(...Dept.watch(cid));
    unsubs.push(db.doc("communities/" + cid).onSnapshot((s) => {
      S.community = s.exists ? Object.assign({ id: s.id }, s.data()) : null;
      ping();
    }, warn));
    unsubs.push(db.doc(`communities/${cid}/members/${uid}`).onSnapshot((s) => {
      const prev = myRole();
      S.member = s.exists ? Object.assign({ id: s.id }, s.data()) : null;
      cu = null;
      if (myRole() !== prev) { watchInvites(cid); Prayers.watch(cid, myRole()); Dept.watchEvents(cid, myRole()); Push.sync(cid); Access.watch(cid, myRole()); }
      ping();
    }, warn));
    unsubs.push(db.collection(`communities/${cid}/members`).onSnapshot((s) => {
      S.members = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      cu = null;
      ping();
    }, warn));
    unsubs.push(db.collection(`communities/${cid}/leaderRequests`).onSnapshot((s) => {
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

  function watchInvites(cid) {
    if (invUnsub) { invUnsub(); invUnsub = null; }
    S.invites = [];
    if (!canInvite()) return;
    let q = db.collection(`communities/${cid}/invites`).where("used", "==", false);
    // руководитель видит только свои приглашения, администратор — все
    if (!isAdminLevel()) q = q.where("createdBy", "==", auth.currentUser.uid);
    invUnsub = q.onSnapshot((s) => {
      S.invites = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      ping();
    }, (e) => console.warn(e));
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
      departments: m.departments || [], unavailable: m.unavailable || [],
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
    return Object.assign({}, d, {
      name: mine("name") || clean(o.name) || clean(all.name) || loc(d, "name"),
      description: mine("description") || clean(o.description) || clean(all.description) || loc(d, "description"),
      icon: own.icon || clean(o.icon) || clean(all.icon) || d.icon,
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

  function renderLabelEditor() {
    if (!isOwner()) return "";
    return `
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
    async sendLoginLink(email) {
      await auth.sendSignInLinkToEmail(email, { url: baseUrl(), handleCodeInApp: true });
      localStorage.setItem(EMAIL_KEY, email);
    },
    renameCommunity(name) { return db.doc("communities/" + S.community.id).update({ name }); },
    async invite(email, department, name) {
      if (!canInvite()) throw new Error("not allowed");
      const cid = S.community.id;
      const ref = db.collection(`communities/${cid}/invites`).doc();
      await ref.set({
        email, role: "member", department: department || "", name: name || "", used: false, createdBy: auth.currentUser.uid,
        createdAt: serverTs(), expiresAt: firebase.firestore.Timestamp.fromMillis(Date.now() + 14 * 864e5),
      });
      const link = `${baseUrl()}?cid=${cid}&inv=${ref.id}`;
      // email в адресе — чтобы на телефоне приглашённого не спрашивали его вручную
      await auth.sendSignInLinkToEmail(email, { url: link + "&e=" + encodeURIComponent(email), handleCodeInApp: true });
      return link;
    },
    inviteLink(id) { return `${baseUrl()}?cid=${S.community.id}&inv=${id}`; },
    revokeInvite(id) { return db.doc(`communities/${S.community.id}/invites/${id}`).delete(); },
    setRole(uid, role) { return db.doc(`communities/${S.community.id}/members/${uid}`).update({ role, departments: [] }); },
    async removeMember(uid) {
      await db.doc(`communities/${S.community.id}/members/${uid}`).delete();
      if (uid === auth.currentUser.uid) {
        await db.doc("users/" + uid).set({ communityId: null }, { merge: true });
        S.profile = Object.assign({}, S.profile, { communityId: null });
        detach(); S.community = null; S.member = null; S.members = []; S.invites = []; S.leaderRequests = []; cu = null;
      }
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
    logout() { return auth.signOut(); },
  };

  /* ---------------- Интерфейс ---------------- */
  function openLogin() { Access.openLogin(); }

  function roleOptions(m) {
    const base = myRole() === "owner" ? ["member", "volunteer", "secretary", "admin", "pastor", "presbyter"] : ["member", "volunteer"];
    const list = base.includes(m.role) ? base : base.concat(m.role);
    return list.map((r) => `<option value="${r}" ${r === m.role ? "selected" : ""} ${base.includes(r) ? "" : "disabled"}>${c("role_" + r)}</option>`).join("");
  }

  function canEdit(m) {
    if (m.id === S.user.uid || m.role === "owner") return false;
    return myRole() === "owner" || (isManager() && ["member", "volunteer", "leader"].includes(m.role));
  }

  function renderMembers() {
    const me = S.user.uid;
    return `
      <h3 class="section-subtitle">${c("members")} (${S.members.length})</h3>
      ${S.members.map((m) => `
        <div class="card">
          <p class="task-title">${esc(m.name)} <span class="role-pill">${c("role_" + m.role)}</span></p>
          <p class="task-sub">${esc(m.email)}</p>
          ${canEdit(m) ? `
            <div class="row-buttons">
              <select class="input" data-cm-role="${m.id}" aria-label="${c("changeRole")}">${roleOptions(m)}</select>
              <button class="btn btn-ghost btn-sm" data-action="cm-remove" data-uid="${m.id}">${c("remove")}</button>
            </div>` : ""}
        </div>`).join("")}
      ${myRole() !== "owner" ? `<button class="btn btn-ghost btn-full" data-action="cm-leave">${c("leave")}</button>` : ""}
    `;
  }

  function inviteDepts() {
    const all = (Data.get().departments || []).filter((d) => d.id !== "homegroups");
    return isAdminLevel() ? all : all.filter((d) => myDepts().includes(d.id));
  }
  const depName = (id) => {
    const d = (Data.get().departments || []).find((x) => x.id === id);
    return d ? dept(d).name : id;
  };

  function renderInvites() {
    if (!canInvite()) return "";
    return `
      <h3 class="section-subtitle">${c("invite")}</h3>
      <div class="form-stack">
        <input class="input" id="cm-inv-email" type="email" placeholder="${c("invitePh")}">
        <label>${c("inviteDept")}<select class="input" id="cm-inv-dept">
          ${isAdminLevel() ? `<option value="">${c("noDept")}</option>` : ""}
          ${inviteDepts().map((d) => `<option value="${esc(d.id)}">${esc(dept(d).name)}</option>`).join("")}
        </select></label>
        <button class="btn btn-primary btn-full" data-action="cm-invite">${c("inviteBtn")}</button>
      </div>
      ${S.invites.length ? `
        <p class="hint-text">${c("pendingInvites")}</p>
        ${S.invites.map((i) => `
          <div class="card">
            <p class="task-sub">${esc(i.email)}${i.department ? " · " + esc(depName(i.department)) : ""}</p>
            <div class="row-buttons">
              <button class="btn btn-ghost btn-sm" data-action="cm-copy-link" data-inv="${i.id}">${c("copyLink")}</button>
              <button class="btn btn-ghost btn-sm" data-action="cm-revoke" data-inv="${i.id}">${c("revoke")}</button>
            </div>
          </div>`).join("")}` : ""}
    `;
  }

  function renderLeaderRequests() {
    const me = S.user.uid, role = myRole();
    const pending = S.leaderRequests.filter((r) => !(r.secretaryId && r.adminId));
    const depts = Data.get().departments || [];
    const canRequest = ["member", "volunteer"].includes(role);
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
      return `
        <div class="card empty-state">
          <p>${esc(S.user.email)}</p>
          <p>${c("noCommunity")}</p>
          ${msg}
          <button class="btn btn-primary btn-full" data-action="ac-open-request">${Access.t("requestBtn")}</button>
        </div>
        <button class="btn btn-ghost btn-full" data-action="cm-logout">${c("logout")}</button>`;
    }

    const comm = S.community ? esc(S.community.name) : "…";
    return `
      <div class="card profile-card">
        <div class="profile-avatar">${esc((S.community ? S.community.name : "?").charAt(0))}</div>
        <div>
          <p class="profile-name">${comm}</p>
          <p class="profile-phone">${esc(S.user.email)}</p>
          <span class="role-pill">${c("role_" + myRole())}</span>
        </div>
      </div>
      ${msg}
      <h3 class="section-subtitle">${c("yourName")}</h3>
      <div class="row-buttons">
        <input class="input" id="cm-my-name" value="${esc(S.member.name)}">
        <button class="btn btn-ghost btn-sm" data-action="cm-save-name">${c("save")}</button>
      </div>
      ${myRole() === "owner" ? `
        <h3 class="section-subtitle">${c("community")}</h3>
        <div class="row-buttons">
          <input class="input" id="cm-comm-name" value="${S.community ? esc(S.community.name) : ""}">
          <button class="btn btn-ghost btn-sm" data-action="cm-rename">${c("rename")}</button>
        </div>` : ""}
      ${Access.requests()}
      ${Access.allowedEmails()}
      ${Access.security()}
      ${Admin.button()}
      ${renderLabelEditor()}
      ${renderInvites()}
      ${renderLeaderRequests()}
      ${renderMembers()}
      <button class="btn btn-ghost btn-full" data-action="cm-logout">${c("logout")}</button>
    `;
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
      case "cm-send-link": {
        const email = val("cm-email").toLowerCase();
        if (!validEmail(email)) { toast(c("emailInvalid")); return; }
        run(async () => { await api.sendLoginLink(email); closeModal(); }, c("linkSent"));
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
      case "cm-invite": {
        const email = val("cm-inv-email").toLowerCase();
        if (!validEmail(email)) { toast(c("emailInvalid")); return; }
        run(async () => {
          const link = await api.invite(email, val("cm-inv-dept"));
          await copy(link);
          const i = document.getElementById("cm-inv-email"); if (i) i.value = "";
        }, c("inviteSent"));
        break;
      }
      case "cm-copy-link":
        copy(api.inviteLink(el.dataset.inv)).then((ok) => toast(ok ? c("linkCopied") : api.inviteLink(el.dataset.inv)));
        break;
      case "cm-revoke": run(() => api.revokeInvite(el.dataset.inv)); break;
      case "cm-remove":
        if (confirm(c("confirmRemove"))) run(() => api.removeMember(el.dataset.uid));
        break;
      case "cm-leave":
        if (confirm(c("confirmLeave"))) run(() => api.removeMember(S.user.uid).then(ping));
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
      default: break;
    }
  });

  document.addEventListener("change", function (ev) {
    const sel = ev.target.closest("[data-cm-role]");
    if (!sel || !enabled) return;
    run(() => api.setRole(sel.dataset.cmRole, sel.value), c("saved"));
  });

  document.addEventListener("DOMContentLoaded", init);

  return Object.assign({ enabled, S, uiLabel, dept, withLabels, currentUser, usersList, renderSection, openLogin, CID }, {
    saveUnavailable: api.saveUnavailable, logout: api.logout, invite: (...a) => api.invite(...a),
  });
})();
