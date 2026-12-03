// Выход и сдача: проигрывает тот, кто ушёл; ставка уходит оставшемуся
const { chromium } = require('playwright'), { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs');
const TOKEN = '123:LVTOKEN', DIR = '/tmp/lv_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3119', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const BASE = 'http://localhost:3119';
const bal = async id => (await (await fetch(BASE + '/api/profile', { method: 'POST', body: JSON.stringify({ initData: mk(id, 'x'), profile: null, rev: 0 }) })).json()).profile.coins;
(async () => {
  await new Promise(r => setTimeout(r, 1300)); const bad = [], b = await chromium.launch();
  const open = async (id, name, url) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); p.on('pageerror', e => bad.push(name + ' ' + e.message));
    await p.route('https://telegram.org/**', r => r.fulfill({ contentType: 'application/javascript', body: `window.Telegram={WebApp:{platform:'ios',initData:${JSON.stringify(mk(id, name))},initDataUnsafe:{user:{first_name:${JSON.stringify(name)}}},ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},BackButton:{show(){},hide(){},onClick(){}}}};` }));
    await p.goto(url); await p.waitForTimeout(1200); return p;
  };
  const table = async () => {
    const a = await open(1, 'Алишер', BASE + '/?fast'); await a.evaluate(() => document.querySelector('#bFriends').click()); await a.waitForTimeout(200); await a.click('#md [data-m=duel]');
    await a.waitForFunction(() => /^[A-Z0-9]{5}$/.test(document.querySelector('#lbC').textContent)); await a.click('#lbCfg [data-k=stake][data-v="100"]'); await a.waitForTimeout(300);
    const code = await a.textContent('#lbC'); const g = await open(2, 'Бекзод', BASE + '/?fast#r=' + code);
    await a.waitForFunction(() => __bk.S.started && __bk.S.V, null, { timeout: 12000 }).catch(() => bad.push('no start')); await a.waitForTimeout(800); return [a, g];
  };
  const over = async (p, why) => { await p.waitForFunction(() => __bk.S && __bk.S.V && __bk.S.V.phase === 'over', null, { timeout: 8000 }).catch(() => bad.push('not over: ' + why)); return p.evaluate(() => __bk.S.V.over); };
  // 1. гость сдаётся флажком
  let [a, g] = await table(); const vis = await g.evaluate(() => !document.querySelector('#sur').hidden); if (!vis) bad.push('flag hidden');
  await g.click('#sur'); await g.click('#surY'); let o = await over(a, 'surrender'); console.log('surrender', JSON.stringify(o));
  if (!o || o.why !== 'surrender' || o.winners.join() !== '0') bad.push('surrender result ' + JSON.stringify(o));
  await a.waitForTimeout(800); let b1 = await bal(1), b2 = await bal(2); console.log('after surrender', b1, b2); if (b1 !== 1100 || b2 !== 900) bad.push('surrender coins ' + b1 + '/' + b2);
  // 2. гость выходит через меню
  [a, g] = await table(); await g.click('#gMenu'); await g.click('#r3'); o = await over(a, 'leave'); console.log('leave', JSON.stringify(o));
  if (!o || o.why !== 'left' || o.winners.join() !== '0') bad.push('leave result ' + JSON.stringify(o));
  await a.waitForTimeout(800); b1 = await bal(1); b2 = await bal(2); console.log('after leave', b1, b2); if (b1 !== 1200 || b2 !== 800) bad.push('leave coins ' + b1 + '/' + b2);
  // 3. хозяин выходит: выигрывает гость
  [a, g] = await table(); await a.click('#gMenu'); await a.click('#r3'); await g.waitForTimeout(1500);
  b1 = await bal(1); b2 = await bal(2); console.log('after host leave', b1, b2); if (b1 !== 1100 || b2 !== 900) bad.push('host leave coins ' + b1 + '/' + b2);
  console.log('PROBLEMS', bad); await b.close(); srv.kill(); process.exit(0);
})();
