// Simple Telegram Bot for verification
// Run: node telegram-bot.js

const https = require('https');
const http = require('http');

const BOT_TOKEN = '8118662515:AAHPtZjPM3kIiX7jdblLtMIgKfBfAPVmN8c';
const API_BASE_URL = 'http://localhost:5000';

// Simple HTTP request helper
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

// Send message to Telegram
async function sendMessage(chatId, text, keyboard = null) {
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
  const body = JSON.stringify({
    chat_id: chatId,
    text: text,
    parse_mode: 'HTML',
    reply_markup: keyboard
  });

  try {
    await makeRequest(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    });
  } catch (error) {
    console.error('Error sending message:', error);
  }
}

// Process incoming updates
async function processUpdate(update) {
  if (!update.message) return;

  const chatId = update.message.chat.id;
  const text = update.message.text;
  const contact = update.message.contact;
  const username = update.message.from.username || update.message.from.first_name;
  const telegramId = update.message.from.id.toString();

  console.log(`Message from ${username} (${telegramId}): ${text || (contact ? 'contact shared' : 'unknown')}`);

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
      '🎉 Ласкаво просимо до Dream!\n\n' +
      '📞 Для підтвердження реєстрації натисніть кнопку нижче, щоб поділитися своїм номером телефону.\n\n' +
      '✅ Якщо ваш номер співпадає з тим, що ви вказали при реєстрації, верифікація пройде автоматично!',
      keyboard
    );
    return;
  }

  // Handle contact sharing (automatic verification)
  if (contact) {
    const phoneNumber = contact.phone_number;
    const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
    
    try {
      // Check if there's a pending verification for this phone
      const checkUrl = `${API_BASE_URL}/api/telegram/check-phone/${encodeURIComponent(formattedPhone)}`;
      const checkResponse = await makeRequest(checkUrl);
      const checkData = JSON.parse(checkResponse.data);

      if (checkData.success) {
        // Auto-verify with contact sharing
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
          await sendMessage(chatId, '✅ Верифікація успішна!\n\nВаш номер телефону підтверджено. Тепер ви можете використовувати всі функції сайту Dream!');
        } else {
          await sendMessage(chatId, '❌ Помилка верифікації.\n\n' + (verifyData.message || 'Спробуйте ще раз.'));
        }
      } else {
        await sendMessage(chatId, '📱 Номер телефону отримано, але не знайдено активної реєстрації.\n\nСпочатку зареєструйтеся на сайті, а потім поверніться сюди для підтвердження.');
      }
    } catch (error) {
      console.error('Contact verification error:', error);
      await sendMessage(chatId, '❌ Помилка сервера. Спробуйте пізніше.');
    }
    return;
  }

  // Parse phone and code from message (legacy method)
  if (text) {
    const parts = text.trim().split(' ');
  if (parts.length === 2) {
    const [phone, code] = parts;
    
    try {
      // Check if verification exists
      const checkUrl = `${API_BASE_URL}/api/telegram/verification/${encodeURIComponent(phone)}/${code}`;
      const checkResponse = await makeRequest(checkUrl);
      const checkData = JSON.parse(checkResponse.data);

      if (!checkData.success) {
        await sendMessage(chatId, 
          '❌ Код не знайдений або застарілий.\n\n' +
          'Перевірте правильність номеру телефону та коду, або спробуйте отримати новий код на сайті.'
        );
        return;
      }

      // Verify the code
      const verifyResponse = await makeRequest(`${API_BASE_URL}/api/telegram/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          code,
          telegramId,
          telegramUsername: username
        })
      });

      const verifyData = JSON.parse(verifyResponse.data);

      if (verifyData.success) {
        await sendMessage(chatId, 
          '✅ Верифікація успішна!\n\n' +
          'Ваш аккаунт тепер підключений до Telegram. ' +
          'Ви можете повернутися на сайт та увійти у свій аккаунт.'
        );
      } else {
        await sendMessage(chatId, 
          '❌ Помилка верифікації.\n\n' +
          verifyData.message || 'Спробуйте ще раз або зверніться до підтримки.'
        );
      }

    } catch (error) {
      console.error('Verification error:', error);
      await sendMessage(chatId, 
        '❌ Помилка сервера.\n\n' +
        'Спробуйте пізніше або зверніться до підтримки.'
      );
    }
  } else {
    await sendMessage(chatId, 
      '📋 Неправильний формат.\n\n' +
      'Надішліть номер телефону та код у форматі:\n' +
      '<code>+380730672127 123456</code>'
    );
  }
  }
}

// Long polling to get updates
async function getUpdates(offset = 0) {
  try {
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/getUpdates?offset=${offset}&timeout=30`;
    const response = await makeRequest(url);
    const data = JSON.parse(response.data);

    if (data.ok && data.result.length > 0) {
      for (const update of data.result) {
        await processUpdate(update);
        offset = update.update_id + 1;
      }
    }

    // Continue polling
    setTimeout(() => getUpdates(offset), 1000);
  } catch (error) {
    console.error('Error getting updates:', error);
    setTimeout(() => getUpdates(offset), 5000);
  }
}

// Start the bot
console.log('🤖 Dream Telegram Bot started...');
console.log('📱 Send /start to begin verification');
getUpdates();