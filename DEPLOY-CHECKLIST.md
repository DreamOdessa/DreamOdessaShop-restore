# ✅ Чекліст для нового деплою Dream E-commerce

## Крок 1: Environment Variables
Переконайтеся що ВСІ змінні скопійовані на новий деплой:

```bash
# Основні (ОБОВ'ЯЗКОВІ)
DATABASE_URL=postgresql://...
SESSION_SECRET=your-secret-key

# Email (Gmail SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
FROM_EMAIL=your-email@gmail.com

# Google OAuth
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...

# Object Storage (Replit автоматично)
DEFAULT_OBJECT_STORAGE_BUCKET_ID=...
PRIVATE_OBJECT_DIR=...
PUBLIC_OBJECT_SEARCH_PATHS=...

# PostgreSQL (автоматично)
PGHOST=...
PGPORT=5432
PGUSER=...
PGPASSWORD=...
PGDATABASE=...

# Telegram Bot (для верифікації)
TWILIO_ACCOUNT_SID=optional
TWILIO_AUTH_TOKEN=optional
TWILIO_PHONE_NUMBER=optional
```

## Крок 2: Перевірка бази даних
Запустіть перевірку:
```bash
node check-db.js
```

Має показати:
- ✅ Підключення успішне
- 📋 10 таблиць в базі
- 📊 Дані присутні (користувачі, категорії, продукти)
- 👑 Адмін знайдений

## Крок 3: Збірка та запуск
```bash
npm run build
npm start
```

## Крок 4: Тестування в браузері
1. **Очистіть кеш браузера** (Ctrl+Shift+R або Ctrl+F5)
2. Відкрийте сайт в інкогніто режимі
3. Перевірте:
   - Відображаються категорії на головній сторінці
   - Відображається продукт "Апельсин"
   - Логін через Google працює
   - Адмін панель доступна для адміна

## Можливі проблеми та рішення

### ❌ Категорії не відображаються
- Очистіть кеш браузера повністю
- Перевірте console в браузері на помилки
- Переконайтеся що API відповідає: `/api/categories`

### ❌ Google OAuth не працює
- Додайте новий домен деплою в Google Console
- Перевірте GOOGLE_CLIENT_ID та GOOGLE_CLIENT_SECRET

### ❌ База даних не підключається
- Запустіть `node check-db.js`
- Перевірте DATABASE_URL

### ❌ Адмін панель не з'являється
- Увійдіть через Google з email: denyakray@gmail.com
- Перевірте що роль admin встановлена в базі

## Готовність до продакшн

✅ База даних: 10 таблиць, всі дані на місці
✅ Міграції: готові для будь-якого типу деплою  
✅ API: повністю функціональне
✅ Додаток: готовий до використання