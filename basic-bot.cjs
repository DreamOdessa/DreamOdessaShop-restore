// Базовий Telegram Bot - тільки /start і кнопка
const https = require('https');

const BOT_TOKEN = '8118662515:AAHPtZjPM3kIiX7jdblLtMIgKfBfAPVmN8c';

// HTTP запит
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, data }));
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

// Надіслати повідомлення
async function sendMessage(chatId, text, keyboard = null) {
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
  const body = JSON.stringify({
    chat_id: chatId,
    text: text,
    reply_markup: keyboard
  });

  try {
    const response = await makeRequest(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    });
    console.log(`✅ Відправлено повідомлення в чат ${chatId}`);
    return response;
  } catch (error) {
    console.error('❌ Помилка відправки:', error.message);
  }
}

// Обробити повідомлення
async function processUpdate(update) {
  if (!update.message) return;

  const chatId = update.message.chat.id;
  const text = update.message.text;
  const contact = update.message.contact;
  const username = update.message.from.username || update.message.from.first_name;

  console.log(`📨 Від ${username} (${chatId}): ${text || (contact ? 'поділився контактом' : 'інше')}`);

  // Команда /start
  if (text === '/start') {
    const keyboard = {
      keyboard: [[{
        text: "📱 Поділитися номером телефону",
        request_contact: true
      }]],
      resize_keyboard: true,
      one_time_keyboard: true
    };
    
    await sendMessage(chatId, 
      '🎉 Привіт! Це тестовий бот Dream.\n\n📱 Натисніть кнопку нижче:', 
      keyboard
    );
    return;
  }

  // Якщо поділився контактом
  if (contact) {
    await sendMessage(chatId, `✅ Дякую! Отримав ваш номер: ${contact.phone_number}`);
    return;
  }

  // Будь-які інші повідомлення
  await sendMessage(chatId, '❓ Надішліть /start щоб розпочати');
}

// Отримати оновлення від Telegram
async function getUpdates(offset = 0) {
  try {
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/getUpdates?offset=${offset}&timeout=5`;
    const response = await makeRequest(url);
    const data = JSON.parse(response.data);

    if (data.ok && data.result && data.result.length > 0) {
      for (const update of data.result) {
        await processUpdate(update);
        offset = update.update_id + 1;
      }
    }

    // Продовжуємо опитування
    setTimeout(() => getUpdates(offset), 1000);
  } catch (error) {
    console.error('❌ Помилка:', error.message);
    // Перезапуск через 5 секунд
    setTimeout(() => getUpdates(offset), 5000);
  }
}

// Старт
console.log('🤖 Базовий Dream Bot запущено');
console.log('📱 Бот: @DREAM_zakbot');
console.log('🔄 Очікую повідомлення...');

getUpdates();