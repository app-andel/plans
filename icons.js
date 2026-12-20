/* Единые линейные иконки вместо эмодзи (стиль как в нижнем меню).
   Заменяются только знаки в интерфейсе: тексты объявлений, сообщений и поля ввода не меняются.
   Чтобы добавить иконку: нарисуйте путь в P и впишите эмодзи в M. */
(function () {
  "use strict";
  var c = function (x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; };
  var r = function (x, y, w, h, q) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + q + '"/>'; };
  var p = function (d) { return '<path d="' + d + '"/>'; };
  var heart = "M12 20s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.4C20 15.300 12 20 12 20Z";
  var P = {
    plus: p("M12 5v14M5 12h14"),
    left: p("M15 5l-7 7 7 7"), right: p("M9 5l7 7-7 7"), up: p("M5 15l7-7 7 7"), down: p("M5 9l7 7 7-7"),
    arrow: p("M4 12h16M14 6l6 6-6 6"), external: p("M7 17 17 7M9 7h8v8"),
    close: p("M6 6l12 12M18 6 6 18"), check: p("M5 12.500l4.500 4.500L19 7"),
    checkCircle: c(12, 12, 8.500) + p("M8 12.500l2.800 2.800L16 9.500"),
    edit: p("M4 20l1-4L16 5a2.100 2.100 0 0 1 3 3L8 19l-4 1ZM14 7l3 3"),
    trash: p("M4 7h16M9 7V4.500h6V7M6 7l1 13h10l1-13M10 11v5M14 11v5"),
    gear: p("M10.3 3h3.4l.5 2.4 1.5.9 2.3-.8 1.7 3-1.8 1.6v1.8l1.8 1.6-1.7 3-2.3-.8-1.5.9-.5 2.4h-3.4l-.5-2.4-1.5-.9-2.3.8-1.7-3 1.8-1.6v-1.8L4.3 8.500l1.7-3 2.3.8 1.5-.9Z") + c(12, 11.95, 2.800),
    clock: c(12, 12, 8.500) + p("M12 7.500V12l3 2"),
    alarm: c(12, 13, 7.500) + p("M12 9.500V13l2.500 1.500M3.500 6.500 7 3.500M20.500 6.500 17 3.500"),
    hourglass: p("M7 3.500h10M7 20.500h10M8 3.500c0 5 8 6 8 8.500s-8 3.500-8 8.500M16 3.500c0 5-8 6-8 8.500s8 3.500 8 8.500"),
    calendar: r(4, 5.500, 16, 15, 2.200) + p("M4 10h16M8 3.500V7M16 3.500V7"),
    pin: p("M12 21s-6.500-5.800-6.500-11a6.500 6.500 0 0 1 13 0c0 5.200-6.500 11-6.500 11Z") + c(12, 10, 2.300),
    tack: p("M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6ZM12 15v6"),
    users: c(9, 8, 3.200) + p("M3 19.500c.9-3 3.200-4.600 6-4.600s5.100 1.600 6 4.600M16 4.900a3.200 3.200 0 0 1 0 6.100M17.500 15.200c1.9.5 3.100 1.900 3.700 4.300"),
    key: c(8, 15, 4) + p("M11 12l8.500-8.500M16 7l3 3"),
    lock: r(5, 11, 14, 9.500, 2.200) + p("M8 11V8a4 4 0 0 1 8 0v3"),
    eye: p("M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6Z") + c(12, 12, 2.800),
    heart: p(heart), heartFill: '<path fill="currentColor" d="' + heart + '"/>',
    pray: p("M12 3.500c-1 1-2 4-2.500 7L5 16l3.500 4.500L12 16V3.500ZM12 3.500c1 1 2 4 2.500 7L19 16l-3.500 4.500L12 16"),
    bulb: p("M9 17.500h6M10 20.500h4M12 3.500a6 6 0 0 0-3.500 10.900c.6.5.5 1.100.5 1.100h6s-.1-.6.500-1.100A6 6 0 0 0 12 3.500Z"),
    camera: p("M4 8h3.500L9 5.500h6L16.500 8H20v11H4V8Z") + c(12, 13, 3.200),
    image: r(3.500, 4.500, 17, 15, 2.500) + c(9, 10, 1.600) + p("M4 17l5-4 4 3 3-2.500 4.500 4"),
    video: r(3.500, 6.500, 12, 11, 2.500) + p("M15.500 10.500 20.500 7.500v9l-5-3"),
    music: p("M9 17.500V5.500l10-2v12") + c(6.500, 17.500, 2.500) + c(16.500, 15.500, 2.500),
    mail: r(3.500, 5.500, 17, 13, 2.500) + p("M4 7.500l8 6 8-6"),
    megaphone: p("M4 10v4h3l9 5V5l-9 5H4ZM19 9.500a3.500 3.500 0 0 1 0 5M8 14.500 9.500 20"),
    send: p("M20.500 3.500 10 14M20.500 3.500 14 20.500l-4-6.500-6.500-4 17-6.500Z"),
    copy: r(8.500, 8.500, 11, 12, 2.200) + p("M15.500 8.500V6a2 2 0 0 0-2-2H6.500a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"),
    repeat: p("M5 11V9.500a3 3 0 0 1 3-3h11M16 3.500l3 3-3 3M19 13v1.500a3 3 0 0 1-3 3H5M8 20.500l-3-3 3-3"),
    reset: p("M5 12a7 7 0 1 0 2-4.900M5 4v4h4"),
    building: p("M3.500 9 12 4l8.500 5H3.500ZM6 9v9M10 9v9M14 9v9M18 9v9M3.500 20h17"),
    church: p("M12 2.500v6M9.800 4.500h4.400M6 21v-8l6-4.500 6 4.500v8M10 21v-4a2 2 0 0 1 4 0v4M4 21h16"),
    home: p("M3.500 11.500 12 4l8.500 7.500M5.500 10v10h13V10M10 20v-5h4v5"),
    car: p("M5 16v-4l2-5h10l2 5v4H5ZM5 12h14M7 16v2.500M17 16v2.500"),
    palette: p("M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.500-2.200-.6-1.400.2-2.800 1.800-2.800H18a2.500 2.500 0 0 0 2.500-2.500C20.500 7.500 16.700 3.500 12 3.500Z") + c(8, 10, .6) + c(12, 7.500, .6) + c(16, 10, .6),
    star: p("M12 3.500l2.600 5.300 5.900.9-4.200 4.100 1 5.800-5.300-2.800-5.300 2.800 1-5.800-4.200-4.100 5.900-.9L12 3.500Z"),
    book: p("M12 6.500C10 5 7 4.600 4 5v13.500c3-.4 6 0 8 1.500 2-1.500 5-1.900 8-1.500V5c-3-.4-6 0-8 1.500ZM12 6.500V20"),
    flame: p("M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2.500 1.500-4 2.500-5 .2 2 1 3 2 3.500C10 9 10.500 6 12 3Z"),
    hands: p("M3 8l4-2 5 2 5-2 4 2v7l-3 1-4.500 3.500L8 16l-5-1V8ZM12 8l-3 3.500c1 1.500 3 1.500 4.500-.5l4.500 5"),
    coin: c(12, 12, 8.500) + p("M14.500 9c-.5-1-1.500-1.500-2.500-1.500-1.500 0-2.500.8-2.500 2.200 0 3 5 1.600 5 4.600 0 1.400-1 2.200-2.500 2.200-1.200 0-2.200-.6-2.700-1.600M12 6v1.500M12 16.500V18"),
    warning: p("M12 4 21 19.500H3L12 4ZM12 10v4M12 17h.01"),
    wave: p("M8 13V6.500a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8c0 4-2.500 6.500-6 6.500-3 0-4.500-2-7-6.500-.8-1.600 1.200-2.600 2.500-1L8 14"),
    chat: p("M4 5h16v11H10l-5 4v-4H4V5Z"),
    drag: p("M5 8h14M5 12h14M5 16h14"),
    cross: p("M12 3.500v17M7 9h10"),
    mic: r(9, 3.500, 6, 11, 3) + p("M6 11.500a6 6 0 0 0 12 0M12 17.500v3M9 20.500h6"),
    smile: c(12, 12, 8.500) + p("M8.500 14c.9 1.400 2 2 3.500 2s2.600-.6 3.500-2") + c(9, 10, .6) + c(15, 10, .6),
    globe: c(12, 12, 8.500) + p("M3.500 12h17M12 3.500c2.500 2.500 3.500 5.500 3.500 8.500s-1 6-3.500 8.500c-2.500-2.500-3.500-5.500-3.500-8.500s1-6 3.500-8.500Z"),
    cap: p("M2.500 9 12 4.500 21.500 9 12 13.500 2.500 9ZM6.500 11.500V16c0 1.500 2.500 3 5.500 3s5.500-1.500 5.500-3v-4.500M21.500 9v5"),
    food: p("M5 4v7a2 2 0 0 0 2 2v7.500M9 4v7a2 2 0 0 1-2 2M7 4v4M17 4c-2 1.500-3 4-3 7h3v9.500"),
    ball: c(12, 12, 8.500) + p("M3.500 12h17M12 3.500v17M6 6c3 3 3 9 0 12M18 6c-3 3-3 9 0 12"),
    laptop: r(4.500, 5, 15, 11, 2) + p("M2.500 19.500h19"),
    bell: p("M6 16v-5a6 6 0 0 1 12 0v5l1.500 2h-15L6 16ZM10 20.500a2 2 0 0 0 4 0"),
    shield: p("M12 3.500 5 6v6c0 4.500 3 7.500 7 9 4-1.500 7-4.500 7-9V6l-7-2.500Z")
  };
  var M = {
    "＋": "plus", "‹": "left", "›": "right", "▲": "up", "▼": "down", "▴": "up", "▾": "down",
    "→": "arrow", "↗": "external", "✕": "close", "✓": "check", "✔": "check", "✅": "checkCircle",
    "✏": "edit", "✎": "edit", "🗑": "trash", "⚙": "gear", "🕒": "clock", "⏰": "alarm", "⏳": "hourglass",
    "📅": "calendar", "🗓": "calendar", "📍": "pin", "📌": "tack", "👥": "users", "🔑": "key", "🔒": "lock",
    "👁": "eye", "❤": "heartFill", "🤍": "heart", "💛": "heart", "🙏": "pray", "💡": "bulb",
    "📷": "camera", "🖼": "image", "🎥": "video", "🎼": "music", "🎸": "music", "📧": "mail", "📣": "megaphone",
    "➤": "send", "📋": "copy", "🔁": "repeat", "↺": "reset", "🏛": "building", "⛪": "church", "🏠": "home",
    "🚗": "car", "🚙": "car", "🎨": "palette", "⭐": "star", "★": "star", "📚": "book", "🔥": "flame",
    "🤝": "hands", "💬": "chat", "💰": "coin", "⚠": "warning", "👋": "wave", "👨‍👩‍👧": "users",
    "✝": "cross", "✟": "cross", "🕊": "pray", "🎤": "mic", "🎧": "mic", "🎹": "music", "🥁": "music", "🎵": "music", "🎶": "music",
    "🧒": "smile", "👶": "smile", "😊": "smile", "🙂": "smile", "🌍": "globe", "🌎": "globe", "🌏": "globe", "🌐": "globe",
    "🎓": "cap", "🍽": "food", "🍞": "food", "☕": "food", "⚽": "ball", "🏀": "ball", "💻": "laptop", "🖥": "laptop",
    "🔔": "bell", "🛡": "shield", "🛠": "gear", "🔧": "gear", "📖": "book", "📕": "book", "📘": "book", "🎬": "video", "📹": "video",
    "🧑‍🤝‍🧑": "users", "👪": "users", "👫": "users", "💒": "church", "🏘": "home", "🌟": "star", "✨": "star", "📢": "megaphone", "📰": "copy", "📝": "edit"
  };

  /* иконки отделов: если значок не из набора, подбираем по названию, иначе звезда */
  var NAMES = [
    [/молит|prayer/i, "🙏"], [/дит|діт|дет[сиь]|kids|child|неділ|воскрес|sunday/i, "🧒"], [/молод|підлітк|подрост|youth|teen/i, "🔥"],
    [/музик|музык|прослав|спів|пені|вокал|хор|оркестр|worship|music/i, "🎼"], [/відео|видео|медіа|медиа|фото|трансляц|стрім|стрим|онлайн|media|video/i, "🎥"],
    [/звук|техн|tech|\bit\b|сайт|програм|програм/i, "💻"], [/літер|литер|книг|бібл|библ|газет|вивч|изуч|школ|навчан|обуч|school/i, "📚"],
    [/фінанс|финанс|бюджет|казн|пожертв|десят|finance/i, "💰"], [/сім|сем[ьеи]|family|подружж|супруж|жін|жен|чолов|муж/i, "👥"],
    [/дияк|диак|гостин|гостепр|прийом|прием|привіт|welcome|служін|служен|допом|помощ|милосерд|deacon/i, "🤝"],
    [/місі|мисси|еванг|благовіст|благовест|mission/i, "🌍"], [/порядк|охор|охран|безпек|безопас|security/i, "🛡"],
    [/спорт|футбол|sport/i, "⚽"], [/кухн|їжа|еда|обід|обед|трапез|кафе|food/i, "🍽"],
    [/прибир|убор|господар|хозяй|ремонт|будів|строй|майстер/i, "🛠"], [/церкв|church|храм|богослуж/i, "⛪"],
    [/оголош|объявл|новин|новост|інформ|информ|прес|комунік|коммуник/i, "📣"], [/хрещ|креще|причас|вечеря|таїнств|таинств/i, "✝"],
    [/благодійн|благотвор|charity|милост/i, "💛"], [/дім|дом(?!ашн)|домаш|group|груп/i, "🏠"]
  ];
  function known(s) { s = String(s || "").replace(/\uFE0F/g, "").trim(); return !!M[s]; }
  function pick(icon, name) {
    var own = String(icon || "").replace(/\uFE0F/g, "").trim();
    if (known(own) && own !== "⭐") return String(icon).trim();   // ⭐ — значок «по умолчанию», подбираем по названию
    for (var i = 0; i < NAMES.length; i++) if (NAMES[i][0].test(String(name || ""))) return NAMES[i][1];
    return "⭐";
  }
  function isPhoto(v) { return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(String(v || "")); }
  // содержимое значка отдела: фото руководителя (в круге) или эмодзи/иконка
  function face(dep) {
    dep = dep || {};
    var p = isPhoto(dep.photo) ? dep.photo : (isPhoto(dep.icon) ? dep.icon : "");
    if (p) return '<img class="dept-photo" alt="" src="' + p + '">';
    return isPhoto(dep.icon) ? "⭐" : (dep.icon || "");
  }
  window.UiIcons = { known: known, pick: pick, isPhoto: isPhoto, face: face };
  var keys = Object.keys(M).sort(function (a, b) { return b.length - a.length; });
  var RX = new RegExp("(" + keys.join("|") + ")\\uFE0F?", "g");
  /* где заменять */
  var UI = 'button,a.btn,a.switch-btn,label,h2,h3,small,#toast,#demo-bar-root,.checkbox-row,[class*="title"],[class*="meta"],' +
    '[class*="count"],[class*="time"],[class*="icon"],[class*="chip"],[class*="chev"],[class*="plus"],' +
    '[class^="hc-"],[class^="du-"],[class^="rs-"],[class^="th-"]';
  var SKIP = "script,style,textarea,input,select,option,svg,.th-msg > :not(.th-msg-meta)";

  function paint(node) {
    var el = node.parentElement, s = node.nodeValue;
    RX.lastIndex = 0;
    if (!el || !RX.test(s) || el.closest(SKIP) || !el.closest(UI)) return;
    var frag = document.createDocumentFragment(), last = 0;
    s.replace(RX, function (hit, key, at) {
      frag.appendChild(document.createTextNode(s.slice(last, at)));
      var t = document.createElement("template");
      t.innerHTML = '<svg class="ui-ic ui-ic-' + M[key] + '" viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" ' +
        'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[M[key]] + "</svg>";
      frag.appendChild(t.content);
      last = at + hit.length;
    });
    frag.appendChild(document.createTextNode(s.slice(last)));
    node.replaceWith(frag);
  }
  function scan(root) {
    if (root.nodeType === 3) return paint(root);
    if (root.nodeType !== 1) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(paint);
  }
  new MutationObserver(function (changes) {
    changes.forEach(function (m) {
      if (m.type === "characterData") paint(m.target);
      else m.addedNodes.forEach(scan);
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  scan(document.body);
})();
