// Оформление хозяина: сервер проверяет владение, гость получает стол/рубашку хозяина, включатель в настройках
const { chromium } = require('playwright'), { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), WebSocket = require('ws');
const TOKEN = '123:LKTOKEN', DIR = '/tmp/look_data'; fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const acc = (n, own) => ({ profile: { name: n, ava: 'g:1', coins: 100, xp: 0, st: {}, tg: 1, v: 2, cr: 0, own }, rev: 1, created: 1, seen: 1, friends: [], recent: [] });
fs.writeFileSync(DIR + '/epoch', '2'); fs.writeFileSync(DIR + '/accounts.json', JSON.stringify({ 1: acc('Аня', ['b_c1']), 2: acc('Боря', []) }));
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3124', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const BASE = 'http://localhost:3124';
const conn = () => new Promise(r => { const w = new WebSocket('ws://localhost:3124'); w.msgs = []; w.on('message', d => w.msgs.push(JSON.parse(d))); w.on('open', () => r(w)); });
const wait = ms => new Promise(r => setTimeout(r, ms)), last = (w, t) => w.msgs.filter(m => m.t === t).pop();
(async () => {
  await wait(1300); const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
  // хозяин Аня владеет b_c1 (платная рубашка); подделка чужого и несуществующего предмета отбрасывается
  const h = await conn(); h.send(JSON.stringify({ t: 'create', initData: mk(1, 'Аня') })); await wait(300); const code = last(h, 'created').code;
  h.send(JSON.stringify({ t: 'look', th: 'samarkand', bk: 'b_c1' })); await wait(200);
  const g = await conn(); g.send(JSON.stringify({ t: 'join', code })); await wait(300);
  const j = last(g, 'joined'); ok(j && j.look && j.look.th === 'samarkand' && j.look.bk === 'b_c1', 'гость получил оформление ' + JSON.stringify(j));
  h.send(JSON.stringify({ t: 'look', th: 't_gold', bk: 'b_r1' })); await wait(200);
  const l2 = last(g, 'look'); ok(l2 && l2.th === 'emerald' && l2.bk === 'b_classic', 'чужое не принимается ' + JSON.stringify(l2));
  h.send(JSON.stringify({ t: 'look', th: 'royal', bk: 'b_classic' })); await wait(200);
  ok(last(g, 'look').th === 'royal', 'бесплатный стол принимается');
  const h2 = await conn(); h2.send(JSON.stringify({ t: 'create', initData: mk(2, 'Боря') })); await wait(300);
  h2.send(JSON.stringify({ t: 'look', th: 'samarkand', bk: 'b_c1' })); await wait(200);
  const c2 = last(h2, 'created').code, g2 = await conn(); g2.send(JSON.stringify({ t: 'join', code: c2 })); await wait(300);
  ok(last(g2, 'joined').look && last(g2, 'joined').look.th === 'samarkand' && last(g2, 'joined').look.bk === 'b_classic', 'без владения платной рубашки — стандартная, бесплатный стол принимается');
  // экран гостя: видит стол хозяина; выключатель возвращает стандартный
  const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); pg.on('pageerror', e => bad.push(e.message));
  h.send(JSON.stringify({ t: 'look', th: 'samarkand', bk: 'b_c1' })); await wait(200);
  await pg.goto(`${BASE}/?fast#r=${code}`); await pg.waitForTimeout(2000);
  const th = () => pg.evaluate(() => document.body.dataset.th), bk = () => pg.evaluate(() => Art.IMGS[Art.IMGS.length - 1]);
  ok(await th() === 'samarkand' && await bk() === 'shop/b_c1.webp', 'гость видит стол хозяина ' + await th() + await bk());
  const pg2 = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); pg2.on('pageerror', e => bad.push(e.message));
  await pg2.goto(`${BASE}/?fast`); await pg2.evaluate(() => { const s = JSON.parse(localStorage.getItem('bk_st') || '{}'); s.lk = false; localStorage.setItem('bk_st', JSON.stringify(s)); });
  await pg2.goto(`${BASE}/?fast#r=${code}`); await pg2.reload(); await pg2.waitForTimeout(2000);
  ok(await pg2.evaluate(() => document.body.dataset.th) === 'emerald' && await pg2.evaluate(() => Art.IMGS[Art.IMGS.length - 1]) === 'cards/back.webp', 'выключатель: стандартные стол и рубашка');
  await pg2.evaluate(() => document.querySelector('#bSet,[id*=ettings]') && 0);
  await b.close(); h.close(); h2.close(); g.close(); g2.close();
  console.log('PROBLEMS', JSON.stringify(bad)); srv.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e); srv.kill(); process.exit(1); });
