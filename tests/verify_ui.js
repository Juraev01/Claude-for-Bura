// Настоящие онлайн-партии в браузере со ставкой: журнал хозяина проходит проверку сервера (боты, гости, раздачи по seed)
const { chromium } = require('playwright'), { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs');
const TOKEN = '123:VUTOKEN', DIR = '/tmp/vu_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
let slog = ''; const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3141', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR, RATED_MIN_MS: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
const BASE = 'http://localhost:3141', bad = [];
const post = async d => (await (await fetch(BASE + '/api/profile', { method: 'POST', body: JSON.stringify({ initData: d, profile: null, rev: 0 }) })).json()).profile;
(async () => {
  await new Promise(r => setTimeout(r, 1300)); const b = await chromium.launch();
  const open = async (id, name, url) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); p.on('pageerror', e => bad.push(name + ' ' + e.message));
    await p.route('https://telegram.org/**', r => r.fulfill({ contentType: 'application/javascript', body: `window.Telegram={WebApp:{platform:'ios',initData:${JSON.stringify(mk(id, name))},initDataUnsafe:{user:{first_name:${JSON.stringify(name)}}},ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},BackButton:{show(){},hide(){},onClick(){}}}};` }));
    await p.goto(url); await p.waitForTimeout(1200); return p;
  };
  const step = async p => {
    const st = await p.evaluate(() => { const S = window.__bk.S; if (!S || !S.V) return null; const v = S.V; return { ph: v.phase, my: v.turn === v.me && v.alive[v.me], need: v.trick ? v.trick.need : 0 }; }).catch(() => null);
    if (!st) return null;
    if (st.ph === 'scored') await p.evaluate(() => { const b = document.querySelector('#nxt'); b && b.click(); });
    else if (st.my) await p.evaluate(n => { for (let i = 0; i < n; i++) { const hc = document.querySelectorAll('#hand .hc'); if (hc[i]) hc[i].click(); } const a = document.querySelector('#act'); if (!a.disabled) a.click(); }, st.need || 1);
    return st.ph;
  };
  // сценарий: режим, сколько гостей-людей (остальные места займут боты)
  const scenario = async (mode, humans, tag) => {
    const host = await open(10, 'Хост', BASE + '/?fast');
    await host.evaluate(() => document.querySelector('#bFriends').click()); await host.waitForTimeout(200); await host.click(`#md [data-m=${mode}]`);
    await host.waitForFunction(() => /^[A-Z0-9]{5}$/.test(document.querySelector('#lbC').textContent));
    await host.click('#lbCfg [data-k=stake][data-v="100"]'); await host.waitForTimeout(400);
    const code = await host.textContent('#lbC'), gs = [];
    for (let i = 1; i < humans; i++) { gs.push(await open(10 + i, 'Гость' + i, `${BASE}/?fast#r=${code}`)); await gs[i - 1].waitForTimeout(400); }
    await host.waitForTimeout(500);
    if (humans < { duel: 2, ffa: 3, teams: 4 }[mode]) { await host.evaluate(() => document.querySelector('#lbGo').click()); }
    await host.waitForFunction(() => __bk.S.started, null, { timeout: 12000 }).catch(() => bad.push(tag + ' no start'));
    const all = [host, ...gs]; let done = false; const t0 = Date.now();
    while (!done && Date.now() - t0 < 280000) {
      const phs = await Promise.all(all.map(step)); if (phs.length && phs.every(x => x === 'over')) done = true; await host.waitForTimeout(50);
    }
    if (!done) bad.push(tag + ' game not finished'); await host.waitForTimeout(1500);
    const net = await Promise.all(all.map(p => p.evaluate(() => (__bk.S.settle || {}).net)));
    console.log(tag, 'net', JSON.stringify(net)); if (net.some(x => x == null)) bad.push(tag + ' not settled ' + net);
    for (const p of all) await p.context().close();
    return net;
  };
  if (!process.env.ONLY) { await scenario('ffa', 2, 'ffa 2+bot'); await scenario('teams', 4, 'teams 4');
  await scenario('duel', 2, 'duel'); }
  await scenario('teams', 2, 'teams 2+2bots');
  if (/verify failed/.test(slog)) bad.push('verify failed: ' + (slog.match(/verify failed.*/g) || []).join(' | '));
  console.log('PROBLEMS', bad); await b.close(); srv.kill(); process.exit(0);
})();
