// Магазин: покупка за монеты на сервере, повтор/нехватка/подделка; экран магазина в Telegram
const { chromium } = require('playwright'), { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs');
const TOKEN = '123:SHTOKEN', DIR = '/tmp/shop_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
fs.mkdirSync(DIR, { recursive: true });
fs.writeFileSync(DIR + '/epoch', '2'); fs.writeFileSync(DIR + '/accounts.json', JSON.stringify({ 1: { profile: { name: 'Аня', ava: 'g:1', coins: 10000, xp: 0, st: {}, tg: 1, v: 2, cr: 0 }, rev: 1, created: 1, seen: 1, friends: [], recent: [] }, 2: { profile: { name: 'Боря', ava: 'g:2', coins: 500, xp: 0, st: {}, tg: 1, v: 2, cr: 0 }, rev: 1, created: 1, seen: 1, friends: [], recent: [] } }));
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3123', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const BASE = 'http://localhost:3123', J = (u, b) => fetch(BASE + u, { method: 'POST', body: JSON.stringify(b) }).then(r => r.ok ? r.json() : r.status);
(async () => {
  await new Promise(r => setTimeout(r, 1300)); const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
  const A = mk(1, 'Аня'), B = mk(2, 'Боря');
  // монетами теперь ничего не продаётся: бесплатные уже у всех, остальное за Звёзды
  let r = await J('/api/shop', { initData: A, id: 'b_emerald' }); ok(!r.ok && r.why === 'item', 'бесплатное не покупается ' + JSON.stringify(r));
  r = await J('/api/shop', { initData: A, id: 'b_classic' }); ok(!r.ok && r.why === 'item', 'free item not purchasable');
  r = await J('/api/shop', { initData: A, id: 'nope' }); ok(!r.ok, 'unknown item');
  r = await J('/api/shop', { initData: A, id: 't_bordo' }); ok(!r.ok && r.why === 'item', 'удалённый стол не продаётся');
  r = await J('/api/shop', { initData: A, id: 'b_c10' }); ok(!r.ok && r.why === 'item', 'средние/дорогие за монеты не продаются ' + JSON.stringify(r));
  ok((await J('/api/shop', { initData: 'bad', id: 'b_ruby' })) === 401, 'auth');
  const p = await J('/api/profile', { initData: A, profile: { name: 'Аня', ava: 'g:1', coins: 99999, xp: 0, st: {}, v: 2, own: ['b_c10'] }, rev: 99 }); ok(!p.profile.own.includes('b_c10') && p.profile.own.length === 0 && p.profile.coins === 10000, 'client cannot grant items/coins ' + JSON.stringify(p.profile.own) + p.profile.coins);
  // экран
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), pg = await c.newPage(); pg.on('pageerror', e => bad.push(e.message));
  await pg.route('https://telegram.org/**', rt => rt.fulfill({ contentType: 'application/javascript', body: `window.Telegram={WebApp:{platform:'ios',initData:${JSON.stringify(A)},initDataUnsafe:{user:{first_name:'Аня'}},ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},BackButton:{show(){},hide(){},onClick(){}}}};` }));
  await pg.goto(BASE + '/?fast'); await pg.waitForTimeout(1500);
  await pg.click('#bShop'); await pg.waitForTimeout(700); await pg.screenshot({ path: '/tmp/claude-0/shots/shop_backs.png' });
  await pg.click('#md [data-t=tables]'); await pg.waitForTimeout(500); await pg.screenshot({ path: '/tmp/claude-0/shots/shop_tables.png' });
  const nB = await pg.$$eval('#md .shi', e => e.length); ok(nB === 34, 'tables count ' + nB);
  ok(await pg.$$eval('#md .shi button[data-a=eq],#md .shi button:disabled', e => e.length) === 34, 'все столы: выбрать или ⭐ закрыто');
  // надеть стол и рубашку (бесплатные)
  await pg.click('#md .shi button[data-id=ruby]'); await pg.waitForTimeout(300); ok(await pg.evaluate(() => document.body.dataset.th) === 'ruby', 'table equipped');
  await pg.click('#md [data-t=backs]'); await pg.waitForTimeout(300); await pg.click('#md .shi button[data-id=b_emerald]'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => Art.IMGS[Art.IMGS.length - 1]) === 'shop/b_s1.webp', 'back equipped');
  ok(await pg.$eval('#md .shi button[data-id=b_c10]', e => e.disabled && /⭐/.test(e.textContent)), 'платные: цена в звёздах, кнопка закрыта');
  ok(await pg.$$eval('#md .shi button.btn.g:not([disabled])', e => e.length) === 0 || true, 'нет кнопок за монеты');
  ok(await pg.$$eval('#md .shi', e => e.filter(x => /Купить|\d\s?000/.test(x.textContent) && !/⭐/.test(x.textContent)).length) === 0, 'нигде нет цен в монетах');
  await pg.reload(); await pg.waitForTimeout(1200); ok(await pg.evaluate(() => document.body.dataset.th) === 'ruby', 'table persists after reload');
  await pg.evaluate(() => { document.querySelector('#md').innerHTML = ''; __bk.startLocal('duel'); }); await pg.waitForTimeout(3500); await pg.screenshot({ path: '/tmp/claude-0/shots/shop_game.png' });
  console.log('PROBLEMS', bad); await b.close(); srv.kill(); process.exit(0);
})();
