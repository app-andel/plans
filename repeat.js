/* =========================================================================
   repeat.js — повторяющиеся мероприятия.
   Поля события: repeat (none|weekly|monthly), interval, weekdays (0=вс),
   monthMode (date|weekday), nth (1..4, -1 = последняя неделя), weekday, until.
   Поле date — дата начала.
   ========================================================================= */
const Repeat = (function () {
  const L = {
    ru: {
      label: "Повторение", none: "Не повторять", weekly: "По неделям", monthly: "По месяцам",
      days: "Дни недели", everyW: "Как часто (недели)", everyM: "Как часто (месяцы)",
      mode: "Когда в месяце", byDate: "В то же число", byWeekday: "В определённый день недели",
      nth: "Какой по счёту", day: "День недели", until: "Повторять до (можно оставить пустым)",
      next: "Следующие даты", week: "Каждую неделю", weeks: "Раз в {n} нед.", month: "Каждый месяц", months: "Раз в {n} мес.",
      onDate: "{d}-го числа", to: "до", pickDay: "Выберите хотя бы один день недели", badUntil: "Дата окончания раньше даты начала",
      names: ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"],
      short: ["вс", "пн", "вт", "ср", "чт", "пт", "сб"], gender: "nmmfmff",
      ord: { m: ["первый", "второй", "третий", "четвёртый", "последний"], f: ["первая", "вторая", "третья", "четвёртая", "последняя"], n: ["первое", "второе", "третье", "четвёртое", "последнее"] },
      nthList: ["Первый", "Второй", "Третий", "Четвёртый", "Последний"],
    },
    ua: {
      label: "Повторення", none: "Не повторювати", weekly: "По тижнях", monthly: "По місяцях",
      days: "Дні тижня", everyW: "Як часто (тижні)", everyM: "Як часто (місяці)",
      mode: "Коли в місяці", byDate: "Того самого числа", byWeekday: "У певний день тижня",
      nth: "Який за рахунком", day: "День тижня", until: "Повторювати до (можна залишити порожнім)",
      next: "Наступні дати", week: "Щотижня", weeks: "Раз на {n} тиж.", month: "Щомісяця", months: "Раз на {n} міс.",
      onDate: "{d}-го числа", to: "до", pickDay: "Оберіть хоча б один день тижня", badUntil: "Дата завершення раніше дати початку",
      names: ["неділя", "понеділок", "вівторок", "середа", "четвер", "п'ятниця", "субота"],
      short: ["нд", "пн", "вт", "ср", "чт", "пт", "сб"], gender: "fmmfmff",
      ord: { m: ["перший", "другий", "третій", "четвертий", "останній"], f: ["перша", "друга", "третя", "четверта", "остання"], n: ["перше", "друге", "третє", "четверте", "останнє"] },
      nthList: ["Перший", "Другий", "Третій", "Четвертий", "Останній"],
    },
  };
  const tx = () => L[lang()];
  const ORDER = [1, 2, 3, 4, 5, 6, 0]; // неделя начинается с понедельника
  const NTH = [1, 2, 3, 4, -1];
  const DAY = 864e5;

  // даты считаем в UTC, чтобы переход на летнее время не сдвигал дни
  const parse = (s) => new Date(s + "T00:00:00Z");
  const iso = (d) => d.toISOString().slice(0, 10);
  const monday = (d) => d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY;
  const isRepeating = (e) => e.repeat === "weekly" || e.repeat === "monthly";

  function matches(e, start, d) {
    const every = Number(e.interval) || 1;
    if (e.repeat === "weekly") {
      const days = e.weekdays && e.weekdays.length ? e.weekdays.map(Number) : [start.getUTCDay()];
      return days.includes(d.getUTCDay()) && Math.round((monday(d) - monday(start)) / (7 * DAY)) % every === 0;
    }
    const months = (d.getUTCFullYear() - start.getUTCFullYear()) * 12 + d.getUTCMonth() - start.getUTCMonth();
    if (months % every !== 0) return false;
    if (e.monthMode !== "weekday") return d.getUTCDate() === start.getUTCDate();
    if (d.getUTCDay() !== Number(e.weekday)) return false;
    return Number(e.nth) === -1
      ? new Date(d.getTime() + 7 * DAY).getUTCMonth() !== d.getUTCMonth()
      : Math.ceil(d.getUTCDate() / 7) === Number(e.nth);
  }

  // даты повторений начиная с fromIso
  function dates(e, fromIso, count) {
    const out = [];
    const start = parse(e.date);
    if (isNaN(start)) return out;
    let d = new Date(Math.max(start.getTime(), parse(fromIso).getTime()));
    for (let i = 0; i < 1900 && out.length < count; i++, d = new Date(d.getTime() + DAY)) {
      if (e.until && iso(d) > e.until) break;
      if (matches(e, start, d)) out.push(iso(d));
    }
    return out;
  }

  const localIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  // ближайшая дата; сегодняшняя остаётся ещё 2 часа после начала
  function current(e, now = new Date()) {
    if (!isRepeating(e)) return e.date;
    const limit = new Date(now.getTime() - 2 * 36e5);
    const found = dates(e, localIso(limit), 2)
      .find((d) => new Date(`${d}T${e.time || "23:59"}`) >= limit);
    if (found) return found;
    // серия закончилась — показываем последнюю дату
    const past = e.until ? dates(e, e.date, 1900).filter((d) => d <= e.until) : [];
    return past.length ? past[past.length - 1] : e.date;
  }

  function summary(e) {
    if (!isRepeating(e)) return "";
    const x = tx(), n = Number(e.interval) || 1;
    let text;
    if (e.repeat === "weekly") {
      const days = e.weekdays && e.weekdays.length ? e.weekdays.map(Number) : [parse(e.date).getUTCDay()];
      text = (n === 1 ? x.week : x.weeks.replace("{n}", n)) + ": " + ORDER.filter((i) => days.includes(i)).map((i) => x.names[i]).join(", ");
    } else {
      text = (n === 1 ? x.month : x.months.replace("{n}", n)) + ": ";
      if (e.monthMode === "weekday") {
        const wd = Number(e.weekday);
        text += x.ord[x.gender[wd]][NTH.indexOf(Number(e.nth))] + " " + x.names[wd];
      } else text += x.onDate.replace("{d}", parse(e.date).getUTCDate());
    }
    return text + (e.until ? ` · ${x.to} ${formatDateHuman(e.until)}` : "");
  }

  function cardInfo(e, shownDate) {
    if (!isRepeating(e)) return "";
    const later = dates(e, shownDate, 5).slice(1);
    return `
      <p class="event-meta">🔁 ${summary(e)}</p>
      ${later.length ? `<details class="participants-details"><summary>${tx().next}</summary>
        <ul class="participants-list">${later.map((d) => `<li>${formatDateHuman(d)}</li>`).join("")}</ul></details>` : ""}`;
  }

  /* ---- настройки в формах ---- */
  function fields(e) {
    const x = tx();
    const start = e.date ? parse(e.date) : null;
    const days = (e.weekdays || []).map(Number);
    const opt = (v, text, cur) => `<option value="${v}" ${String(v) === String(cur) ? "selected" : ""}>${text}</option>`;
    const mode = e.repeat || "none";
    return `
      <label>${x.label}<select class="input" id="rp-mode">
        ${["none", "weekly", "monthly"].map((v) => opt(v, x[v], mode)).join("")}
      </select></label>
      <div id="rp-common" ${mode === "none" ? "hidden" : ""}>
        <label><span id="rp-every-label">${mode === "monthly" ? x.everyM : x.everyW}</span><select class="input" id="rp-interval">
          ${[1, 2, 3, 4, 6, 12].map((v) => opt(v, v, e.interval || 1)).join("")}
        </select></label>
        <div id="rp-weekly" ${mode === "weekly" ? "" : "hidden"}>
          <p class="hint-text">${x.days}</p>
          <div class="chips-row">
            ${ORDER.map((i) => `<label class="chip"><input type="checkbox" class="rp-day" value="${i}" ${days.includes(i) ? "checked" : ""}> ${x.short[i]}</label>`).join("")}
          </div>
        </div>
        <div id="rp-monthly" ${mode === "monthly" ? "" : "hidden"}>
          <label>${x.mode}<select class="input" id="rp-month-mode">
            ${opt("date", x.byDate, e.monthMode || "date")}${opt("weekday", x.byWeekday, e.monthMode)}
          </select></label>
          <div id="rp-nth-box" ${e.monthMode === "weekday" ? "" : "hidden"}>
            <label>${x.nth}<select class="input" id="rp-nth">${NTH.map((v, i) => opt(v, x.nthList[i], e.nth || 1)).join("")}</select></label>
            <label>${x.day}<select class="input" id="rp-weekday">${ORDER.map((i) => opt(i, x.names[i], e.weekday != null && e.weekday !== "" ? e.weekday : start ? start.getUTCDay() : 6)).join("")}</select></label>
          </div>
        </div>
        <label>${x.until}<input class="input" type="date" id="rp-until" value="${escapeHtml(e.until || "")}"></label>
      </div>`;
  }

  // возвращает null, если настройка заполнена неверно
  function read(startDate) {
    const val = (id) => document.getElementById(id).value;
    const repeat = val("rp-mode");
    const weekdays = [...document.querySelectorAll(".rp-day:checked")].map((c) => Number(c.value));
    const until = repeat === "none" ? "" : val("rp-until");
    if (repeat === "weekly" && !weekdays.length) { toast(tx().pickDay); return null; }
    if (until && until < startDate) { toast(tx().badUntil); return null; }
    return {
      repeat, until, weekdays, interval: Number(val("rp-interval")),
      monthMode: val("rp-month-mode"), nth: Number(val("rp-nth")), weekday: Number(val("rp-weekday")),
    };
  }

  document.addEventListener("change", (ev) => {
    const { id, value } = ev.target;
    const show = (box, on) => { document.getElementById(box).hidden = !on; };
    if (id === "rp-mode") {
      show("rp-common", value !== "none");
      show("rp-weekly", value === "weekly");
      show("rp-monthly", value === "monthly");
      document.getElementById("rp-every-label").textContent = value === "monthly" ? tx().everyM : tx().everyW;
    }
    if (id === "rp-month-mode") show("rp-nth-box", value === "weekday");
  });

  return { current, dates, summary, cardInfo, fields, read, isRepeating };
})();
