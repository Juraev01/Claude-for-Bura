// Ежедневные задания: выбор, прогресс, награда, серия, перенос суток
const { chromium } = require('playwright');
(async () => {
  const bad = [], b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', e => bad.push(e.message));
  await p.goto('http://localhost:3111/?fast'); await p.waitForTimeout(800);
  const st = () => p.evaluate(() => ({ q: __bk.dqGet(), coins: __bk.P.coins, tl: document.querySelector('#bDaily small').textContent }));
  const a0 = await st(); const ts = await p.evaluate(() => __bk.dqTasks(__bk.dqGet().d).map(t => t.type));
  console.log('tasks', ts, a0.tl); if (ts.length !== 3) bad.push('3 tasks');
  const c0 = a0.coins;
  // легкое: play ×need
  await p.evaluate(() => { __bk.dqEv('play', __bk.dqTasks(__bk.dqGet().d)[0].need); }); let a = await st(); if (a.q.p[0] < 1) bad.push('easy progress ' + a.q.p); if (!/ждут: 1/.test(a.tl)) bad.push('tile ' + a.tl);
  await p.click('#bDaily'); await p.waitForTimeout(200); await p.screenshot({ path: '/tmp/claude-0/shots/dq1.png' });
  await p.click('#md .dqc.t0 button'); await p.waitForTimeout(200); a = await st();
  if (a.coins !== c0 + 100 + 25) bad.push('reward ' + (a.coins - c0)); if (a.q.s !== 1) bad.push('streak ' + a.q.s);
  await p.evaluate(() => { __bk.dqEv('play', __bk.dqTasks(__bk.dqGet().d)[0].need); }); a = await st(); if (a.q.p[0] !== __bk_need(a)) { }
  // повторно нельзя
  const c1 = a.coins; await p.evaluate(() => document.querySelector('#md .dqc.t0 button').click()); a = await st(); if (a.coins !== c1) bad.push('double claim');
  // мед/сложное вручную
  await p.evaluate(() => { const q = __bk.dqGet(); q.p = [2, 9, 9]; });
  await p.evaluate(() => { __bk.dailyM(); }); await p.click('#md .dqc.t1 button'); a = await st(); if (a.coins !== c1 + 200) bad.push('mid reward ' + (a.coins - c1));
  await p.click('#md .dqc.t2 button'); a = await st(); if (a.coins !== c1 + 600) bad.push('hard reward');
  await p.screenshot({ path: '/tmp/claude-0/shots/dq2.png' });
  // следующий день подряд: серия растёт, но не при пропуске
  const next = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  await p.evaluate(() => { const q = __bk.dqGet(); const dt = new Date(Date.parse(q.d + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10); q.d = dt; q.l = dt; });
  a = await st(); if (a.q.s !== 1 || a.q.c.some(x => x)) bad.push('rollover streak ' + JSON.stringify(a.q));
  await p.evaluate(() => { const q = __bk.dqGet(); const dt = new Date(Date.parse(q.d + 'T00:00:00Z') - 3 * 864e5).toISOString().slice(0, 10); q.d = dt; q.l = dt; });
  a = await st(); if (a.q.s !== 0) bad.push('streak reset ' + a.q.s);
  console.log('PROBLEMS', bad); await b.close(); process.exit(0);
})();
function __bk_need() { return 0; }
