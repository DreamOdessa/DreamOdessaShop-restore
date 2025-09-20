#!/usr/bin/env node

import pkg from 'pg';
const { Client } = pkg;

async function forceAdminRole() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    console.log('🔍 Проверяем текущее состояние базы...');

    // Показываем всех пользователей
    const allUsers = await client.query('SELECT id, phone, email, role, first_name, last_name FROM users ORDER BY phone');
    console.log('📋 ВСЕ пользователи в продакшн базе:');
    console.table(allUsers.rows);

    // Принудительно обновляем роль для нужного пользователя
    console.log('\n🔧 Принудительно устанавливаем роль admin для +380730672127...');
    
    const updateResult = await client.query(`
      UPDATE users 
      SET role = 'admin'
      WHERE phone = '+380730672127'
      RETURNING id, phone, email, role, first_name, last_name
    `);
    
    console.log('✅ Результат обновления:');
    console.table(updateResult.rows);

    // Проверяем финальное состояние
    const finalCheck = await client.query(`
      SELECT id, phone, email, role, first_name, last_name 
      FROM users 
      WHERE phone = '+380730672127'
    `);
    
    console.log('\n🔍 Финальная проверка пользователя +380730672127:');
    console.table(finalCheck.rows);
    
    if (finalCheck.rows[0]?.role === 'admin') {
      console.log('✅ УСПЕХ: Роль admin установлена!');
    } else {
      console.log('❌ ОШИБКА: Роль все еще не admin:', finalCheck.rows[0]?.role);
    }

  } catch (error) {
    console.error('❌ Ошибка:', error.message);
  } finally {
    await client.end();
  }
}

forceAdminRole();