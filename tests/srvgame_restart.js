// Ставки: условие входа, эскроу, выплата, возврат, монеты ведёт сервер
const { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), WS = require('ws');
const TOKEN = '123:STTOKEN', DIR = '/tmp/sg_restart_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(DIR + '/epoch', '2'); fs.writeFileSync(DIR + '/accounts.json', JSON.stringify({ 3: { profile: { name: 'x', ava: 'g:0', coins: 50, xp: 0, st: {}, tg: 1, v: 2, cr: 0 }, rev: 1, created: 1, seen: 1, friends: [], recent: [] } })); // бедный игрок: новый аккаунт получает 1000, поэтому заводим заранее
let srv = spawn('node', ['server.js'], { env: { ...process.env, GAME_SPEED: '0.02', BOT_MC_MS: '5', PORT: '3125', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const post = async (u, b) => { const r = await fetch('http://localhost:3125' + u, { method: 'POST', body: JSON.stringify(b) }); return r.ok ? r.json() : null; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const conn = () => new Promise(r => { const w = new WS('ws://localhost:3125'); w.msgs = []; w.on('message', m => w.msgs.push(JSON.parse(m))); w.on('open', () => r(w)); });
const last = (w, t) => [...w.msgs].reverse().find(m => m.t === t);
(async () => {
  await wait(1300);
  const A = mk(21, 'A'), B = mk(22, 'B');
  const bal = async d => (await post('/api/profile', { initData: d, profile: null, rev: 0, ep: 2 })).profile.coins;
  for (const d of [A, B]) await post('/api/profile', { initData: d, profile: { name: 'x', ava: 'g:0', coins: 1000, xp: 0, st: {} }, rev: 0, ep: 2 });
  const a = await conn(); a.send(JSON.stringify({ t: 'create', initData: A, stake: 100 })); await wait(200); const code = last(a, 'created').code;
  const b = await conn(); b.send(JSON.stringify({ t: 'join', code, initData: B })); await wait(200);
  a.send(JSON.stringify({ t: 'escrow' })); await wait(300);
  ok((await bal(A)) === 900 && (await bal(B)) === 900, 'stakes withdrawn');
  a.send(JSON.stringify({ t: 'start', mode: 'duel', gid: 'r1', cfg: { thr: 12 }, seats: [{ id: 'h', name: 'A' }, { id: 'g1', name: 'B' }] })); await wait(400);
  srv.kill('SIGKILL'); await wait(500);
  srv = spawn('node', ['server.js'], { env: { ...process.env, GAME_SPEED: '0.02', PORT: '3125', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' }); await wait(1500);
  const [ba, bb] = [await bal(A), await bal(B)];
  ok(ba === 1000 && bb === 1000, 'stakes returned after restart: ' + [ba, bb]);
  srv.kill(); await wait(300);
  srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3125', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' }); await wait(1500);
  ok((await bal(A)) === 1000 && (await bal(B)) === 1000, 'no double refund');
  console.log('PROBLEMS', bad); srv.kill(); process.exit(bad.length ? 1 : 0);
})();
