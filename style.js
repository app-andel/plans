/* style.js — переключение оформления приложения (раздел «Дизайн»).
   Выбор хранится в документе общины (labels.style) и виден всем участникам. */
const Style = (function () {
  const KEY = "church_app_style_v1";
  const IDS = ["classic", "andel"];
  const L = {
    ru: { title: "Оформление", hint: "Выбранный вариант увидят все участники общины.", classic: "Обычное", andel: "Небо и крест", saved: "Оформление изменено", fail: "Не удалось сохранить",
      duty: "Расписание служений", calendar: "Календарь", departments: "Наши отделы", team: "Чаты" },
    ua: { title: "Оформлення", hint: "Обраний варіант побачать усі учасники громади.", classic: "Звичайне", andel: "Небо і хрест", saved: "Оформлення змінено", fail: "Не вдалося зберегти",
      duty: "Розклад служінь", calendar: "Календар", departments: "Наші відділи", team: "Чати" },
  };
  const tx = (k) => (L[Data.get().settings.language] || L.ru)[k];
  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const keep = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* не страшно */ } };

  function current() {
    const c = cloudOn() && Cloud.S.community;
    const v = c ? ((c.labels || {}).style || "classic") : read();
    return IDS.includes(v) ? v : "classic";
  }
  function sync() {
    const v = current();
    document.documentElement.dataset.style = v;
    keep(v);
  }
  const canChange = () => !cloudOn() || !!(Cloud.S.member && effRole(Cloud.S.member.role) === "owner");

  function block() {
    if (!canChange()) return "";
    const now = current();
    return `
      <h3 class="section-subtitle">${tx("title")}</h3>
      <p class="hint-text">${tx("hint")}</p>
      <div class="style-pick">
        ${IDS.map((id) => `<button type="button" class="style-opt ${id === now ? "active" : ""}" data-action="style-set" data-style-id="${id}" aria-pressed="${id === now}">
          <span class="style-swatch style-swatch-${id}"></span>${tx(id)}</button>`).join("")}
      </div>`;
  }

  // крупные кнопки на главной (только в новом оформлении); скрытые разделы не показываем
  function tiles() {
    if (current() !== "andel") return "";
    const list = ["duty", "calendar", "departments", "team"].filter((tab) => {
      const b = document.querySelector(`.nav-btn[data-tab="${tab}"]`);
      return b && !b.hidden;
    });
    return `<div class="style-tiles">${list.map((tab) => `
      <button type="button" class="style-tile" data-action="style-go" data-go="${tab}">
        ${document.querySelector(`.nav-btn[data-tab="${tab}"] svg`).outerHTML}<span>${tx(tab)}</span>
      </button>`).join("")}</div>`;
  }

  document.addEventListener("click", async (ev) => {
    const el = ev.target.closest('[data-action^="style-"]');
    if (!el) return;
    if (el.dataset.action === "style-go") {
      document.querySelector(`.nav-btn[data-tab="${el.dataset.go}"]`).click();
      return;
    }
    const id = el.dataset.styleId;
    if (!canChange() || !IDS.includes(id)) return;
    try {
      if (cloudOn()) await firebase.firestore().doc("communities/" + Cloud.S.community.id).update({ "labels.style": id });
      else keep(id);
      document.documentElement.dataset.style = id;
      keep(id);
      document.querySelectorAll(".style-opt").forEach((b) => {
        b.classList.toggle("active", b.dataset.styleId === id);
        b.setAttribute("aria-pressed", b.dataset.styleId === id);
      });
      render();
      toast(tx("saved"));
    } catch (e) { console.warn(e); toast(tx("fail")); }
  });

  // сразу при открытии — последний выбранный вариант, без мигания
  document.documentElement.dataset.style = IDS.includes(read()) ? read() : "classic";
  return { sync, block, tiles };
})();
