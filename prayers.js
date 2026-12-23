/* =========================================================================
   prayers.js — молитвенные просьбы с уведомлением внутри приложения.
   Облако: communities/{cid}/prayers/{id}. Демо: localStorage.
   audience: "all" — вся община, "team" — служители и руководство.
   ========================================================================= */
const Prayers = (function () {
  const TEAM = ["volunteer", "leader", "secretary", "admin", "owner", "pastor", "presbyter"];
  const DAYS = 30; // сколько дней просьба видна в списке
  const SEEN_KEY = "church_app_prayers_seen_v1";
  const L = {
    ru: { title: "Молитвенные нужды", text: "О чём помолиться?", who: "Кто увидит просьбу", all: "Вся община", team: "Только служители и руководство",
      fresh: "Просят о молитве", pray: "❤️", anon: "Отправить анонимно (без имени)", anonName: "Аноним", later: "Позже", empty: "Пока нет молитвенных нужд.",
      sent: "Просьба отправлена", login: "Войдите в общину, чтобы отправить просьбу", fill: "Напишите, о чём помолиться",
      del: "Удалить", sure: "Удалить просьбу?", fail: "Не удалось. Попробуйте ещё раз.", mine: "Ваша просьба" },
    ua: { title: "Молитовні потреби", text: "Про що помолитися?", who: "Хто побачить прохання", all: "Уся громада", team: "Лише служителі та керівництво",
      fresh: "Просять про молитву", pray: "❤️", anon: "Надіслати анонімно (без імені)", anonName: "Анонім", later: "Пізніше", empty: "Поки немає молитовних потреб.",
      sent: "Прохання надіслано", login: "Увійдіть до громади, щоб надіслати прохання", fill: "Напишіть, про що помолитися",
      del: "Видалити", sure: "Видалити прохання?", fail: "Не вдалося. Спробуйте ще раз.", mine: "Ваше прохання" },
  };
  const tx = (k) => L[lang()][k];
  let cloud = {}, unsubs = [];

  const me = () => currentUser();
  const isMember = () => me().role !== "guest" && (!cloudOn() || !!Cloud.S.member);
  const col = () => firebase.firestore().collection(`communities/${Cloud.S.community.id}/prayers`);
  const canSee = (p) => p.audience === "all" || p.uid === me().id || TEAM.includes(me().role);

  function list() {
    if (!isMember()) return [];
    const all = cloudOn() ? Object.values(cloud) : Data.get().prayerRequests.filter((p) => p.audience);
    const from = Date.now() - DAYS * 864e5;
    return all.filter((p) => canSee(p) && p.created >= from).sort((a, b) => b.created - a.created);
  }
  const waiting = () => list().filter((p) => p.uid !== me().id && !p.praying.includes(me().id));

  /* ---- облако ---- */
  function clear() {
    unsubs.forEach((f) => f());
    unsubs = [];
    cloud = {};
  }
  function watch(cid, role) {
    clear();
    if (!role) return;
    const ref = firebase.firestore().collection(`communities/${cid}/prayers`);
    // правила Firestore разрешают рядовому участнику только общие и свои просьбы
    const queries = TEAM.includes(role)
      ? [ref]
      : [ref.where("audience", "==", "all"), ref.where("uid", "==", firebase.auth().currentUser.uid)];
    const parts = [];
    queries.forEach((q, i) => {
      unsubs.push(q.onSnapshot((s) => {
        parts[i] = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
        cloud = {};
        parts.forEach((part) => (part || []).forEach((p) => { cloud[p.id] = p; }));
        const a = document.activeElement;
        if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) return;
        render();
      }, (e) => console.warn(e)));
    });
  }

  /* ---- интерфейс ---- */
  const heart = (p) => (p.praying.includes(me().id) ? "❤️" : "🤍");
  function card(p) {
    const mine = p.uid === me().id;
    const done = p.praying.includes(me().id);
    const who = p.name ? escapeHtml(tr(p.name)) : tx("anonName");
    return `
      <div class="card announcement-card">
        <p class="ann-title">${mine ? tx("mine") + (p.name ? "" : " · " + tx("anonName")) : who}</p>
        <p class="ann-text">${escapeHtml(p.text)}</p>
        <p class="ann-meta">${formatDateHuman(new Date(p.created).toLocaleDateString("sv"))} · ${tx(p.audience)}</p>
        <div class="row-buttons">
          ${mine
            ? `<span class="event-count">❤️ ${p.praying.length}</span>`
            : `<button class="btn btn-sm ${done ? "btn-primary" : "btn-ghost"}" data-action="pr-pray" data-id="${escapeHtml(p.id)}" aria-pressed="${done}">${heart(p)} ${p.praying.length}</button>`}
          ${mine || isAdminUser() ? `<button class="btn btn-ghost btn-sm" data-action="pr-del" data-id="${escapeHtml(p.id)}">${tx("del")}</button>` : ""}
        </div>
      </div>`;
  }

  function block() {
    if (!isMember()) return "";
    const items = list();
    if (!items.length) return ""; // без просьб блок на главной не показываем
    return `
      <section>
        <h2 class="section-title">${tx("title")}</h2>
        <div class="stack">${items.map(card).join("")}</div>
      </section>`;
  }

  function openForm() {
    if (!isMember()) { toast(tx("login")); return; }
    openModal(`
      <h2 class="modal-title">${t("prayerRequest")}</h2>
      <div class="form-stack">
        <textarea class="input" id="pr-text" maxlength="1000" placeholder="${tx("text")}"></textarea>
        <label>${tx("who")}<select class="input" id="pr-audience">
          <option value="team">${tx("team")}</option>
          <option value="all">${tx("all")}</option>
        </select></label>
        <label class="checkbox-row"><input type="checkbox" id="pr-anon"> ${tx("anon")}</label>
        <button class="btn btn-primary btn-full" data-action="pr-send">${t("send")}</button>
      </div>`);
  }

  /* ---- всплывающее уведомление ---- */
  const seen = () => {
    try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || []; } catch (e) { return []; }
  };
  function notify() {
    if (document.getElementById("modal-root").innerHTML) return;
    const a = document.activeElement;
    if (a && ["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName)) return;
    const shownList = seen();
    const p = waiting().find((x) => !shownList.includes(me().id + ":" + x.id));
    if (!p) return;
    localStorage.setItem(SEEN_KEY, JSON.stringify(shownList.concat(me().id + ":" + p.id).slice(-500)));
    openModal(`
      <div class="prayer-popup">
        <div class="prayer-popup-icon">🙏</div>
        <h2 class="modal-title">${tx("fresh")}</h2>
        <p class="modal-sub">${p.name ? escapeHtml(tr(p.name)) : tx("anonName")}</p>
        <p class="prayer-popup-text">${escapeHtml(p.text)}</p>
        <button class="btn btn-primary btn-full" data-action="pr-pray" data-id="${escapeHtml(p.id)}" data-popup="1">${tx("pray")}</button>
        <button class="btn btn-ghost btn-full" data-action="pr-later">${tx("later")}</button>
      </div>`);
  }

  // вызывается после каждой отрисовки: счётчик на «Главной» и новое уведомление
  function refresh() {
    const btn = document.querySelector('.nav-btn[data-tab="home"]');
    let badge = btn.querySelector(".nav-badge");
    const n = waiting().length;
    if (!badge) { badge = document.createElement("span"); badge.className = "nav-badge"; btn.appendChild(badge); }
    badge.textContent = n;
    badge.hidden = !n;
    if (window.Badge) Badge.update();
    setTimeout(notify, 0);
  }

  /* ---- действия ---- */
  async function send() {
    const text = document.getElementById("pr-text").value.trim();
    if (!text) { toast(tx("fill")); return; }
    if (!isMember()) return;
    const item = {
      uid: me().id, name: document.getElementById("pr-anon").checked ? "" : (me().name || "—").slice(0, 90), text: text.slice(0, 1000),
      audience: document.getElementById("pr-audience").value, created: Date.now(), praying: [],
    };
    if (cloudOn()) await col().add(item);
    else { Data.get().prayerRequests.push(Object.assign({ id: Data.uid("pr") }, item)); Data.save(); }
    closeModal();
    toast(tx("sent"));
    render();
  }

  // сердечко: нажал — поставил, нажал ещё раз — убрал; имена не показываются никому
  async function pray(id) {
    const FV = firebase.firestore.FieldValue;
    if (cloudOn()) {
      const p = cloud[id];
      const done = p && p.praying.includes(me().id);
      await col().doc(id).update({ praying: done ? FV.arrayRemove(me().id) : FV.arrayUnion(me().id) });
    } else {
      const p = Data.get().prayerRequests.find((x) => x.id === id);
      if (p) p.praying = p.praying.includes(me().id) ? p.praying.filter((x) => x !== me().id) : p.praying.concat(me().id);
      Data.save();
    }
  }

  async function remove(id) {
    if (cloudOn()) await col().doc(id).delete();
    else {
      const d = Data.get();
      d.prayerRequests = d.prayerRequests.filter((x) => x.id !== id);
      Data.save();
    }
  }

  document.addEventListener("click", async function (ev) {
    const el = ev.target.closest('[data-action^="pr-"]');
    if (!el) return;
    const { action, id, popup } = el.dataset;
    try {
      if (action === "pr-later") { closeModal(); notify(); }
      else if (action === "pr-send") {
        el.disabled = true;
        try { await send(); } finally { el.disabled = false; }
      } else if (action === "pr-pray") {
        await pray(id);
        if (popup) closeModal();
        render();
      } else if (action === "pr-del" && confirm(tx("sure"))) {
        await remove(id);
        render();
      }
    } catch (e) {
      console.warn(e);
      toast(tx("fail"));
    }
  });

  return { watch, clear, block, openForm, refresh, waiting, count: () => waiting().length };
})();
