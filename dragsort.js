/* =========================================================================
   dragsort.js — перестановка пунктов плана: долгое нажатие и перетаскивание.
   Контейнер [data-sortable], части [data-part], пункты [data-drag].
   После перемещения контейнер получает событие "plansort" с новым порядком.
   ========================================================================= */
(function () {
  let st = null, muteUntil = 0;

  function start(target, x, y) {
    const el = target.closest && target.closest("[data-drag]");
    const box = el && el.closest("[data-sortable]");
    if (!box) return;
    cancel();
    st = { el, box, x, y, cy: y, on: false, moved: false, before: order(box) };
    st.timer = setTimeout(() => {
      if (!st || !st.el.isConnected) return;
      st.on = true;
      st.el.classList.add("pl-dragging");
      if (navigator.vibrate) navigator.vibrate(30);
      st.scroll = setInterval(autoScroll, 16);
    }, 350);
  }
  const order = (box) => Array.from(box.querySelectorAll("[data-part]")).map((p) => ({
    part: p.dataset.part, ids: Array.from(p.querySelectorAll("[data-drag]")).map((i) => i.dataset.drag),
  }));

  function place(x, y) {
    const hit = document.elementFromPoint(x, y);
    if (!hit || !st.box.contains(hit)) return;
    const over = hit.closest("[data-drag]");
    if (over && over !== st.el) {
      const r = over.getBoundingClientRect();
      over.parentNode.insertBefore(st.el, y < r.top + r.height / 2 ? over : over.nextSibling);
      return;
    }
    // часть без пунктов: кладём перед кнопкой «добавить»
    const part = hit.closest("[data-part]");
    if (part && !part.querySelector("[data-drag]")) part.insertBefore(st.el, part.querySelector(".pl-add"));
  }
  function autoScroll() {
    if (!st || !st.on) return;
    const step = st.cy < 130 ? -9 : st.cy > window.innerHeight - 130 ? 9 : 0;
    if (step) { window.scrollBy(0, step); place(st.x, st.cy); }
  }
  function move(x, y, ev) {
    if (!st) return;
    if (!st.on) { if (Math.abs(x - st.x) > 10 || Math.abs(y - st.y) > 10) cancel(); return; }
    if (ev.cancelable) ev.preventDefault();
    if (!st.el.isConnected) { cancel(); return; }
    st.x = x; st.cy = y;
    place(x, y);
  }
  function cancel() {
    if (!st) return;
    clearTimeout(st.timer); clearInterval(st.scroll);
    st.el.classList.remove("pl-dragging");
    st = null;
  }
  function end(ev) {
    if (!st) return;
    const s = st;
    cancel();
    if (!s.on) return;
    // после долгого нажатия не открываем окно пункта
    muteUntil = Date.now() + 400;
    if (ev.cancelable) ev.preventDefault();
    const now = order(s.box);
    if (s.el.isConnected && JSON.stringify(now) !== JSON.stringify(s.before))
      s.box.dispatchEvent(new CustomEvent("plansort", { bubbles: true, detail: now }));
  }

  document.addEventListener("touchstart", (e) => { if (e.touches.length === 1) start(e.target, e.touches[0].clientX, e.touches[0].clientY); else cancel(); }, { passive: true });
  document.addEventListener("touchmove", (e) => move(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  document.addEventListener("touchend", end, { passive: false });
  document.addEventListener("touchcancel", () => { const was = st && st.on; cancel(); if (was) render(); });
  document.addEventListener("mousedown", (e) => { if (e.button === 0 && Date.now() > muteUntil) start(e.target, e.clientX, e.clientY); });
  document.addEventListener("mousemove", (e) => move(e.clientX, e.clientY, e));
  document.addEventListener("mouseup", end);
  document.addEventListener("contextmenu", (e) => { if (e.target.closest && e.target.closest("[data-drag]")) e.preventDefault(); });
  document.addEventListener("click", (e) => { if (Date.now() < muteUntil) { e.preventDefault(); e.stopPropagation(); } }, true);
})();
