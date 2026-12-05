// /post: ссылки в рассылке превращаются в кнопки, публикация в канал только после подтверждения админом
const http = require('http'), assert = require('assert');
const sent = []; let q = [], uid = 1;
const srv = http.createServer((req, res) => {
  let b = ''; req.on('data', d => b += d); req.on('end', () => {
    const m = req.url.split('/').pop(), body = b ? JSON.parse(b) : {};
    let result = true;
    if (m === 'getUpdates') { result = q; q = []; if (!result.length) return setTimeout(() => res.end(JSON.stringify({ ok: true, result: [] })), 150); }
    else if (['sendMessage', 'sendPhoto'].includes(m)) { sent.push({ m, ...body }); result = { message_id: 50 + sent.length, chat: { id: body.chat_id } }; }
    else sent.push({ m, ...body });
    res.end(JSON.stringify({ ok: true, result }));
  });
}).listen(0, async () => {
  const bot = require('../bot')({ token: 'T', appUrl: 'https://x.test', api: 'http://127.0.0.1:' + srv.address().port, adminChat: '7', channel: '@ch' });
  const text = '/post Играть: https://t.me/KozelBuraBot/Bura\nЧат: https://t.me/burkozel_chat\nЖирно и ссылка Сайт';
  const o = s => text.indexOf(s);
  q.push({ update_id: uid++, message: { message_id: 1, chat: { id: 7, type: 'private' }, text, entities: [
    { type: 'bot_command', offset: 0, length: 5 }, { type: 'url', offset: o('https://t.me/Koz'), length: 30 }, { type: 'url', offset: o('https://t.me/burk'), length: 26 },
    { type: 'bold', offset: o('Жирно'), length: 5 }, { type: 'text_link', offset: o('Сайт'), length: 4, url: 'https://example.com/a' }] } });
  // посторонний пользователь не может публиковать
  q.push({ update_id: uid++, message: { message_id: 2, chat: { id: 99, type: 'private' }, text: '/post hi https://t.me/burkozel_chat', entities: [{ type: 'url', offset: 9, length: 26 }] } });
  await new Promise(r => setTimeout(r, 1500));
  const prev = sent.filter(x => x.m === 'sendMessage' && x.chat_id === 7).pop();
  assert(prev && prev.text.indexOf('http') < 0, 'в превью нет голых ссылок: ' + (prev && prev.text));
  assert(!/Играть:|Чат:/.test(prev.text), 'подписи «Играть:» и «Чат:» убраны: ' + prev.text);
  const kb = prev.reply_markup.inline_keyboard;
  assert.strictEqual(kb[0][0].text, '🎮 Играть'); assert.strictEqual(kb[1][0].text, '💬 Чат игроков'); assert.strictEqual(kb[1][1].text, '🔗 Сайт');
  assert(kb[kb.length - 1][0].callback_data.startsWith('pub:'));
  assert(prev.entities.some(e => e.type === 'bold' && prev.text.substr(e.offset, e.length) === 'Жирно'), 'жирный на месте');
  assert(!sent.some(x => x.chat_id === '@ch'), 'до подтверждения в канал ничего не уходит');
  assert(!sent.some(x => x.chat_id === 99 && x.reply_markup && JSON.stringify(x).includes('pub:')), 'чужой не получает превью');
  q.push({ update_id: uid++, callback_query: { id: 'c1', data: kb[kb.length - 1][0].callback_data, message: { message_id: 60, chat: { id: 7 } } } });
  await new Promise(r => setTimeout(r, 1200));
  const pub = sent.find(x => x.chat_id === '@ch');
  assert(pub && pub.reply_markup.inline_keyboard.length === 2 && pub.text.indexOf('http') < 0, 'пост ушёл в канал с кнопками');
  console.log('OK post'); bot(); srv.close(); process.exit(0);
});
setTimeout(() => { console.log('TIMEOUT'); process.exit(1); }, 15000);
