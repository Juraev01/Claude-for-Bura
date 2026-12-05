// «Чистый лист»: при смене эпохи старые профили откладываются в архив, все начинают заново, клиент без эпохи не приносит старый прогресс
const { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs');
const TOKEN = '123:EPTOKEN', DIR = '/tmp/ep_data'; fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR);
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, wait = ms => new Promise(r => setTimeout(r, ms));
// прошлый сезон: аккаунт с прогрессом и эпохой 1
fs.writeFileSync(DIR + '/accounts.json', JSON.stringify({ 1: { profile: { name: 'Старый', ava: 'g:0', coins: 99999, xp: 5000, st: {}, v: 2, cr: 40, own: ['t_jade'] }, rev: 3, friends: [], recent: [], seen: 1 } })); fs.writeFileSync(DIR + '/epoch', '1');
fs.writeFileSync(DIR + '/payments.jsonl', JSON.stringify({ charge: 'c1', uid: '1', item: 'b_c6', stars: 100, cur: 'XTR', status: 'ok' }) + '\n' + JSON.stringify({ charge: 'c2', uid: '1', item: 't_jade', stars: 0, cur: 'manual', status: 'manual' }) + '\n');
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3171', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const post = async (b) => { const r = await fetch('http://localhost:3171/api/profile', { method: 'POST', body: JSON.stringify(b) }); return r.ok ? r.json() : null; };
(async () => {
  await wait(1500);
  ok(fs.existsSync(DIR + '/accounts.before_reset_2.json'), 'старые данные сохранены в архиве');
  ok(JSON.parse(fs.readFileSync(DIR + '/accounts.before_reset_2.json'))[1].profile.xp === 5000, 'архив содержит старые данные');
  const U = mk(1, 'Старый');
  // старый клиент (локально 5000 опыта и 99999 монет, эпохи нет): начинает с нуля
  let r = await post({ initData: U, profile: { name: 'Старый', ava: 'g:0', coins: 99999, xp: 5000, st: { duel: { g: 50, w: 30 } }, v: 2 }, rev: 0 });
  ok(r.epoch === 2, 'epoch в ответе'); ok(r.profile.xp === 0 && r.profile.coins === 1000 && !(r.profile.cr) && JSON.stringify(r.profile.own) === '["b_c6"]' && !Object.keys(r.profile.st).length, 'чистый лист: ' + JSON.stringify(r.profile));
  // обновлённый клиент: эпоха совпадает, обычная работа (прогресс сохраняется)
  const U2 = mk(2, 'Новый');
  r = await post({ initData: U2, profile: { name: 'Новый', ava: 'g:0', coins: 1000, xp: 0, st: {}, v: 2 }, rev: 0, ep: 2 }); ok(r.profile.coins === 1000, 'новый игрок 1000');
  r = await post({ initData: U2, profile: { name: 'Новый', ava: 'g:0', coins: 1000, xp: 120, st: { duel: { g: 2, w: 1 } }, v: 2 }, rev: r.rev, ep: 2 }); ok(r.profile.xp === 120, 'прогресс нового сезона сохраняется: ' + r.profile.xp);
  // перезапуск сервера с той же эпохой данные не трогает
  srv.kill(); await wait(500);
  const s2 = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3171', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' }); await wait(1500);
  r = await post({ initData: U2, profile: null, rev: 0 }); ok(r && r.profile.xp === 120, 'после перезапуска данные на месте: ' + (r && r.profile.xp));
  console.log('PROBLEMS', bad); s2.kill(); process.exit(0);
})();
