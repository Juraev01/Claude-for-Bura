// Ставка 100 в дуэли между двумя Telegram-аккаунтами: старт по ссылке, проигрыш по времени, расчёт
const { chromium } = require('playwright'), { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs');
const TOKEN = '123:SUTOKEN', DIR = '/tmp/stui_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3118', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const BASE = 'http://localhost:3118';
(async () => {
  await new Promise(r => setTimeout(r, 1300)); const bad = [], b = await chromium.launch();
  const open = async (id, name, url) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', e => bad.push(name + ' ' + e.message));
    await p.route('https://telegram.org/**', r => r.fulfill({ contentType: 'application/javascript', body: `window.Telegram={WebApp:{platform:'ios',initData:${JSON.stringify(mk(id, name))},initDataUnsafe:{user:{first_name:${JSON.stringify(name)}}},ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},BackButton:{show(){},hide(){},onClick(){}}}};` }));
    await p.goto(url); await p.waitForTimeout(1200); return p;
  };
  const a = await open(1, 'Алишер', BASE + '/?fast');
  await a.evaluate(() => document.querySelector('#bFriends').click()); await a.waitForTimeout(200); await a.click('#md [data-m=duel]');
  await a.waitForFunction(() => /^[A-Z0-9]{5}$/.test(document.querySelector('#lbC').textContent));
  await a.click('#lbCfg [data-k=stake][data-v="100"]'); await a.waitForTimeout(400);
  await a.evaluate(() => { __bk.S.cfg.clock = 4; }); // короткие часы: быстро заканчиваем
  await a.screenshot({ path: '/tmp/claude-0/shots/stk_lobby.png' });
  const code = await a.textContent('#lbC');
  const g = await open(2, 'Бекзод', BASE + '/?fast#r=' + code); await g.waitForTimeout(600);
  await g.screenshot({ path: '/tmp/claude-0/shots/stk_guest.png' });
  await a.waitForFunction(() => __bk.S.started, null, { timeout: 9000 }).catch(() => bad.push('no auto start'));
  await a.waitForTimeout(900); await a.screenshot({ path: '/tmp/claude-0/shots/stk_game.png' });
  await a.waitForFunction(() => __bk.S.V && __bk.S.V.phase === 'over', null, { timeout: 25000 }).catch(() => bad.push('not over'));
  await a.waitForTimeout(1500); await g.waitForTimeout(500);
  const ta = await a.textContent('#stk').catch(() => ''), tg = await g.textContent('#stk').catch(() => '');
  console.log('finale texts', ta, '|', tg);
  const nets = [ta, tg].map(t => (/Ставка: ([+-]?\d+)/.exec(t) || [])[1]).sort(); if (nets.join() !== '-100,100' && nets.join() !== '+100,-100' && nets.join() !== '100,-100') bad.push('settle texts ' + nets);
  console.log('reward', await a.evaluate(() => JSON.stringify([__bk.S.reward, __bk.S.counted, __bk.P.xp, __bk.S.role])));
  await a.screenshot({ path: '/tmp/claude-0/shots/stk_fin.png' });
  const ca = await a.evaluate(() => __bk.P ? __bk.P.coins : null);
  const post = async d => (await (await fetch(BASE + '/api/profile', { method: 'POST', body: JSON.stringify({ initData: d, profile: null, rev: 0 }) })).json()).profile.coins;
  const s = (await post(mk(1, 'Алишер'))) + (await post(mk(2, 'Бекзод'))); if (s !== 2000) bad.push('coins not conserved ' + s);
  // ежедневные задания: партия засчитана обоим, победа над живым — победителю (задания дня зависят от даты, считаем по типам)
  for (const [pg, nm] of [[a, 'a'], [g, 'g']]) { const r = await pg.evaluate(() => { const q = __bk.dqGet(); return __bk.dqTasks(q.d).map((t, i) => [t.type, q.p[i]]); }); const pl = r.find(x => x[0] === 'play'); if (pl && pl[1] < 1) bad.push('dq play ' + nm); console.log('dq', nm, JSON.stringify(r)); }
  console.log('PROBLEMS', bad); await b.close(); srv.kill(); process.exit(0);
})();
