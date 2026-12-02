// полные игры в локальном режиме: проверка завершения, отсутствия ошибок и наложений
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const bad = [];
  const sizes = [[320, 568], [414, 896], [360, 640]];
  let k = 0;
  for (const mode of ['duel', 'ffa', 'teams']) {
    const [w, h] = sizes[k++ % sizes.length];
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => bad.push(mode + ' pageerror ' + e.message));
    await p.goto('http://localhost:3111/?fast');
    await p.evaluate(m => { localStorage.setItem('bk_st', JSON.stringify({ th: 'royal', thr: 6, redeal: true })); }, mode);
    await p.reload();
    await p.evaluate(m => window.__bk.startLocal(m), mode); await p.waitForFunction(() => __bk.S && __bk.S.V, null, { timeout: 15000 });
    let over = false, steps = 0, overlaps = 0;
    const t0 = Date.now();
    while (!over && Date.now() - t0 < 70000) {
      const st = await p.evaluate(() => { const v = __bk.S.V; return { ph: v.phase, my: v.turn === v.me && v.alive[v.me], need: v.trick ? v.trick.need : 0, hand: v.hand.length }; });
      if (st.ph === 'over') { over = true; break; }
      if (st.ph === 'scored') { await p.evaluate(() => { const b = document.querySelector('#nxt'); b && b.click(); }); }
      else if (st.my && st.hand) {
        const n = st.need || 1;
        await p.evaluate(n => { for (let i = 0; i < n; i++) { const hc = document.querySelectorAll('#hand .hc'); if (hc[i]) hc[i].click(); } const a = document.querySelector('#act'); if (!a.disabled) a.click(); }, n); steps++;
      }
      // проверка наложений: карты руки внутри сцены, панель не пересекает руку
      const ov = await p.evaluate(() => {
        const r = s => [...document.querySelectorAll(s)].map(e => e.getBoundingClientRect()).filter(x => x.width);
        const X = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
        if (document.getAnimations().length) return 0; const lanes = r('#pit .lane'); const pan = r('.pn'), hand = r('#hand .hc'), act = r('#act'); let c = 0;
        pan.forEach(a => hand.forEach(b => X(a, b) && c++)); pan.forEach((a, i) => pan.forEach((b, j) => j > i && X(a, b) && c++)); hand.forEach(a => act.forEach(b => X(a, b) && c++)); lanes.forEach(a => pan.forEach(b => X(a, b) && c++)); lanes.forEach((a, i) => lanes.forEach((b, j) => j > i && X(a, b) && c++));
        return c;
      });
      overlaps += ov;
      await p.waitForTimeout(60);
    }
    const fin = await p.evaluate(() => { const v = __bk.S.V; return { ph: v.phase, round: v.round, pen: v.pen, over: v.over, stats: localStorage.getItem('bk_pf') }; });
    console.log(mode, w + 'x' + h, 'moves', steps, 'overlaps', overlaps, JSON.stringify(fin));
    if (!over) bad.push(mode + ' not finished'); if (overlaps) bad.push(mode + ' overlaps');
    await p.close();
  }
  console.log('PROBLEMS:', bad); await b.close();
})();
