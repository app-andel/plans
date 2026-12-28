/* =========================================================================
   dept.js — права руководителя отдела: описание отдела, мероприятия, план.
   Руководитель управляет только своим отделом, основатель и администратор —
   всеми. Права в облаке проверяет Firestore (firestore.rules).
   Облако: communities/{cid}/deptEvents, /plans, /deptInfo.
   ========================================================================= */
const Dept = (function () {
  const L = {
    ru: { newEvent: "＋ Мероприятие отдела", editEvent: "Изменить мероприятие", edit: "Изменить", del: "Удалить", sure: "Удалить?",
      addPlan: "＋ Пункт плана", editPlan: "Пункт плана", planTitle: "Что сделать", note: "Подробности", person: "Ответственный",
      editDept: "Изменить отдел", deptName: "Название", deptDesc: "Описание", icon: "Значок", annNew: "Новое объявление", annEdit: "Изменить объявление", annTitle: "Заголовок", annText: "Текст", annDept: "От кого", annAll: "Вся церковь", annVis: "Кто видит", annPublic: "Все", annMembers: "Только члены общины", annUntil: "Актуально до (можно оставить пустым)", annCancel: "Отмена", photoPick: "Фото руководителя", photoClear: "Убрать фото", photoHint: "Перетащите фото и измените масштаб, чтобы лицо было в круге", photoZoom: "Масштаб", photoCenter: "Центрировать", photoDone: "Готово", photoCancel: "Отмена", photoBad: "Не удалось открыть фото", fail: "Не удалось. Проверьте права доступа.",
      mInv: "📧 Пригласить команду по email (событие появится в календаре)", mMeet: "🎥 Добавить ссылку Google Meet", mRem: "⏰ Напомнить за день",
      mOff: "Приглашения отключены администратором", mDone: "Приглашения отправлены: {n}", mCancel: "Приглашения отозваны", mPast: "Прошедшее событие не отправлено в календарь", mFail: "Приглашения: " },
    ua: { newEvent: "＋ Захід відділу", editEvent: "Змінити захід", edit: "Змінити", del: "Видалити", sure: "Видалити?",
      addPlan: "＋ Пункт плану", editPlan: "Пункт плану", planTitle: "Що зробити", note: "Подробиці", person: "Відповідальний",
      editDept: "Змінити відділ", deptName: "Назва", deptDesc: "Опис", icon: "Значок", annNew: "Нове оголошення", annEdit: "Змінити оголошення", annTitle: "Заголовок", annText: "Текст", annDept: "Від кого", annAll: "Уся церква", annVis: "Хто бачить", annPublic: "Усі", annMembers: "Тільки члени громади", annUntil: "Актуально до (можна лишити порожнім)", annCancel: "Скасувати", photoPick: "Фото керівника", photoClear: "Прибрати фото", photoHint: "Перетягніть фото і змініть масштаб, щоб обличчя було в колі", photoZoom: "Масштаб", photoCenter: "Центрувати", photoDone: "Готово", photoCancel: "Скасувати", photoBad: "Не вдалося відкрити фото", fail: "Не вдалося. Перевірте права доступу.",
      mInv: "📧 Запросити команду на пошту (подія зʼявиться в календарі)", mMeet: "🎥 Додати посилання Google Meet", mRem: "⏰ Нагадати за день",
      mOff: "Запрошення вимкнені адміністратором", mDone: "Запрошення надіслано: {n}", mCancel: "Запрошення відкликано", mPast: "Минулу подію не надіслано в календар", mFail: "Запрошення: " },
  };
  const tx = (k) => L[lang()][k];
  const cloud = { teamEvents: [], deptEvents: [], plans: [], deptInfo: [], deptAnnouncements: [] };

  // part — конкретное право из «Прав доступа»; без него — обычная проверка «руководит отделом»
  function canManage(deptId, part) {
    const u = currentUser();
    if (cloudOn() && !Cloud.S.member) return false;
    const def = isAdminUser() || (u.role === "leader" && (u.departments || []).includes(deptId));
    return part ? Perms.can(part + "_e", def) : def;
  }
  const manageable = (part) => Data.get().departments.filter((d) => d.id !== "homegroups" && canManage(d.id, part));

  /* ---- данные ---- */
  // чужие строки из облака очищаем: часть полей выводится в разметку как есть
  const clean = (v) => Array.isArray(v) ? v.map(clean) : typeof v === "string" ? v.replace(/[<>"]/g, "").slice(0, 1000) : v;
  const ref = (name) => firebase.firestore().collection(`communities/${Cloud.S.community.id}/${name}`);

  function listen(query, name) {
    return query.onSnapshot((s) => {
      cloud[name] = s.docs.map((d) => {
        const data = d.data(), out = {};
        // фото руководителя (data-URL в поле icon) не обрезаем: clean() режет строки до 1000 символов
        Object.keys(data).forEach((k) => { out[k] = (k === "icon" && typeof data[k] === "string" && data[k].length < 300000 && isPhoto(data[k])) ? data[k] : clean(data[k]); });
        return Object.assign(out, { id: d.id });
      });
      const a = document.activeElement;
      if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) return;
      render();
    }, (e) => console.warn(e));
  }
  // планы и описания отделов; мероприятия слушаются отдельно, с учётом роли (watchEvents)
  function watch(cid) {
    return Object.keys(cloud).filter((name) => name !== "deptEvents" && name !== "teamEvents" && !name.startsWith("partner_")).map((name) =>
      listen(firebase.firestore().collection(`communities/${cid}/${name}`), name));
  }
  // Мероприятия «для руководителей» сервер отдаёт только руководителям и выше,
  // поэтому остальные запрашивают только общие и «для членов»
  const LEADERS = ["leader", "secretary", "admin", "owner", "pastor", "presbyter"];
  let evUnsub = null, teamUnsub = null, partnerUnsubs = [];
  function watchEvents(cid, role) {
    if (evUnsub) { evUnsub(); evUnsub = null; }
    if (teamUnsub) { teamUnsub(); teamUnsub = null; }
    stopPartners();
    cloud.deptEvents = []; cloud.teamEvents = [];
    if (!role) return;
    const base = firebase.firestore().collection(`communities/${cid}/deptEvents`);
    const q = LEADERS.includes(role) ? base : base.where("visibility", "in", ["public", "members"]);
    evUnsub = listen(q, "deptEvents");
    // мероприятия «только команда» своих отделов — отдельным запросом
    if (!LEADERS.includes(role) && myDepts().length) teamUnsub = listen(base.where("visibility", "==", "team").where("department", "in", myDepts()), "teamEvents");
    // и те, куда свой отдел подключили: по запросу на отдел
    if (!LEADERS.includes(role)) myDepts().slice(0, 10).forEach((id) => {
      const name = "partner_" + id;
      cloud[name] = [];
      partnerUnsubs.push(listen(base.where("visibility", "==", "team").where("partners", "array-contains", id), name));
    });
  }
  function stopPartners() {
    partnerUnsubs.forEach((f) => f()); partnerUnsubs = [];
    Object.keys(cloud).filter((k) => k.startsWith("partner_")).forEach((k) => delete cloud[k]);
  }
  function clear() {
    if (evUnsub) { evUnsub(); evUnsub = null; }
    if (teamUnsub) { teamUnsub(); teamUnsub = null; }
    stopPartners();
    Object.keys(cloud).forEach((k) => { cloud[k] = []; });
  }

  // «только команда»: свой отдел, а также администратор и пастор
  const myDepts = () => { const m = Cloud.S.member || {}; return Array.from(new Set((m.departments || []).concat(m.teams || []))).slice(0, 30); };
  const deptsOf = (e) => [e.department].concat(Array.isArray(e.partners) ? e.partners : []).filter(Boolean);
  const mine = (e) => e.visibility !== "team" || isAdminUser() || deptsOf(e).some((id) => myDepts().includes(id));
  // общие мероприятия + мероприятия отделов; записи участников лежат на устройстве
  function events() {
    const d = Data.get();
    if (!cloudOn()) return d.events;
    d.deptParticipants = d.deptParticipants || {};
    const partnerEvents = [].concat(...Object.keys(cloud).filter((k) => k.startsWith("partner_")).map((k) => cloud[k]));
    return d.events.concat(cloud.deptEvents.concat(cloud.teamEvents, partnerEvents).filter((e, i, list) => mine(e) && list.findIndex((x) => x.id === e.id) === i).map((e) => Object.assign({}, e, {
      deptEvent: true,
      participants: (d.deptParticipants[e.id] = d.deptParticipants[e.id] || []),
    })));
  }
  const plan = (dep) => (cloudOn() ? cloud.plans.filter((p) => p.deptId === dep.id) : dep.schedule || []);
  const info = (deptId) => cloud.deptInfo.find((x) => x.id === deptId) || {};
  const canEditEvent = (e) => (cloudOn() ? !!e.deptEvent : true) && canManage(e.department, "events");
  const dropInfo = (deptId) => ref("deptInfo").doc(deptId).delete();

  /* ---- кнопки ---- */
  const btn = (action, data, text, cls) =>
    `<button class="btn ${cls || "btn-ghost btn-sm"}" data-action="${action}" ${data}>${text}</button>`;
  const createButton = (date) => (manageable("events").length ? btn("dp-event", date ? `data-date="${escapeHtml(date)}"` : "", tx("newEvent"), "btn-primary btn-full") : "");
  const canEditDept = (id) => canManage(id, "info") || canManage(id, "photos") || annCanWrite();
  const editButton = (id) => (canEditDept(id) ? `<button class="dept-menu-btn" data-action="dp-dept" data-dept="${escapeHtml(id)}" aria-label="${tx("editDept")}" title="${tx("editDept")}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4"/></svg></button>` : "");
  const addPlanButton = (id) => (canManage(id, "plans") ? btn("dp-task", `data-dept="${escapeHtml(id)}"`, tx("addPlan"), "btn-primary btn-full") : "");
  const eventButtons = (e) => (canEditEvent(e) ? `
    <div class="row-buttons">
      ${btn("dp-event", `data-id="${escapeHtml(e.id)}"`, "✏️ " + tx("edit"))}
      ${btn("dp-event-del", `data-id="${escapeHtml(e.id)}"`, "🗑 " + tx("del"))}
    </div>` : "");
  const planButtons = (deptId, taskId) => (canManage(deptId, "plans") ? `
    <div class="row-buttons">
      ${btn("dp-task", `data-dept="${escapeHtml(deptId)}" data-id="${escapeHtml(taskId)}"`, "✏️ " + tx("edit"))}
      ${btn("dp-task-del", `data-dept="${escapeHtml(deptId)}" data-id="${escapeHtml(taskId)}"`, "🗑 " + tx("del"))}
    </div>` : "");

  // задания каждого отдела-участника на эту дату мероприятия
  function eventTasks(e, date) {
    if (!e.deptEvent && cloudOn()) return "";
    const ua = lang() === "ua", repeating = Repeat.isRepeating(e);
    const status = { confirmed: ua ? "✓ підтверджено" : "✓ подтверждено", needReplace: ua ? "⚠ потрібна заміна" : "⚠ нужна замена", pending: ua ? "очікує відповіді" : "ждёт ответа" };
    const blocks = deptsOf(e).map((id) => {
      const dep = deptById(id);
      if (!dep) return "";
      const tasks = plan(dep).filter((p) => p.eventId === e.id && (!repeating || p.date === date));
      const add = canManage(id, "plans");
      if (!tasks.length && !add) return "";
      const rows = tasks.map((p) => {
        const person = p.personId ? userById(p.personId) : null;
        const own = p.personId === currentUser().id && p.status !== "confirmed";
        return `<li><b>${escapeHtml(tr(p.role))}</b>${person ? ` — ${escapeHtml(tr(person.name))} <small>(${status[p.status] || status.pending})</small>` : ""}
          ${own ? btn("dp-status", `data-status="confirmed" data-dept="${escapeHtml(id)}" data-id="${escapeHtml(p.id)}"`, ua ? "Підтвердити" : "Подтвердить") : ""}
          ${add ? btn("dp-task", `data-dept="${escapeHtml(id)}" data-id="${escapeHtml(p.id)}"`, "✏️") : ""}</li>`;
      }).join("");
      return `<div class="ev-tasks-dept"><p class="event-meta"><b>${escapeHtml(shown(dep).name)}</b></p>${rows ? `<ul>${rows}</ul>` : ""}
        ${add ? btn("dp-task", `data-dept="${escapeHtml(id)}" data-event="${escapeHtml(e.id)}" data-date="${escapeHtml(date)}" data-time="${escapeHtml(e.time || "")}"`, ua ? "＋ Завдання" : "＋ Задание") : ""}</div>`;
    }).join("");
    return blocks ? `<div class="ev-tasks">${blocks}</div>` : "";
  }

  /* ---- формы ---- */
  const option = (v, text, cur) => `<option value="${escapeHtml(v)}" ${v === cur ? "selected" : ""}>${escapeHtml(text)}</option>`;
  const val = (id) => document.getElementById(id).value.replace(/[<>"]/g, "").trim();

  /* ---- приглашения по email (Google Календарь + Meet) ---- */
  const mailOn = () => cloudOn() && typeof Sheet !== "undefined" && Sheet.on();
  const checked = (id) => !!(document.getElementById(id) || {}).checked;
  function mailFields(e, id) {
    if (!mailOn()) return "";
    const fresh = !id; // у нового мероприятия приглашение и напоминание включены сразу
    const row = (cid, text, on) => `<label class="checkbox-row"><input type="checkbox" id="${cid}" ${on ? "checked" : ""}> ${text}</label>`;
    return row("ce-inv", tx("mInv"), fresh || e.mailInvite) + row("ce-meet", tx("mMeet"), e.mailMeet) + row("ce-rem", tx("mRem"), fresh || e.mailRemind);
  }
  const meetLine = (e) => (/^https:\/\/meet\.google\.com\/[a-z0-9-]+$/.test(e.meetLink || "")
    ? `<p class="event-meta">🎥 <a class="map-link" href="${escapeHtml(e.meetLink)}" target="_blank" rel="noopener">Google Meet</a></p>` : "");
  // отправка приглашений: не мешает сохранению, результат — уведомлением
  async function mailSync(evId, item, prev) {
    try {
      if (item.mailInvite) {
        const ev = Gcal.toCalendar(Object.assign({ id: evId }, item));
        if (!ev) { toast(tx("mPast")); return; }
        const r = await Sheet.call("invite", { eventId: evId, department: item.department, meet: !!item.mailMeet, remind: !!item.mailRemind,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, ev });
        if (r.meetLink && r.meetLink !== item.meetLink) await ref("deptEvents").doc(evId).update({ meetLink: r.meetLink });
        toast(r.skipped ? tx("mOff") : tx("mDone").replace("{n}", r.invited));
      } else if (prev && prev.mailInvite) {
        await Sheet.call("cancel", { eventId: evId });
        toast(tx("mCancel"));
      }
    } catch (e) { console.warn(e); toast(tx("mFail") + e.message); }
  }

  // назначенному в план — приглашение в Google Календарь; не мешает сохранению
  async function taskMail(taskId, deptId, personId) {
    try {
      if (personId) {
        const dep = deptById(deptId);
        const r = await Sheet.call("taskInvite", { taskId, deptName: deptLabel(dep), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
        toast(r.skipped ? tx("mOff") : tx("mDone").replace("{n}", 1));
      } else {
        await Sheet.call("cancel", { eventId: "task_" + taskId });
      }
    } catch (e) { console.warn(e); toast(tx("mFail") + e.message); }
  }

  function eventForm(id, presetDate, presetDept) {
    const e = id ? events().find((x) => x.id === id) : (presetDate ? { date: presetDate, department: presetDept } : {});
    if (!e || (id ? !canEditEvent(e) : !manageable("events").length)) return;
    openModal(`
      <h2 class="modal-title">${id ? tx("editEvent") : t("createEventTitle")}</h2>
      <div class="form-stack">
        ${biInputs("ce", "title", t("eventTitle"), e)}
        <label>${t("eventDate")}<input class="input" id="ce-date" type="date" value="${escapeHtml(e.date || "")}"></label>
        <label>${t("eventTime")}<input class="input" id="ce-time" type="time" value="${escapeHtml(e.time || "")}"></label>
        ${biInputs("ce", "location", t("eventLocation"), e)}
        <label>${t("eventOrganizer")}<select class="input" id="ce-dept">${manageable("events").map((d) => option(d.id, shown(d).name, e.department)).join("")}</select></label>
        <fieldset class="ev-partners"><legend>${lang() === "ua" ? "Також беруть участь" : "Также участвуют"}</legend>
          ${Data.get().departments.filter((d) => d.id !== "homegroups").map((d) => `<label class="checkbox-row"><input type="checkbox" name="ce-partner" value="${escapeHtml(d.id)}" ${(e.partners || []).includes(d.id) ? "checked" : ""}> ${escapeHtml(shown(d).name)}</label>`).join("")}
        </fieldset>
        ${biInputs("ce", "description", t("eventDescription"), e, true)}
        <label>${t("eventVisibility")}<select class="input" id="ce-visibility">
          ${option("team", lang() === "ua" ? "Тільки команда відділу" : "Только команда отдела", e.visibility || "team")}${option("public", t("visPublic"), e.visibility)}${option("members", t("visMembers"), e.visibility)}${option("leaders", t("visLeaders"), e.visibility)}
        </select></label>
        ${Repeat.fields(e)}
        ${joinFields(e)}
        ${AnnChat.field(id || "", true)}
        ${mailFields(e, id)}
        ${id ? "" : EventChat.checkbox()}
        <button class="btn btn-primary btn-full" data-action="dp-event-save" data-id="${escapeHtml(id || "")}">${t("save")}</button>
      </div>`);
  }

  async function saveEvent(id) {
    const title = await readBi("ce", "title");
    const date = val("ce-date"), time = val("ce-time"), department = val("ce-dept");
    if (!title.title || !date || !time) { toast(t("fillRequired")); return false; }
    if (!canManage(department, "events")) return false;
    const wantChat = checked("ec-make");
    const repeatSet = Repeat.read(date);
    const joinSet = repeatSet && readJoin();
    if (!joinSet) return false;
    const locationBi = await readBi("ce", "location");
    rememberAddress(locationBi.location);
    const prev = id ? events().find((x) => x.id === id) : null;
    const partners = [...document.querySelectorAll('input[name="ce-partner"]:checked')].map((i) => i.value).filter((v) => v !== department);
    const mail = mailOn() ? { mailInvite: checked("ce-inv"), mailMeet: checked("ce-meet"), mailRemind: checked("ce-rem") } : {};
    const item = Object.assign({}, title, locationBi, await readBi("ce", "description"),
      repeatSet, joinSet, { date, time, department, partners, visibility: val("ce-visibility") }, mail);
    if (prev && prev.meetLink) item.meetLink = prev.meetLink; // set() перезаписывает документ — ссылку сохраняем
    if (cloudOn()) {
      let evId = id;
      const extra = AnnChat.picked();
      if (id) await ref("deptEvents").doc(id).set(item);
      else evId = (await ref("deptEvents").add(item)).id;
      await AnnChat.saveEvent(evId, extra, department);
      if (prev && prev.date !== date && (!item.repeat || item.repeat === "none")) {
        await Promise.all(cloud.plans.filter((p) => p.eventId === evId && p.date === prev.date && canManage(p.deptId, "plans"))
          .map((p) => ref("plans").doc(p.id).update({ date, time })));
      }
      // после закрытия формы — выбор участников обсуждения
      if (wantChat) setTimeout(() => EventChat.picker({ eventId: evId, title: tr(item.title), date, dept: department }), 80);
      if (mailOn()) mailSync(evId, item, prev);
    } else {
      const d = Data.get();
      if (id) Object.assign(d.events.find((x) => x.id === id), item);
      else d.events.push(Object.assign({ id: Data.uid("e"), participants: [] }, item));
      Data.save();
    }
    return true;
  }

  function taskForm(deptId, id, preset) {
    if (!canManage(deptId, "plans")) return;
    const link = preset && preset.event ? preset : null;
    const task = (id && plan(deptById(deptId)).find((x) => x.id === id)) || (link ? { date: link.date, time: link.time } : {});
    openModal(`
      <h2 class="modal-title">${tx("editPlan")}</h2>
      <div class="form-stack">
        <label>${tx("planTitle")}<input class="input" id="at-role" maxlength="200" value="${escapeHtml(tr(task.role || ""))}"></label>
        <label>${t("eventDate")}<input class="input" id="at-date" type="date" value="${escapeHtml(task.date || "")}"></label>
        <label>${t("time")}<input class="input" id="at-time" type="time" value="${escapeHtml(task.time || "")}"></label>
        <label>${tx("note")}<textarea class="input" id="at-note" maxlength="1000">${escapeHtml(task.note || "")}</textarea></label>
        <label>${tx("person")}<select class="input" id="at-person">
          ${option("", "—", task.personId || "")}
          ${allUsers().filter((u) => u.role !== "guest").map((u) => option(u.id, tr(u.name), task.personId)).join("")}
        </select></label>
        <input type="hidden" id="at-event" value="${escapeHtml(link ? link.event : "")}">
        <button class="btn btn-primary btn-full" data-action="dp-task-save" data-dept="${escapeHtml(deptId)}" data-id="${escapeHtml(id || "")}">${t("save")}</button>
      </div>`);
  }

  async function saveTask(deptId, id) {
    const role = val("at-role"), date = val("at-date");
    if (!role || !date) { toast(t("fillRequired")); return false; }
    if (!canManage(deptId, "plans")) return false;
    const dep = deptById(deptId);
    const old = (id && plan(dep).find((x) => x.id === id)) || {};
    const personId = val("at-person") || null;
    const item = { role, date, time: val("at-time"), note: val("at-note"), personId,
      status: personId === old.personId && old.status ? old.status : "pending" };
    if (val("at-event")) item.eventId = val("at-event");
    if (cloudOn()) {
      let taskId = id;
      if (id) await ref("plans").doc(id).update(item);
      else taskId = (await ref("plans").add(Object.assign({ deptId }, item))).id;
      // прошедшие задачи не рассылаем
      if (mailOn() && (personId || old.personId) && date >= new Date().toLocaleDateString("sv")) taskMail(taskId, deptId, personId);
    } else {
      if (id) Object.assign(old, item);
      else dep.schedule.push(Object.assign({ id: Data.uid("task") }, item));
      Data.save();
    }
    return true;
  }

  // свой статус отмечает только тот, кто назначен
  async function setStatus(deptId, id, status) {
    const task = plan(deptById(deptId)).find((x) => x.id === id);
    if (!task || task.personId !== currentUser().id) return;
    if (cloudOn()) await ref("plans").doc(id).update({ status });
    else { task.status = status; Data.save(); }
    toast(t("savedOk"));
  }

  /* ---- фото руководителя вместо значка отдела (круг, масштаб, центровка) ---- */
  const VIEW = 240, RING = 6;          // размер окна обрезки и отступ круга, px
  let photoDraft = null;               // null — не менялось, "" — убрать, "data:..." — новое
  let photoCur = "";                   // фото, которое уже сохранено у отдела
  let cr = null;                       // {img, w, h, z, ox, oy}
  const isPhoto = (v) => !!(window.UiIcons && window.UiIcons.isPhoto(v));
  const $ = (id) => document.getElementById(id);

  function faceView() {
    const p = photoDraft === null ? photoCur : photoDraft;
    const emoji = ($("dp-icon") && $("dp-icon").value.trim()) || "⭐";
    return `<span class="dept-icon dept-icon-lg">${p ? `<img class="dept-photo" alt="" src="${p}">` : escapeHtml(emoji)}</span>`;
  }
  function faceRefresh() {
    $("dp-face-view").innerHTML = faceView();
    $("dp-photo-clear").hidden = !(photoDraft === null ? photoCur : photoDraft);
  }

  function crBase() { return VIEW / Math.min(cr.w, cr.h); }
  function crClamp() {
    const s = crBase() * cr.z;
    const mx = Math.max(0, (cr.w * s - VIEW) / 2), my = Math.max(0, (cr.h * s - VIEW) / 2);
    cr.ox = Math.min(mx, Math.max(-mx, cr.ox));
    cr.oy = Math.min(my, Math.max(-my, cr.oy));
  }
  // px — размер холста, region — какая часть окна (в единицах VIEW) попадает на холст
  function crDraw(ctx, px, region, overlay) {
    const k = px / region, s = crBase() * cr.z * k;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, px, px);
    ctx.drawImage(cr.img, px / 2 - cr.w * s / 2 + cr.ox * k, px / 2 - cr.h * s / 2 + cr.oy * k, cr.w * s, cr.h * s);
    if (!overlay) return;
    const r = px / 2 - RING * k;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.55)";
    ctx.beginPath(); ctx.rect(0, 0, px, px); ctx.arc(px / 2, px / 2, r, 0, Math.PI * 2, true); ctx.fill("evenodd");
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px / 2, px / 2, r, 0, Math.PI * 2); ctx.stroke();
  }
  function crPaint() {
    const cv = $("dp-crop-cv"); if (!cv || !cr) return;
    crClamp();
    const ctx = cv.getContext("2d");
    ctx.setTransform(cv.width / VIEW, 0, 0, cv.width / VIEW, 0, 0);
    crDraw(ctx, VIEW, VIEW, true);
  }
  function crZoom(z) {
    cr.z = Math.min(4, Math.max(1, z));
    const sl = $("dp-crop-zoom"); if (sl) sl.value = cr.z;
    crPaint();
  }
  function cropOpen(file) {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (!img.naturalWidth || !img.naturalHeight) { toast(tx("photoBad")); return; }
      cr = { img, w: img.naturalWidth, h: img.naturalHeight, z: 1, ox: 0, oy: 0 };
      $("dp-crop").innerHTML = `
        <p class="hint-text">${tx("photoHint")}</p>
        <div class="dp-crop-wrap"><canvas id="dp-crop-cv" width="${VIEW * 2}" height="${VIEW * 2}"></canvas></div>
        <input type="range" id="dp-crop-zoom" min="1" max="4" step="0.01" value="1" aria-label="${tx("photoZoom")}">
        <div class="row-buttons">
          <button type="button" class="btn btn-ghost" data-action="dp-photo-center">${tx("photoCenter")}</button>
          <button type="button" class="btn btn-ghost" data-action="dp-photo-cancel">${tx("photoCancel")}</button>
          <button type="button" class="btn btn-primary" data-action="dp-photo-done">${tx("photoDone")}</button>
        </div>`;
      $("dp-face").hidden = true; $("dp-crop").hidden = false;
      const cv = $("dp-crop-cv"), pts = new Map();
      let last = 0;
      cv.addEventListener("pointerdown", (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = 0; });
      cv.addEventListener("pointermove", (e) => {
        const prev = pts.get(e.pointerId); if (!prev) return;
        const cur = { x: e.clientX, y: e.clientY };
        if (pts.size === 1) { cr.ox += cur.x - prev.x; cr.oy += cur.y - prev.y; }
        pts.set(e.pointerId, cur);
        if (pts.size === 2) {
          const [a, b] = [...pts.values()], dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (last) { crZoom(cr.z * dist / last); }
          last = dist;
        }
        crPaint();
      });
      ["pointerup", "pointercancel"].forEach((n) => cv.addEventListener(n, (e) => { pts.delete(e.pointerId); last = 0; }));
      cv.addEventListener("wheel", (e) => { e.preventDefault(); crZoom(cr.z * (1 - e.deltaY * 0.0015)); }, { passive: false });
      $("dp-crop-zoom").addEventListener("input", (e) => crZoom(parseFloat(e.target.value)));
      crPaint();
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast(tx("photoBad")); };
    img.src = url;
  }
  function cropClose() {
    cr = null;
    if ($("dp-crop")) { $("dp-crop").hidden = true; $("dp-crop").innerHTML = ""; }
    if ($("dp-face")) $("dp-face").hidden = false;
    if ($("dp-photo-file")) $("dp-photo-file").value = "";
  }
  function cropDone() {
    if (!cr) return;
    const out = document.createElement("canvas");
    out.width = out.height = 256;
    crDraw(out.getContext("2d"), 256, VIEW - RING * 2, false);
    photoDraft = out.toDataURL("image/jpeg", 0.86);
    cropClose();
    faceRefresh();
  }

  function deptForm(deptId) {
    if (!canEditDept(deptId)) return;
    const canInfo = canManage(deptId, "info"), ua = lang() === "ua";
    let d = deptById(deptId);
    if (cloudOn()) d = Cloud.withLabels(d);
    photoDraft = null; cr = null;
    photoCur = isPhoto(d.icon) ? d.icon : "";
    const emoji = photoCur ? "" : (d.icon || "");
    openModal(`
      <h2 class="modal-title">${tx("editDept")}</h2>
      <div class="form-stack">
        ${Photos.editor(deptId)}
        ${canInfo ? `
        ${biInputs("dp", "name", tx("deptName"), d)}
        ${biInputs("dp", "description", tx("deptDesc"), d, true)}
        <div class="dp-face" id="dp-face">
          <div id="dp-face-view">${photoCur ? `<span class="dept-icon dept-icon-lg"><img class="dept-photo" alt="" src="${photoCur}"></span>` : `<span class="dept-icon dept-icon-lg">${escapeHtml(emoji || "⭐")}</span>`}</div>
          <div class="dp-face-btns">
            <button type="button" class="btn btn-ghost" data-action="dp-photo-pick">${tx("photoPick")}</button>
            <button type="button" class="btn btn-ghost" id="dp-photo-clear" data-action="dp-photo-clear"${photoCur ? "" : " hidden"}>${tx("photoClear")}</button>
          </div>
        </div>
        <input type="file" id="dp-photo-file" accept="image/*" hidden>
        <div id="dp-crop" hidden></div>
        <label>${tx("icon")}<input class="input" id="dp-icon" maxlength="8" value="${escapeHtml(emoji)}"></label>
        <button class="btn btn-primary btn-full" data-action="dp-dept-save" data-dept="${escapeHtml(deptId)}">${t("save")}</button>` : ""}
        ${annCanWrite() ? (deptId === "homegroups"
          ? `<button class="btn btn-ghost btn-full" data-action="dp-hg-add">＋ ${ua ? "Додати домашню групу" : "Добавить домашнюю группу"}</button>`
          : `<button class="btn btn-ghost btn-full dp-danger" data-action="dp-dept-del" data-dept="${escapeHtml(deptId)}">${ua ? "Видалити відділ" : "Удалить отдел"}</button>`) : ""}
      </div>`);
  }

  async function saveDept(deptId) {
    const name = await readBi("dp", "name"), description = await readBi("dp", "description");
    if (!name.name) { toast(t("fillRequired")); return false; }
    if (!canManage(deptId, "info")) return false;
    let icon = val("dp-icon") || "⭐";
    if (photoDraft) icon = photoDraft;                 // новое фото
    else if (photoDraft === null && photoCur) icon = photoCur; // прежнее фото не трогали
    const item = Object.assign({}, name, description, { icon });
    if (cloudOn()) {
      const { name: n, description: ds, ...fields } = item;
      await ref("deptInfo").doc(deptId).set(fields);
    } else {
      Object.assign(deptById(deptId), item);
      Data.save();
    }
    return true;
  }

  async function removeEvent(id) {
    const e = events().find((x) => x.id === id);
    if (!e || !canEditEvent(e)) return;
    if (cloudOn()) {
      if (e.mailInvite && mailOn()) { // сначала отзываем приглашения, потом удаляем
        try { await Sheet.call("cancel", { eventId: id }); } catch (err) { console.warn(err); toast(tx("mFail") + err.message); }
      }
      await ref("deptEvents").doc(id).delete();
    } else { const d = Data.get(); d.events = d.events.filter((x) => x.id !== id); Data.save(); }
  }

  async function removeTask(deptId, id) {
    if (!canManage(deptId, "plans")) return;
    if (cloudOn()) {
      const task = plan(deptById(deptId)).find((x) => x.id === id);
      if (task && task.personId && task.date >= new Date().toLocaleDateString("sv") && mailOn()) await taskMail(id, deptId, null);
      await ref("plans").doc(id).delete();
    }
    else { const dep = deptById(deptId); dep.schedule = dep.schedule.filter((x) => x.id !== id); Data.save(); }
  }

  /* ---- оголошення відділів на головній (керівник — лише свого відділу) ---- */
  const annAll = () => (cloudOn() ? cloud.deptAnnouncements.map((a) => Object.assign({}, a, { department: a.dept || "", deptAnn: true })) : []);
  const canAnn = (deptId) => !!(cloudOn() && Cloud.S.member) && (deptId ? canManage(deptId, "news") : isAdminUser());
  const annDepts = () => manageable("news");
  const canAddAnn = () => !!(cloudOn() && Cloud.S.member) && (manageable("news").length > 0);
  const deptLabel = (x) => (Cloud.dept ? Cloud.dept(x).name : x.name);

  function annForm(id) {
    const item = id ? annAll().find((a) => a.id === id) : null;
    if (id && (!item || !canAnn(item.department))) return;
    if (!id && !canAddAnn()) return;
    const depts = annDepts();
    const cur = item ? item.department : (isAdminUser() ? "" : (depts[0] ? depts[0].id : ""));
    const opts = (isAdminUser() ? [["", tx("annAll")]] : []).concat(depts.map((x) => [x.id, deptLabel(x)]));
    const sel = (v, c) => (v === c ? " selected" : "");
    openModal(`
      <h2 class="modal-title">${tx(item ? "annEdit" : "annNew")}</h2>
      <div class="form-stack">
        ${biInputs("da", "title", tx("annTitle"), item || {})}
        ${biInputs("da", "text", tx("annText"), item || {}, true)}
        <label>${tx("annDept")}<select class="input" id="da-dept">${opts.map(([v, n]) => `<option value="${escapeHtml(v)}"${sel(v, cur)}>${escapeHtml(n)}</option>`).join("")}</select></label>
        <label>${tx("annVis")}<select class="input" id="da-vis">
          <option value="public"${sel("public", item ? item.visibility : "public")}>${tx("annPublic")}</option>
          <option value="members"${sel("members", item ? item.visibility : "")}>${tx("annMembers")}</option>
        </select></label>
        <label>${tx("annUntil")}<input class="input" type="date" id="da-until" value="${escapeHtml(item ? item.until || "" : "")}"></label>
        ${AnnChat.field(id || "")}
        <button class="btn btn-primary btn-full" data-action="dp-ann-save" data-id="${escapeHtml(id || "")}">${t("save")}</button>
        ${item ? `<button class="btn btn-ghost btn-full" data-action="dp-ann-del" data-id="${escapeHtml(id)}">${tx("del")}</button>` : ""}
        <button class="btn btn-ghost btn-full" data-action="dp-ann-cancel">${tx("annCancel")}</button>
      </div>`);
  }

  async function annSave(id) {
    const old = id ? annAll().find((a) => a.id === id) : null;
    const title = await readBi("da", "title");
    if (!title.title) { toast(t("fillRequired")); return false; }
    const text = await readBi("da", "text");
    const dept = $("da-dept").value;
    if (!canAnn(dept) || (old && !canAnn(old.department))) return false;
    const until = /^\d{4}-\d{2}-\d{2}$/.test($("da-until").value) ? $("da-until").value : "";
    const doc = Object.assign({}, title, text, {
      visibility: $("da-vis").value === "members" ? "members" : "public",
      dept, until,
      date: old ? (old.date || new Date().toISOString().slice(0, 10)) : new Date().toISOString().slice(0, 10),
      by: old ? (old.by || Cloud.S.user.uid) : Cloud.S.user.uid,
    });
    const col = ref("deptAnnouncements");
    const target = id ? col.doc(id) : col.doc(), contact = AnnChat.picked();
    await target.set(doc);
    await AnnChat.save(target.id, contact, doc.title, dept);
    return true;
  }

  async function annDelete(id) {
    const old = annAll().find((a) => a.id === id);
    if (!old || !canAnn(old.department)) return;
    await ref("deptAnnouncements").doc(id).delete();
  }

  document.addEventListener("change", (ev) => {
    if (ev.target.id === "dp-photo-file" && ev.target.files && ev.target.files[0]) cropOpen(ev.target.files[0]);
  });
  document.addEventListener("input", (ev) => { if (ev.target.id === "dp-icon" && $("dp-face-view") && !$("dp-face").hidden) faceRefresh(); });

  document.addEventListener("click", async function (ev) {
    const el = ev.target.closest('[data-action^="dp-"]');
    if (!el) return;
    const { action, id, dept, status, date } = el.dataset;
    const saved = (ok) => { if (ok) { closeModal(); toast(t("savedOk")); render(); } };
    try {
      el.disabled = true;
      if (action === "dp-event") eventForm(id, date, dept);
      else if (action === "dp-task") taskForm(dept, id, el.dataset);
      else if (action === "dp-dept") deptForm(dept);
      else if (action === "dp-hg-add") { if (annCanWrite()) Admin.hgForm(""); }
      else if (action === "dp-dept-del") {
        if (annCanWrite() && await Admin.deptDelete(dept)) { closeModal(); AppState.activeDepartment = null; render(); }
      }
      else if (action === "dp-event-save") saved(await saveEvent(id));
      else if (action === "dp-task-save") saved(await saveTask(dept, id));
      else if (action === "dp-dept-save") saved(await saveDept(dept));
      else if (action === "dp-ann-save") saved(await annSave(id));
      else if (action === "dp-ann-del" && confirm(tx("sure"))) { await annDelete(id); closeModal(); render(); }
      else if (action === "dp-ann-cancel") closeModal();
      else if (action === "dp-photo-pick") $("dp-photo-file").click();
      else if (action === "dp-photo-clear") { photoDraft = ""; faceRefresh(); }
      else if (action === "dp-photo-center") { if (cr) { cr.ox = 0; cr.oy = 0; crZoom(1); } }
      else if (action === "dp-photo-cancel") cropClose();
      else if (action === "dp-photo-done") cropDone();
      else if (action === "dp-status") { await setStatus(dept, id, status); render(); }
      else if (action === "dp-event-del" && confirm(tx("sure"))) { await removeEvent(id); closeModal(); render(); }
      else if (action === "dp-task-del" && confirm(tx("sure"))) { await removeTask(dept, id); render(); }
    } catch (e) {
      console.warn(e);
      toast(tx("fail"));
    } finally {
      el.disabled = false;
    }
  });

  return { announcements: annAll, canAnn, canAddAnn, annForm, annDelete: async (id) => { if (confirm(tx("sure"))) { try { await annDelete(id); render(); } catch (e) { console.warn(e); toast(tx("fail")); } } }, canManage, manageable, watch, watchEvents, clear, events, plan, info, dropInfo,
    deptsOf, eventTasks, createButton, editButton, addPlanButton, eventButtons, planButtons, meetLine };
})();
