/* =========================================================================
   admin.js — админ-панель основателя общины.
   Данные: communities/{cid}/content/{departments|events|announcements|homeGroups}
   Читают участники, пишет только основатель (см. firestore.rules).
   ========================================================================= */
const Admin = (function () {
  const L = {
    ru: { panel: "Админ-панель", departments: "Отделы", events: "События", announcements: "Объявления", homeGroups: "Домашние церкви", leaderPick: "Руководитель группы", leaderNone: "— не назначен —", leaderHint: "В списке только те, кому уже дана роль руководителя. Назначить её можно в разделе «Команда».",
      add: "＋ Добавить", until: "Актуально до (можно оставить пустым)", cancel: "Отмена", edit: "Изменить", del: "Удалить", sure: "Удалить?", back: "‹ Назад", save: "Сохранить", saved: "Сохранено",
      fail: "Не удалось сохранить", fill: "Заполните название", name: "Название", description: "Описание", icon: "Значок",
      title: "Название", date: "Дата", time: "Время", location: "Место", department: "Отдел", visibility: "Кто видит",
      public: "Все", members: "Только члены", text: "Текст", district: "Район", day: "День", leader: "Руководитель", topic: "Тема", address: "Адрес",
      design: "Дизайн" },
    ua: { panel: "Адмін-панель", departments: "Відділи", events: "Події", announcements: "Оголошення", homeGroups: "Домашні церкви", leaderPick: "Керівник групи", leaderNone: "— не призначено —", leaderHint: "У списку лише ті, кому вже надано роль керівника. Призначити її можна в розділі «Команда».",
      add: "＋ Додати", until: "Актуально до (можна лишити порожнім)", cancel: "Скасувати", edit: "Змінити", del: "Видалити", sure: "Видалити?", back: "‹ Назад", save: "Зберегти", saved: "Збережено",
      fail: "Не вдалося зберегти", fill: "Заповніть назву", name: "Назва", description: "Опис", icon: "Значок",
      title: "Назва", date: "Дата", time: "Час", location: "Місце", department: "Відділ", visibility: "Хто бачить",
      public: "Усі", members: "Лише члени", text: "Текст", district: "Район", day: "День", leader: "Керівник", topic: "Тема", address: "Адреса",
      design: "Дизайн" },
  };
  const tx = (k) => (L[Data.get().settings.language] || L.ru)[k];

  const TYPES = {
    departments: { main: "name", fields: ["name", "description", "icon"] },
    events: { main: "title", fields: ["title", "date", "time", "location", "department", "visibility", "description"] },
    announcements: { main: "title", fields: ["title", "text", "visibility"] },
    homeGroups: { main: "district", fields: ["district", "day", "time", "leader", "topic"] },
  };
  // поля, которые видят все; остальное (команда, расписание, участники) остаётся на устройстве
  const BLANK = {
    departments: () => ({ leaderId: "", members: [], schedule: [], announcements: [], applications: [] }),
    events: () => ({ participants: [] }),
    announcements: () => ({ date: new Date().toISOString().slice(0, 10), comments: [] }),
    homeGroups: () => ({ members: [] }),
  };
  const BILINGUAL = ["name", "title", "description", "location", "text", "district", "day", "leader", "topic", "address"];
  const PRIVATE = ["members", "schedule", "applications", "participants", "serviceOrders", "comments", "leaderId"];

  const clean = (v) => String(v == null ? "" : v).replace(/[<>"]/g, "").trim().slice(0, 1000);
  const esc = (v) => escapeHtml(clean(v));
  const isOwner = () => !!(Cloud.S.member && effRole(Cloud.S.member.role) === "owner");
  // дизайн (названия меню, фон приложения) — тот же уровень прав, что и у фото/фона в правилах Firestore
  const canDesign = () => !!(Cloud.S.member && ["owner", "admin", "pastor", "presbyter"].includes(effRole(Cloud.S.member.role)));
  const shared = (type, item) => {
    const out = { id: clean(item.id) };
    TYPES[type].fields.forEach((f) => {
      out[f] = clean(item[f]);
      if (BILINGUAL.includes(f)) ["ru", "ua"].forEach((l) => { if (item[f + "_" + l]) out[f + "_" + l] = clean(item[f + "_" + l]); });
    });
    if (type === "events") {
      out.repeat = ["weekly", "monthly"].includes(item.repeat) ? item.repeat : "none";
      out.interval = Number(item.interval) || 1;
      out.weekdays = (Array.isArray(item.weekdays) ? item.weekdays : []).map(Number);
      out.monthMode = item.monthMode === "weekday" ? "weekday" : "date";
      out.nth = Number(item.nth) || 1;
      out.weekday = Number(item.weekday) || 0;
      out.until = clean(item.until);
      out.join = item.join === "no" ? "no" : "yes";
      out.audience = item.audience === "selected" ? "selected" : "all";
      out.invited = (Array.isArray(item.invited) ? item.invited : []).map(clean);
    }
    if (type === "announcements") { out.date = clean(item.date); if (item.department) out.department = clean(item.department); }
    return out;
  };
  const list = (type) => Data.get()[type].filter((x) => x.id !== "homegroups" || type !== "departments");

  /* ---- данные из облака → в приложение ---- */
  function apply(type, items) {
    if (!TYPES[type] || !Array.isArray(items)) return;
    const d = Data.get();
    const old = {};
    d[type].forEach((x) => { old[x.id] = x; });
    const next = items.map((raw) => {
      const item = shared(type, raw);
      const merged = Object.assign(BLANK[type](), item);
      PRIVATE.forEach((k) => { if (old[item.id] && old[item.id][k] !== undefined) merged[k] = old[item.id][k]; });
      if (old[item.id] && type === "departments") merged.announcements = old[item.id].announcements || [];
      return merged;
    });
    const hidden = type === "departments" ? d[type].filter((x) => x.id === "homegroups") : [];
    d[type] = hidden.concat(next);
  }

  /* ---- запись (только основатель) ---- */
  async function write(type, change) {
    const ref = firebase.firestore().doc(`communities/${Cloud.S.community.id}/content/${type}`);
    const snap = await ref.get({ source: "server" });
    const current = snap.exists ? snap.data().items : list(type).map((x) => shared(type, x));
    const items = change(current);
    await ref.set({ items });
    apply(type, items);
  }

  /* ---- интерфейс ---- */
  function button() {
    return isOwner() ? Profile.row("sliders", tx("panel"), Profile.chevron, 'data-action="adm-open"') : "";
  }

  // отдельный пункт для администратора/пастора/пресвитера, у которых нет доступа
  // к отделам/событиям (это только основатель), но есть право менять названия и фон
  function designButton() {
    return (canDesign() && !isOwner()) ? Profile.row("palette", tx("design"), Profile.chevron, 'data-action="adm-open-design"') : "";
  }

  function tabsRow(active) {
    return `<div class="chips-row">
      ${isOwner() ? Object.keys(TYPES).map((k) => `<button class="btn btn-sm ${k === active ? "btn-primary" : "btn-ghost"}" data-action="adm-tab" data-type="${k}">${tx(k)}</button>`).join("") : ""}
      ${canDesign() ? `<button class="btn btn-sm ${active === "design" ? "btn-primary" : "btn-ghost"}" data-action="adm-tab" data-type="design">🎨 ${tx("design")}</button>` : ""}
    </div>`;
  }

  function show(type) {
    if (type === "design") {
      openModal(`
        <h2 class="modal-title">${tx("panel")}</h2>
        ${tabsRow("design")}
        ${Style.block()}
        ${Photos.headerBlock()}
        ${Cloud.labelEditor()}
        ${Photos.backgroundBlock()}
      `);
      return;
    }
    const main = TYPES[type].main;
    openModal(`
      <h2 class="modal-title">${tx("panel")}</h2>
      ${tabsRow(type)}
      <button class="btn btn-primary btn-full" data-action="adm-edit" data-type="${type}" data-id="">${tx("add")}</button>
      ${list(type).map((x) => `
        <div class="card">
          <p class="task-title">${esc(type === "departments" ? Cloud.dept(x).name : loc(x, main))}</p>
          <div class="row-buttons">
            <button class="btn btn-ghost btn-sm" data-action="adm-edit" data-type="${type}" data-id="${esc(x.id)}">✏️ ${tx("edit")}</button>
            <button class="btn btn-ghost btn-sm" data-action="adm-del" data-type="${type}" data-id="${esc(x.id)}">🗑 ${tx("del")}</button>
          </div>
        </div>`).join("")}
    `);
  }

  // руководитель группы выбирается из тех, кто уже записан в приложении с ролью руководителя
  const groupLeaders = (gid) => (Cloud.S.members || []).filter((m) => m.role === "leader" || (gid && (m.groupLeads || []).includes(gid)))
    .sort((x, y) => String(x.name).localeCompare(String(y.name)));
  function leaderField(item) {
    const list = groupLeaders(item.id), cur = (Cloud.S.members || []).find((m) => item.id && (m.groupLeads || []).includes(item.id));
    return `<label>${tx("leaderPick")}<select class="input" id="adm-f-leader">
      <option value="">${tx("leaderNone")}</option>
      ${list.map((m) => `<option value="${esc(m.id)}" ${cur && cur.id === m.id ? "selected" : ""}>${esc(m.name || m.email)}</option>`).join("")}</select></label>
      ${list.length ? "" : `<p class="th-sub">${tx("leaderHint")}</p>`}`;
  }
  // у выбранного — права руководителя этой группы, у прежнего — снимаются
  async function syncLeader(gid, uid) {
    const fv = firebase.firestore.FieldValue, base = `communities/${Cloud.S.community.id}/members/`, batch = firebase.firestore().batch();
    (Cloud.S.members || []).forEach((m) => {
      const has = (m.groupLeads || []).includes(gid);
      if (m.id === uid && !has) batch.update(firebase.firestore().doc(base + m.id), { groupLeads: fv.arrayUnion(gid) });
      else if (m.id !== uid && has) batch.update(firebase.firestore().doc(base + m.id), { groupLeads: fv.arrayRemove(gid) });
    });
    await batch.commit();
  }

  function field(f, item) {
    if (f === "leader") return leaderField(item);
    if (BILINGUAL.includes(f)) return biInputs("adm-f", f, tx(f), item, f === "description" || f === "text");
    const value = item[f] || "";
    const id = `adm-f-${f}`;
    let input;
    if (f === "visibility" || f === "department") {
      const opts = f === "visibility"
        ? [["public", tx("public")], ["members", tx("members")]].concat(value === "leaders" ? [["leaders", t("calendarLeaders")]] : [])
        : [["", "—"]].concat(list("departments").map((d) => [d.id, Cloud.dept(d).name]));

      input = `<select class="input" id="${id}">${opts.map(([v, n]) => `<option value="${esc(v)}" ${v === value ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>`;
    } else {
      const type = f === "date" || f === "time" ? f : "text";
      input = `<input class="input" id="${id}" type="${type}" value="${esc(value)}">`;
    }
    return `<label>${tx(f)}${input}</label>`;
  }

  function form(type, id, inline) {
    let item = list(type).find((x) => x.id === id) || {};
    // названия, заданные раньше кнопкой «Изменить блок», подставляем в форму
    if (type === "departments" && id) item = Cloud.withLabels(item);
    openModal(`
      <h2 class="modal-title">${tx(type)}</h2>
      <div class="form-stack">
        ${TYPES[type].fields.map((f) => field(f, item)).join("")}
        ${type === "announcements" ? `<label>${tx("until")}<input class="input" id="adm-f-until" type="date" value="${esc(id && typeof HomeCards !== "undefined" ? (HomeCards.annUntilMap()["id:" + id] || "") : "")}"></label>` : ""}
        ${type === "announcements" ? AnnChat.field(id || "") : ""}
        ${type === "events" ? AnnChat.field(id || "", true) + Repeat.fields(item) + joinFields(item) : ""}
        <button class="btn btn-primary btn-full" data-action="adm-save" data-type="${type}" data-id="${esc(id)}"${inline ? ' data-inline="1"' : ""}>${tx("save")}</button>
        ${inline && id ? `<button class="btn btn-ghost btn-full" data-action="adm-del" data-type="${type}" data-id="${esc(id)}" data-inline="1">${tx("del")}</button>` : ""}
        ${inline
          ? `<button class="btn btn-ghost btn-full" data-action="adm-cancel">${tx("cancel")}</button>`
          : `<button class="btn btn-ghost btn-full" data-action="adm-tab" data-type="${type}">${tx("back")}</button>`}
      </div>
    `);
  }

  async function run(type, job, inline) {
    try {
      await job();
      toast(tx("saved"));
      render();
      if (inline) closeModal(); else show(type);
    } catch (e) {
      console.warn(e);
      toast(tx("fail") + (e && e.code ? " (" + e.code + ")" : ""));
    }
  }

  // старое переопределение названия отдела убираем, чтобы не перекрывало новое
  const dropLabel = (id) => firebase.firestore().doc("communities/" + Cloud.S.community.id)
    .update({ ["labels.depts." + id]: firebase.firestore.FieldValue.delete() });

  document.addEventListener("click", function (ev) {
    const el = ev.target.closest('[data-action^="adm-"]');
    if (!el) return;
    const { action, type, id } = el.dataset;
    const inline = el.dataset.inline === "1";
    // Отделы/события/объявления/дом.церкви меняет только основатель (так и в правилах Firestore);
    // вкладку «Дизайн» могут открыть ещё администратор, пастор и пресвитер
    const allowed = isOwner() || (canDesign() && (action === "adm-open-design" || (action === "adm-tab" && type === "design")));
    if (!allowed) return;
    if (action === "adm-cancel") closeModal();
    else if (action === "adm-open") show("departments");
    else if (action === "adm-open-design") show("design");
    else if (action === "adm-tab") show(type);
    else if (action === "adm-edit") form(type, id, inline);
    else if (action === "adm-del") {
      if (confirm(tx("sure"))) run(type, () => write(type, (items) => items.filter((x) => x.id !== id)), inline);
    } else if (action === "adm-save") {
      (async () => {
        el.disabled = true;
        try {
          const values = {};
          let leaderUid = null;
          for (const f of TYPES[type].fields) {
            if (f === "leader") {
              const sel = document.getElementById("adm-f-leader"), pick = sel ? sel.value : "";
              const who = (Cloud.S.members || []).find((m) => m.id === pick), nm = who ? clean(who.name || who.email) : "";
              leaderUid = pick; values.leader = values.leader_ru = values.leader_ua = nm; // имя для открытой карточки группы
            } else if (BILINGUAL.includes(f)) Object.assign(values, await readBi("adm-f", f));
            else values[f] = clean(document.getElementById("adm-f-" + f).value);
          }
          if (!values[TYPES[type].main]) { toast(tx("fill")); return; }
          if (type === "events" && !values.date) { toast(t("fillRequired")); return; }
          if (type === "events") {
            const repeatSet = Repeat.read(values.date);
            if (!repeatSet) return;
            const joinSet = readJoin();
            if (!joinSet) return;
            Object.assign(values, repeatSet, joinSet);
          }
          if (type === "departments" && !values.icon) values.icon = "⭐";
          if (type === "homeGroups" || type === "events") rememberAddress(values.location || values.address);
          const until = type === "announcements" && document.getElementById("adm-f-until") ? document.getElementById("adm-f-until").value : null;
          const itemId = id || Data.uid(type.slice(0, 4));
          const contact = type === "announcements" ? AnnChat.picked() : null;
          const extra = type === "events" ? AnnChat.picked() : null;
          await run(type, async () => {
            await write(type, (items) => {
              if (id) return items.map((x) => (x.id === id ? Object.assign({}, x, values) : x));
              const item = Object.assign({ id: itemId }, values);
              if (type === "announcements") item.date = new Date().toISOString().slice(0, 10);
              return items.concat(item);
            });
            if (type === "announcements") await AnnChat.save(itemId, contact, values.title, "");
            if (type === "events") await AnnChat.saveEvent(itemId, extra, "");
            if (type === "homeGroups" && leaderUid !== null) await syncLeader(itemId, leaderUid);
            if (type === "departments" && id) { await dropLabel(id); await Dept.dropInfo(id); }
            // «Актуально до» хранится отдельно (HomeCards), ключ — "id:<id объявления>"
            if (until !== null && typeof HomeCards !== "undefined" && (id || until)) await HomeCards.setAnnUntil("id:" + itemId, until);
          }, inline);
        } finally {
          el.disabled = false;
        }
      })();
    }
  });

  const patchEvent = (id, patch) => write("events", (items) => items.map((x) => (x.id === id ? Object.assign({}, x, patch) : x)));

  // объявления прямо с главной: добавить / изменить / удалить (только основатель — так в правилах Firestore)
  const annDelete = (id) => { if (isOwner() && confirm(tx("sure"))) run("announcements", () => write("announcements", (items) => items.filter((x) => x.id !== id)), true); };
  // отделы и домашние группы прямо из окон приложения (только основатель — так в правилах Firestore)
  async function deptDelete(id) {
    if (!isOwner() || !id || id === "homegroups" || !confirm(tx("sure"))) return false;
    let ok = false;
    await run("departments", async () => {
      await write("departments", (items) => items.filter((x) => x.id !== id));
      ok = true;
      try { await Dept.dropInfo(id); } catch (e) { console.warn(e); }
    }, true);
    return ok;
  }
  const hgDelete = (id) => { if (isOwner() && confirm(tx("sure"))) run("homeGroups", () => write("homeGroups", (items) => items.filter((x) => x.id !== id)), true); };
  return {
    apply, button, designButton, patchEvent, failText: () => tx("fail"), canEdit: isOwner,
    annForm: (id) => { if (isOwner()) form("announcements", id || "", true); }, annDelete,
    deptForm: (id) => { if (isOwner()) form("departments", id || "", true); }, deptDelete,
    hgForm: (id) => { if (isOwner()) form("homeGroups", id || "", true); }, hgDelete,
  };
})();
