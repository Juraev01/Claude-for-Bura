// Уведомления владельцу в Telegram: запуск, ошибка у игрока (с ограничением частоты)
const { spawn } = require('child_process'), http = require('http'), fs = require('fs');
const DIR = '/tmp/al_test_data'; fs.rmSync(DIR, { recursive: true, force: true });
const got = [], bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const tg = http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => {
  if (/getUpdates/.test(req.url)) return setTimeout(() => { res.setHeader('Content-Type', 'application/json'); res.end('{"ok":true,"result":[]}'); }, 800);
  if (/sendMessage/.test(req.url)) { try { got.push(JSON.parse(b)); } catch (e) { } }
  res.setHeader('Content-Type', 'application/json'); res.end('{"ok":true,"result":{}}'); }); });
const wait = ms => new Promise(r => setTimeout(r, ms));
tg.listen(3130, async () => {
  const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3131', RENDER: '1', RENDER_GIT_COMMIT: 'abc1234def', BOT_TOKEN: '1:T', ADMIN_CHAT: '777', TG_API: 'http://127.0.0.1:3130', DATA_DIR: DIR }, stdio: 'ignore' });
  await wait(4500);
  ok(got.some(m => m.chat_id == 777 && /запущен/.test(m.text) && /abc1234/.test(m.text)), 'нет уведомления о запуске ' + JSON.stringify(got));
  const post = () => fetch('http://localhost:3131/log', { method: 'POST', body: JSON.stringify({ msg: 'TypeError: x is undefined', where: 'app.js:10' }) });
  await post(); await post(); await wait(600);
  const errs = got.filter(m => /Ошибка у игрока/.test(m.text)); ok(errs.length === 1 && /TypeError/.test(errs[0].text), 'ошибка игрока: ' + errs.length);
  srv.kill('SIGTERM'); await wait(1500);
  ok(got.some(m => /перезапускается/.test(m.text)), 'нет уведомления о перезапуске');
  console.log('PROBLEMS', bad); tg.close(); process.exit(0);
});
