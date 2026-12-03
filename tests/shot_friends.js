const { chromium } = require('playwright'), { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), WS = require('ws');
const TOKEN = '123:SHTOKEN', DIR = '/tmp/frs_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3116', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const post = (u, b) => fetch('http://localhost:3116' + u, { method: 'POST', body: JSON.stringify(b) }).then(r => r.json());
(async () => {
  await new Promise(r => setTimeout(r, 1300)); const bad = [];
  const me = mk(1, 'Алишер'), names = ['Бекзод', 'Дильшод', 'Жасур', 'Тимур'];
  await post('/api/profile', { initData: me, profile: { name: 'Алишер', ava: 'g:1', coins: 1000, xp: 250, st: {} }, rev: 0 });
  for (let i = 0; i < names.length; i++) { const d = mk(10 + i, names[i]); await post('/api/profile', { initData: d, profile: { name: names[i], ava: 'g:' + (i + 2), coins: 1000, xp: 100 * (i + 1), st: {} }, rev: 0 });
    const a = new WS('ws://localhost:3116'); await new Promise(r => a.on('open', r)); a.send(JSON.stringify({ t: 'create', initData: me })); let code; await new Promise(r => a.on('message', m => { const j = JSON.parse(m); if (j.t === 'created') { code = j.code; r(); } }));
    const b = new WS('ws://localhost:3116'); await new Promise(r => b.on('open', r)); b.send(JSON.stringify({ t: 'join', code, initData: d })); await new Promise(r => setTimeout(r, 200)); a.close(); b.close(); }
  await post('/api/social', { initData: me, op: 'add', id: '10' }); await post('/api/social', { initData: me, op: 'add', id: '11' });
  const br = await chromium.launch(), c = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await c.newPage();
  p.on('pageerror', e => bad.push(e.message));
  await p.route('https://telegram.org/**', r => r.fulfill({ contentType: 'application/javascript', body: `window.Telegram={WebApp:{platform:'ios',initData:${JSON.stringify(me)},initDataUnsafe:{user:{first_name:'Алишер'}},ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},BackButton:{show(){},hide(){},onClick(){}}}};` }));
  await p.goto('http://localhost:3116/?fast'); await p.waitForTimeout(1500);
  await p.click('.tabs [data-tab=friends]'); await p.waitForTimeout(900);
  await p.screenshot({ path: '/tmp/claude-0/shots/fr1.png' });
  await p.evaluate(() => { window.__n = document.querySelector('#md .frs'); });
  await p.click('#md .tabs2 [data-t=recent]'); if (!(await p.evaluate(() => window.__n === document.querySelector('#md .frs')))) bad.push('modal re-created on tab switch (flicker)'); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/claude-0/shots/fr2.png' });
  await p.click('#md .fr button[data-op=add]'); await p.waitForTimeout(700);
  const cnt = await p.evaluate(() => document.querySelectorAll('#md .fr').length); if (cnt !== 1) bad.push('recent after add: ' + cnt);
  console.log('PROBLEMS', bad); await br.close(); srv.kill(); process.exit(0);
})();
