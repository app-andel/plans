/* =========================================================================
   materials.js — вкладка «Материалы» в отделе: планы текстом и ссылки
   (Біблійна студія, Google Диск, YouTube). Файлы здесь не хранятся.
   Облако: communities/{cid}/materials/{id} (правила — у firestore.rules).
   Добавляет руководитель отдела и администраторы; audience: team | all.
   ========================================================================= */
const Materials = (function () {
  const STUDIO = "https://biblschool.netlify.app/";
  const L = {
    ru: { tab: "Материалы", add: "Добавить материал", edit: "Изменить", title: "Название", section: "Раздел (например: уроки, для учителей)", text: "План проведения", link: "Ссылка (https://…)", who: "Кто увидит", team: "Команда отдела", all: "Вся община", save: "Сохранить", del: "Удалить", delAsk: "Удалить материал?", open: "Открыть", inDrive: "Не открывается? Открыть в Google Диске", v_simple: "Простой", v_word: "Word (с оформлением)", v_google: "Google", studio: "Открыть Біблійну студію", empty: "Материалов пока нет.", needTitle: "Напишите название", badLink: "Ссылка должна начинаться с https://", long: "Ссылка слишком длинная", fail: "Не удалось. Проверьте права или связь." },
    ua: { tab: "Матеріали", add: "Додати матеріал", edit: "Змінити", title: "Назва", section: "Розділ (наприклад: уроки, для вчителів)", text: "План проведення", link: "Посилання (https://…)", who: "Хто побачить", team: "Команда відділу", all: "Уся громада", save: "Зберегти", del: "Видалити", delAsk: "Видалити матеріал?", open: "Відкрити", inDrive: "Не відкривається? Відкрити в Google Диску", v_simple: "Простий", v_word: "Word (з оформленням)", v_google: "Google", studio: "Відкрити Біблійну студію", empty: "Матеріалів поки немає.", needTitle: "Напишіть назву", badLink: "Посилання має починатися з https://", long: "Посилання задовге", fail: "Не вдалося. Перевірте права або зв'язок." },
  };
  const tx = (k) => L[lang()][k];
  const esc = (s) => escapeHtml(String(s == null ? "" : s));
  // файл с Google Диска/Документов показываем внутри приложения: ссылка из приложения Диск на Android спрашивает аккаунт
  const fileId = (u) => {
    const x = /^https:\/\/drive\.google\.com\/file\/(?:u\/\d+\/)?d\/([\w-]+)/.exec(u || "") || /^https:\/\/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([\w-]+)/.exec(u || "");
    return x ? x[1] : "";
  };
  // варианты просмотра файла внутри приложения (сохраняют оформление по-разному)
  function viewers(u) {
    const id = fileId(u);
    if (id) {
      const dl = "https://drive.google.com/uc?export=download&id=" + id;
      return [
        { k: "simple", src: "https://docs.google.com/viewer?embedded=true&url=" + encodeURIComponent(dl) },
        { k: "word", src: "https://view.officeapps.live.com/op/embed.aspx?src=" + encodeURIComponent(dl) },
        { k: "google", src: "https://drive.google.com/file/d/" + id + "/preview" },
      ];
    }
    const x = /^https:\/\/docs\.google\.com\/(document|spreadsheets|presentation)\/(?:u\/\d+\/)?d\/([\w-]+)/.exec(u || "");
    if (!x) return [];
    const google = { k: "google", src: `https://docs.google.com/${x[1]}/d/${x[2]}/preview` };
    if (x[1] !== "document") return [google];
    // документ: второй вариант показывает его движком Word; загруженный .docx (rtpof=true) открываем так сразу
    const uploaded = /[?&]rtpof=true/.test(u);
    const file = uploaded ? "https://drive.google.com/uc?export=download&id=" + x[2] : `https://docs.google.com/document/d/${x[2]}/export?format=docx`;
    const word = { k: "word", src: "https://view.officeapps.live.com/op/embed.aspx?src=" + encodeURIComponent(file) };
    return uploaded ? [word, google] : [google, word];
  }
  const embedUrl = (u) => (viewers(u)[0] || {}).src || "";
  const MAX_LINK = 300000; // ссылка из студии может быть очень длинной

  let subKey = "", unsubs = [], parts = [], editing = null;

  const active = () => typeof Cloud !== "undefined" && cloudOn() && !!Cloud.S.member && !!Cloud.S.community;
  const col = () => firebase.firestore().collection(`communities/${Cloud.S.community.id}/materials`);
  const myDepts = () => Array.from(new Set((Cloud.S.member.departments || []).concat(Cloud.S.member.teams || []))).sort();

  function all() {
    const map = {};
    parts.forEach((p) => (p || []).forEach((m) => { map[m.id] = m; }));
    return Object.values(map).sort((a, b) => b.ts - a.ts);
  }

  // вызывается после каждой отрисовки; подписки меняются вместе с человеком, ролью и командами
  function refresh() {
    const admin = active() && isAdminUser();
    const key = active() ? [Cloud.S.community.id, Cloud.S.user.uid, admin, myDepts().join()].join("|") : "";
    if (key === subKey) return;
    unsubs.forEach((f) => f());
    unsubs = []; parts = [];
    subKey = key;
    if (!key) return;
    // правила отдают только то, что человеку положено, поэтому запросы такие же узкие
    const queries = admin ? [col()] : [col().where("audience", "==", "all")].concat(myDepts().map((d) => col().where("dept", "==", d)));
    queries.forEach((q, i) => unsubs.push(q.onSnapshot((s) => {
      parts[i] = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      Notify.refresh();
      const a = document.activeElement;
      if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) return;
      if (AppState.tab === "departments" && AppState.deptSubtab === "materials") render();
    }, (e) => console.warn(e))));
  }

  function page(deptId) {
    if (!active()) return `<p class="empty-note">${tx("empty")}</p>`;
    const manage = Dept.canManage(deptId, "materials");
    const groups = {};
    all().filter((m) => m.dept === deptId).forEach((m) => (groups[m.section || ""] = groups[m.section || ""] || []).push(m));
    const isLink = (m) => /^https:\/\//i.test(m.link);
    const card = (m) => {
      const head = `<span class="mt-title">${esc(m.title)}</span><span class="mt-date">${new Date(m.ts).toLocaleDateString(lang() === "ua" ? "uk-UA" : "ru-RU", { day: "numeric", month: "short" })}${m.audience === "all" ? " · " + tx("all") : ""}</span>`;
      // только ссылка, без текста — сразу открываем её; есть текст — открываем окно с материалом
      const main = isLink(m) && !m.text && !embedUrl(m.link)
        ? `<a class="mt-main" href="${esc(m.link)}" target="_blank" rel="noopener">${head}</a>`
        : `<button type="button" class="mt-main" data-mt="view" data-id="${esc(m.id)}">${head}</button>`;
      return `
      <div class="card mt-card">
        ${main}
        ${manage ? `<button type="button" class="btn btn-ghost btn-sm mt-edit" data-mt="edit" data-id="${esc(m.id)}" aria-label="${tx("edit")}">✎</button>` : ""}
      </div>`;
    };
    const names = Object.keys(groups).sort();
    return `
      <div class="stack">
        ${manage ? `<button class="btn btn-primary btn-full" data-mt="add" data-dept="${esc(deptId)}">＋ ${tx("add")}</button>` : ""}
        ${names.length ? names.map((n) => (n ? `<h3 class="section-subtitle">${esc(n)}</h3>` : "") + groups[n].map(card).join("")).join("") : `<p class="empty-note">${tx("empty")}</p>`}
      </div>`;
  }

  function view(item) {
    const vs = viewers(item.link);
    const src = vs.length ? vs[0].src : "";
    const frame = src ? `<iframe class="mt-frame" src="${esc(src)}" allow="autoplay; fullscreen" loading="lazy"></iframe>
        ${vs.length > 1 ? `<div class="mt-modes">${vs.map((v, n) => `<button type="button" class="mt-mode ${n ? "" : "on"}" data-mt="vw" data-src="${esc(v.src)}">${tx("v_" + v.k)}</button>`).join("")}</div>` : ""}
        <p class="hint-text mt-fallback"><a href="${esc(item.link)}" target="_blank" rel="noopener">${tx("inDrive")}</a></p>` : "";
    openModal(`
      <h2 class="modal-title">${esc(item.title)}</h2>
      <div class="form-stack">
        ${item.text ? `<p class="mt-text">${esc(item.text)}</p>` : ""}
        ${frame}
        ${!src && /^https:\/\//i.test(item.link) ? `<a class="btn btn-primary btn-full" href="${esc(item.link)}" target="_blank" rel="noopener">${tx("open")}</a>` : ""}
      </div>`);
    const sheet = document.querySelector("#modal-root .modal-sheet");
    if (sheet) sheet.classList.add("mt-full"); // окно материала — на весь экран
  }

  function form(deptId, item) {
    editing = { id: item && item.id, dept: deptId };
    const m = item || { title: "", section: "", text: "", link: "", audience: "team" };
    const sections = Array.from(new Set(all().filter((x) => x.dept === deptId && x.section).map((x) => x.section)));
    openModal(`
      <h2 class="modal-title">${item ? tx("edit") : tx("add")}</h2>
      <div class="form-stack">
        <input class="input" id="mt-title" maxlength="150" placeholder="${tx("title")}" value="${esc(m.title)}">
        <input class="input" id="mt-section" maxlength="60" list="mt-sections" placeholder="${tx("section")}" value="${esc(m.section)}">
        <datalist id="mt-sections">${sections.map((s) => `<option value="${esc(s)}">`).join("")}</datalist>
        <textarea class="input" id="mt-text" rows="5" maxlength="10000" placeholder="${tx("text")}">${esc(m.text)}</textarea>
        <input class="input" id="mt-link" type="url" placeholder="${tx("link")}" value="${esc(m.link)}">
        ${Drive.block(deptId)}
        <label>${tx("who")}<select class="input" id="mt-audience">
          <option value="team">${tx("team")}</option>
          <option value="all"${m.audience === "all" ? " selected" : ""}>${tx("all")}</option>
        </select></label>
        <button class="btn btn-primary btn-full" data-mt="save">${tx("save")}</button>
        ${item ? `<button class="btn btn-ghost btn-full" data-mt="del" data-id="${esc(item.id)}">${tx("del")}</button>` : ""}
      </div>`);
  }

  async function save(btn) {
    const val = (id) => document.getElementById(id).value.trim();
    const data = { dept: editing.dept, title: val("mt-title"), section: val("mt-section"), text: val("mt-text"), link: val("mt-link"), audience: val("mt-audience"), by: Cloud.S.user.uid, ts: Date.now() };
    if (!data.title) { toast(tx("needTitle")); return; }
    if (data.link && !/^https:\/\//i.test(data.link)) { toast(tx("badLink")); return; }
    if (data.link.length > MAX_LINK) { toast(tx("long")); return; }
    const old = editing.id && all().find((x) => x.id === editing.id);
    if (old) data.ts = old.ts; // правка не поднимает материал как новый
    btn.disabled = true;
    try {
      if (editing.id) await col().doc(editing.id).set(data);
      else await col().add(data);
      closeModal();
      render();
    } catch (e) { console.warn(e); btn.disabled = false; toast(tx("fail")); }
  }

  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest && ev.target.closest("[data-mt]");
    if (!b) return;
    const item = all().find((x) => x.id === b.dataset.id);
    if (b.dataset.mt === "add") form(b.dataset.dept);
    else if (b.dataset.mt === "view" && item) view(item);
    else if (b.dataset.mt === "vw") {
      const fr = document.querySelector(".mt-frame");
      if (fr) fr.src = b.dataset.src;
      document.querySelectorAll(".mt-mode").forEach((x) => x.classList.toggle("on", x === b));
    }
    else if (b.dataset.mt === "edit" && item) form(item.dept, item);
    else if (b.dataset.mt === "save") await save(b);
    else if (b.dataset.mt === "del" && item && confirm(tx("delAsk"))) {
      try { await col().doc(item.id).delete(); closeModal(); } catch (e) { console.warn(e); toast(tx("fail")); }
    }
  });

  return { refresh, page, all, label: () => tx("tab") };
})();
