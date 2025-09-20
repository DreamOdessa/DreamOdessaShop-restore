# Інструкції для деплою Dream E-commerce

## Для деплою на Replit

1. **Налаштування Environment Variables:**
   - `DATABASE_URL` - URL бази даних PostgreSQL
   - `SESSION_SECRET` - секретний ключ для сесій
   - `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_PORT` - налаштування пошти
   - `FROM_EMAIL` - email відправника
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` - Google OAuth
   - `TWILIO_*` - Twilio для SMS (опціонально)

2. **Запуск міграцій:**
   ```bash
   tsx migrate.ts
   ```

3. **Збірка та запуск:**
   ```bash
   npm run build
   npm start
   ```

## База даних

База даних містить:
- 10 таблиць (users, products, categories, orders, та ін.)
- Підтримка багатомовності (ua, ru, en)
- Система аутентифікації користувачів
- Telegram bot інтеграція для верифікації

## Структура проекту

- `/client` - React frontend
- `/server` - Express.js backend  
- `/shared` - Спільні типи та схеми
- `/migrations` - Міграції бази даних

## Важливі примітки

- Переконайтеся, що всі environment variables налаштовані
- База даних має бути доступна з продакшн сервера
- Telegram bot токен потрібний для верифікації телефонів