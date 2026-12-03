// Хост уходит из приложения (сеть пропала), друг заходит по ссылке, хост возвращается — друг должен оказаться за столом
const { chromium } = require('playwright');
const BASE = 'http://localhost:3111';
(async () => {
  const b = await chromium.launch(); const bad = [];
  const ctxH = await b.newContext({ viewport: { width: 390, height: 844 } }), host = await ctxH.newPage();
  host.on('pageerror', e => bad.push('host ' + e.message));
  await host.addInitScript(() => { const W = window.WebSocket; window.__ws = []; window.WebSocket = function (...a) { const w = new W(...a); window.__ws.push(w); return w; }; window.WebSocket.prototype = W.prototype; Object.assign(window.WebSocket, { OPEN: 1, CLOSED: 3, CONNECTING: 0, CLOSING: 2 }); window.__block = false; });
  await host.goto(BASE + '/?fast'); await host.evaluate(() => document.querySelector('#bFriends').click()); await host.waitForTimeout(200);
  await host.click('#md [data-m=duel]'); await host.waitForFunction(() => /^[A-Z0-9]{5}$/.test(document.querySelector('#lbC').textContent), null, { timeout: 8000 });
  const code = await host.textContent('#lbC');
  await host.evaluate(() => { window.__ws.forEach(w => w.close()); }); await host.waitForTimeout(300);
  await host.route('**/*', r => r.continue()); await ctxH.setOffline(true); await host.waitForTimeout(1200);
  const ctxG = await b.newContext({ viewport: { width: 390, height: 844 } }), g = await ctxG.newPage();
  g.on('pageerror', e => bad.push('guest ' + e.message));
  await g.goto(`${BASE}/?fast#r=${code}`); await g.evaluate(() => localStorage.setItem('bk_pf', JSON.stringify({ name: 'Друг', ava: 'g:2', st: {} }))); await g.reload();
  await g.waitForTimeout(600);
  await g.waitForTimeout(2500);
  await ctxH.setOffline(false); await host.waitForTimeout(6000);
  const seats = await host.$$eval('#lbS .seat .nm', e => e.map(x => x.textContent)); console.log('seats', seats);
  if (!seats.some(s => /Друг/.test(s))) bad.push('хост не видит друга: ' + seats);
  console.log('PROBLEMS:', bad); await b.close();
})();
