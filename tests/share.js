// Красивое приглашение: сервер готовит сообщение (картинка + кнопка) через Bot API, без входа игрока отказывает
const { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), http = require('http');
const TOKEN = '123:SHTOKEN', DIR = '/tmp/sh_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, reqs = [];
const fake = http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { const m = req.url.split('/').pop(); let body = {}; try { body = JSON.parse(b); } catch (e) {} reqs.push({ m, body });
  res.setHeader('content-type', 'application/json'); if (m === 'getUpdates') return setTimeout(() => res.end('{"ok":true,"result":[]}'), 300); res.end(JSON.stringify({ ok: true, result: m === 'savePreparedInlineMessage' ? { id: 'prep123', expiration_date: 1 } : true })); }); });
fake.listen(0, async () => {
  const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3151', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:' + fake.address().port, DATA_DIR: DIR }, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1500));
  const post = async b => { const r = await fetch('http://localhost:3151/api/share', { method: 'POST', body: JSON.stringify(b) }); return { s: r.status, j: await r.json().catch(() => null) }; };
  const U = mk(5, 'Алишер <b>');
  let r = await post({ initData: U, kind: 'game' }); ok(r.s === 200 && r.j.ok && r.j.id === 'prep123', 'game share ' + JSON.stringify(r));
  const q = reqs.find(x => x.m === 'savePreparedInlineMessage'); ok(q && q.body.user_id === 5 && q.body.result.type === 'photo' && /square\.jpg/.test(q.body.result.photo_url), 'photo result');
  ok(q.body.result.reply_markup.inline_keyboard[0][0].url === 'https://t.me/KozelBuraBot/Bura' && q.body.allow_group_chats, 'button + group chats');
  ok(!/<b>Алишер/.test(q.body.result.caption) && q.body.result.caption.includes('Алишер'), 'name sanitized: ' + q.body.result.caption);
  r = await post({ initData: U, kind: 'room', code: 'AB12C' }); ok(r.j.ok, 'room share'); ok(reqs.filter(x => x.m === 'savePreparedInlineMessage').pop().body.result.reply_markup.inline_keyboard[0][0].url.endsWith('?startapp=AB12C'), 'room link');
  r = await post({ initData: U, kind: 'room', code: 'bad code' }); ok(!r.j.ok, 'bad room code rejected');
  r = await post({ initData: U, kind: 'friend', code: 'a1b2c3d4e5f6' }); ok(r.j.ok && reqs.filter(x => x.m === 'savePreparedInlineMessage').pop().body.result.reply_markup.inline_keyboard[0][0].url.endsWith('?startapp=f_a1b2c3d4e5f6'), 'friend link');
  r = await post({ initData: 'x=1', kind: 'game' }); ok(r.s === 401, 'no auth ' + r.s);
  console.log('PROBLEMS', bad); srv.kill(); fake.close(); process.exit(0);
});
