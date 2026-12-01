const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 320, height: 568 } });
  p.on('pageerror', e => console.log('PE', e.message));
  await p.goto('http://localhost:3111/?fast');
  await p.evaluate(() => { localStorage.setItem('bk_st', JSON.stringify({ th: 'royal', thr: 6, redeal: true })); }); await p.reload();
  await p.evaluate(() => window.__bk.startLocal('duel'));
  let last = '', same = 0;
  for (let i = 0; i < 4000; i++) {
    const st = await p.evaluate(() => { const v = __bk.S.V; return { ph: v.phase, t: v.turn, me: v.me, need: v.trick ? v.trick.need : 0, hand: v.hand, hc: v.hc, dk: v.dk, round: v.round }; });
    const key = JSON.stringify(st);
    if (st.ph === 'over') { console.log('over'); break; }
    if (st.ph === 'scored') await p.evaluate(() => document.querySelector('#nxt') && document.querySelector('#nxt').click());
    else if (st.t === st.me && st.ph === 'play') {
      const n = st.need || 1;
      await p.evaluate(n => { for (let i = 0; i < n; i++) { const hc = document.querySelectorAll('#hand .hc'); if (hc[i]) hc[i].click(); } const a = document.querySelector('#act'); if (!a.disabled) a.click(); }, n);
    }
    if (key === last) { if (++same > 60) { console.log('STALL', key, await p.evaluate(() => ({ sel: [...__bk.S.sel], act: document.querySelector('#act').disabled, G: { ph: __bk.S.G.phase, turn: __bk.S.G.turn, hands: __bk.S.G.hands.map(h => h.length) } }))); break; } } else { same = 0; last = key; }
    await p.waitForTimeout(40);
  }
  await b.close();
})();
