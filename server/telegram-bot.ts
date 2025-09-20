import https from 'https';
import http from 'http';

const BOT_TOKEN = '8118662515:AAHPtZjPM3kIiX7jdblLtMIgKfBfAPVmN8c';

interface TelegramMessage {
  message_id: number;
  from: {
    id: number;
    username?: string;
    first_name: string;
  };
  chat: {
    id: number;
  };
  text?: string;
  contact?: {
    phone_number: string;
    first_name: string;
  };
}

interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
}

function makeRequest(url: string, options: any = {}): Promise<any> {
  return new Promise((resolve, reject) => {
    const isHttps = url.startsWith('https:');
    const requestModule = isHttps ? https : http;
    
    const req = requestModule.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve({ data });
        }
      });
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

async function sendMessage(chatId: number, text: string, keyboard?: any) {
  try {
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
    const payload = {
      chat_id: chatId,
      text: text,
      ...(keyboard && { reply_markup: keyboard })
    };

    await makeRequest(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    console.log(`✅ [Bot] Message sent to ${chatId}`);
  } catch (error) {
    console.error(`❌ [Bot] Send error:`, error);
  }
}

async function processUpdate(update: TelegramUpdate) {
  if (!update.message) return;

  const { message } = update;
  const chatId = message.chat.id;
  const text = message.text;
  const contact = message.contact;
  const username = message.from.username || message.from.first_name;

  console.log(`📨 [Bot] From ${username}: ${text || 'contact'}`);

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
    const telegramId = message.from.id.toString();
    
    console.log(`📱 [Bot] Contact received: ${formattedPhone}`);
    
    try {
      // Check if user exists with this phone
      const baseUrl = process.env.CUSTOM_DOMAIN || (process.env.NODE_ENV === 'production' 
        ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`
        : 'http://localhost:5000');
      const checkUrl = `${baseUrl}/api/telegram/check-phone/${encodeURIComponent(formattedPhone)}`;
      const checkResponse = await makeRequest(checkUrl);
      
      if (checkResponse.success) {
        // Auto-verify via contact
        const verifyResponse = await makeRequest(`${baseUrl}/api/telegram/verify-contact`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: formattedPhone,
            telegramId,
            telegramUsername: username
          })
        });

        if (verifyResponse.success) {
          await sendMessage(chatId, '✅ Верифікація успішна!\n\nВаш номер підтверджено. Тепер ви можете входити на сайт Dream!');
          console.log(`✅ [Bot] User verified: ${formattedPhone}`);
        } else {
          await sendMessage(chatId, '❌ Помилка верифікації: ' + (verifyResponse.message || 'Спробуйте ще раз'));
        }
      } else {
        await sendMessage(chatId, '📱 Номер отримано, але активної реєстрації не знайдено.\n\nСпочатку зареєструйтесь на сайті Dream, а потім поверніться для підтвердження.');
      }
    } catch (error) {
      console.error(`❌ [Bot] Verification error:`, error);
      await sendMessage(chatId, '❌ Помилка сервера. Спробуйте пізніше або зверніться до підтримки.');
    }
    return;
  }

  await sendMessage(chatId, '❓ Для початку роботи надішліть /start');
}

let lastUpdateId = 0;

async function pollUpdates() {
  try {
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/getUpdates?offset=${lastUpdateId + 1}&timeout=30`;
    const response = await makeRequest(url);
    
    if (response.ok && response.result && response.result.length > 0) {
      for (const update of response.result) {
        await processUpdate(update);
        lastUpdateId = update.update_id;
      }
    }
  } catch (error) {
    console.error(`❌ [Bot] Polling error:`, error);
    
    // If we get network errors in production, reduce polling frequency
    if (process.env.NODE_ENV === 'production') {
      setTimeout(pollUpdates, 10000); // 10 seconds instead of 2
      return;
    }
  }
  
  // Continue polling
  setTimeout(pollUpdates, 2000);
}

export function startTelegramBot() {
  console.log('🤖 [Bot] Starting Telegram bot...');
  
  // Start bot with error handling
  try {
    pollUpdates();
  } catch (error) {
    console.error('❌ [Bot] Failed to start:', error);
  }
}