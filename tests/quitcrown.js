// Сдача и уход со стола: корона списывается сразу, даже если партия короче минимального времени; победитель за быструю партию корону не получает
const { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), WS = require('ws');
const TOKEN = '123:QCTOKEN', DIR = '/tmp/qc_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3161', RATED_MIN_MS: '700', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const post = async (u, b) => { const r = await fetch('http://localhost:3161' + u, { method: 'POST', body: JSON.stringify(b) }); return r.ok ? r.json() : null; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const conn = () => new Promise(r => { const w = new WS('ws://localhost:3161'); w.msgs = []; w.on('message', m => w.msgs.push(JSON.parse(m))); w.on('open', () => r(w)); });
const last = (w, t) => [...w.msgs].reverse().find(m => m.t === t);
const S = (w, o) => w.send(JSON.stringify(o));
const SEATS = ['h', 'g1'], FIN = (gid, loser, win) => ({ t: 'fin', gid, winners: [win], seats: SEATS, log: [['f', SEATS.indexOf(loser), 'surrender']] });
(async () => {
  await wait(1300);
  const A = mk(1, 'A'), B = mk(2, 'B');
  for (const [d, n] of [[A, 'A'], [B, 'B']]) await post('/api/profile', { initData: d, profile: { name: n, ava: 'g:0', coins: 1000, xp: 0, st: {}, v: 2 }, rev: 0 });
  const cr = async d => (await post('/api/profile', { initData: d, profile: null, rev: 0 })).profile.cr;
  const a = await conn(); S(a, { t: 'create', initData: A }); await wait(200); const code = last(a, 'created').code;
  const b = await conn(); S(b, { t: 'join', code, initData: B }); await wait(300);
  const game = async (gid, loser, win, slow) => { S(a, { t: 'gs', gid, mode: 'duel', players: ['h', 'g1'] }); await wait(slow ? 1000 : 100); if (loser === 'g1') S(b, { t: 'm', m: { t: 'surrender' } }); await wait(80); S(a, FIN(gid, loser, win)); await wait(300); };
  // обычная долгая партия: сдался гость, хозяин +1 (два раза)
  await game('q1', 'g1', 'h', true); await game('q2', 'g1', 'h', true); ok((await cr(A)) === 2, 'slow win +1 each: ' + (await cr(A)));
  // быстрая сдача хозяина: он теряет корону сразу, гость за такую партию корону не получает
  await game('q3', 'h', 'g1', false); ok((await cr(A)) === 1 && (await cr(B)) === 0, 'quick surrender: loser -1, winner 0: ' + (await cr(A)) + '/' + (await cr(B)));
  // гость выиграл долгую партию (+1), потом вышел из-за стола посреди новой: −1 сразу
  await game('q4', 'h', 'g1', true); ok((await cr(B)) === 1, 'guest crown earned ' + (await cr(B)));
  S(a, { t: 'gs', gid: 'q5', mode: 'duel', players: ['h', 'g1'] }); await wait(150); S(b, { t: 'leave' }); await wait(400);
  ok((await cr(B)) === 0, 'guest leaving mid-game loses crown at once: ' + (await cr(B)));
  console.log('PROBLEMS', bad); srv.kill(); process.exit(0);
})();
