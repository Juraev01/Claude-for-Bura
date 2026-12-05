// Оплата Звёздами: счёт, подтверждение, выдача, повтор, подделка, журнал, команды админа, окно покупки
const { chromium } = require('playwright'), { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), http = require('http');
const TOKEN = '123:STARTOKEN', DIR = '/tmp/stars_data'; fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const acc = n => ({ profile: { name: n, ava: 'g:1', coins: 1000, xp: 0, st: {}, tg: 1, v: 2, cr: 0 }, rev: 1, created: 1, seen: 1, friends: [], recent: [] });
fs.writeFileSync(DIR + '/epoch', '2'); fs.writeFileSync(DIR + '/accounts.json', JSON.stringify({ 1: acc('Аня'), 2: acc('Боря'), 3: acc('Вера') }));
// поддельный Telegram
const q = [], sent = [], calls = []; let waiters = [];
const fake = http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => {
  const m = req.url.split('/').pop(), j = b ? JSON.parse(b) : {}; const out = r => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ ok: true, result: r })); };
  if (m === 'getUpdates') { const u = q.splice(0); if (u.length) return out(u); let done = false; const w = () => { if (done) return; done = true; clearTimeout(t); const x = q.splice(0); out(x); }; const t = setTimeout(w, 800); waiters.push(w); return; }
  calls.push({ m, j }); if (m === 'createInvoiceLink') return out('https://t.me/$fakeinvoice' + calls.length);
  if (m === 'sendMessage') sent.push(j); out(true); }); });
const push = u => { q.push(u); const w = waiters.splice(0); w.forEach(f => f()); };
let uid = 100; const pre = (from, payload, total) => push({ update_id: ++uid, pre_checkout_query: { id: 'pq' + uid, from: { id: from }, invoice_payload: payload, total_amount: total, currency: 'XTR' } });
const paid = (from, payload, total, ch) => push({ update_id: ++uid, message: { message_id: uid, chat: { id: from, type: 'private' }, from: { id: from }, successful_payment: { invoice_payload: payload, total_amount: total, currency: 'XTR', telegram_payment_charge_id: ch } } });
const txt = (from, text) => push({ update_id: ++uid, message: { message_id: uid, chat: { id: from, type: 'private' }, from: { id: from }, text } });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BASE = 'http://localhost:3125', J = (u, b) => fetch(BASE + u, { method: 'POST', body: JSON.stringify(b) }).then(r => r.ok ? r.json() : r.status);
const ledger = () => { try { return fs.readFileSync(DIR + '/payments.jsonl', 'utf8').split('\n').filter(Boolean).map(JSON.parse); } catch (e) { return []; } };
const owned = id => JSON.parse(fs.readFileSync(DIR + '/accounts.json', 'utf8'))[id].profile.own || [];
(async () => {
  await new Promise(r => fake.listen(3127, r));
  const env = { ...process.env, BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:3127', DATA_DIR: DIR, ADMIN_CHAT: '1', ADMIN_KEY: 'k' };
  const srv = spawn('node', ['server.js'], { env: { ...env, PORT: '3125', STARS_OPEN: '1' }, stdio: 'ignore' });
  const srv2 = spawn('node', ['server.js'], { env: { ...env, PORT: '3126', STARS_OPEN: '', DATA_DIR: '/tmp/stars_data2', BOT_TOKEN: '' }, stdio: 'ignore' });
  await sleep(1500); const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
  const A = mk(1, 'Аня'), B = mk(2, 'Боря');
  ok((await (await fetch(BASE + '/api/stars')).json()).on === true, 'stars on');
  // закрытый режим
  const c2 = await fetch('http://localhost:3126/api/stars').then(r => r.json()); ok(c2.on === false, 'stars off by default');
  // счёт
  let r = await J('/api/invoice', { initData: A, id: 'b_c1' }); ok(r.ok && /^https:\/\/t\.me\//.test(r.url), 'invoice ' + JSON.stringify(r));
  const ic = calls.find(c => c.m === 'createInvoiceLink'); ok(ic && ic.j.currency === 'XTR' && ic.j.prices[0].amount === 60 && ic.j.payload === '1:b_c1', 'invoice params ' + JSON.stringify(ic && ic.j));
  r = await J('/api/invoice', { initData: A, id: 'b_emerald' }); ok(!r.ok && r.why === 'item', 'simple item: no stars invoice');
  r = await J('/api/invoice', { initData: A, id: 'zzz' }); ok(!r.ok, 'unknown');
  ok((await J('/api/invoice', { initData: 'bad', id: 'b_c1' })) === 401, 'auth');
  // подтверждение перед списанием
  const ans = () => calls.filter(c => c.m === 'answerPreCheckoutQuery').map(c => c.j);
  pre(1, '1:b_c1', 60); pre(1, '1:b_c1', 5); pre(2, '1:b_c1', 60); pre(1, '1:nope', 50); await sleep(1500);
  let an = ans(); ok(an.length === 4 && an[0].ok === true && an[1].ok === false && an[2].ok === false && an[3].ok === false, 'precheck ' + JSON.stringify(an));
  // оплата → выдача
  paid(1, '1:b_c1', 60, 'ch1'); await sleep(1200);
  ok(owned(1).includes('b_c1'), 'granted'); ok(ledger().length === 1 && ledger()[0].status === 'ok' && ledger()[0].charge === 'ch1' && ledger()[0].stars === 60, 'ledger ' + JSON.stringify(ledger()));
  ok(sent.some(s => s.chat_id === 1 && /Оплата получена/.test(s.text)), 'thanks message'); ok(sent.some(s => /💰/.test(s.text)), 'admin notified');
  // повтор того же платежа
  paid(1, '1:b_c1', 60, 'ch1'); await sleep(1000); ok(ledger().length === 1 && owned(1).filter(x => x === 'b_c1').length === 1, 'idempotent');
  // уже куплено → подтверждение отказывает, счёт не создаётся
  pre(1, '1:b_c1', 60); await sleep(900); ok(ans().slice(-1)[0].ok === false, 'owned precheck refused');
  r = await J('/api/invoice', { initData: A, id: 'b_c1' }); ok(!r.ok && r.why === 'owned', 'owned invoice');
  // подделка: чужой uid / неверная сумма → не выдаём, пишем «check»
  paid(2, '1:b_c3', 80, 'ch2'); paid(2, '2:b_c3', 1, 'ch3'); await sleep(1200);
  ok(!owned(2).includes('b_c3') && ledger().filter(x => x.status === 'check').length === 2, 'forged payments not granted ' + JSON.stringify(ledger().map(x => x.status)));
  ok(sent.some(s => /проверим/.test(s.text) && s.chat_id === 2), 'user told to contact support');
  // команды
  txt(1, '/paysupport'); await sleep(900); ok(sent.slice(-1)[0].text.includes('@miktysn') && /Возврат/.test(sent.slice(-1)[0].text), 'paysupport text');
  txt(1, '/pay 1'); await sleep(900); ok(/b_c1/.test(sent.slice(-1)[0].text) && /ok/.test(sent.slice(-1)[0].text), 'admin /pay ' + sent.slice(-1)[0].text);
  txt(1, '/give 2 b_c4'); await sleep(900); ok(owned(2).includes('b_c4'), 'admin give');
  txt(1, '/give me all'); await sleep(1200); { const Shop = require('../public/shop.js'), n = Shop.BACKS.concat(Shop.TABLES).filter(x => x.price > 0).length; ok(n >= 60 && owned(1).length >= n, 'give me all: ' + owned(1).length + '/' + n); }
  txt(2, '/give 3 b_c4'); await sleep(900); ok(!owned(3).includes('b_c4'), 'non-admin cannot give');
  // экран
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), pg = await c.newPage(); pg.on('pageerror', e => bad.push(e.message));
  const C = mk(3, 'Вера');
  await pg.route('https://telegram.org/**', rt => rt.fulfill({ contentType: 'application/javascript', body: `window.__inv=[];window.Telegram={WebApp:{platform:'ios',initData:${JSON.stringify(C)},initDataUnsafe:{user:{first_name:'Вера'}},ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},BackButton:{show(){},hide(){},onClick(){}},openInvoice(u,cb){window.__inv.push(u);window.__cb=cb;}}};` }));
  await pg.goto(BASE + '/?fast'); await pg.waitForTimeout(1500);
  await pg.click('#bShop'); await pg.waitForTimeout(900); await pg.waitForTimeout(400);
  ok(await pg.$eval('#md .shi button[data-id=b_c2]', e => !e.disabled), 'star button enabled when open');
  await pg.screenshot({ path: '/tmp/claude-0/shots/stars_shop.png' });
  await pg.click('#md .shi button[data-id=b_c2]'); await pg.waitForTimeout(500); ok(await pg.evaluate(() => document.querySelector('#md').dataset.k) === 'buy', 'confirm');
  await pg.screenshot({ path: '/tmp/claude-0/shots/stars_confirm.png' });
  await pg.click('#byY'); await pg.waitForTimeout(800); ok(await pg.evaluate(() => window.__inv.length) === 1, 'openInvoice called');
  paid(3, '3:b_c2', 60, 'ch9'); await sleep(900); await pg.evaluate(() => window.__cb('paid')); await pg.waitForTimeout(3500);
  ok(await pg.evaluate(() => Art.IMGS[Art.IMGS.length - 1]) === 'shop/b_c2.webp', 'bought back equipped in UI'); await pg.screenshot({ path: '/tmp/claude-0/shots/stars_done.png' });
  // закрыт: кнопка серая
  const c3 = await b.newContext({ viewport: { width: 390, height: 844 } }), p3 = await c3.newPage(); await p3.route('https://telegram.org/**', rt => rt.fulfill({ contentType: 'application/javascript', body: `window.Telegram={WebApp:{platform:'ios',initData:${JSON.stringify(mk(3, 'Вера'))},initDataUnsafe:{user:{first_name:'Вера'}},ready(){},expand(){},BackButton:{show(){},hide(){},onClick(){}},openInvoice(){}}};` }));
  await p3.goto('http://localhost:3126/?fast'); await p3.waitForTimeout(1200); await p3.click('#bShop'); await p3.waitForTimeout(800);
  ok(await p3.$eval('#md .shi button[data-id=b_c10]', e => e.disabled).catch(() => 'x') !== false, 'closed → disabled');
  console.log('PROBLEMS', bad); await b.close(); srv.kill(); srv2.kill(); fake.close(); process.exit(0);
})();
