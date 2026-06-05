# Kibla — админ-панель задач фирмы + виджеты iOS/Android

Веб-админка для ведения задач фирмы (один пользователь): что делаю, на каком этапе,
сколько открытых вопросов, % выполнения. Данные живут на VPS под доменом.
Виджеты iOS и Android показывают сводку и обновляются с сервера.

> Примечание: файлы в корне репозитория (`index.html`, `sw.js`, `manifest.webmanifest`,
> `icons/`) — это отдельное legacy-приложение (PWA-компас Киблы). Новый проект
> находится в `apps/` и `packages/` и описан ниже.

## Стек
- **Backend:** Node.js + Fastify + Drizzle ORM + MySQL, JWT-аутентификация, валидация zod.
- **Frontend:** React + Vite + TypeScript, Tailwind CSS + компоненты в стиле shadcn/ui,
  React Query, React Router.
- **iOS-виджет:** Swift + WidgetKit.
- **Android-виджет:** Kotlin + Jetpack Glance + WorkManager.
- **Деплой:** Ubuntu VPS, PM2, Nginx, Let's Encrypt. Без Docker.

## Структура монорепо
```
/apps
  /api            Fastify backend (auth, tasks, questions, companies, widget/summary)
  /web            React + Vite админка
  /ios-widget     Xcode-проект (WidgetKit)
  /android-widget Android Studio проект (Glance + WorkManager)
/packages
  /shared         общие TypeScript-типы (Task, Question, WidgetSummary, ...)
/deploy           ecosystem.config.cjs (PM2) + nginx.conf
```

## Модель данных
- **companies**: id, name, color (hex), created_at
- **tasks**: id, company_id (nullable), title, description, current_step, progress (0–100),
  status (active|paused|done), priority (low|medium|high), created_at, updated_at
- **questions**: id, task_id, text, status (open|resolved), created_at, resolved_at
- **users**: id, email, password_hash, created_at — одна запись, сидится из `.env`

Количество вопросов по задаче = `count(questions where status='open')`.

## API
Защищённые (заголовок `Authorization: Bearer <jwt>`):
- `POST /auth/login` → `{ token, user }`
- `GET /auth/me`
- `GET/POST /tasks`, `GET/PATCH/DELETE /tasks/:id` (фильтры `?companyId=&status=`)
- `PATCH /tasks/:id/progress`
- `GET/POST /tasks/:id/questions`, `PATCH/DELETE /tasks/:id/questions/:qid`
- `GET/POST /companies`, `PATCH/DELETE /companies/:id`

Публичный для виджетов (заголовок `x-widget-key: <WIDGET_API_KEY>`), кэш 60 сек:
- `GET /widget/summary` →
  ```json
  {
    "tasks": [{ "id", "title", "progress", "openQuestions", "currentStep", "companyColor" }],
    "totals": { "totalActive", "avgProgress", "totalOpenQuestions" },
    "generatedAt": "ISO"
  }
  ```

---

## Локальный запуск

Требуется Node.js ≥ 20 и доступный MySQL 8.

```bash
# 1. Установка зависимостей всего монорепо
npm install

# 2. Сборка общих типов (нужна для api и web)
npm run build:shared

# 3. Настройка API
cp apps/api/.env.example apps/api/.env
#   — пропишите DATABASE_URL к вашей MySQL
#   — сгенерируйте JWT_SECRET и WIDGET_API_KEY (любые длинные случайные строки)
#   — задайте ADMIN_EMAIL и ADMIN_PASSWORD_HASH:
npm run hash --workspace @kibla/api -- 'ВашПароль'
#   скопируйте выведенный ADMIN_PASSWORD_HASH в apps/api/.env

# 4. Применение миграций (создаст таблицы)
npm run db:migrate --workspace @kibla/api

# 5. Запуск API (порт 3001) — при старте засидит администратора из .env
npm run dev:api

# 6. В отдельном терминале — админка (порт 5173, проксирует /api на 3001)
cp apps/web/.env.example apps/web/.env   # по умолчанию VITE_API_BASE_URL=/api
npm run dev:web
```

Откройте http://localhost:5173, войдите под `ADMIN_EMAIL` и паролем из шага 3.

Проверка виджет-эндпоинта:
```bash
curl -H "x-widget-key: <WIDGET_API_KEY>" http://localhost:3001/widget/summary
```

### Полезные команды
```bash
npm run build                       # собрать shared + api + web
npm run db:generate -w @kibla/api   # сгенерировать новую миграцию после правок схемы
```

---

## Деплой на чистый Ubuntu VPS с доменом (без Docker)

Предполагается домен `your-domain.example`, направленный A-записью на IP сервера.

### 1. Базовые пакеты
```bash
sudo apt update && sudo apt upgrade -y

# Node.js 20 (NodeSource)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# MySQL, Nginx, certbot
sudo apt install -y mysql-server nginx certbot python3-certbot-nginx git
sudo npm install -g pm2
```

### 2. База данных
```bash
sudo mysql <<'SQL'
CREATE DATABASE kibla CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'kibla'@'localhost' IDENTIFIED BY 'СИЛЬНЫЙ_ПАРОЛЬ';
GRANT ALL PRIVILEGES ON kibla.* TO 'kibla'@'localhost';
FLUSH PRIVILEGES;
SQL
```

### 3. Код и сборка
```bash
sudo mkdir -p /var/www/kibla && sudo chown $USER:$USER /var/www/kibla
git clone <repo-url> /var/www/kibla
cd /var/www/kibla

npm install
npm run build:shared

# Конфиг API
cp apps/api/.env.example apps/api/.env
nano apps/api/.env
#   DATABASE_URL="mysql://kibla:СИЛЬНЫЙ_ПАРОЛЬ@localhost:3306/kibla"
#   JWT_SECRET, WIDGET_API_KEY — длинные случайные строки
#   ADMIN_EMAIL — ваш email
#   ADMIN_PASSWORD_HASH — вывод команды ниже
#   PORT=3001
#   CORS_ORIGIN="https://your-domain.example"
npm run hash --workspace @kibla/api -- 'ВашПароль'   # → вставьте в .env

# Конфиг web
cp apps/web/.env.example apps/web/.env   # VITE_API_BASE_URL=/api

# Миграции + сборка
npm run db:migrate --workspace @kibla/api
npm run build:api
npm run build:web        # статика появится в apps/web/dist
```

### 4. Запуск API под PM2
```bash
cd /var/www/kibla
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup        # выполните выведенную команду, чтобы автозапуск пережил перезагрузку
```

### 5. Nginx + SSL
```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/kibla
sudo nano /etc/nginx/sites-available/kibla
#   — замените your-domain.example на ваш домен
#   — проверьте root: /var/www/kibla/apps/web/dist
sudo ln -s /etc/nginx/sites-available/kibla /etc/nginx/sites-enabled/kibla
sudo nginx -t && sudo systemctl reload nginx

sudo certbot --nginx -d your-domain.example   # выпустит сертификат и включит HTTPS
```

Готово: админка на `https://your-domain.example`, API на `https://your-domain.example/api`,
виджет-сводка на `https://your-domain.example/widget/summary`.

### 6. Обновление версии
```bash
cd /var/www/kibla
git pull
npm install
npm run build:shared && npm run build:api && npm run build:web
npm run db:migrate --workspace @kibla/api   # если были новые миграции
pm2 reload kibla-api
```

---

## Виджеты

Оба виджета дёргают `GET {BASE_URL}/widget/summary` с заголовком `x-widget-key`.
URL и ключ задаются в **одном** конфиг-файле:

- **iOS:** `apps/ios-widget/KiblaApp/Config.swift` — `baseURL` и `widgetAPIKey`.
- **Android:** `apps/android-widget/app/src/main/java/com/kibla/widget/Config.kt` — `BASE_URL` и `WIDGET_API_KEY`.

Укажите `BASE_URL = https://your-domain.example` (Nginx проксирует `/widget/` на API)
и `WIDGET_API_KEY`, совпадающий с `apps/api/.env`. Подробнее — в README внутри
`apps/ios-widget/` и `apps/android-widget/`. Оба обновляются примерно раз в 30 минут.

- **iOS:** small — агрегаты (активных, средний %); medium — топ-3 задачи с прогресс-барами.
- **Android (Glance):** те же две компоновки, периодический `WorkManager` (30 мин).
