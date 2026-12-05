// Ставки: условие входа, эскроу, выплата, возврат, монеты ведёт сервер
const { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), WS = require('ws');
const TOKEN = '123:STTOKEN', DIR = '/tmp/st_test_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(DIR + '/epoch', '2'); fs.writeFileSync(DIR + '/accounts.json', JSON.stringify({ 3: { profile: { name: 'x', ava: 'g:0', coins: 50, xp: 0, st: {}, tg: 1, v: 2, cr: 0 }, rev: 1, created: 1, seen: 1, friends: [], recent: [] } })); // бедный игрок: новый аккаунт получает 1000, поэтому заводим заранее
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3117', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const post = async (u, b) => { const r = await fetch('http://localhost:3117' + u, { method: 'POST', body: JSON.stringify(b) }); return r.ok ? r.json() : null; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const conn = () => new Promise(r => { const w = new WS('ws://localhost:3117'); w.msgs = []; w.on('message', m => w.msgs.push(JSON.parse(m))); w.on('open', () => r(w)); });
const last = (w, t) => [...w.msgs].reverse().find(m => m.t === t);
(async () => {
  await wait(1300);
  const A = mk(1, 'A'), B = mk(2, 'B'), C = mk(3, 'C');
  const bal = async (d) => (await post('/api/profile', { initData: d, profile: null, rev: 0 })).profile.coins;
  for (const [d, c] of [[A, 1000], [B, 1000], [C, 50]]) await post('/api/profile', { initData: d, profile: { name: 'x', ava: 'g:0', coins: c, xp: 0, st: {} }, rev: 0 });
  // 1. обычная ставка, победил гость
  const a = await conn(); a.send(JSON.stringify({ t: 'create', initData: A, stake: 100 })); await wait(200); const code = last(a, 'created').code;
  const c = await conn(); c.send(JSON.stringify({ t: 'join', code, initData: C })); await wait(200); ok(last(c, 'err')?.e === 'coins', 'poor guest rejected');
  const n = await conn(); n.send(JSON.stringify({ t: 'join', code })); await wait(200); ok(last(n, 'err')?.e === 'auth', 'anonymous guest rejected');
  const b = await conn(); b.send(JSON.stringify({ t: 'join', code, initData: B })); await wait(300); ok(last(b, 'joined'), 'rich guest joined');
  a.send(JSON.stringify({ t: 'escrow' })); await wait(300); const e = last(a, 'escrow'); ok(e && e.ok && e.pot === 200, 'escrow ok ' + JSON.stringify(e));
  ok((await bal(A)) === 900 && (await bal(B)) === 900, 'stakes withdrawn');
  // итог проверяется сервером по журналу: хозяин сдался, значит выиграл гость
  const SEATS = ['h', 'g1'], FIN = (gid, w, log) => ({ t: 'fin', gid, winners: w, seats: SEATS, log });
  a.send(JSON.stringify({ t: 'gs', gid: 's1', mode: 'duel', players: ['h', 'g1'] })); await wait(150);
  a.send(JSON.stringify(FIN('s1', ['g1'], [['f', 0, 'surrender']]))); await wait(300);
  ok((await bal(A)) === 900 && (await bal(B)) === 1100, 'winner takes pot: ' + (await bal(A)) + '/' + (await bal(B)));
  ok(last(b, 'settled')?.net === 100 && last(a, 'settled')?.net === -100, 'settled messages');
  a.send(JSON.stringify(FIN('s1', ['g1'], [['f', 0, 'surrender']]))); await wait(200); ok((await bal(B)) === 1100, 'settle is idempotent');
  // 2. подделка итога: хозяин сдался, но объявил победителем себя. Сервер повторяет партию, хозяин проигрывает
  a.send(JSON.stringify({ t: 'escrow' })); await wait(300);
  a.send(JSON.stringify({ t: 'gs', gid: 's2', mode: 'duel', players: ['h', 'g1'] })); await wait(150);
  a.send(JSON.stringify(FIN('s2', ['h'], [['f', 0, 'surrender']]))); await wait(300);
  ok((await bal(A)) === 800 && (await bal(B)) === 1200, 'forged fin -> host loses the pot: ' + (await bal(A)) + '/' + (await bal(B)));
  // 2b. гость не сдавался, а хозяин сообщил о его сдаче: подделка
  a.send(JSON.stringify({ t: 'escrow' })); await wait(300);
  a.send(JSON.stringify({ t: 'gs', gid: 's2b', mode: 'duel', players: ['h', 'g1'] })); await wait(150);
  a.send(JSON.stringify(FIN('s2b', ['h'], [['f', 1, 'surrender']]))); await wait(300);
  ok((await bal(A)) === 700 && (await bal(B)) === 1300, 'forged guest surrender -> host loses: ' + (await bal(A)) + '/' + (await bal(B)));
  // 2c. гость действительно сдался (сообщение прошло через сервер): хозяин выигрывает
  a.send(JSON.stringify({ t: 'escrow' })); await wait(300);
  a.send(JSON.stringify({ t: 'gs', gid: 's2c', mode: 'duel', players: ['h', 'g1'] })); await wait(150);
  b.send(JSON.stringify({ t: 'm', m: { t: 'surrender' } })); await wait(150);
  a.send(JSON.stringify(FIN('s2c', ['h'], [['f', 1, 'surrender']]))); await wait(300);
  ok((await bal(A)) === 800 && (await bal(B)) === 1200, 'real guest surrender -> host wins: ' + (await bal(A)) + '/' + (await bal(B)));
  // 3. хозяин ушёл до конца: проигрывает
  a.send(JSON.stringify({ t: 'escrow' })); await wait(300); ok((await bal(A)) === 700, 'escrow again'); a.send(JSON.stringify({ t: 'close' })); await wait(300);
  ok((await bal(A)) === 700 && (await bal(B)) === 1300, 'host leaves mid-game -> guest wins pot: ' + (await bal(A)) + '/' + (await bal(B)));
  // 4. гость вышел посреди игры: теряет право на банк
  const a2 = await conn(); a2.send(JSON.stringify({ t: 'create', initData: A, stake: 100 })); await wait(200); const code2 = last(a2, 'created').code;
  const b2 = await conn(); b2.send(JSON.stringify({ t: 'join', code: code2, initData: B })); await wait(300);
  a2.send(JSON.stringify({ t: 'escrow' })); await wait(300); a2.send(JSON.stringify({ t: 'gs', gid: 's4', mode: 'duel', players: ['h', 'g1'] })); await wait(150); b2.send(JSON.stringify({ t: 'leave' })); await wait(300);
  a2.send(JSON.stringify({ t: 'fin', gid: 's4', winners: ['h'], seats: SEATS, log: [['f', 1, 'left']] })); await wait(300);
  ok((await bal(A)) === 800 && (await bal(B)) === 1200, 'leaver forfeits: ' + (await bal(A)) + '/' + (await bal(B)));
  // 5. заработок в играх с ботами прибавляется на сервере
  const r5 = await post('/api/profile', { initData: C, profile: { name: 'x', ava: 'g:0', coins: 999999, xp: 0, st: {} }, rev: 1, earn: 120 });
  ok(r5.profile.coins === 170, 'client cannot set coins, only earn: ' + r5.profile.coins);
  // 6. без ставки
  const a3 = await conn(); a3.send(JSON.stringify({ t: 'create', initData: A })); await wait(200); a3.send(JSON.stringify({ t: 'escrow' })); await wait(200); ok(last(a3, 'escrow')?.ok && last(a3, 'escrow').pot === 0, 'no stake escrow ok');
  console.log('PROBLEMS', bad); srv.kill(); process.exit(bad.length ? 1 : 0);
})();
