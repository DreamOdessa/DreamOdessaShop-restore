// Простий скрипт для перевірки підключення до бази даних
import { neon } from '@neondatabase/serverless';

async function checkDatabase() {
  console.log('🔍 Перевірка підключення до бази даних...');
  
  if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL не встановлено');
    process.exit(1);
  }
  
  try {
    const sql = neon(process.env.DATABASE_URL);
    
    // Перевірка підключення
    const result = await sql`SELECT NOW() as current_time`;
    console.log('✅ Підключення до бази успішне:', result[0].current_time);
    
    // Перевірка таблиць
    const tables = await sql`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `;
    console.log('📋 Таблиці в базі:', tables.map(t => t.table_name).join(', '));
    
    // Перевірка даних
    const userCount = await sql`SELECT COUNT(*) as count FROM users`;
    const categoryCount = await sql`SELECT COUNT(*) as count FROM categories`;
    const productCount = await sql`SELECT COUNT(*) as count FROM products`;
    
    console.log('📊 Кількість записів:');
    console.log(`   Користувачі: ${userCount[0].count}`);
    console.log(`   Категорії: ${categoryCount[0].count}`);
    console.log(`   Продукти: ${productCount[0].count}`);
    
    // Перевірка адміна
    const admin = await sql`SELECT email, role FROM users WHERE role = 'admin' LIMIT 1`;
    if (admin.length > 0) {
      console.log('👑 Адмін знайдений:', admin[0].email);
    } else {
      console.log('⚠️ Адмін не знайдений');
    }
    
    console.log('🎉 База даних повністю функціональна!');
    
  } catch (error) {
    console.error('❌ Помилка підключення:', error.message);
    process.exit(1);
  }
}

checkDatabase();