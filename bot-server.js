const express = require('express');
const https = require('https');

const app = express();
const BOT_TOKEN = '8118662515:AAHPtZjPM3kIiX7jdblLtMIgKfBfAPVmN8c';
const PORT = process.env.BOT_PORT || 3001;

app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'Bot server running', timestamp: new Date().toISOString() });
});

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
    console.log(`✅ Sent to ${chatId}: ${text.substring(0, 30)}...`);
  } catch (error) {
    console.error('❌ Send error:', error.message);
  }
}

async function processUpdate(update) {
  if (!update.message) return;

  const chatId = update.message.chat.id;
  const text = update.message.text;
  const contact = update.message.contact;
  const username = update.message.from.username || update.message.from.first_name;

  console.log(`📨 From ${username}: ${text || (contact ? 'contact' : 'other')}`);

  if (text === '/start') {
    const keyboard = {
      keyboard: [[{
        text: "📱 Поділитися номером телефону",
        request_contact: true
      }]],
      resize_keyboard: true,
      one_time_keyboard: true
    };
    
    await sendMessage(chatId, '🎉 Привіт! Для підтвердження реєстрації на сайті Dream натисніть кнопку нижче:', keyboard);
    return;
  }

  if (contact) {
    const phoneNumber = contact.phone_number;
    const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
    const telegramId = update.message.from.id.toString();
    
    console.log('📱 Contact received:', formattedPhone);
    
    try {
      // Check if user exists with this phone
      const checkUrl = `http://localhost:5000/api/telegram/check-phone/${encodeURIComponent(formattedPhone)}`;
      const checkResponse = await makeRequest(checkUrl);
      const checkData = JSON.parse(checkResponse.data);

      if (checkData.success) {
        // Auto-verify via contact
        const verifyResponse = await makeRequest('http://localhost:5000/api/telegram/verify-contact', {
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
          await sendMessage(chatId, '✅ Верифікація успішна!\n\nВаш номер підтверджено. Тепер ви можете входити на сайт Dream!');
        } else {
          await sendMessage(chatId, '❌ Помилка верифікації: ' + (verifyData.message || 'Спробуйте ще раз'));
        }
      } else {
        await sendMessage(chatId, '📱 Номер отримано, але активної реєстрації не знайдено.\n\nСпочатку зареєструйтесь на сайті Dream, а потім поверніться для підтвердження.');
      }
    } catch (error) {
      console.error('❌ Verification error:', error.message);
      await sendMessage(chatId, '❌ Помилка сервера. Спробуйте пізніше або зверніться до підтримки.');
    }
    return;
  }

  await sendMessage(chatId, '❓ Для початку роботи надішліть /start');
}

let lastUpdateId = 0;

async function getUpdates() {
  try {
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/getUpdates?offset=${lastUpdateId + 1}&timeout=10`;
    const response = await makeRequest(url);
    const data = JSON.parse(response.data);

    if (data.ok && data.result && data.result.length > 0) {
      for (const update of data.result) {
        await processUpdate(update);
        lastUpdateId = update.update_id;
      }
    }
  } catch (error) {
    console.error('❌ Update error:', error.message);
  }
  
  // Continue polling
  setTimeout(getUpdates, 1000);
}

// Start bot polling
console.log('🤖 Bot server starting on port', PORT);
getUpdates();

// Start HTTP server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`📡 Bot HTTP server running on port ${PORT}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
});