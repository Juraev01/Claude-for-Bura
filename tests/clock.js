// Настройки стола: лобби у хозяина и гостя, часы, проигрыш по времени
const { chromium } = require('playwright'); const BASE = 'http://localhost:3111';
(async () => {
  const b = await chromium.launch(), bad = [];
  const mk = async (name) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', e => bad.push(name + ' ' + e.message)); return p; };
  const host = await mk('host'); await host.goto(BASE + '/?fast');
  await host.evaluate(() => document.querySelector('#bFriends').click()); await host.waitForTimeout(200); await host.click('#md [data-m=duel]');
  await host.waitForFunction(() => /^[A-Z0-9]{5}$/.test(document.querySelector('#lbC').textContent), null, { timeout: 8000 });
  const code = await host.textContent('#lbC');
  await host.click('#lbCfg [data-k=thr][data-v="6"]'); await host.click('#lbCfg [data-k=clock][data-v="300"]'); await host.click('#lbCfg [data-k=redeal][data-v=false]'); await host.waitForTimeout(300);
  const g = await mk('guest'); await g.goto(`${BASE}/?fast#r=${code}`); await g.reload(); await g.waitForTimeout(900);
  await host.screenshot({ path: '/tmp/claude-0/shots/cfg_host.png' }); await g.screenshot({ path: '/tmp/claude-0/shots/cfg_guest.png' });
  const gc = await g.evaluate(() => JSON.stringify(__bk.S.cfg)); if (gc !== '{"thr":6,"redeal":false,"clock":300,"stake":0}') bad.push('guest cfg ' + gc);
  const dis = await g.evaluate(() => [...document.querySelectorAll('#lbCfg button')].every(b => b.disabled)); if (!dis) bad.push('guest can edit cfg');
  // короткие часы для проверки вылета
  const cdTxt = await g.textContent('#lbH'); if (!/через/.test(cdTxt)) bad.push('guest sees no countdown: ' + cdTxt);
  await host.evaluate(() => { __bk.S.cfg.clock = 4; }); await host.waitForFunction(() => __bk.S.started, null, { timeout: 8000 }).catch(() => bad.push('no auto start')); await host.waitForTimeout(1500);
  const thr = await host.evaluate(() => __bk.S.V.thr); if (thr !== 6) bad.push('thr ' + thr);
  const hasClk = await host.evaluate(() => !!document.querySelector('#gw .ck')); if (!hasClk) bad.push('no clock chip');
  await host.waitForTimeout(800); await host.screenshot({ path: '/tmp/claude-0/shots/cfg_game.png' });
  // таймер должен идти и у гостя (раньше стоял до следующего хода)
  const tk = async p => p.evaluate(() => [...document.querySelectorAll('#gw .ck')].map(e => e.textContent).join('|'));
  const t1 = await tk(g); await g.waitForTimeout(1300); const t2 = await tk(g); if (t1 === t2) bad.push('guest timer frozen ' + t1);
  // никто не ходит: время одного из игроков должно истечь
  await host.waitForFunction(() => __bk.S.V && __bk.S.V.phase === 'over', null, { timeout: 25000 }).catch(() => bad.push('no forfeit'));
  const ov = await host.evaluate(() => JSON.stringify(__bk.S.V.over)); console.log('over', ov); if (!/"why":"time"/.test(ov)) bad.push('over not by time ' + ov);
  await host.waitForTimeout(600); await host.screenshot({ path: '/tmp/claude-0/shots/cfg_fin.png' });
  const gv = await g.evaluate(() => __bk.S.V && __bk.S.V.phase); if (gv !== 'over') bad.push('guest phase ' + gv);
  console.log('PROBLEMS', bad); await b.close(); process.exit(0);
})();
