/* =========================================================================
   back.js — жест/кнопка «назад»: закрывает открытое окно или возвращает на
   предыдущий экран (на то же место прокрутки), а не выходит из приложения.
   ========================================================================= */
(function () {
  const DEPTH = 6;                 // запас шагов в истории браузера
  const main = document.getElementById("main-content");
  const screens = [];              // где были раньше
  let restoring = false, leaving = false, lastY = 0;

  const snap = () => ({ tab: AppState.tab, dept: AppState.activeDepartment, sub: AppState.deptSubtab });
  const same = (a, b) => a.tab === b.tab && a.dept === b.dept;
  let current = snap();

  window.addEventListener("scroll", () => { lastY = window.scrollY; }, { passive: true });

  new MutationObserver(() => {
    const next = snap();
    if (!same(current, next) && !restoring) {
      screens.push(Object.assign(current, { y: lastY }));
      if (screens.length > 30) screens.shift();
    }
    current = next;
  }).observe(main, { childList: true });

  // браузер засчитывает записи в истории только после касания, поэтому пополняем запас при нажатиях
  const depth = () => (history.state && history.state.back) || 0;
  function arm() {
    for (let d = depth() + 1; d <= DEPTH; d++) history.pushState({ back: d }, "");
  }
  document.addEventListener("click", arm, true);
  document.addEventListener("keydown", arm, true);

  const press = (selector) => {
    const b = Array.from(document.querySelectorAll(selector)).find((x) => x.getClientRects().length);
    if (b) b.click();
    return !!b;
  };

  // один шаг назад; false — возвращаться некуда
  function step() {
    if (document.getElementById("ac-lock")) return false;
    const menu = document.querySelector(".msg-menu-back");
    if (menu) { menu.remove(); return true; }
    if (document.getElementById("modal-overlay")) {
      if (!press('#modal-overlay .sp-back, #modal-overlay [data-action="adm-tab"].btn-full')) closeModal();
      return true;
    }
    restoring = true;
    // сначала кнопки «назад» внутри самого экрана (чат, группа и т. п.)
    let done = press('#main-content [data-an="people"]') || press('#main-content [data-cl="back"], #main-content [data-cl="list"], #main-content [data-gr="back"], #main-content .sp-back');
    if (!done) {
      let prev = screens.pop();
      while (prev && same(prev, snap())) prev = screens.pop();
      if (!prev && (AppState.tab !== "home" || AppState.activeDepartment)) prev = { tab: "home", dept: null, sub: AppState.deptSubtab, y: 0 };
      if (prev) {
        AppState.tab = prev.tab; AppState.activeDepartment = prev.dept; AppState.deptSubtab = prev.sub;
        render();
        window.scrollTo(0, prev.y);
        done = true;
      }
    }
    setTimeout(() => {
      restoring = false;
      current = snap();
      while (screens.length && same(screens[screens.length - 1], current)) screens.pop();
    }, 0);
    return done;
  }

  // свайп вправо по открытому чату — назад к списку (на iPhone нет системного жеста в приложении)
  let from = null;
  main.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    from = e.touches.length === 1 && !e.target.closest("input, textarea, select, .pv-peers") ? { x: t.clientX, y: t.clientY, at: Date.now() } : null;
  }, { passive: true });
  main.addEventListener("touchcancel", () => { from = null; }, { passive: true });
  main.addEventListener("touchend", (e) => {
    const s = from, t = e.changedTouches[0];
    from = null;
    if (!s || Date.now() - s.at > 600 || t.clientX - s.x < 80 || Math.abs(t.clientY - s.y) > 50) return;
    if (document.getElementById("modal-overlay") || !main.querySelector(".th-chat, #an-root, .cl-back")) return;
    press('#main-content [data-an="people"]') || press('#main-content [data-cl="back"], #main-content [data-cl="list"]');
  }, { passive: true });

  window.addEventListener("popstate", () => {
    if (leaving) { leaving = false; return; }
    if (step()) return;
    toast(lang() === "ua" ? "Ще раз «назад», щоб вийти" : "Ещё раз «назад», чтобы выйти");
    if (depth()) { leaving = true; history.go(-depth()); }
  });
})();
