/* =========================================================================
   e2e.js — сквозное шифрование личных чатов (Web Crypto).
   Пара ключей ECDH P-256 у каждого человека. Открытый ключ лежит в chatKeys,
   закрытый — на устройстве (IndexedDB, неизвлекаемый) и в chatKeyBackups,
   зашифрованный паролем чата. Пароль никуда не отправляется.
   ========================================================================= */
const E2E = (function () {
  const C = globalThis.crypto, S = C.subtle;
  const EC = { name: "ECDH", namedCurve: "P-256" };
  const ITER = 600000;
  const enc = (s) => new TextEncoder().encode(s);
  const b64 = (buf) => { let s = ""; new Uint8Array(buf).forEach((b) => { s += String.fromCharCode(b); }); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const pubText = (j) => JSON.stringify({ kty: j.kty, crv: j.crv, x: j.x, y: j.y });

  async function passKey(pass, salt) {
    const base = await S.importKey("raw", enc(pass.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
    return S.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITER }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  const importPriv = (raw) => S.importKey("pkcs8", raw, EC, false, ["deriveBits"]);

  // новая пара: pub — для всех участников, backup — только для владельца
  async function create(pass) {
    const pair = await S.generateKey(EC, true, ["deriveBits"]);
    const raw = await S.exportKey("pkcs8", pair.privateKey);
    const salt = C.getRandomValues(new Uint8Array(16)), iv = C.getRandomValues(new Uint8Array(12));
    const data = await S.encrypt({ name: "AES-GCM", iv }, await passKey(pass, salt), raw);
    const pub = pubText(await S.exportKey("jwk", pair.publicKey));
    return { priv: await importPriv(raw), pub, backup: { pub, salt: b64(salt), iv: b64(iv), data: b64(data) } };
  }

  // неверный пароль — исключение
  async function restore(backup, pass) {
    const raw = await S.decrypt({ name: "AES-GCM", iv: unb64(backup.iv) }, await passKey(pass, unb64(backup.salt)), unb64(backup.data));
    return { priv: await importPriv(raw), pub: backup.pub };
  }

  // общий ключ двух людей (одинаковый с обеих сторон), привязан к паре
  async function shared(priv, peerPub, pairId) {
    const peer = await S.importKey("jwk", JSON.parse(peerPub), EC, false, []);
    const bits = await S.deriveBits({ name: "ECDH", public: peer }, priv, 256);
    const base = await S.importKey("raw", bits, "HKDF", false, ["deriveKey"]);
    return S.deriveKey({ name: "HKDF", hash: "SHA-256", salt: enc(pairId), info: enc("church-chat-v1") }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }

  // отправитель и время входят в подпись шифра: подменить их в базе незаметно нельзя
  const aad = (pairId, uid, ts) => enc(`${pairId}|${uid}|${ts}`);
  async function seal(key, text, pairId, uid, ts) {
    const iv = C.getRandomValues(new Uint8Array(12));
    const data = await S.encrypt({ name: "AES-GCM", iv, additionalData: aad(pairId, uid, ts) }, key, enc(text));
    return { uid, ts, iv: b64(iv), data: b64(data) };
  }
  async function open(key, m, pairId) {
    const out = await S.decrypt({ name: "AES-GCM", iv: unb64(m.iv), additionalData: aad(pairId, m.uid, m.ts) }, key, unb64(m.data));
    return new TextDecoder().decode(out);
  }

  // код безопасности: собеседники сравнивают его лично
  async function code(a, b) {
    const h = new Uint8Array(await S.digest("SHA-256", enc([a, b].sort().join("|"))));
    return Array.from({ length: 5 }, (_, i) => String(((h[i * 2] << 8) | h[i * 2 + 1]) % 10000).padStart(4, "0")).join(" ");
  }

  /* ---- ключ на этом устройстве ---- */
  function idb(mode, fn) {
    return new Promise((res, rej) => {
      const open_ = indexedDB.open("church-e2e", 1);
      open_.onupgradeneeded = () => open_.result.createObjectStore("keys");
      open_.onerror = () => rej(open_.error);
      open_.onsuccess = () => {
        const db = open_.result, tx = db.transaction("keys", mode), rq = fn(tx.objectStore("keys"));
        tx.oncomplete = () => { db.close(); res(rq.result); };
        tx.onerror = () => { db.close(); rej(tx.error); };
      };
    });
  }
  const load = (uid) => idb("readonly", (s) => s.get(uid)).catch(() => null);
  const save = (uid, k) => idb("readwrite", (s) => s.put({ priv: k.priv, pub: k.pub }, uid)).catch(() => null);
  const forgetAll = () => idb("readwrite", (s) => s.clear()).catch(() => null);

  return { create, restore, shared, seal, open, code, load, save, forgetAll };
})();
