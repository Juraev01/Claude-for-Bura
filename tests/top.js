// Топ игроков: порядок по коронам, своя строка, без идентификаторов; экран в Telegram
const { chromium } = require('playwright'), { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs');
const TOKEN = '123:TOPTOKEN', DIR = '/tmp/top_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const seedDb = rows => { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(DIR + '/epoch', '2'); const db = {}; for (const [id, n, cr, xp] of rows) db[id] = { profile: { name: n, ava: 'g:' + id, coins: 1000, xp, st: {}, tg: 1, v: 2, cr }, rev: 1, created: 1, seen: 1, friends: [], recent: [] }; fs.writeFileSync(DIR + '/accounts.json', JSON.stringify(db)); };
seedDb([[1, 'Аня', 9, 100], [2, 'Боря', 4, 200], [3, 'Вика', 0, 400], [4, 'Гена', 30, 500], [5, 'Дима', 4, 900]]);
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3120', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const BASE = 'http://localhost:3120', J = (u, b) => fetch(BASE + u, { method: 'POST', body: JSON.stringify(b) }).then(r => r.ok ? r.json() : r.status);
(async () => {
  await new Promise(r => setTimeout(r, 1300)); const bad = [];
  const t = await J('/api/top', { initData: mk(2, 'Боря') });
  const names = t.list.map(x => x.name); console.log(names.join(','), 'me', t.me && t.me.rank);
  if (names.join() !== 'Гена,Аня,Дима,Боря') bad.push('order ' + names);   // Вика без побед не в списке; Дима выше Бори при равных коронах (больше xp)
  if (!t.me || t.me.rank !== 4 || !t.list[3].me) bad.push('me');
  if (JSON.stringify(t).includes('"id"')) bad.push('ids leaked');
  const v = await J('/api/top', { initData: mk(3, 'Вика') }); if (!v.me || v.me.rank !== 5 || v.me.crowns !== 0) bad.push('zero me ' + JSON.stringify(v.me));
  if ((await J('/api/top', { initData: 'bad' })) !== 401) bad.push('auth');
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', e => bad.push(e.message));
  await p.route('https://telegram.org/**', r => r.fulfill({ contentType: 'application/javascript', body: `window.Telegram={WebApp:{platform:'ios',initData:${JSON.stringify(mk(3, 'Вика'))},initDataUnsafe:{user:{first_name:'Вика'}},ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},BackButton:{show(){},hide(){},onClick(){}}}};` }));
  await p.goto(BASE + '/?fast'); await p.waitForTimeout(1200); await p.click('#bTop'); await p.waitForTimeout(700);
  const rows = await p.$$eval('#md .lbr', r => r.length); if (rows < 5) bad.push('ui rows ' + rows);
  await p.screenshot({ path: '/tmp/claude-0/shots/top.png' });
  console.log('PROBLEMS', bad); await b.close(); srv.kill(); process.exit(0);
})();
