// Аккаунты: подпись Telegram, создание, слияние, защита от подделки
const { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs');
const TOKEN = '123:TESTTOKEN', DIR = '/tmp/acc_test_data'; fs.rmSync(DIR, { recursive: true, force: true });
const A = require('../accounts');
const mk = (id, age = 0, tok = TOKEN) => {
  const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000) - age), query_id: 'q', user: JSON.stringify({ id, first_name: 'T' }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
  const h = crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(tok).digest()).update(d).digest('hex');
  p.set('hash', h); return p.toString();
};
const bad = []; const ok = (c, m) => { if (!c) bad.push(m); };
ok(A.verifyInitData(mk(7), TOKEN)?.id === '7', 'valid sig');
ok(!A.verifyInitData(mk(7, 0, 'other:tok'), TOKEN), 'wrong token rejected');
ok(!A.verifyInitData(mk(7, 9 * 86400), TOKEN), 'stale rejected');
ok(!A.verifyInitData(mk(7).replace('id%22%3A7', 'id%22%3A8'), TOKEN), 'tampered rejected');
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3112', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
(async () => {
  await new Promise(r => setTimeout(r, 1200));
  // сервер без BOT_TOKEN отвергает всё; проверяем модуль напрямую + 401 по HTTP
  const post = async (b) => { const r = await fetch('http://localhost:3112/api/profile', { method: 'POST', body: JSON.stringify({ ep: 2, ...b }) }); return [r.status, r.ok ? await r.json() : null]; };
  ok((await post({ initData: mk(7, 0, 'x:y'), profile: {} }))[0] === 401, 'forged -> 401');
  const [c1, j1] = await post({ initData: mk(55), profile: { name: 'Ali', coins: 1300, xp: 10, st: {} }, rev: 0 });
  ok(c1 === 200 && j1.created && j1.profile.coins === 1000, 'http create');
  const [, j2] = await post({ initData: mk(55), profile: { name: 'Dev2', coins: 1000, xp: 0, st: {} }, rev: 0 });
  ok(j2.profile.name === 'Ali' && j2.profile.coins === 1000, 'http second device gets server profile');
  srv.kill(); await new Promise(r => setTimeout(r, 1800));
  const acc0 = require('../accounts')(DIR), u = { id: '7' }, acc = new Proxy(acc0, { get: (t, k) => k === 'sync' ? (a, b, c, d) => t.sync(a, b, c, d, 2) : t[k] });
  let r = acc.sync(u, { name: 'Мише', ava: 'g:2', coins: 1500, xp: 120, st: { duel: { g: 3, w: 2 } } }, 0);
  ok(r.created && r.rev === 1 && r.profile.coins === 1000, 'create from local');
  r = acc.sync(u, { name: 'Мише', ava: 'g:2', coins: 1700, xp: 150, st: { duel: { g: 4, w: 3 } } }, 1, 200);
  ok(r.rev === 2 && r.profile.coins === 1200, 'normal update');
  r = acc.sync(u, { name: 'Новое', ava: 'g:0', coins: 1000, xp: 0, st: {} }, 0);
  ok(r.profile.name === 'Мише' && r.profile.coins === 1200 && r.profile.st.duel.g === 4, 'new device merges, never loses progress');
  r = acc.sync(u, { name: 'x', coins: -5, xp: 'bad', st: { duel: { g: 1, w: 99 } } }, r.rev);
  ok(r.profile.coins === 1200 && r.profile.st.duel.w <= r.profile.st.duel.g, 'garbage sanitised');
  acc.flush(); ok(require('../accounts')(DIR).count() >= 1, 'persisted');
  console.log('PROBLEMS', bad); process.exit(bad.length ? 1 : 0);
})();
