const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 780 } });
  await p.goto('http://localhost:3111/?fast'); await p.evaluate(() => __bk.startLocal('duel')); await p.waitForTimeout(1500);
  console.log(await p.evaluate(() => { const m = document.querySelector('#msg'); const r = m.getBoundingClientRect(); const cs = getComputedStyle(m); let chain = []; for (let e = m; e; e = e.parentElement) chain.push(e.tagName + '#' + e.id + ':' + getComputedStyle(e).display); return JSON.stringify({ chain, t: m.textContent, r: [r.left, r.top, r.width, r.height], c: cs.color, vis: cs.visibility, op: cs.opacity, el: document.elementFromPoint(195, r.top + 8).id || document.elementFromPoint(195, r.top + 8).tagName }); }));
  await b.close();
})();
