// Реакции: кнопка, панель, пауза, показ у нужного игрока, заглушение, защита хоста от спама
const { chromium } = require('playwright');
const BASE = 'http://localhost:3111';
(async () => {
  const b = await chromium.launch(), bad = [], ok = (c, m) => { if (!c) bad.push(m); };
  const mk = async (name) => { const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => bad.push(name + ' ' + e.message)); return p; };
  const host = await mk('host'); await host.goto(BASE + '/?fast');
  await host.evaluate(() => document.querySelector('#bFriends').click()); await host.waitForTimeout(200); await host.click('#md [data-m=duel]');
  await host.waitForFunction(() => /^[A-Z0-9]{5}$/.test(document.querySelector('#lbC').textContent), null, { timeout: 8000 });
  const code = await host.textContent('#lbC'), g = await mk('guest'); await g.goto(`${BASE}/?fast#r=${code}`); await g.waitForTimeout(800);
  await host.waitForFunction(() => __bk.S.started, null, { timeout: 12000 }); await g.waitForFunction(() => __bk.S.started && __bk.S.V, null, { timeout: 12000 }); await host.waitForTimeout(800);
  const vis = p => p.evaluate(() => [document.body.classList.contains('rx'), !document.querySelector('#emo').hidden]);
  ok((await vis(host)).every(Boolean) && (await vis(g)).every(Boolean), 'кнопка эмодзи видна в онлайн-игре');
  const bub = (p, pos) => p.evaluate(pos => { const e = document.getElementById('rxq-' + pos); return e ? e.textContent : null; }, pos);
  // хозяин → гость видит у верхнего места, хозяин у нижнего
  await host.click('#emo'); await host.waitForTimeout(150); ok(await host.evaluate(() => !document.querySelector('#rxp').hidden), 'панель открылась');
  ok(await host.$$eval('#rxp .rxb', e => e.length) === 4 && await host.$$eval('#rxp .rxb.lk', e => e.length) === 2, '4 кнопки, 2 платные');
  await host.screenshot({ path: '/tmp/claude-0/shots/rx_open.png' });
  await host.click('#rxp [data-e=lol]'); await host.waitForTimeout(150); ok(await host.evaluate(() => !document.querySelector('#rxp').hidden), 'платная не отправляется, панель остаётся');
  await host.click('#rxp [data-e=up]'); await host.waitForTimeout(400);
  ok(await host.evaluate(() => document.querySelector('#rxp').hidden && document.querySelector('#emo').classList.contains('cd')), 'панель закрылась, кнопка затемнена');
  ok(await bub(host, 'bottom') === '👍', 'хозяин видит свою реакцию');
  ok(await bub(g, 'top') === '👍', 'гость видит реакцию хозяина ' + await bub(g, 'top'));
  await g.screenshot({ path: '/tmp/claude-0/shots/rx_guest.png' }); await host.screenshot({ path: '/tmp/claude-0/shots/rx_cd.png' });
  await host.click('#emo', { force: true }).catch(() => {}); await host.waitForTimeout(150); ok(await host.evaluate(() => document.querySelector('#rxp').hidden), 'во время паузы панель не открывается');
  // гость отвечает; обход паузы на клиенте режется хостом
  await g.click('#emo'); await g.click('#rxp [data-e=down]'); await g.waitForTimeout(400);
  ok(await bub(host, 'top') === '👎', 'хозяин видит реакцию гостя ' + await bub(host, 'top'));
  await g.evaluate(() => { __bk.S.rxT = 0; }); await g.click('#emo'); await g.click('#rxp [data-e=up]'); await g.waitForTimeout(400);
  ok(await bub(host, 'top') === '👎', 'спам быстрее паузы хост игнорирует ' + await bub(host, 'top'));
  // заглушение и выключатель
  await g.waitForTimeout(3000); ok(await bub(host, 'top') === null, 'пузырь исчезает сам');
  await host.evaluate(() => { __bk.S.rxMute = new Set([1]); }); await g.evaluate(() => { __bk.S.rxT = 0; }); await g.evaluate(() => { }); 
  await host.waitForTimeout(3000); await g.click('#emo'); await g.click('#rxp [data-e=down]'); await host.waitForTimeout(500);
  ok(await bub(host, 'top') === null, 'заглушённый игрок не виден');
  await host.evaluate(() => { __bk.S.rxMute = new Set(); });
  console.log('PROBLEMS', JSON.stringify(bad)); await b.close(); process.exit(0);
})().catch(e => { console.log('ERR', e); process.exit(1); });
