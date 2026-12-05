// Безопасность: сервер ограничивает начисления монет/опыта/статистики, стартовый капитал, быстрые партии не двигают рейтинг
const { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), WS = require('ws');
const TOKEN = '123:SECTOKEN', DIR = '/tmp/sec_test_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3129', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const post = async (u, b) => { const r = await fetch('http://localhost:3129' + u, { method: 'POST', body: JSON.stringify(b) }); return r.ok ? r.json() : null; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const conn = () => new Promise(r => { const w = new WS('ws://localhost:3129'); w.msgs = []; w.on('message', m => w.msgs.push(JSON.parse(m))); w.on('open', () => r(w)); });
const last = (w, t) => [...w.msgs].reverse().find(m => m.t === t);
const S = (w, o) => w.send(JSON.stringify(o));
(async () => {
  await wait(1300);
  const A = mk(1, 'A'), B = mk(2, 'B'), C = mk(3, 'C');
  const prof = (o = {}) => ({ name: 'A', ava: 'g:0', coins: 1000, xp: 0, st: {}, v: 2, ...o });
  // 1. новый аккаунт: огромный капитал, опыт и статистика режутся
  const n = await post('/api/profile', { ep: 2, initData: A, profile: prof({ coins: 900000, xp: 900000, st: { duel: { g: 5000, w: 5000 } } }), rev: 0 });
  ok(n.profile.coins === 1000, 'приветственный баланс 1000, а не ' + n.profile.coins); ok(n.profile.xp <= 1500, 'старт опыта ' + n.profile.xp); ok(n.profile.st.duel.g <= 300, 'старт партий');
  // 2. накрутка монет заявками: за 10 быстрых запросов сервер даст не больше бюджета (потолок 2000)
  let rev = n.rev, c0 = n.profile.coins, p;
  for (let i = 0; i < 10; i++) { p = await post('/api/profile', { ep: 2, initData: A, profile: prof({ coins: c0 }), rev, earn: 5000 }); rev = p.rev; }
  ok(p.profile.coins - c0 <= 2100, 'накрутка монет: +' + (p.profile.coins - c0));
  // 3. накрутка опыта и побед
  const x0 = p.profile.xp; p = await post('/api/profile', { ep: 2, initData: A, profile: prof({ xp: x0 + 100000, coins: p.profile.coins, st: { duel: { g: 99999, w: 99999 } } }), rev, earn: 0 });
  ok(p.profile.xp - x0 <= 420, 'накрутка опыта: +' + (p.profile.xp - x0)); ok(p.profile.st.duel.g <= 330, 'накрутка партий ' + p.profile.st.duel.g);
  // 4. честная партия укладывается в бюджет у нового аккаунта (+100 монет, +20 опыта, 1 партия)
  const hb = await post('/api/profile', { ep: 2, initData: B, profile: prof({ name: 'B', coins: 1000 }), rev: 0 });
  const h2 = await post('/api/profile', { ep: 2, initData: B, profile: prof({ name: 'B', coins: 1000, xp: 20, st: { duel: { g: 1, w: 1 } } }), rev: hb.rev, earn: 100 });
  ok(h2.profile.coins === 1100 && h2.profile.xp === 20 && h2.profile.st.duel.g === 1, 'честная партия не засчитана: ' + JSON.stringify(h2.profile));
  // 5. быстрая партия (мгновенный fin) не меняет короны
  await post('/api/profile', { ep: 2, initData: C, profile: prof({ name: 'C' }), rev: 0 });
  const cr = async d => (await post('/api/profile', { ep: 2, initData: d, profile: null, rev: 0 })).profile.cr;
  const a = await conn(); S(a, { t: 'create', initData: B }); await wait(200); const code = last(a, 'created').code;
  const b = await conn(); S(b, { t: 'join', code, initData: C }); await wait(300);
  S(a, { t: 'gs', gid: 'q1', mode: 'duel', players: ['h', 'g1'] }); S(a, { t: 'fin', gid: 'q1', winners: ['h'] }); await wait(400);
  ok((await cr(B)) === 0 && (await cr(C)) === 0, 'мгновенная партия двинула короны: ' + (await cr(B)) + '/' + (await cr(C)));
  // 6. заголовки
  const r = await fetch('http://localhost:3129/'); ok(r.headers.get('referrer-policy') === 'no-referrer' && r.headers.get('x-content-type-options') === 'nosniff', 'заголовки');
  console.log('PROBLEMS', bad); srv.kill(); process.exit(0);
})();
