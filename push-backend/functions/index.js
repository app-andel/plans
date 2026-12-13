/* Рассылка push-уведомлений: новая молитвенная нужда и новое мероприятие отдела.
   Получатели выбираются по роли так же, как в firestore.rules.
   Анонимность: в уведомлении о молитве нет ни имени, ни текста просьбы. */
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { defineString } = require("firebase-functions/params");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();

// адрес, где опубликовано приложение (например https://ваш-сайт.netlify.app/)
const APP_URL = defineString("APP_URL");

const TEAM = ["volunteer", "leader", "secretary", "admin", "owner"];
const LEADERS = ["leader", "secretary", "admin", "owner"];

const TEXT = {
  ru: { prayer: "🙏 Просят о молитве", prayerBody: "Откройте приложение, чтобы посмотреть", event: "Новое мероприятие" },
  ua: { prayer: "🙏 Просять про молитву", prayerBody: "Відкрийте застосунок, щоб переглянути", event: "Новий захід" },
};

// токены участников, чья роль подходит, кроме excludeUid
async function recipients(cid, roleOk, excludeUid) {
  const members = await db.collection(`communities/${cid}/members`).get();
  const refs = members.docs
    .filter((m) => m.id !== excludeUid && roleOk(m.data().role))
    .map((m) => db.doc(`communities/${cid}/pushTokens/${m.id}`));
  if (!refs.length) return [];
  const docs = await db.getAll(...refs);
  const out = [];
  docs.forEach((d) => {
    if (!d.exists) return;
    const { tokens = [], lang } = d.data();
    tokens.forEach((token) => out.push({ token, lang: lang === "ua" ? "ua" : "ru", ref: d.ref }));
  });
  return out;
}

async function send(items, make) {
  for (const lang of ["ru", "ua"]) {
    const group = items.filter((i) => i.lang === lang);
    for (let i = 0; i < group.length; i += 500) {
      const part = group.slice(i, i + 500);
      const { title, body } = make(lang);
      const res = await admin.messaging().sendEachForMulticast({
        tokens: part.map((p) => p.token),
        notification: { title, body },
        webpush: { fcmOptions: { link: APP_URL.value() }, notification: { icon: APP_URL.value() + "icon-192.png" } },
      });
      // убираем токены устройств, которые больше не существуют
      const dead = [];
      res.responses.forEach((r, idx) => {
        const code = r.error && r.error.code;
        if (code === "messaging/registration-token-not-registered" || code === "messaging/invalid-registration-token") dead.push(part[idx]);
      });
      await Promise.all(dead.map((p) => p.ref.update({ tokens: admin.firestore.FieldValue.arrayRemove(p.token) }).catch(() => {})));
    }
  }
}

exports.onPrayer = onDocumentCreated("communities/{cid}/prayers/{id}", async (event) => {
  const p = event.data.data();
  const roleOk = p.audience === "all" ? () => true : (r) => TEAM.includes(r);
  const items = await recipients(event.params.cid, roleOk, p.uid);
  await send(items, (lang) => ({ title: TEXT[lang].prayer, body: TEXT[lang].prayerBody }));
});

exports.onEvent = onDocumentCreated("communities/{cid}/deptEvents/{id}", async (event) => {
  const e = event.data.data();
  const roleOk = e.visibility === "leaders" ? (r) => LEADERS.includes(r) : () => true;
  const items = await recipients(event.params.cid, roleOk, null);
  await send(items, (lang) => ({
    title: TEXT[lang].event,
    body: String((lang === "ua" ? e.title_ua : e.title_ru) || e.title || "").slice(0, 120),
  }));
});
