# 🌯 Telegram Mini App для заказа шавермы с доставкой

Мини-приложение внутри Telegram для уличной шавермы: каталог блюд по категориям, карточка блюда, корзина, оформление заказа (доставка или самовывоз), отслеживание статуса в реальном времени, уведомления клиенту от бота и панель оператора.

> Ссылка на бота в Telegram: `https://t.me/<ваш_бот>/app` *(замените после создания бота в @BotFather)*

## Стек

- **Фронтенд:** Vite + React 19 + TypeScript + `react-router` v7
- **Telegram SDK:** официальный `telegram-web-app.js` + `@types/telegram-web-app` (`MainButton`, `BackButton`, `HapticFeedback`, `requestContact`, `requestWriteAccess`, тема `--tg-theme-*`)
- **Бэкенд:** Vercel Functions (`/api`, 8 serverless-функций)
- **Авторизация:** проверка подписи `initData` (включая `auth_date` до 24 часов) через `@tma.js/init-data-node` v2; роли по `ADMIN_IDS` на сервере
- **База данных:** **Supabase (PostgreSQL)**, подключение через конфиг-файл [`supabase.config.ts`](./supabase.config.ts) и серверный клиент `@supabase/supabase-js`

## Структура проекта

```text
├── api/                         # Серверные эндпоинты Vercel (8 файлов)
│   ├── me.ts                    # GET /api/me
│   ├── menu.ts                  # GET /api/menu
│   ├── orders/
│   │   ├── index.ts             # GET, POST /api/orders
│   │   └── [id].ts              # GET, PATCH /api/orders/:id
│   └── admin/
│       ├── categories/index.ts, [id].ts
│       └── items/index.ts, [id].ts
├── server/                      # Общая серверная логика (не становится функциями)
│   ├── supabase.ts              # Инициализация клиента Supabase из supabase.config.ts
│   ├── auth.ts                  # Проверка Telegram initData и роли оператора
│   ├── http.ts                  # HttpError и единый JSON-обработчик ошибок
│   ├── orders.ts                # Загрузка заказов и валидация URL
│   ├── telegram.ts              # Отправка уведомлений через Bot API
│   └── types.ts                 # Типы и маппинг snake_case -> camelCase
├── db/
│   ├── migrations/001_init.sql  # Таблицы, индексы, RLS и RPC create_order
│   └── seed.sql                 # Тестовые категории и блюда
├── scripts/
│   └── check-supabase.mjs       # Проверка подключения и таблиц в Supabase
├── src/                         # Фронтенд (React + Vite)
│   ├── dev/mock.ts              # Dev-мок (?mock=client / ?mock=admin), вырезается в prod
│   ├── components/              # Layout, MainButton, useBackButton, StatusBadge, StateView
│   ├── context/CartContext.tsx  # Корзина в localStorage (только id и qty)
│   ├── hooks/usePolling.ts      # Опрос сервера с учётом visibilityState
│   └── pages/                   # Menu, Item, Cart, Orders, OrderDetail, AdminOrders, AdminMenu
├── supabase.config.ts           # Конфиг подключения к Supabase
├── .env.example                 # Шаблон переменных окружения
└── vercel.json                  # SPA-роутинг
```

## Настройка Supabase

1. Создайте проект на [supabase.com](https://supabase.com).
2. Откройте **SQL Editor** в панели Supabase и выполните по очереди:
   - [`db/migrations/001_init.sql`](./db/migrations/001_init.sql) — создаст таблицы `categories`, `menu_items`, `orders`, `order_items`, включит RLS и создаст транзакционную функцию `create_order`.
   - [`db/seed.sql`](./db/seed.sql) — добавит стартовое меню.
3. Откройте **Project Settings → API** и скопируйте:
   - `Project URL` → в `SUPABASE_URL`
   - `service_role` (секретный ключ) → в `SUPABASE_SERVICE_ROLE_KEY`

Подключение настраивается в файле [`supabase.config.ts`](./supabase.config.ts), который читает эти переменные из `.env` (локально) или из Environment Variables на Vercel.

## Переменные окружения

Скопируйте `.env.example` в `.env`:

| Переменная | Назначение | Где задавать |
|---|---|---|
| `BOT_TOKEN` | Токен бота от `@BotFather` (секрет) | `.env` и Vercel (Production/Preview, Sensitive) |
| `ADMIN_IDS` | Telegram ID операторов через запятую | `.env` и Vercel |
| `SUPABASE_URL` | URL проекта Supabase | `.env` и Vercel |
| `SUPABASE_SERVICE_ROLE_KEY` | Секретный `service_role` ключ Supabase | `.env` и Vercel (Sensitive) |
| `SUPABASE_ANON_KEY` | Публичный anon-ключ (опционально) | `.env` и Vercel |
| `SUPABASE_SCHEMA` | Схема БД (по умолчанию `public`) | `.env` и Vercel |
| `ALLOW_MOCK_AUTH` | `1` — разрешить `?mock=` только на `localhost` | **Только локальный `.env`** (на Vercel не добавлять!) |

## Локальный запуск

Требуется Node.js 22+ (рекомендуется 24 LTS).

```bash
npm install
npx vercel login
npx vercel link
```

Заполните `.env` по образцу `.env.example`, проверьте подключение к Supabase и запустите локальный сервер (фронт + `/api`):

```bash
npm run db:check
npx vercel dev
```

Приложение откроется на `http://localhost:3000`:
- `http://localhost:3000/?mock=client` — режим клиента
- `http://localhost:3000/?mock=admin` — режим оператора (ID `999999` должен быть в `ADMIN_IDS`)
- `http://localhost:3000/?mock=admin&theme=dark` — проверка тёмной темы
- `http://localhost:3000/?mock=off` — выключить мок

Проверка типов и production-сборка:

```bash
npm run typecheck
npm run build
```

## API эндпоинты

Все запросы требуют заголовок `Authorization: tma <initData>` (или `mock ...` локально).

- `GET /api/me` — текущий пользователь и флаг `isAdmin`
- `GET /api/menu` (`?all=1` для оператора) — категории и блюда
- `GET /api/orders` (`?scope=all&status=active|...` для оператора) — заказы
- `POST /api/orders` — создание заказа (цены и наличие перепроверяются на сервере и в БД)
- `GET /api/orders/:id` — детали заказа (чужие заказы возвращают `404`)
- `PATCH /api/orders/:id` — смена статуса (оператор) или отмена `new` (клиент), с уведомлением от бота
- `POST /api/admin/categories`, `PATCH /api/admin/categories/:id` — управление категориями
- `POST /api/admin/items`, `PATCH /api/admin/items/:id` — управление блюдами
