const https = require('https');

const BOT_TOKEN = '8118662515:AAHPtZjPM3kIiX7jdblLtMIgKfBfAPVmN8c';

console.log('🤖 Simple Telegram Bot starting...');

function request(url, options = {}) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

async function sendMessage(chatId, text, keyboard) {
  try {
    await request(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, reply_markup: keyboard })
    });
    console.log(`✅ Sent: ${text.substring(0, 30)}...`);
  } catch (e) {
    console.log(`❌ Send error: ${e.message}`);
  }
}

async function processUpdate(update) {
  if (!update.message) return;
  
  const { chat: { id: chatId }, text, contact, from: { username = 'User' } } = update.message;
  
  console.log(`📨 ${username}: ${text || 'contact'}`);
  
  if (text === '/start') {
    await sendMessage(chatId, '🎉 Привіт! Натисніть кнопку для підтвердження:', {
      keyboard: [[{ text: "📱 Поділитися номером телефону", request_contact: true }]],
      resize_keyboard: true,
      one_time_keyboard: true
    });
  } else if (contact) {
    const phone = contact.phone_number.startsWith('+') ? contact.phone_number : `+${contact.phone_number}`;
    
    try {
      const checkResp = await request(`http://localhost:5000/api/telegram/check-phone/${encodeURIComponent(phone)}`);
      
      if (checkResp.success) {
        const verifyResp = await request('http://localhost:5000/api/telegram/verify-contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone, telegramId: update.message.from.id.toString(), telegramUsername: username })
        });
        
        if (verifyResp.success) {
          await sendMessage(chatId, '✅ Верифікація успішна!\n\nВаш номер підтверджено. Тепер ви можете входити на сайт Dream!');
        } else {
          await sendMessage(chatId, '❌ Помилка верифікації');
        }
      } else {
        await sendMessage(chatId, '📱 Номер отримано, але реєстрації не знайдено.\n\nСпочатку зареєструйтесь на сайті Dream.');
      }
    } catch (e) {
      console.log(`❌ API error: ${e.message}`);
      await sendMessage(chatId, '❌ Помилка сервера. Спробуйте пізніше.');
    }
  } else {
    await sendMessage(chatId, 'Надішліть /start для початку');
  }
}

let offset = 0;

async function getUpdates() {
  try {
    const data = await request(`https://api.telegram.org/bot${BOT_TOKEN}/getUpdates?offset=${offset}&timeout=30`);
    
    if (data.ok && data.result.length > 0) {
      for (const update of data.result) {
        await processUpdate(update);
        offset = update.update_id + 1;
      }
    }
  } catch (e) {
    console.log(`❌ Update error: ${e.message}`);
  }
  
  setTimeout(getUpdates, 1000);
}

getUpdates();