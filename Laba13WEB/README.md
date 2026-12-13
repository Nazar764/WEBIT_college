# Лабораторна робота №13 — Angular-додаток з серверною частиною

**Проєкт «Акустична варта» · Веб-програмування**

Готовий навчальний приклад: Angular 21.2 (standalone, signals, HttpClient, FormsModule, Router), Express 5, Mongoose 9.13.2, MongoDB Atlas. Серверні маршрути, моделі, агрегації, seed і тести перенесено з лабораторної №12. Angular створено як окремий готовий приклад, оскільки попередній клієнтський проєкт не був у вихідному архіві. Для власної роботи студент може перенести компоненти, моделі та сервіс у свій попередній Angular-додаток.

## 1. Структура

```text
lab_13/
├── frontend/
│   ├── angular.json
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── app/
│       │   ├── app.component.ts
│       │   ├── app.config.ts
│       │   ├── app.routes.ts
│       │   ├── models/sensor.ts
│       │   ├── services/sensor-api.service.ts
│       │   └── sensors/ (TS, HTML, CSS)
│       ├── environments/
│       ├── main.ts
│       └── styles.css
├── backend/
│   ├── src/ (Express, Mongoose, маршрути)
│   ├── data/sensors.json
│   ├── scripts/seed.js
│   ├── test/
│   ├── requests.http
│   ├── .env.example
│   └── package.json
├── screenshots/
├── report.md
└── README.md
```

## 2. Підготовка

1. Розпакуйте архів. Відкрийте папку `lab_13` у VS Code.
2. Перевірте Node.js та npm:

```sh
node -v
npm -v
```

Для обох частин підходить Node.js 22.12+ у межах 22.x або 24.x. У файлах `.node-version` задано 22.16.0 — версію, наявну в середовищі підготовки. Можна використовувати новіший сумісний патч 22.x або 24.x. Глобально встановлювати Angular CLI не потрібно.

## 3. Налаштування MongoDB Atlas (кластер вже існує)

1. Відкрийте https://cloud.mongodb.com/ і виберіть свій кластер.
2. У **Database Access** перевірте користувача бази даних. Для навчальної роботи достатньо `readWrite` для навчальної БД.
3. У **Network Access** додайте свою поточну публічну IP-адресу.
4. У кластері натисніть **Connect → Drivers**, скопіюйте URI Node.js, підставте пароль користувача БД. Спецсимволи пароля в URI потрібно URL-кодувати.
5. Визначте назву бази. За замовчуванням застосунок використовує `acoustic_guard`, колекція — `sensors`. Якщо в лабораторній №12 вже є сумісна база, вкажіть її точну назву. Для демонстрації краще окрема навчальна БД, наприклад `acoustic_guard_lab13`.

Не потрібно створювати новий кластер. Ніколи не публікуйте реальний URI або пароль.

## 4. Запуск backend локально

У першому терміналі, відкритому в `lab_13`:

```sh
cd backend
npm install
npm test
cp .env.example .env
```

Windows PowerShell: замість останньої команди використайте `Copy-Item .env.example .env`.

Відкрийте створений **backend/.env** та змініть значення `MONGODB_URI` на справжній URI з Atlas. Приклад (не справжні дані):

```dotenv
PORT=3000
MONGODB_URI=mongodb+srv://USER:PASSWORD@HOST/acoustic_guard?retryWrites=true&w=majority
MONGODB_DB=acoustic_guard
SEED_ON_START=true
CORS_ORIGIN=http://localhost:4200
```

`MONGODB_DB` задає назву бази незалежно від назви в URI. `SEED_ON_START=true` додає демонстраційні записи тільки в порожню колекцію; наявні документи не перезаписуються. Після першого наповнення можна встановити `false`, щоб порожня колекція не наповнювалася повторно. Для ручного наповнення порожньої колекції є `npm run seed`.

Запустіть сервер:

```sh
npm start
```

Очікувані повідомлення в терміналі: `MongoDB connected: ...`, повідомлення про seed, `HTTP port 3000`. Не закривайте цей термінал.

У браузері відкрийте:

- http://localhost:3000/health — очікується `{"status":"ok","database":"connected"}`.
- http://localhost:3000/api/sensors — JSON-масив сенсорів.
- http://localhost:3000/api/sensors/search — JSON-об'єкт з `data` та `pagination`.
- http://localhost:3000/api/sensors/statistics/summary — JSON-об'єкт зі статистикою.

За відсутності підключення до Atlas сервер не запуститься. Перевірте URI, IP, доступ користувача та стан кластера.

## 5. Запуск Angular локально

Відкрийте **другий** термінал у VS Code, в папці `lab_13`:

```sh
cd frontend
npm install
npm start
```

Відкрийте http://localhost:4200/sensors (або http://localhost:4200). Angular автоматично використовує `src/environments/environment.development.ts`:

```ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api/sensors'
};
```

На сторінці повинні з'явитися картки статистики, форма, фільтри та таблиця. Не потрібно створювати Angular-проєкт через `ng new`: він уже входить до архіву. Для запуску локально production URL змінювати не потрібно.

## 6. Як виконати лабораторну та перевірити роботу

Відкрийте браузерні DevTools → Network, увімкніть Preserve log, виберіть Fetch/XHR. Для перевірок використовуйте власний тимчасовий запис.

| Крок | Дія | Очікуваний результат |
|---|---|---|
| 1 | Відкрити /sensors | GET /search 200, GET /statistics/summary 200 |
| 2 | У формі створити Demo-13: Львів, active, заряд 50, шум 45, онлайн | POST /api/sensors 201, новий запис у таблиці та Atlas |
| 3 | Перезавантажити сторінку | Запис залишився — дані не зберігаються лише в пам'яті браузера |
| 4 | Натиснути «Змінити», встановити заряд 15, зберегти | PATCH /api/sensors/:id 200, той самий _id, нове значення; лічильник низького заряду зростає на 1 за відсутності інших змін |
| 5 | Ввести Demo-13, вибрати active, натиснути «Знайти» | GET /search із параметрами, відповідні записи |
| 6 | Вибрати сортування за зарядом або шумом | Сервер повертає список за спаданням вибраного поля |
| 7 | Ввести неіснуючу назву | 200, порожній список і повідомлення «Записів не знайдено» |
| 8 | Ввести заряд 101 у формі | Невалідна форма, запит не надсилається |
| 9 | Видалити Demo-13, спочатку скасувати, потім підтвердити | Спочатку немає запиту; після підтвердження DELETE 204, запис зникає |
| 10 | Зупинити локальний backend (Ctrl+C), натиснути «Оновити» | Повідомлення про помилку; після повторного запуску й оновлення дані повертаються |

У MongoDB Atlas → Data Explorer → відповідна база → `sensors` перевірте створення, зміну та видалення документа за `_id` з відповіді POST. Dashboard використовує всю колекцію, а не лише відфільтровані записи. Список показує до 100 записів і вказує загальну кількість результатів. Пагінацію можна додати як додаткове завдання.

### Вивчіть код

- `frontend/src/app/models/sensor.ts` — типи полів і відповідей API.
- `frontend/src/app/services/sensor-api.service.ts` — HttpClient, HttpParams, CRUD, статистика.
- `frontend/src/app/sensors/sensors.component.ts` — завантаження, форма, валідація, помилки, підтвердження видалення.
- `frontend/src/app/sensors/sensors.component.html` — прив'язки ngModel, @if, @for, статистичні картки.
- `backend/src/controllers/statistics.controller.js` — MongoDB aggregation pipelines.
- `backend/src/routes/sensor.routes.js` — відповідність HTTP-методів і контролерів.

## 7. Завантаження на GitHub

Скопіюйте всю папку `lab_13` у наявний репозиторій `web-programming` поруч із `lab_12`. Не видаляйте попередні лабораторні. У корені репозиторію виконайте:

```sh
git status --short
git add lab_13
git diff --cached --name-only
```

Перевірте, що **backend/.env** та папки node_modules, dist, .angular не потрапили до staging. Файл `.env.example` без секретів можна комітити. Після `npm install` у кожній частині має з'явитися `package-lock.json` — його потрібно зберегти в Git.

```sh
git commit -m "Add lab 13 Angular full-stack application"
git push
```

## 8. Розгортання backend на Render (Web Service)

Якщо лабораторна №12 вже розгорнута й API працює, можна **повторно використати цей URL**. Потрібно лише додати origin нового Angular Static Site до CORS_ORIGIN (крок 10). Для розгортання саме коду lab_13 можна змінити Root Directory наявного сервісу, якщо це не порушить вимоги збереження окремої версії №12.

Якщо сервісу немає:

1. Відкрийте https://dashboard.render.com/ → **New → Web Service**.
2. Підключіть GitHub, виберіть репозиторій `web-programming` та потрібну гілку.
3. Вкажіть параметри:

| Параметр | Значення |
|---|---|
| Name | Унікальна назва, наприклад acoustic-watch-lab13-api |
| Runtime | Node |
| Instance Type | Free |
| Root Directory | `lab_13/backend` |
| Build Command | `npm ci --omit=dev` |
| Start Command | `npm start` |
| Health Check Path | `/health` |

Якщо репозиторій містить backend прямо в корені, Root Directory буде іншим. Наведені шляхи розраховані на наявний `web-programming/lab_13/...`.

4. У **Environment Variables** додайте:

| Key | Value |
|---|---|
| MONGODB_URI | Ваш справжній URI Atlas (секрет) |
| MONGODB_DB | Ваша навчальна база, наприклад acoustic_guard |
| SEED_ON_START | true для першого наповнення; false надалі за потреби |
| CORS_ORIGIN | http://localhost:4200 (пізніше додамо домен Angular) |
| NODE_VERSION | 22.16.0 або новіший сумісний патч 22.x/24.x |

Не задавайте `PORT` вручну: Render надає його автоматично, backend слухає `0.0.0.0`.

5. Дозвольте підключення Render у Atlas → Network Access. У Render Web Service → Connect → Outbound знайдіть усі вихідні IP-діапазони сервісу та додайте їх до Atlas. Не використовуйте 0.0.0.0/0 як стандартне налаштування.
6. Запустіть Deploy і перевірте Logs. Скопіюйте фактичний HTTPS URL Web Service.
7. Відкрийте його з `/health` та `/api/sensors/search`. Перш ніж переходити далі, переконайтеся, що API відповідає.

**Якщо lock-файл ще не завантажено:** виконайте `npm install` локально, закомітьте отриманий lock-файл і зробіть push. Тимчасовий варіант Build Command — `npm install --omit=dev`.

## 9. Розгортання Angular на Render (Static Site)

### 9.1. Встановіть production API URL

Відкрийте `lab_13/frontend/src/environments/environment.ts`. Замініть `YOUR-API` на фактичний домен свого backend. Наприклад (умовна адреса):

```ts
export const environment = {
  production: true,
  apiUrl: 'https://acoustic-watch-lab13-api.onrender.com/api/sensors'
};
```

Зберігайте тільки публічну адресу API, не URI MongoDB. `environment.development.ts` залиште з localhost.

### 9.2. Перевірте production-збірку

У терміналі в `lab_13/frontend`:

```sh
npm run build
```

Після успішної збірки перевірте наявність `dist/acoustic-watch/browser/index.html` — шлях визначено конфігурацією `angular.json` і application builder. На macOS/Linux можна виконати:

```sh
find dist -name index.html
```

Для PowerShell: `Get-ChildItem dist -Recurse -Filter index.html`.

З кореня GitHub-репозиторію закомітьте зміну production URL та відправте її:

```sh
git add lab_13/frontend/src/environments/environment.ts
git commit -m "Configure deployed API URL"
git push
```

### 9.3. Створіть Static Site

Render Dashboard → **New → Static Site**. Підключіть той самий репозиторій та гілку.

| Параметр | Значення |
|---|---|
| Name | Унікальна назва, наприклад acoustic-watch-lab13 |
| Root Directory | `lab_13/frontend` |
| Build Command | `npm ci --include=dev && npm run build` |
| Publish Directory | `dist/acoustic-watch/browser` |
| NODE_VERSION | 22.16.0 або новіший сумісний патч 22.x/24.x |

Publish Directory вказується відносно Root Directory. Якщо збірка дала інший шлях, використайте фактичну папку з index.html. За відсутності lock-файла тимчасово використайте `npm install --include=dev && npm run build`, але рекомендовано закомітити lock-файл.

Запустіть deploy. У Static Site → **Redirects/Rewrites** додайте правило для Angular Router:

| Source | Destination | Action |
|---|---|---|
| `/*` | `/index.html` | Rewrite |

Після цього відкриття `/sensors` напряму та перезавантаження сторінки повинні працювати.

## 10. Оновіть CORS для розгорнутого Angular

Скопіюйте фактичний HTTPS origin Static Site. У **Web Service → Environment** змініть `CORS_ORIGIN`, наприклад:

```dotenv
CORS_ORIGIN=http://localhost:4200,https://acoustic-watch-lab13.onrender.com
```

Вкажіть реальний домен, без `/sensors` і кінцевого `/`. Збережіть зміни та виконайте redeploy, якщо Render не запустив його автоматично. Перевірте сайт і Network: запити повинні йти на HTTPS backend, а не localhost. Якщо використали backend із №12, застосуйте CORS до нього.

На Free Web Service Render після 15 хвилин без запитів можливе засинання. Якщо після відкриття сайту дані не з'являються, відкрийте `/health`, дочекайтеся готовності API й повторіть GET через «Оновити». Не повторюйте POST наосліп: він міг уже зберегти запис. Static Site безкоштовний у межах лімітів тарифу; платні ресурси для лабораторної не потрібні.

## 11. Типові помилки

| Симптом | Що перевірити |
|---|---|
| MongooseServerSelectionError | Atlas Network Access, кластер, URI, доступ користувача |
| CORS / status 0 | Точний origin Angular у CORS_ORIGIN; перезапуск сервера; доступність API |
| 404 API | Адреса повинна містити `/api/sensors`; перевірити /health |
| 400 | Формат JSON, діапазони значень, status, ObjectId |
| npm ci fails | Спочатку npm install, зберегти package-lock.json |
| Node engine / TypeScript error | Сумісна версія Node.js та залежностей Angular 21.2 |
| Render не знаходить index.html | Root Directory та Publish Directory; результат `npm run build` |
| Після reload /sensors — 404 | Додати Rewrite /* → /index.html |
| Після deploy Angular звертається до localhost | Змінити environment.ts і повторити production deploy |

## 12. Звіт

Заповніть `report.md`: посилання на GitHub, Angular Static Site і backend Web Service, короткий опис реалізованих можливостей, результати перевірок. У `screenshots/` додайте головну сторінку, створення/редагування, фільтрацію, Dashboard, Network та Atlas. Не показуйте URI, паролі чи токени. Видаляйте тільки власні тестові документи.

## Безпека та стан перевірки

Це навчальний проєкт без авторизації. Публічний API дозволяє CRUD будь-кому, хто знає його URL; CORS не захищає від сторонніх HTTP-клієнтів. Не зберігайте реальні дані, координати пристроїв чи персональну інформацію. Використовуйте окрему навчальну базу й вимкніть сервіс, коли демонстрацію завершено.

Серверні тести query/aggregation: 7/7 пройшли без реального MongoDB. Синтаксис JavaScript і TypeScript перевірено. Пакети npm не вдалося завантажити у середовищі підготовки, тому lock-файли, фактична Angular-компіляція, HTTP-запити до Atlas і розгортання на Render не перевірені. Перший `npm install` створить lock-файли. Для завершення потрібно вказати власний URI та фактичні домени Render.

Офіційна документація:
- https://angular.dev/reference/versions
- https://angular.dev/guide/http
- https://angular.dev/tools/cli/build
- https://mongoosejs.com/
- https://www.mongodb.com/docs/atlas/connect-to-database-deployment/
- https://render.com/docs/web-services
- https://render.com/docs/static-sites
- https://render.com/docs/redirects-rewrites
- https://render.com/docs/free
