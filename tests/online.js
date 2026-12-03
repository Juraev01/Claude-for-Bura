const { chromium } = require('playwright'); const WS = require('ws');
const BASE = 'http://localhost:3111';
(async () => {
  const b = await chromium.launch(); const bad = [], leaks = { n: 0 };
  const mk = async (name, hash) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); p.nm = name;
    p.on('pageerror', e => bad.push(name + ' pageerror ' + e.message));
    p.on('websocket', ws => ws.on('framereceived', f => { try { const j = JSON.parse(f.payload); const m = j.m; if (m && m.t === 'v') { const v = m.v; if (v.trick) v.trick.plays.forEach(pl => { if (!pl.beat && pl.cards) { leaks.n++; } }); p.seenHands = (p.seenHands || 0) + 1; if (!Array.isArray(v.hand)) leaks.n++; } if (j.t === 'm' && m && m.t === 'v' && m.v.hc && v_hasOthers(m.v)) leaks.n++; } catch (e) {} }));
    return p;
  };
  const v_hasOthers = v => v.hands !== undefined || v.taken !== undefined;
  const host = await mk('host'); await host.goto(BASE + '/?fast');
  await host.evaluate(() => localStorage.setItem('bk_st', JSON.stringify({ th: 'ruby', thr: 6, redeal: true }))); await host.reload();
  await host.evaluate(() => document.querySelector('#bFriends').click()); await host.waitForTimeout(200); await host.click('#md [data-m=teams]'); await host.waitForFunction(() => /^[A-Z0-9]{5}$/.test(document.querySelector('#lbC').textContent), null, { timeout: 8000 });
  const code = await host.textContent('#lbC'); console.log('code', code);
  const gs = [];
  for (let i = 1; i <= 3; i++) { const g = await mk('g' + i); await g.goto(`${BASE}/?fast#r=${code}`); await g.evaluate(n => { localStorage.setItem('bk_pf', JSON.stringify({ name: 'Гость' + n, ava: '🐻', st: {} })); }, i); await g.reload(); await g.waitForTimeout(500); gs.push(g); await g.waitForTimeout(400); }
  await host.waitForTimeout(600);
  const seats = await host.$$eval('#lbS .seat .nm', e => e.map(x => x.textContent)); console.log('seats', seats);
  if (seats.filter(s => /Гость/.test(s)).length !== 3) bad.push('lobby seats ' + seats);
  // 5-й клиент: должен получить locked/full
  const extra = await new Promise(r => { const w = new WS(BASE.replace('http', 'ws')); w.on('open', () => w.send(JSON.stringify({ t: 'join', code }))); w.on('message', d => { r(JSON.parse(d)); w.close(); }); });
  console.log('5th client ->', JSON.stringify(extra)); if (extra.t !== 'err') bad.push('5th joined');
  // мусор от постороннего
  await new Promise(r => { const w = new WS(BASE.replace('http', 'ws')); w.on('open', () => { ['x', '{"t":"to","id":"g1","m":{"t":"v"}}', '{"t":"m","m":{"t":"play","cards":[[0,0]]}}', '[]', 'null', '{"t":"join","code":5}'].forEach(s => w.send(s)); setTimeout(() => { w.close(); r(); }, 300); }); });
  await host.click('#lbGo'); await host.waitForTimeout(800);
  const all = [host, ...gs];
  // автоигра
  let done = false, t0 = Date.now(), reloaded = false, killed = false;
  const step = async p => {
    const st = await p.evaluate(() => { const S = window.__bk.S; if (!S || !S.V) return null; const v = S.V; return { ph: v.phase, my: v.turn === v.me && v.alive[v.me], need: v.trick ? v.trick.need : 0 }; }).catch(() => null);
    if (!st) return null;
    if (st.ph === 'scored') await p.evaluate(() => { const b = document.querySelector('#nxt'); b && b.click(); });
    else if (st.my) await p.evaluate(n => { for (let i = 0; i < n; i++) { const hc = document.querySelectorAll('#hand .hc'); if (hc[i]) hc[i].click(); } const a = document.querySelector('#act'); if (!a.disabled) a.click(); }, st.need || 1);
    return st.ph;
  };
  while (!done && Date.now() - t0 < 100000) {
    const phs = await Promise.all(all.filter(p => !p.dead).map(step));
    if (!reloaded && Date.now() - t0 > 4000) { reloaded = true; await gs[0].reload(); console.log('g1 reloaded'); }
    if (!killed && Date.now() - t0 > 7000) { killed = true; gs[2].dead = true; await gs[2].context().close(); console.log('g3 closed'); }
    if (phs.length && phs.every(x => x === 'over')) done = true;
    await host.waitForTimeout(50);
  }
  const fin = await Promise.all(all.filter(p => !p.dead).map(p => p.evaluate(() => { const v = __bk.S && __bk.S.V; return v ? { me: v.me, ph: v.phase, round: v.round, over: v.over } : null; }).catch(e => String(e))));
  console.log('final', JSON.stringify(fin)); if (!done) bad.push('game not finished');
  console.log('leaks', leaks.n); if (leaks.n) bad.push('leaks');
  // повторная игра
  const rq = await gs[0].$('#rmq'); if (rq) { await gs[0].evaluate(() => document.querySelector('#rmq').click()); await host.waitForTimeout(600); const t = await host.evaluate(() => (document.querySelector('#again') || {}).textContent || ''); if (!/просят/.test(t)) bad.push('rematch request not shown: ' + t); }
  const again = await host.$('#again'); if (again) { await host.evaluate(() => document.querySelector('#again').click()); await host.waitForTimeout(800); const r = await gs[0].evaluate(() => ({ ph: __bk.S.V.phase, r: __bk.S.V.round })); console.log('rematch guest view', JSON.stringify(r)); if (r.r !== 1) bad.push('rematch'); }
  console.log('PROBLEMS', bad); await b.close(); process.exit(0);
})();
