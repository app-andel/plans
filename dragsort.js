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
    st = { el, box, x, y, cx: x, cy: y, on: false, lock: 0, before: order(box) };
    st.timer = setTimeout(lift, 260);
  }
  // «поднимаем» пункт: за пальцем летит его копия, а на месте остаётся пустое окошко
  function lift() {
    if (!st || !st.el.isConnected) return;
    const r = st.el.getBoundingClientRect(), g = st.el.cloneNode(true);
    ["data-drag", "data-action", "data-ep", "role"].forEach((a) => g.removeAttribute(a));
    g.classList.add("pl-ghost");
    g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px`;
    document.body.appendChild(g);
    document.body.classList.add("pl-sorting"); // на время переноса отключаем размытие стекла — оно тормозит
    st.el.classList.add("pl-gap");
    st.ghost = g; st.on = true;
    if (navigator.vibrate) navigator.vibrate(30);
    st.frame = requestAnimationFrame(tick);
  }
  // всё движение — один раз за кадр экрана
  function tick() {
    if (!st || !st.on) return;
    if (!st.el.isConnected) { cancel(); return; }
    const g = st.ghost.style, dy = st.cy - st.y;
    if (dy !== st.gy) { g.transform = `translate3d(0, ${dy}px, 0)`; st.gy = dy; }
    const step = st.cy < 130 ? -(130 - st.cy) / 9 : st.cy > window.innerHeight - 130 ? (st.cy - window.innerHeight + 130) / 9 : 0;
    if (step) window.scrollBy(0, Math.max(-14, Math.min(14, step)));
    // ищем место, только если палец или страница сдвинулись — в покое ничего не считаем
    const k = st.cy + "|" + st.cx + "|" + window.scrollY;
    if (k !== st.key && performance.now() > st.lock) { st.key = k; place(st.cx, st.cy); }
    st.frame = requestAnimationFrame(tick);
  }
  const order = (box) => Array.from(box.querySelectorAll("[data-part]")).map((p) => ({
    part: p.dataset.part, ids: Array.from(p.querySelectorAll("[data-drag]")).map((i) => i.dataset.drag),
  }));

  function shift(insert) {
    const items = Array.from(st.box.querySelectorAll("[data-drag]")).filter((n) => n !== st.el);
    const was = items.map((n) => n.getBoundingClientRect().top);
    insert();
    const moved = items.map((n, i) => [n, was[i] - n.getBoundingClientRect().top]).filter((m) => m[1]);
    moved.forEach(([n, dy]) => { if (n.animate) n.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 140, easing: "ease-out" }); });
    st.lock = performance.now() + 150;
    st.rects = null; st.key = null; // координаты устарели — пересчитаем при следующем шаге
  }

  // координаты пунктов и пустых частей считаем один раз (а не elementFromPoint на каждый кадр)
  function measure() {
    const box = st.box.getBoundingClientRect();
    st.sy = window.scrollY;
    st.rects = {
      box,
      items: Array.from(st.box.querySelectorAll("[data-drag]")).map((el) => { const r = el.getBoundingClientRect(); return { el, top: r.top, bottom: r.bottom }; }),
      empty: Array.from(st.box.querySelectorAll("[data-part]")).filter((p) => !p.querySelector("[data-drag]")).map((el) => { const r = el.getBoundingClientRect(); return { el, top: r.top, bottom: r.bottom }; }),
    };
  }
  function place(x, y) {
    if (!st.rects) measure();
    const R = st.rects;
    if (x < R.box.left || x > R.box.right) return;
    const yy = y + window.scrollY - st.sy; // поправка на прокрутку с момента замера
    const hit = R.items.find((i) => yy >= i.top && yy <= i.bottom);
    if (hit) {
      const over = hit.el;
      if (over === st.el) return;
      const before = yy < (hit.top + hit.bottom) / 2;
      const ref = before ? over : over.nextElementSibling;
      if (ref === st.el || (ref === st.el.nextElementSibling && over.parentNode === st.el.parentNode)) return;
      shift(() => over.parentNode.insertBefore(st.el, ref));
      return;
    }
    // часть без пунктов: кладём перед кнопкой «добавить»
    const e = R.empty.find((p) => yy >= p.top && yy <= p.bottom);
    if (e) shift(() => e.el.insertBefore(st.el, e.el.querySelector(".pl-add")));
  }
  function move(x, y, ev) {
    if (!st) return;
    if (!st.on) { if (Math.abs(x - st.x) > 10 || Math.abs(y - st.y) > 10) cancel(); return; }
    if (ev.cancelable) ev.preventDefault();
    st.cx = x; st.cy = y; // сама отрисовка — в tick()
  }
  function cancel() {
    if (!st) return;
    clearTimeout(st.timer); cancelAnimationFrame(st.frame);
    if (st.ghost) st.ghost.remove();
    document.body.classList.remove("pl-sorting");
    st.el.classList.remove("pl-gap");
    st = null;
  }
  function end(ev) {
    if (!st) return;
    const s = st;
    if (s.on && s.el.isConnected) { st.rects = null; place(s.cx, s.cy); }
    cancel();
    if (!s.on) return;
    // после долгого нажатия не открываем окно пункта
    muteUntil = Date.now() + 400;
    if (ev.cancelable) ev.preventDefault();
    const now = order(s.box);
    if (s.el.isConnected && JSON.stringify(now) !== JSON.stringify(s.before))
      s.box.dispatchEvent(new CustomEvent("plansort", { bubbles: true, detail: now }));
  }

  window.PlanDrag = {
    active: () => !!(st && st.on),
    // палец уже на пункте (ещё до «подъёма») — перерисовывать страницу нельзя
    busy: () => !!(st && st.el.isConnected),
  };

  document.addEventListener("touchstart", (e) => { if (e.touches.length === 1) start(e.target, e.touches[0].clientX, e.touches[0].clientY); else cancel(); }, { passive: true });
  document.addEventListener("touchmove", (e) => move(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  document.addEventListener("touchend", end, { passive: false });
  document.addEventListener("touchcancel", () => { const was = st && st.on; cancel(); if (was) render(); });
  document.addEventListener("mousedown", (e) => { if (e.button === 0 && Date.now() > muteUntil) start(e.target, e.clientX, e.clientY); });
  document.addEventListener("mousemove", (e) => move(e.clientX, e.clientY, e));
  document.addEventListener("mouseup", end);
  document.addEventListener("contextmenu", (e) => { if (e.target.closest && e.target.closest("[data-drag], [data-sortable]")) e.preventDefault(); });
  document.addEventListener("click", (e) => { if (Date.now() < muteUntil) { e.preventDefault(); e.stopPropagation(); } }, true);
})();
