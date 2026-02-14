# Подключение Telegram-бота

## 1. Настройка кнопки меню (куда открывается приложение)

```bash
# Production (onpark.me)
BOT_TOKEN=ваш_токен npm run telegram:menu

# Или с явным URL:
BOT_TOKEN=ваш_токен WEB_APP_URL=https://onpark.me npm run telegram:menu
```

## 2. Локальная разработка (тестирование в Telegram)

Telegram не может открыть `localhost` — нужен публичный URL. Используйте **ngrok**:

```bash
# Терминал 1: запустить фронтенд
npm run start

# Терминал 2: туннель
npx ngrok http 3000

# Терминал 3: привязать бота к ngrok-URL (например https://abc123.ngrok-free.app)
BOT_TOKEN=ваш_токен WEB_APP_URL=https://abc123.ngrok-free.app npm run telegram:menu
```

После этого откройте бота в Telegram и нажмите кнопку меню — откроется ваше локальное приложение.

## 3. API для Telegram Mini App

При локальной разработке фронтенд ходит на `REACT_APP_API_BASE`. Если используете ngrok для фронта, API остаётся на `localhost:5088` — с телефона он будет недоступен. Варианты:

- Деплой API (например, Azure) и `REACT_APP_API_BASE=https://...` для production
- Или отдельный ngrok-туннель для API и `REACT_APP_API_BASE=https://api-xxx.ngrok-free.app`
