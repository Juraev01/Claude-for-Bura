// Ставки: условие входа, эскроу, выплата, возврат, монеты ведёт сервер
const { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), WS = require('ws');
const TOKEN = '123:STTOKEN', DIR = '/tmp/sg_stake_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(DIR + '/epoch', '2'); fs.writeFileSync(DIR + '/accounts.json', JSON.stringify({ 3: { profile: { name: 'x', ava: 'g:0', coins: 50, xp: 0, st: {}, tg: 1, v: 2, cr: 0 }, rev: 1, created: 1, seen: 1, friends: [], recent: [] } })); // бедный игрок: новый аккаунт получает 1000, поэтому заводим заранее
const srv = spawn('node', ['server.js'], { env: { ...process.env, GAME_SPEED: '0.02', BOT_MC_MS: '5', PORT: '3123', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const post = async (u, b) => { const r = await fetch('http://localhost:3123' + u, { method: 'POST', body: JSON.stringify(b) }); return r.ok ? r.json() : null; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const conn = () => new Promise(r => { const w = new WS('ws://localhost:3123'); w.msgs = []; w.on('message', m => w.msgs.push(JSON.parse(m))); w.on('open', () => r(w)); });
const last = (w, t) => [...w.msgs].reverse().find(m => m.t === t);
(async () => {
  await wait(1300);
  const A = mk(11, 'A'), B = mk(12, 'B'), C = mk(13, 'C');
  const bal = async d => (await post('/api/profile', { initData: d, profile: null, rev: 0, ep: 2 })).profile.coins;
  for (const [d, c] of [[A, 1000], [B, 1000], [C, 1000]]) await post('/api/profile', { initData: d, profile: { name: 'x', ava: 'g:0', coins: c, xp: 0, st: {} }, rev: 0, ep: 2 });
  const a = await conn(); a.send(JSON.stringify({ t: 'create', initData: A, stake: 100 })); await wait(200); const code = last(a, 'created').code;
  const b = await conn(); b.send(JSON.stringify({ t: 'join', code, initData: B })); await wait(200);
  const c = await conn(); c.send(JSON.stringify({ t: 'join', code, initData: C })); await wait(200);
  ok(last(b, 'joined') && last(c, 'joined'), 'joined');
  a.send(JSON.stringify({ t: 'escrow' })); await wait(300); ok(last(a, 'escrow')?.pot === 300, 'pot 300');
  a.send(JSON.stringify({ t: 'start', mode: 'ffa', gid: 'q1', cfg: { thr: 12, clock: 0 }, seats: [{ id: 'h', name: 'A' }, { id: 'g1', name: 'B' }, { id: 'g2', name: 'C' }] })); await wait(600);
  ok(last(b, 'm') && last(b, 'm').m, 'game running');
  // хозяин уходит со стола: банк делят оставшиеся
  a.send(JSON.stringify({ t: 'close' })); await wait(800);
  const [ba, bb, bc] = [await bal(A), await bal(B), await bal(C)];
  ok(ba === 900 && bb === 1050 && bc === 1050, 'pot split between remaining: ' + [ba, bb, bc]);
  console.log('PROBLEMS', bad); srv.kill(); process.exit(bad.length ? 1 : 0);
})();
