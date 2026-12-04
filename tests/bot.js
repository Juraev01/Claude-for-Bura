// Проверка бота на поддельном Telegram API (без сети и без настоящего токена)
const http = require('http'), { spawn } = require('child_process');
const calls = []; let sent = false;
const api = http.createServer((req, res) => {
  let b = ''; req.on('data', d => b += d); req.on('end', () => {
    const m = req.url.split('/').pop(), body = JSON.parse(b || '{}'); calls.push([m, body]);
    let result = true;
    if (m === 'getUpdates') {
      if (!sent) { sent = true; result = [
        { update_id: 1, message: { chat: { id: 7, type: 'private' }, text: '/start' } },
        { update_id: 2, message: { chat: { id: 8, type: 'group' }, text: '/start' } },
        { update_id: 3, message: { chat: { id: 7, type: 'private' }, text: 'привет' } },
        { update_id: 4, message: { chat: { id: 7, type: 'private' }, text: '/rules@KozelBuraBot' } },
        { update_id: 5, message: { message_id: 9, chat: { id: 7, type: 'private' }, text: '/admin WRONG' } },
        { update_id: 6, message: { message_id: 10, chat: { id: 7, type: 'private' }, text: '/admin K1' } }]; }
      else { setTimeout(() => res.end(JSON.stringify({ ok: true, result: [] })), 300); return; }
    }
    res.end(JSON.stringify({ ok: true, result }));
  });
}).listen(3199, async () => {
  const s = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3198', BOT_TOKEN: 'SECRET123', ADMIN_KEY: 'K1', DATA_DIR: '/tmp/bot_test_data', TG_API: 'http://localhost:3199', APP_URL: 'https://x.test' } });
  let log = ''; s.stdout.on('data', d => log += d); s.stderr.on('data', d => log += d);
  await new Promise(r => setTimeout(r, 2000));
  await fetch('http://localhost:3198/feedback', { method: 'POST', body: JSON.stringify({ text: 'тест-отзыв', contact: '@x' }) }).catch(() => {});
  await new Promise(r => setTimeout(r, 700)); s.kill('SIGTERM'); await new Promise(r => setTimeout(r, 500)); api.close();
  const sm = calls.filter(c => c[0] === 'sendMessage' || c[0] === 'sendPhoto').map(c => c[1]), names = calls.map(c => c[0]);
  const P = [];
  if (!names.includes('setChatMenuButton')) P.push('нет setChatMenuButton');
  if (!names.includes('setMyCommands')) P.push('нет setMyCommands');
  if (sm.length !== 5) P.push('ожидалось 5 ответов, пришло ' + sm.length);
  if (!sm.some(x => /Новый отзыв/.test(x.text || '') && /тест-отзыв/.test(x.text))) P.push('нет уведомления об отзыве');
  if (sm.filter(x => /Вы получаете/.test(x.text || '')).length !== 1) P.push('/admin: ожидался ровно один ack');
  if (sm.some(x => String(x.chat_id) !== '7')) P.push('ответ в группу');
  if (!sm[0] || !/Бур-козёл/.test(sm[0].caption || sm[0].text) || sm[0].reply_markup.inline_keyboard[0][0].web_app.url !== 'https://x.test') P.push('плохой /start');
  if (!calls.some(c => c[0] === 'sendPhoto' && /\/promo\/banner\.jpg(\?v=\w+)?$/.test(c[1].photo))) P.push('нет баннера в /start');
  if (log.includes('SECRET123')) P.push('токен в логе');
  console.log(names.join(','), '\nlog:', log.trim(), '\nPROBLEMS', P);
});
