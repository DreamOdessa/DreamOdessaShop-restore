// Простий Telegram Bot для верифікації
const https = require('https');
const http = require('http');

const BOT_TOKEN = '8118662515:AAHPtZjPM3kIiX7jdblLtMIgKfBfAPVmN8c';
const API_BASE_URL = 'http://localhost:5000';

// HTTP запит
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const isHttps = url.startsWith('https://');
    const requestModule = isHttps ? https : http;
    
    const req = requestModule.request(url, options, (res) => {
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
    parse_mode: 'HTML',
    reply_markup: keyboard
  });

  try {
    const response = await makeRequest(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    });
    console.log('Message sent to chat:', chatId);
  } catch (error) {
    console.error('Error sending message:', error);
  }
}

// Обробити повідомлення
async function processUpdate(update) {
  if (!update.message) return;

  const chatId = update.message.chat.id;
  const text = update.message.text;
  const contact = update.message.contact;
  const username = update.message.from.username || update.message.from.first_name;

  console.log(`📩 Повідомлення від ${username}: ${text || (contact ? 'контакт' : 'інше')}`);

  // Команда /start
  if (text === '/start') {
    console.log('🚀 Обробляємо /start команду');
    
    const keyboard = {
      keyboard: [[{
        text: "📱 Поділитися номером телефону",
        request_contact: true
      }]],
      resize_keyboard: true,
      one_time_keyboard: true
    };
    
    await sendMessage(chatId, 
      '🎉 Вітаємо в Dream!\n\n📞 Натисніть кнопку нижче для верифікації:', 
      keyboard
    );
    return;
  }

  // Отримано контакт
  if (contact) {
    const phoneNumber = contact.phone_number;
    const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
    const telegramId = update.message.from.id.toString();
    
    console.log('📱 Отримано контакт:', formattedPhone);
    
    try {
      // Перевірка чи є реєстрація для цього номера
      const checkUrl = `${API_BASE_URL}/api/telegram/check-phone/${encodeURIComponent(formattedPhone)}`;
      const checkResponse = await makeRequest(checkUrl);
      const checkData = JSON.parse(checkResponse.data);

      if (checkData.success) {
        // Автоверифікація через контакт
        const verifyResponse = await makeRequest(`${API_BASE_URL}/api/telegram/verify-contact`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: formattedPhone,
            telegramId,
            telegramUsername: username
          })
        });

        const verifyData = JSON.parse(verifyResponse.data);

        if (verifyData.success) {
          await sendMessage(chatId, '✅ Верифікація успішна!\n\nВаш номер підтверджено. Можете входити на сайт Dream!');
        } else {
          await sendMessage(chatId, '❌ Помилка верифікації: ' + (verifyData.message || 'Спробуйте ще раз'));
        }
      } else {
        await sendMessage(chatId, '📱 Номер отримано, але активної реєстрації не знайдено.\n\nСпочатку зареєструйтеся на сайті, а потом поверніться для підтвердження.');
      }
    } catch (error) {
      console.error('❌ Помилка верифікації контакту:', error);
      await sendMessage(chatId, '❌ Помилка сервера. Спробуйте пізніше.');
    }
    return;
  }

  // Інші повідомлення
  await sendMessage(chatId, '❓ Натисніть /start для початку');
}

// Отримати оновлення
async function getUpdates(offset = 0) {
  try {
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/getUpdates?offset=${offset}&timeout=10`;
    const response = await makeRequest(url);
    const data = JSON.parse(response.data);

    if (data.ok && data.result.length > 0) {
      console.log(`📨 Отримано ${data.result.length} оновлень`);
      for (const update of data.result) {
        await processUpdate(update);
        offset = update.update_id + 1;
      }
    }

    // Продовжуємо опитування
    setTimeout(() => getUpdates(offset), 1000);
  } catch (error) {
    console.error('❌ Помилка отримання оновлень:', error.message);
    setTimeout(() => getUpdates(offset), 5000);
  }
}

// Запуск бота
console.log('🤖 Запускаємо простий Dream Bot...');
console.log('📱 Надішліть /start для тестування');

// Тестове повідомлення при старті
setTimeout(async () => {
  try {
    const testResponse = await makeRequest(`https://api.telegram.org/bot${BOT_TOKEN}/getMe`);
    const botInfo = JSON.parse(testResponse.data);
    if (botInfo.ok) {
      console.log(`✅ Бот активний: @${botInfo.result.username}`);
    }
  } catch (error) {
    console.error('❌ Помилка перевірки бота:', error.message);
  }
}, 2000);

getUpdates();