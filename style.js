/* style.js — переключение оформления приложения (раздел «Дизайн»).
   Выбор хранится в документе общины (labels.style) и виден всем участникам. */
const Style = (function () {
  const KEY = "church_app_style_v1";
  const IDS = ["classic", "andel"];
  const L = {
    ru: { title: "Оформление", hint: "Выбранный вариант увидят все участники общины.", classic: "Обычное", andel: "Небо и крест", saved: "Оформление изменено", fail: "Не удалось сохранить" },
    ua: { title: "Оформлення", hint: "Обраний варіант побачать усі учасники громади.", classic: "Звичайне", andel: "Небо і хрест", saved: "Оформлення змінено", fail: "Не вдалося зберегти" },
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

  document.addEventListener("click", async (ev) => {
    const el = ev.target.closest('[data-action^="style-"]');
    if (!el) return;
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
  // насколько поднять фото главной, чтобы оно начиналось от самого верха (высота шапки зависит от телефона)
  function lift() {
    const img = document.querySelector("#main-content .photo-cover img");
    if (img) document.documentElement.style.setProperty("--cover-img", `url("${img.getAttribute("src")}")`);
    const c = document.querySelector("#main-content .photo-cover:not(.photo-add)");
    if (!c || current() !== "andel") return;
    const top = c.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(c).marginTop);
    document.documentElement.style.setProperty("--cover-lift", top + "px");
  }
  const main = document.getElementById("main-content");
  if (main) new MutationObserver(lift).observe(main, { childList: true });
  window.addEventListener("resize", lift);

  return { sync, block };
})();
