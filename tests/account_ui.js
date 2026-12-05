// Два «телефона» с одним Telegram-ID: прогресс первого появляется на втором
const { chromium } = require('playwright'), { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs');
const TOKEN = '123:UITOKEN', DIR = '/tmp/acc_ui_data'; fs.rmSync(DIR, { recursive: true, force: true });
const p0 = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id: 4242, first_name: 'Тест' }) });
const d = [...p0.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
p0.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex'));
const INIT = p0.toString();
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3113', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
(async () => {
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(), bad = [];
  const open = async (seed) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage();
    p.on('pageerror', e => bad.push(e.message));
    await p.route('https://telegram.org/**', r => r.fulfill({ contentType: 'application/javascript', body: `window.Telegram={WebApp:{platform:'ios',initData:${JSON.stringify(INIT)},initDataUnsafe:{user:{first_name:'Тест'}},ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},BackButton:{show(){},hide(){},onClick(){}}}};` }));
    if (seed) await p.addInitScript(s => { localStorage.setItem('bk_pf', JSON.stringify(s)); localStorage.setItem('bk_ep', '2'); }, seed);
    await p.goto('http://localhost:3113/?fast'); return p;
  };
  const a = await open({ name: 'Мастер', ava: 'g:3', coins: 2500, xp: 340, v: 2, st: { duel: { g: 10, w: 7 } } });
  await a.waitForTimeout(1500);
  const c2 = await open(null); await c2.waitForTimeout(1800);
  const got = await c2.evaluate(() => JSON.parse(localStorage.getItem('bk_pf')));
  const shown = await c2.evaluate(() => document.querySelector('#coinN').textContent.replace(/\s/g, ''));
  if (got.coins !== 1000 || got.xp !== 340 || got.name !== 'Мастер') bad.push('second device did not get progress ' + JSON.stringify(got));
  if (shown !== '1000') bad.push('home not refreshed: ' + shown);
  console.log('PROBLEMS', bad); await b.close(); srv.kill(); process.exit(bad.length ? 1 : 0);
})();
