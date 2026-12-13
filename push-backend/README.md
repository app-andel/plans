# Push-уведомления: серверная часть

Нужна, чтобы уведомления приходили при закрытом приложении. Один раз:

1. Firebase Console → внизу слева «Upgrade» → тариф **Blaze** (платёжная карта нужна, но для небольшой общины
   использование остаётся в бесплатной квоте; можно поставить бюджетное оповещение).
2. Project settings → **Cloud Messaging** → Web Push certificates → **Generate key pair** →
   скопировать ключ в `church-app/firebase-config.js` → `vapidKey`.
3. На компьютере с Node.js 20:
   ```
   npm install -g firebase-tools
   firebase login
   cd push-backend
   cd functions && npm install && cd ..
   firebase deploy --only functions
   ```
   На вопрос про `APP_URL` введите адрес сайта со слэшем на конце, например `https://ваш-сайт.netlify.app/`.
4. Заново опубликуйте `firestore.rules` и файлы приложения.
5. В приложении: Профиль → «Включить уведомления» (на каждом устройстве).
