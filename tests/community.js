// Кнопки «Новости» и «Чат игроков» в настройках игры и в приветствии бота
const { chromium } = require('playwright'); const bad = [];
(async () => { const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage();
  await p.goto('http://localhost:3111/'); await p.waitForTimeout(1200);
  await p.addInitScript(() => { }); await p.evaluate(() => { window.__o = []; window.open = u => { window.__o.push(u); }; });
  await p.click('[data-tab=set], #nSet, .nav [data-t=set]').catch(async () => { await p.evaluate(() => [...document.querySelectorAll('button,div')].find(e => /^Настройки$/.test(e.textContent.trim()) && e.offsetParent)?.click()); });
  await p.waitForTimeout(600);
  await p.click('#newsB'); await p.click('#chatB'); const o = await p.evaluate(() => window.__o);
  if (o[0] !== 'https://t.me/burkozel_news' || o[1] !== 'https://t.me/burkozel_chat') bad.push('ссылки: ' + JSON.stringify(o));
  const src = require('fs').readFileSync('bot.js', 'utf8'); if (!/burkozel_news/.test(src) || !/burkozel_chat/.test(src)) bad.push('в боте нет ссылок');
  console.log('PROBLEMS', bad); await b.close(); })();
