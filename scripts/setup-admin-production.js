#!/usr/bin/env node

import pkg from 'pg';
const { Client } = pkg;
import bcrypt from 'bcrypt';

async function setupAdminInProduction() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    console.log('✅ Подключено к продакшн базе данных');

    // Проверяем существующих пользователей
    const usersResult = await client.query('SELECT id, phone, email, role, first_name, last_name FROM users');
    console.log('📋 Текущие пользователи:');
    console.table(usersResult.rows);

    // Удаляем тестового админа если есть
    await client.query("DELETE FROM users WHERE id = 'test-admin-1' AND email = 'denyakray@gmail.com'");
    
    // Обновляем или создаем админа с номером +380730672127
    const updateResult = await client.query(`
      UPDATE users 
      SET email = 'denyakray@gmail.com', role = 'admin'
      WHERE phone = '+380730672127'
      RETURNING id, phone, email, role, first_name, last_name
    `);

    if (updateResult.rows.length > 0) {
      console.log('✅ Админские права обновлены для существующего пользователя:');
      console.table(updateResult.rows);
    } else {
      console.log('❌ Пользователь с номером +380730672127 не найден в продакшн базе');
      console.log('Создаем нового админа...');
      
      // Создаем админа если его нет
      const hashedPassword = await bcrypt.hash('Denya1996', 10);
      
      const insertResult = await client.query(`
        INSERT INTO users (id, phone, email, password, first_name, last_name, role, is_verified)
        VALUES (gen_random_uuid(), '+380730672127', 'denyakray@gmail.com', $1, 'Admin', 'Dream', 'admin', true)
        RETURNING id, phone, email, role, first_name, last_name
      `, [hashedPassword]);
      
      console.log('✅ Создан новый админ в продакшн базе:');
      console.table(insertResult.rows);
    }

    // Проверяем финальное состояние
    const finalResult = await client.query('SELECT id, phone, email, role, first_name, last_name FROM users WHERE role = \'admin\'');
    console.log('🔐 Финальные админы в продакшн базе:');
    console.table(finalResult.rows);

  } catch (error) {
    console.error('❌ Ошибка при работе с продакшн базой:', error.message);
  } finally {
    await client.end();
  }
}

setupAdminInProduction();