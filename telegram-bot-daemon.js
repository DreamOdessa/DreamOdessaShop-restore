#!/usr/bin/env node

const https = require('https');
const fs = require('fs');

const BOT_TOKEN = '8118662515:AAHPtZjPM3kIiX7jdblLtMIgKfBfAPVmN8c';
const LOG_FILE = 'telegram-bot.log';

function log(message) {
  const timestamp = new Date().toISOString();
  const logEntry = `[${timestamp}] ${message}\n`;
  console.log(message);
  fs.appendFileSync(LOG_FILE, logEntry);
}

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

async function sendMessage(chatId, text, keyboard = null) {
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
  const body = JSON.stringify({
    chat_id: chatId,
    text: text,
    reply_markup: keyboard
  });

  try {
    await makeRequest(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    });
    log(`✅ Message sent to ${chatId}`);
  } catch (error) {
    log(`❌ Error sending message: ${error.message}`);
  }
}

async function processUpdate(update) {
  if (!update.message) return;

  const chatId = update.message.chat.id;
  const text = update.message.text;
  const contact = update.message.contact;
  const username = update.message.from.username || update.message.from.first_name;

  log(`📨 Message from ${username} (${chatId}): ${text || 'contact'}`);

  if (text === '/start') {
    const keyboard = {
      keyboard: [[{
        text: "📱 Поділитися номером телефону",
        request_contact: true
      }]],
      resize_keyboard: true,
      one_time_keyboard: true
    };
    
    await sendMessage(chatId, '🎉 Привіт! Для підтвердження реєстрації на сайті Dream натисніть кнопку:', keyboard);
    return;
  }

  if (contact) {
    const phoneNumber = contact.phone_number;
    const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
    const telegramId = update.message.from.id.toString();
    
    log(`📱 Contact received: ${formattedPhone} from ${username}`);
    
    try {
      // Check if user exists
      const checkUrl = `http://localhost:5000/api/telegram/check-phone/${encodeURIComponent(formattedPhone)}`;
      const checkResponse = await makeRequest(checkUrl);
      
      if (checkResponse.status !== 200) {
        await sendMessage(chatId, '❌ Помилка зв\'язку з сервером. Спробуйте пізніше.');
        return;
      }

      const checkData = JSON.parse(checkResponse.data);

      if (checkData.success) {
        // Verify user
        const verifyResponse = await makeRequest('http://localhost:5000/api/telegram/verify-contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: formattedPhone,
            telegramId,
            telegramUsername: username
          })
        });

        if (verifyResponse.status === 200) {
          const verifyData = JSON.parse(verifyResponse.data);
          if (verifyData.success) {
            await sendMessage(chatId, '✅ Верифікація успішна!\n\nВаш номер підтверджено. Тепер ви можете входити на сайт Dream!');
            log(`✅ User verified: ${formattedPhone}`);
          } else {
            await sendMessage(chatId, '❌ Помилка верифікації: ' + (verifyData.message || 'Невідома помилка'));
          }
        } else {
          await sendMessage(chatId, '❌ Помилка сервера під час верифікації');
        }
      } else {
        await sendMessage(chatId, '📱 Номер отримано, але активної реєстрації не знайдено.\n\n💡 Спочатку зареєструйтеся на сайті Dream, а потім поверніться для підтвердження.');
      }
    } catch (error) {
      log(`❌ Verification error: ${error.message}`);
      await sendMessage(chatId, '❌ Технічна помилка. Спробуйте пізніше.');
    }
    return;
  }

  await sendMessage(chatId, '❓ Для початку роботи надішліть /start');
}

let lastUpdateId = 0;

async function polling() {
  try {
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/getUpdates?offset=${lastUpdateId + 1}&timeout=30`;
    const response = await makeRequest(url);
    
    if (response.status !== 200) {
      log(`❌ Telegram API error: ${response.status}`);
      return;
    }

    const data = JSON.parse(response.data);

    if (data.ok && data.result && data.result.length > 0) {
      for (const update of data.result) {
        await processUpdate(update);
        lastUpdateId = update.update_id;
      }
    }
  } catch (error) {
    log(`❌ Polling error: ${error.message}`);
  }
}

// Graceful shutdown
process.on('SIGINT', () => {
  log('🛑 Bot stopping...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  log('🛑 Bot terminated');
  process.exit(0);
});

// Start daemon
log('🤖 Telegram Bot Daemon starting...');
log(`🔗 Bot token: ${BOT_TOKEN.substring(0, 20)}...`);

async function main() {
  while (true) {
    await polling();
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}

main().catch(error => {
  log(`💥 Fatal error: ${error.message}`);
  process.exit(1);
});