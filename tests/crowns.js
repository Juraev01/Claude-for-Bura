// Короны: считает сервер, только если за столом ≥2 живых игроков; пол 0; дубль не считается; уход хозяина = поражение; сброс опыта у старых аккаунтов
const { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), WS = require('ws');
const TOKEN = '123:CRTOKEN', DIR = '/tmp/cr_test_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3122', RATED_MIN_MS: '0', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const post = async (u, b) => { const r = await fetch('http://localhost:3122' + u, { method: 'POST', body: JSON.stringify(b) }); return r.ok ? r.json() : null; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const conn = () => new Promise(r => { const w = new WS('ws://localhost:3122'); w.msgs = []; w.on('message', m => w.msgs.push(JSON.parse(m))); w.on('open', () => r(w)); });
const last = (w, t) => [...w.msgs].reverse().find(m => m.t === t);
const S = (w, o) => w.send(JSON.stringify(o));
// итог проверяет сервер: проигравший сдаётся, гость сдаётся сообщением через сервер
const FIN = (gid, seats, loser, winners) => ({ t: 'fin', gid, winners, seats, log: [['f', seats.indexOf(loser), 'surrender']] });
(async () => {
  await wait(1300);
  const A = mk(1, 'A'), B = mk(2, 'B');
  // старый клиент (без v) приносит опыт 500: на сервере он обнуляется
  const p0 = await post('/api/profile', { initData: A, profile: { name: 'A', ava: 'g:0', coins: 1000, xp: 500, st: {} }, rev: 0 }); ok(p0.profile.xp === 0 && p0.profile.v === 2, 'new account xp reset ' + JSON.stringify(p0.profile));
  await post('/api/profile', { initData: B, profile: { name: 'B', ava: 'g:1', coins: 1000, xp: 0, st: {}, v: 2 }, rev: 0 });
  const cr = async d => (await post('/api/profile', { initData: d, profile: null, rev: 0 })).profile.cr;
  const a = await conn(); S(a, { t: 'create', initData: A }); await wait(200); const code = last(a, 'created').code;
  const b = await conn(); S(b, { t: 'join', code, initData: B }); await wait(300);
  // 1. дуэль: победил хозяин
  S(a, { t: 'gs', gid: 'g1', mode: 'duel', players: ['h', 'g1'] }); await wait(150); S(b, { t: 'm', m: { t: 'surrender' } }); await wait(100); S(a, FIN('g1', ['h', 'g1'], 'g1', ['h'])); await wait(300);
  ok((await cr(A)) === 1 && (await cr(B)) === 0, 'duel +1 / floor 0: ' + (await cr(A)) + '/' + (await cr(B)));
  ok(last(a, 'cr')?.d === 1 && last(b, 'cr')?.d === 0, 'cr messages ' + JSON.stringify(last(b, 'cr')));
  S(a, FIN('g1', ['h', 'g1'], 'g1', ['h'])); await wait(200); ok((await cr(A)) === 1, 'duplicate fin ignored');
  // 2. втроём: победа +3, поражение −1 (с реальными двумя людьми)
  S(a, { t: 'gs', gid: 'g2', mode: 'ffa', players: ['h', 'g1'] }); await wait(150); S(a, FIN('g2', ['h', 'g1', 'b'], 'h', ['g1'])); await wait(300);
  ok((await cr(B)) === 3 && (await cr(A)) === 0, 'ffa +3/-1: ' + (await cr(B)) + '/' + (await cr(A)));
  // 3. парами: ±2
  S(a, { t: 'gs', gid: 'g3', mode: 'teams', players: ['h', 'g1'] }); await wait(150); S(b, { t: 'm', m: { t: 'surrender' } }); await wait(100); S(a, FIN('g3', ['h', 'g1', 'b', 'b'], 'g1', ['h'])); await wait(300);
  ok((await cr(A)) === 2 && (await cr(B)) === 1, 'teams +2/-2: ' + (await cr(A)) + '/' + (await cr(B)));
  // 4. один живой игрок: короны не меняются
  S(a, { t: 'gs', gid: 'g4', mode: 'duel', players: ['h'] }); S(a, { t: 'fin', gid: 'g4', winners: ['h'] }); await wait(300); ok((await cr(A)) === 2, 'solo game no crowns');
  // 5. подделка: fin без gs или с чужим gid
  S(a, FIN('zzz', ['h', 'g1'], 'g1', ['h'])); await wait(200); ok((await cr(A)) === 2, 'fin with unknown gid ignored');
  // 5b. подделка итога: хозяин сдался, но объявил победителем себя: короны меняются по реальному итогу, а хозяин проигрывает
  S(a, { t: 'gs', gid: 'g4b', mode: 'duel', players: ['h', 'g1'] }); await wait(150); S(a, FIN('g4b', ['h', 'g1'], 'h', ['h'])); await wait(300);
  ok((await cr(A)) === 1 && (await cr(B)) === 2, 'forged winner replaced by real result: ' + (await cr(A)) + '/' + (await cr(B)));
  // 6. хозяин уходит посреди игры: проигрыш
  S(a, { t: 'gs', gid: 'g5', mode: 'duel', players: ['h', 'g1'] }); await wait(100); S(a, { t: 'close' }); await wait(400);
  ok((await cr(A)) === 0, "host leaving loses a crown: " + (await cr(A)));
  // 7. клиент не может сам прислать короны
  const hack = await post('/api/profile', { initData: B, profile: { name: 'B', ava: 'g:1', coins: 1000, xp: 0, st: {}, v: 2, cr: 99999 }, rev: 99 }); ok(hack.profile.cr === 2, 'client cannot set crowns ' + hack.profile.cr);
  // 8. рейтинг по коронам
  const top = await post('/api/top', { initData: A }); ok(top.list[0].crowns === 2 && top.list.length === 2, 'top ' + JSON.stringify(top.list.map(x => x.crowns)));
  console.log('PROBLEMS', bad); srv.kill(); process.exit(0);
})();
