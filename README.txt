MIDASTIERS — РЕГИСТРАЦИЯ ИГРОКОВ
=================================

В ЭТОМ АРХИВЕ
- index.html — страница сайта
- app.js — регистрация, вход, подтверждение почты, сброс пароля и загрузка общего рейтинга
- style.css — оформление
- firestore.rules — базовые правила доступа к профилям игроков

ВАЖНО
Это подготовленный шаблон. Регистрация НЕ заработает, пока ты не подключишь Firebase.
Я не загружал эти файлы в твой GitHub/Render: запись в репозиторий вернула ошибку 403.

НАСТРОЙКА FIREBASE
1. Открой https://console.firebase.google.com/ и создай проект.
2. Добавь Web App (значок </>) и скопируй firebaseConfig.
3. Открой app.js и замени все значения PASTE_ в firebaseConfig на свои значения.
   Firebase Web config предназначен для клиентского приложения. НЕ публикуй Service Account JSON,
   приватные ключи или пароли.
4. В Firebase Console открой Authentication → Get started → Sign-in method.
   Включи Email/Password.
5. В Authentication → Settings → Authorized domains добавь домен сайта:
   midastiers-public.onrender.com
6. Открой Firestore Database → Create database.
7. Во вкладке Rules вставь содержимое firestore.rules и нажми Publish.

ЗАГРУЗКА НА GITHUB
1. Распакуй архив.
2. Загрузи index.html, app.js, style.css в корень репозитория name828384/MidasTiers,
   заменив старые файлы.
3. Загрузи firestore.rules отдельно не обязательно в корень сайта — это правила,
   их нужно вручную опубликовать в Firebase Console (шаг 7).
4. Если Render подключён к GitHub с Auto Deploy, он должен обновиться после коммита.

ОГРАНИЧЕНИЯ ЭТОЙ ВЕРСИИ
- Игрок регистрируется по email и Minecraft нику, подтверждает почту.
- Общий рейтинг и профили читаются из Firestore.
- Игрок не может сам менять себе тир или роль по этим правилам.
- Панель тестеров, подача заявок на тест, загрузка PNG-скина и Discord OAuth
  в эту версию ещё не входят.
- Для выдачи тиров потребуется отдельная защищённая админская/server-side функция.
