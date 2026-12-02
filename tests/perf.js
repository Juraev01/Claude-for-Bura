// Замер плавности: CPU x4 (слабый телефон), считаем долгие кадры за ~40 с игры. node tests/perf.js [mode]
const { chromium } = require('playwright');
(async () => {
  const mode = process.argv[2] || 'teams';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto('http://localhost:3111/'); await p.evaluate(m => localStorage.setItem('bk_st', JSON.stringify({ th: 'royal', thr: 12, redeal: true })), mode);
  await p.reload(); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__fr = []; let l = performance.now(); const f = t => { window.__fr.push(t - l); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
    window.__lt = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] }); });
  await p.evaluate(m => window.__bk.startLocal(m), mode);
  const t0 = Date.now();
  while (Date.now() - t0 < 40000) {
    const st = await p.evaluate(() => { const v = __bk.S.V; return v ? { ph: v.phase, my: v.turn === v.me && v.alive[v.me], need: v.trick ? v.trick.need : 0, hand: v.hand.length } : {}; });
    if (st.ph === 'over') break;
    if (st.ph === 'scored') await p.evaluate(() => { const b = document.querySelector('#nxt'); b && b.click(); });
    else if (st.my && st.hand) await p.evaluate(n => { for (let i = 0; i < n; i++) { const hc = document.querySelectorAll('#hand .hc'); if (hc[i]) hc[i].click(); } const a = document.querySelector('#act'); if (!a.disabled) a.click(); }, st.need || 1);
    await p.waitForTimeout(250);
  }
  const r = await p.evaluate(() => { const f = window.__fr.slice(5); const s = f.slice().sort((a, b) => a - b); return { frames: f.length, avg: +(f.reduce((a, b) => a + b, 0) / f.length).toFixed(1), p95: +s[Math.floor(s.length * .95)].toFixed(1), p99: +s[Math.floor(s.length * .99)].toFixed(1), max: +s[s.length - 1].toFixed(1), over33: f.filter(x => x > 33).length, over50: f.filter(x => x > 50).length, longtasks: window.__lt.length, ltmax: Math.max(0, ...window.__lt) }; });
  console.log(JSON.stringify(r)); await b.close();
})();
