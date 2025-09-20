#!/usr/bin/env node

import pkg from 'pg';
const { Client } = pkg;

async function testLogin() {
  console.log('🧪 Тестируем вход в продакшн базу...');
  
  // Тестируем прямое подключение к базе
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    
    // Проверяем пользователя с номером +380730672127
    const result = await client.query(`
      SELECT id, phone, email, role, first_name, last_name, is_verified, password
      FROM users 
      WHERE phone = '+380730672127'
    `);
    
    if (result.rows.length > 0) {
      const user = result.rows[0];
      console.log('✅ Найден пользователь в продакшн базе:');
      console.log('ID:', user.id);
      console.log('Телефон:', user.phone);
      console.log('Email:', user.email);
      console.log('Роль:', user.role);
      console.log('Имя:', user.first_name, user.last_name);
      console.log('Верифицирован:', user.is_verified);
      console.log('Пароль установлен:', user.password ? 'ДА' : 'НЕТ');
      
      if (user.role === 'admin') {
        console.log('🔐 СТАТУС: Админские права ПОДТВЕРЖДЕНЫ в продакшн базе!');
      } else {
        console.log('❌ ПРОБЛЕМА: Роль не admin, а:', user.role);
      }
    } else {
      console.log('❌ Пользователь с номером +380730672127 НЕ НАЙДЕН в продакшн базе');
    }
    
  } catch (error) {
    console.error('❌ Ошибка:', error.message);
  } finally {
    await client.end();
  }
}

// Тестируем API вход
async function testAPI() {
  console.log('\n🌐 Тестируем API вход...');
  
  try {
    const response = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phone: '+380730672127',
        password: 'Denya1996'
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ API вход успешен!');
      console.log('Роль из API:', data.user?.role);
      console.log('Email из API:', data.user?.email);
      
      if (data.user?.role === 'admin') {
        console.log('🔐 API ПОДТВЕРЖДАЕТ: Админские права есть!');
      } else {
        console.log('❌ API показывает роль:', data.user?.role);
      }
    } else {
      console.log('❌ Ошибка API входа:', response.status, await response.text());
    }
  } catch (error) {
    console.log('❌ Ошибка при тестировании API:', error.message);
  }
}

testLogin().then(() => testAPI());