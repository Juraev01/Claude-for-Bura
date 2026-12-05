// Друзья: два аккаунта встречаются за столом, добавляют друг друга, приглашение уходит через бота
const { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), http = require('http'), WS = require('ws');
const TOKEN = '123:FRTOKEN', DIR = '/tmp/fr_test_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, sent = [];
// поддельный Telegram API
const tgapi = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { if (q.url.includes('sendMessage')) sent.push(JSON.parse(b || '{}')); r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify({ ok: true, result: q.url.includes('getUpdates') ? [] : {} })); }); }).listen(3115);
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3114', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:3115', DATA_DIR: DIR }, stdio: 'ignore' });
const post = async (u, b) => { const r = await fetch('http://localhost:3114' + u, { method: 'POST', body: JSON.stringify(b) }); return [r.status, r.ok ? await r.json() : null]; };
(async () => {
  await new Promise(r => setTimeout(r, 1500));
  const A = mk(1001, 'Алишер'), B = mk(1002, 'Бекзод'), C = mk(1003, 'Чужой');
  for (const [i, n, d] of [[1001, 'Алишер', A], [1002, 'Бекзод', B], [1003, 'Чужой', C]]) await post('/api/profile', { initData: d, profile: { name: n, ava: 'g:1', coins: 1000, xp: 250, st: {}, v: 2 }, rev: 0, ep: 2 });
  // A создаёт комнату, B заходит
  const wa = new WS('ws://localhost:3114'); let code; await new Promise(r => wa.on('open', r));
  wa.send(JSON.stringify({ t: 'create', initData: A })); await new Promise(r => wa.on('message', m => { const j = JSON.parse(m); if (j.t === 'created') { code = j.code; r(); } }));
  const wb = new WS('ws://localhost:3114'); await new Promise(r => wb.on('open', r)); wb.send(JSON.stringify({ t: 'join', code, initData: B })); await new Promise(r => setTimeout(r, 500));
  let [, s] = await post('/api/social', { initData: A, op: 'list' });
  ok(s.recent.length === 1 && s.recent[0].name === 'Бекзод' && s.recent[0].lv === 2, 'A sees B in recent');
  [, s] = await post('/api/social', { initData: B, op: 'list' }); ok(s.recent[0]?.name === 'Алишер', 'B sees A in recent');
  [, s] = await post('/api/social', { initData: A, op: 'add', id: '1003' }); ok(s.ok === false && s.friends.length === 0, 'cannot add stranger');
  [, s] = await post('/api/social', { initData: A, op: 'add', id: '1002' }); ok(s.ok && s.friends.length === 1 && s.recent.length === 0, 'add friend moves from recent');
  [, s] = await post('/api/social', { initData: A, op: 'invite', id: '1002', code }); ok(s.ok, 'invite ok'); await new Promise(r => setTimeout(r, 400));
  ok(sent.some(m => String(m.chat_id) === '1002' && JSON.stringify(m).includes('startapp=' + code)), 'bot invite delivered with room link');
  [, s] = await post('/api/social', { initData: B, op: 'invite', id: '1001', code }); ok(s.ok === false, 'cannot invite non-friend');
  [, s] = await post('/api/social', { initData: A, op: 'invite', id: '1002', code: 'ZZZZZ' }); ok(s.ok === false, 'invite needs live room');
  // личная ссылка: взаимное добавление без «Недавних»
  [, s] = await post('/api/social', { initData: C, op: 'mylink' }); ok(/^[a-f0-9]{12}$/.test(s.code || ''), 'mylink code'); const fc = s.code;
  [, s] = await post('/api/social', { initData: B, op: 'befriend', code: fc }); ok(s.ok && s.friend && s.friend.name === 'Чужой' && s.friends.some(f => f.id === '1003'), 'befriend by link');
  [, s] = await post('/api/social', { initData: C, op: 'list' }); ok(s.friends.some(f => f.id === '1002'), 'link friendship is mutual');
  [, s] = await post('/api/social', { initData: C, op: 'befriend', code: fc }); ok(s.ok === false, 'cannot befriend self');
  [, s] = await post('/api/social', { initData: B, op: 'befriend', code: 'deadbeefdead' }); ok(s.ok === false, 'bad code rejected');
  ok((await post('/api/social', { initData: 'x', op: 'list' }))[0] === 401, 'forged rejected');
  [, s] = await post('/api/social', { initData: A, op: 'remove', id: '1002' }); ok(s.friends.length === 0, 'remove');
  console.log('PROBLEMS', bad); wa.close(); wb.close(); srv.kill(); tgapi.close(); process.exit(bad.length ? 1 : 0);
})();
