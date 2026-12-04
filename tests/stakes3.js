// Ставка 500 в режиме на троих: хозяин вышел посреди игры — банк 1500 делится поровну между оставшимися (по 750)
const { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), WS = require('ws');
const TOKEN = '123:S3TOKEN', DIR = '/tmp/s3_test_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3134', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const post = async (u, b) => { const r = await fetch('http://localhost:3134' + u, { method: 'POST', body: JSON.stringify(b) }); return r.ok ? r.json() : null; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const conn = () => new Promise(r => { const w = new WS('ws://localhost:3134'); w.msgs = []; w.on('message', m => w.msgs.push(JSON.parse(m))); w.on('open', () => r(w)); });
const last = (w, t) => [...w.msgs].reverse().find(m => m.t === t);
const S = (w, o) => w.send(JSON.stringify(o));
(async () => {
  await wait(1300);
  const A = mk(1, 'A'), B = mk(2, 'B'), C = mk(3, 'C');
  const bal = async d => (await post('/api/profile', { initData: d, profile: null, rev: 0 })).profile.coins;
  for (const d of [A, B, C]) await post('/api/profile', { initData: d, profile: { name: 'x', ava: 'g:0', coins: 1000, xp: 0, st: {}, v: 2 }, rev: 0 });
  const a = await conn(); S(a, { t: 'create', initData: A, stake: 500 }); await wait(200); const code = last(a, 'created').code;
  const b = await conn(); S(b, { t: 'join', code, initData: B }); await wait(250);
  const c = await conn(); S(c, { t: 'join', code, initData: C }); await wait(250);
  S(a, { t: 'escrow' }); await wait(300); ok(last(a, 'escrow')?.pot === 1500, 'банк 1500: ' + JSON.stringify(last(a, 'escrow')));
  ok((await bal(A)) === 500 && (await bal(B)) === 500 && (await bal(C)) === 500, 'ставки списаны');
  S(a, { t: 'close' }); await wait(400);
  ok((await bal(A)) === 500 && (await bal(B)) === 1250 && (await bal(C)) === 1250, 'хозяин вышел: ' + [await bal(A), await bal(B), await bal(C)]);
  // то же, если вышел гость: остальные делят банк
  for (const d of [A, B, C]) await post('/api/profile', { initData: d, profile: null, rev: 0 });
  console.log('PROBLEMS', bad); srv.kill(); process.exit(0);
})();
