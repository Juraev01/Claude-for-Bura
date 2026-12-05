// Кнопка «Пригласить»: с Telegram 8.0+ уходит красивое сообщение (shareMessage), иначе обычная ссылка
const { chromium } = require('playwright'), { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), http = require('http');
const TOKEN = '123:SUTOKEN2', DIR = '/tmp/shui_data'; fs.rmSync(DIR, { recursive: true, force: true });
const mk = (id, name) => { const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'q', user: JSON.stringify({ id, first_name: name }) });
  const d = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n'); p.set('hash', crypto.createHmac('sha256', crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(d).digest('hex')); return p.toString(); };
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const fake = http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { const m = req.url.split('/').pop(); res.setHeader('content-type', 'application/json');
  if (m === 'getUpdates') return setTimeout(() => res.end('{"ok":true,"result":[]}'), 300); res.end(JSON.stringify({ ok: true, result: m === 'savePreparedInlineMessage' ? { id: 'prepUI' } : true })); }); });
fake.listen(0, async () => {
  const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3152', BOT_TOKEN: TOKEN, TG_API: 'http://127.0.0.1:' + fake.address().port, DATA_DIR: DIR }, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1500)); const b = await chromium.launch();
  const open = async rich => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); p.on('pageerror', e => bad.push(e.message));
    await p.route('https://telegram.org/**', r => r.fulfill({ contentType: 'application/javascript', body: `window.Telegram={WebApp:{platform:'ios',initData:${JSON.stringify(mk(7, 'Тест'))},initDataUnsafe:{user:{first_name:'Тест'}},ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},BackButton:{show(){},hide(){},onClick(){}},openTelegramLink(u){window.__ol=u},${rich ? 'isVersionAtLeast(){return true},shareMessage(id){window.__sh=id},' : ''}}};` }));
    await p.goto('http://localhost:3152/?fast'); await p.waitForTimeout(1200); return p;
  };
  let p = await open(true); await p.evaluate(() => document.querySelector('#bInv').click()); await p.waitForTimeout(800);
  ok(await p.evaluate(() => window.__sh) === 'prepUI' && !(await p.evaluate(() => window.__ol)), 'rich share used: ' + await p.evaluate(() => window.__sh));
  p = await open(false); await p.evaluate(() => document.querySelector('#bInv').click()); await p.waitForTimeout(800);
  ok(/t\.me\/share\/url/.test(await p.evaluate(() => window.__ol) || ''), 'fallback link used');
  console.log('PROBLEMS', bad); await b.close(); srv.kill(); fake.close(); process.exit(0);
});
