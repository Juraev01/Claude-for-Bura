// Резервная копия: файлы аккаунтов и платежей приходят администратору в бота
const { spawn } = require('child_process'), http = require('http'), fs = require('fs');
const DIR = '/tmp/bk_test_data'; fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(DIR + '/epoch', '2'); fs.writeFileSync(DIR + '/accounts.json', JSON.stringify({ 5: { profile: { name: 'Z', coins: 1000, xp: 0, st: {}, v: 2, cr: 0 }, rev: 1, created: 1, seen: 1 } }));
fs.writeFileSync(DIR + '/payments.jsonl', JSON.stringify({ charge: 'c1', uid: 5, item: 'b_p1', stars: 30 }) + '\n');
const docs = [], texts = [], bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const tg = http.createServer((req, res) => { const ch = []; req.on('data', d => ch.push(d)); req.on('end', () => { const b = Buffer.concat(ch);
  if (/getUpdates/.test(req.url)) return setTimeout(() => { res.setHeader('Content-Type', 'application/json'); res.end('{"ok":true,"result":[]}'); }, 800);
  if (/sendDocument/.test(req.url)) docs.push(b.toString('latin1'));
  if (/sendMessage/.test(req.url)) { try { texts.push(JSON.parse(b.toString())); } catch (e) { } }
  res.setHeader('Content-Type', 'application/json'); res.end('{"ok":true,"result":{}}'); }); });
const wait = ms => new Promise(r => setTimeout(r, ms));
tg.listen(3132, async () => {
  const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3133', BACKUP_EVERY_MS: '2000', BOT_TOKEN: '1:T', ADMIN_CHAT: '777', TG_API: 'http://127.0.0.1:3132', DATA_DIR: DIR }, stdio: 'ignore' });
  await wait(4500);
  ok(docs.length >= 2, 'документов: ' + docs.length);
  ok(docs.some(d => /accounts\.json/.test(d) && /"Z"/.test(d) && /chat_id/.test(d)), 'нет accounts.json с данными');
  ok(docs.some(d => /payments\.jsonl/.test(d) && /c1/.test(d)), 'нет payments.jsonl с платежом');
  ok(texts.some(m => /Резервная копия/.test(m.text)), 'нет сообщения о копии');
  ok(!fs.readdirSync(DIR).some(f => /^\d{4}-\d\d-\d\d_/.test(f)), 'остались временные файлы');
  srv.kill(); console.log('PROBLEMS', bad); tg.close(); process.exit(0);
});
