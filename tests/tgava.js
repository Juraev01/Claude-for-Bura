// Фото из Telegram: по умолчанию показываем, в настройках можно выключить; чужие ссылки отбрасываются
const { chromium } = require('playwright'), { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs');
const TOKEN = '123:AVATOKEN', DIR = '/tmp/tgava_data'; fs.rmSync(DIR, { recursive: true, force: true });
const PIC = 'https://t.me/i/userpic/320/abcDEF123-xyz.jpg';
const mk = (id, name, photo) => { const u = { id, first_name: name }; if (photo) u.photo_url = photo; const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify(u) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
{ fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(DIR + '/epoch', '2'); const db = {}; for (const [id, n] of [[1, 'Аня'], [2, 'Боря'], [3, 'Вика'], [4, 'Гена']]) db[id] = { profile: { name: n, ava: 'g:' + id, coins: 1000, xp: 0, st: {}, tg: 1, v: 2, cr: 5 }, rev: 1, created: 1, seen: 1, friends: [], recent: [] }; fs.writeFileSync(DIR + '/accounts.json', JSON.stringify(db)); }
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3121', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:1', DATA_DIR: DIR }, stdio: 'ignore' });
const BASE = 'http://localhost:3121', J = (u, b) => fetch(BASE + u, { method: 'POST', body: JSON.stringify(b) }).then(r => r.ok ? r.json() : r.status);
(async () => {
  await new Promise(r => setTimeout(r, 1300)); const bad = [];
  const prof = (n, tg) => ({ name: n, ava: 'g:2', coins: 1000, xp: 0, st: {}, tg, v: 2 });
  await J('/api/profile', { initData: mk(1, 'Аня', PIC), profile: prof('Аня', 1), rev: 1 });
  await J('/api/profile', { initData: mk(2, 'Боря', PIC), profile: prof('Боря', 0), rev: 1 });
  await J('/api/profile', { initData: mk(3, 'Вика', 'https://evil.example/x.jpg'), profile: prof('Вика', 1), rev: 1 });
  const tt = await J('/api/top', { initData: mk(1, 'Аня', PIC) }); console.log(JSON.stringify(tt)); const t = tt.list; const av = n => t.find(x => x.name === n).ava;
  console.log(av('Аня'), av('Боря'), av('Вика'));
  if (av('Аня') !== PIC) bad.push('photo not shown'); if (av('Боря') !== 'g:2') bad.push('opt-out ignored'); if (av('Вика') !== 'g:2') bad.push('foreign url accepted');
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', e => bad.push(e.message));
  await p.route('https://t.me/i/userpic/**', r => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><rect width="320" height="320" fill="#d33"/></svg>' }));
  await p.route('https://telegram.org/**', r => r.fulfill({ contentType: 'application/javascript', body: `window.Telegram={WebApp:{platform:'ios',initData:${JSON.stringify(mk(4, 'Гена', PIC))},initDataUnsafe:{user:{id:4,first_name:'Гена',photo_url:${JSON.stringify(PIC)}}},ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},BackButton:{show(){},hide(){},onClick(){}}}};` }));
  await p.goto(BASE + '/?fast'); await p.waitForTimeout(1200);
  const mine = () => p.evaluate(() => { const e = document.querySelector('#meAv .av'); return e ? (e.className + ' ' + e.getAttribute('style')) : 'none'; });
  let m = await mine(); console.log('on', m); if (!/photo/.test(m) || !m.includes('userpic')) bad.push('own photo not shown: ' + m);
  await p.screenshot({ path: '/tmp/claude-0/shots/tgava_on.png', clip: { x: 0, y: 0, width: 390, height: 140 } });
  await p.click('.tabs [data-tab=set]'); await p.waitForTimeout(300); await p.click('#tgPic'); await p.waitForTimeout(400);
  await p.screenshot({ path: '/tmp/claude-0/shots/tgava_set.png' });
  await p.click('#ok'); m = await mine(); console.log('off', m); if (/userpic/.test(m)) bad.push('still photo after off');
  await p.waitForTimeout(2600); const t2 = (await J('/api/top', { initData: mk(4, 'Гена', PIC) })).list.find(x => x.name === 'Гена'); if (t2 && t2.ava === PIC) bad.push('server still shows photo'); console.log('server ava after off', t2 && t2.ava);
  await p.reload(); await p.waitForTimeout(1200); m = await mine(); if (/userpic/.test(m)) bad.push('off not persisted');
  console.log('PROBLEMS', bad); await b.close(); srv.kill(); process.exit(0);
})();
