'use strict';
// Бур-козёл: статика + WebSocket-ретранслятор комнат (хост + до 3 гостей) + отзывы + админка.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 3000, ADMIN_KEY = process.env.ADMIN_KEY || '';
const PUB = path.join(__dirname, 'public'), DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
try { fs.mkdirSync(DATA, { recursive: true }); } catch (e) {}
const FB = path.join(DATA, 'feedback.jsonl'), LG = path.join(DATA, 'log.jsonl');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STARS_ON = () => process.env.STARS_OPEN === '1';
const rnd = n => crypto.randomBytes(n).toString('hex');

// ---- ограничение частоты по IP ----
const hits = new Map();
function limited(ip, kind, max, win) {
  const k = kind + ip, now = Date.now(); let a = hits.get(k) || [];
  a = a.filter(t => now - t < win); a.push(now); hits.set(k, a); return a.length > max;
}
setInterval(() => { const now = Date.now(); for (const [k, a] of hits) if (!a.length || now - a[a.length - 1] > 3600e3) hits.delete(k); }, 600e3).unref();

function append(file, obj) {
  try { if (fs.existsSync(file) && fs.statSync(file).size > 4e6) fs.renameSync(file, file + '.old'); fs.appendFileSync(file, JSON.stringify(obj) + '\n'); } catch (e) {}
}
function readLines(file, n) {
  try { return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).slice(-n).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean).reverse(); } catch (e) { return []; }
}
function body(req, res, cb, max) {
  let b = '', dead = false;
  req.on('data', d => { b += d; if (b.length > (max || 8000) && !dead) { dead = true; res.writeHead(413); res.end(); req.destroy(); } });
  req.on('end', () => { if (dead) return; try { cb(JSON.parse(b)); } catch (e) { res.writeHead(400); res.end('bad'); } });
}
const Shop = require('./public/shop.js'), Verify = require('./verify.js'), SrvGame = require('./game.js');
const Acc = require('./accounts')(DATA), BOT_TOKEN = process.env.BOT_TOKEN || '';
process.on('SIGTERM', () => { try { Acc.flush(); } catch (e) { } });
const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
const ipOf = req => (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

const fileCache = new Map();
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), ip = ipOf(req);
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'no-referrer'); res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (u.pathname === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok ' + rooms.size); }
  if (req.method === 'POST' && u.pathname === '/feedback') {
    if (limited(ip, 'fb', 6, 3600e3)) { res.writeHead(429); return res.end('slow'); }
    return body(req, res, j => {
      const text = clip(j.text, 2000).trim(); if (!text) { res.writeHead(400); return res.end('empty'); }
      append(FB, { t: new Date().toISOString(), text, contact: clip(j.contact, 120), ctx: clip(j.ctx, 300), ua: clip(req.headers['user-agent'], 200) });
      if (stopBot && stopBot.notify) stopBot.notify('📝 Новый отзыв\n' + text + (j.contact ? '\n\nКонтакт: ' + clip(j.contact, 120) : '') + (j.ctx ? '\n(' + clip(j.ctx, 100) + ')' : ''));
      res.writeHead(200); res.end('ok');
    });
  }
  if (req.method === 'POST' && u.pathname === '/api/profile') {
    if (limited(ip, 'pf', 60, 3600e3)) { res.writeHead(429); return res.end('slow'); }
    return body(req, res, j => {
      const user = require('./accounts').verifyInitData(j.initData, BOT_TOKEN);
      if (!user) { res.writeHead(401); return res.end('auth'); }
      const r = Acc.sync(user, j.profile, j.rev, j.earn, j.ep);
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(r));
    }, 30000);
  }
  if (req.method === 'POST' && u.pathname === '/api/shop') {
    if (limited(ip, 'shop', 60, 3600e3)) { res.writeHead(429); return res.end('slow'); }
    return body(req, res, j => {
      const user = require('./accounts').verifyInitData(j.initData, BOT_TOKEN);
      if (!user || !Acc.exists(user.id)) { res.writeHead(401); return res.end('auth'); }
      const it = Shop.get(String(j.id || '')), out = it && it.price > 0 && it.tier === 's' ? Acc.buy(user.id, it.id, it.price) : { ok: false, why: 'item' };
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(out));
    });
  }
  if (req.method === 'GET' && u.pathname === '/api/stars') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ on: STARS_ON(), link: process.env.BOT_LINK || null })); }
  // красивое приглашение (картинка + кнопка) для Telegram shareMessage; клиент при неудаче делает обычную ссылку
  if (req.method === 'POST' && u.pathname === '/api/share') {
    if (limited(ip, 'shr', 60, 3600e3)) { res.writeHead(429); return res.end('slow'); }
    return body(req, res, async j => {
      const user = require('./accounts').verifyInitData(j.initData, BOT_TOKEN), out = { ok: false };
      res.setHeader('Cache-Control', 'no-store');
      if (!user) { res.writeHead(401); return res.end('auth'); }
      const nm = String(user.name || 'Друг').replace(/[<>&]/g, '').slice(0, 30), link = process.env.BOT_LINK || 'https://t.me/KozelBuraBot/Bura', code = String(j.code || '');
      let o = null;
      if (j.kind === 'game') o = { title: 'Сыграем в Бур-козёл?', caption: '🎴 <b>Бур-козёл</b>\n' + nm + ' зовёт сыграть: дуэль, трое на трое и команды 2×2. Играйте с друзьями или с ботами.', btn: '🎮 Играть', url: link };
      else if (j.kind === 'room' && /^[A-Z0-9]{5}$/.test(code)) o = { title: 'Садись за стол', caption: '🃏 <b>Бур-козёл</b>\n' + nm + ' зовёт вас за стол. Нажмите кнопку, чтобы сесть играть.', btn: '▶️ Сесть за стол', url: link + '?startapp=' + code };
      else if (j.kind === 'friend' && /^[a-f0-9]{12}$/.test(code)) o = { title: 'Добавь меня в друзья', caption: '🤝 <b>Бур-козёл</b>\n' + nm + ' приглашает вас дружить в игре. Нажмите кнопку, чтобы добавить друг друга.', btn: '🤝 Добавить в друзья', url: link + '?startapp=f_' + code };
      if (o && stopBot && stopBot.prepareShare) { try { out.id = await stopBot.prepareShare(Number(user.id), o); out.ok = !!out.id; } catch (e) { console.log('share:', String(e.message).split(BOT_TOKEN).join('***')); } }
      res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(out));
    });
  }
  if (req.method === 'POST' && u.pathname === '/api/invoice') {
    if (limited(ip, 'inv', 30, 3600e3)) { res.writeHead(429); return res.end('slow'); }
    return body(req, res, async j => {
      const user = require('./accounts').verifyInitData(j.initData, BOT_TOKEN);
      if (!user || !Acc.exists(user.id)) { res.writeHead(401); return res.end('auth'); }
      const it = Shop.get(String(j.id || '')), out = { ok: false, why: 'item' };
      if (it && it.stars && it.tier !== 's') {
        if (!STARS_ON() || !stopBot || !stopBot.invoice) out.why = 'closed';
        else if (Acc.owns(user.id, it.id)) out.why = 'owned';
        else { try { out.url = await stopBot.invoice(it.name, (it.id[0] === 'b' ? 'Рубашка карт' : 'Стол') + ' «' + it.name + '» для игры Бур-козёл. Украшение, на игру не влияет.', user.id + ':' + it.id, it.stars); out.ok = true; delete out.why; } catch (e) { out.why = 'err'; console.log('invoice:', String(e.message).split(BOT_TOKEN).join('***')); } }
      }
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(out));
    });
  }
  if (req.method === 'POST' && u.pathname === '/api/top') {
    if (limited(ip, 'top', 60, 3600e3)) { res.writeHead(429); return res.end('slow'); }
    return body(req, res, j => {
      const user = require('./accounts').verifyInitData(j.initData, BOT_TOKEN);
      if (!user || !Acc.exists(user.id)) { res.writeHead(401); return res.end('auth'); }
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(Acc.top(user.id, 20)));
    });
  }
  if (req.method === 'POST' && u.pathname === '/api/social') {
    if (limited(ip, 'so', 120, 3600e3)) { res.writeHead(429); return res.end('slow'); }
    return body(req, res, j => {
      const user = require('./accounts').verifyInitData(j.initData, BOT_TOKEN);
      if (!user || !Acc.exists(user.id)) { res.writeHead(401); return res.end('auth'); }
      const id = String(j.id || ''); let out = { ok: true };
      if (j.op === 'add') out.ok = Acc.addFriend(user.id, id);
      else if (j.op === 'remove') Acc.removeFriend(user.id, id);
      else if (j.op === 'hide') Acc.hideRecent(user.id, id);
      else if (j.op === 'mylink') out.code = Acc.fcode(user.id);
      else if (j.op === 'befriend') { if (limited(user.id, 'bf', 20, 3600e3)) out.ok = false; else { const f = Acc.befriend(user.id, String(j.code || '')); out.ok = !!f; out.friend = f; } }
      else if (j.op === 'tbl') {
        const r = rooms.get(String(j.code || '').toUpperCase()), ids = r ? [r.huid, ...[...r.guests.values()].map(g => g.uid)].filter(x => x && x !== user.id) : [];
        out.hu = ids.length; out.fr = ids.some(x => Acc.isFriend(user.id, x));
      }
      else if (j.op === 'invite') {
        const code = String(j.code || '').toUpperCase(), r = rooms.get(code);
        if (!r || !Acc.isFriend(user.id, id) || limited(user.id, 'inv', 20, 3600e3)) out.ok = false;
        else if (stopBot && stopBot.invite) stopBot.invite(id, Acc.info(user.id).name, code); else out.ok = false;
      }
      Object.assign(out, Acc.social(user.id));
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(out));
    });
  }
  if (req.method === 'POST' && u.pathname === '/log') {
    if (limited(ip, 'lg', 20, 3600e3)) { res.writeHead(429); return res.end('slow'); }
    return body(req, res, j => { alertAdmin('cl' + clip(j.msg, 80), '🐞 Ошибка у игрока\n' + clip(j.msg, 300) + '\n(' + clip(j.where, 120) + ')'); append(LG, { t: new Date().toISOString(), msg: clip(j.msg, 600), where: clip(j.where, 200), ua: clip(req.headers['user-agent'], 200) }); res.writeHead(200); res.end('ok'); });
  }
  if (u.pathname === '/admin') {
    const k = u.searchParams.get('key') || '';
    const okk = ADMIN_KEY && k.length === ADMIN_KEY.length && crypto.timingSafeEqual(Buffer.from(k), Buffer.from(ADMIN_KEY));
    if (limited(ip, 'ad', 30, 600e3) || !okk) { res.writeHead(403, { 'Content-Type': 'text/plain' }); return res.end('forbidden'); }
    const fb = readLines(FB, 300), lg = readLines(LG, 200);
    if (u.searchParams.get('format') === 'text') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('ОТЗЫВЫ\n' + fb.map(x => `${x.t} | ${x.contact} | ${x.ctx}\n${x.text}\n`).join('\n') + '\nОШИБКИ\n' + lg.map(x => `${x.t} | ${x.where} | ${x.msg}`).join('\n'));
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(`<meta name=viewport content="width=device-width,initial-scale=1"><body style="font:15px system-ui;max-width:720px;margin:auto;padding:12px"><h2>Отзывы (${fb.length})</h2>` +
      fb.map(x => `<div style="border:1px solid #ccc;border-radius:8px;padding:8px;margin:6px 0"><small>${esc(x.t)} · ${esc(x.contact)} · ${esc(x.ctx)}</small><div style="white-space:pre-wrap">${esc(x.text)}</div></div>`).join('') +
      `<h2>Ошибки (${lg.length})</h2>` + lg.map(x => `<div style="font:12px monospace;border-bottom:1px solid #eee">${esc(x.t)} ${esc(x.where)} ${esc(x.msg)}</div>`).join(''));
  }
  // статика
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html';
  const f = path.normalize(path.join(PUB, p));
  if (!f.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(f, (e0, st) => {
    if (e0 || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not found'); }
    const ext = path.extname(f), key = f + ':' + st.mtimeMs + ':' + st.size;
    let ent = fileCache.get(f);
    const send = en => {
      const img = /^\.(webp|png|jpe?g|gif|svg|ico|woff2?)$/.test(ext);
      const h = { 'Content-Type': MIME[ext] || 'application/octet-stream', ETag: en.etag, 'Cache-Control': img ? 'public, max-age=3600' : 'no-cache', Vary: 'Accept-Encoding' };
      if (req.headers['if-none-match'] === en.etag) { res.writeHead(304, h); return res.end(); }
      const gz = en.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      if (gz) h['Content-Encoding'] = 'gzip';
      const body = gz ? en.gz : en.d; h['Content-Length'] = body.length;
      res.writeHead(200, h); res.end(req.method === 'HEAD' ? undefined : body);
    };
    if (ent && ent.key === key) return send(ent);
    fs.readFile(f, (e, d) => {
      if (e) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not found'); }
      const text = /^\.(html|js|css|json|svg|txt|webmanifest)$/.test(ext);
      ent = { key, d, etag: '"' + crypto.createHash('md5').update(d).digest('hex').slice(0, 20) + '"', gz: text && d.length > 800 ? require('zlib').gzipSync(d, { level: 9 }) : null };
      fileCache.set(f, ent); send(ent);
    });
  });
});

// ---- комнаты ----
const rooms = new Map(), CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = () => { let c; do { c = Array.from({ length: 5 }, () => CH[crypto.randomInt(CH.length)]).join(''); } while (rooms.has(c)); return c; };
const send = (ws, o) => { if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(o)); } catch (e) {} } };
const wss = new WebSocketServer({ server, maxPayload: 64 * 1024 });

// ---- ставки в виртуальных монетах: монеты ведёт сервер ----
const STAKES = [0, 50, 100, 500, 1000];
// ---- взносы за столом переживают перезапуск: пока банк не рассчитан, он записан на диск; после перезапуска всем возвращаем ставки ----
const ESCF = path.join(DATA, 'escrow.json'); let ESC = {};
try { ESC = JSON.parse(fs.readFileSync(ESCF, 'utf8')) || {}; } catch (e) { ESC = {}; }
function escSave() { try { fs.writeFileSync(ESCF + '.tmp', JSON.stringify(ESC)); fs.renameSync(ESCF + '.tmp', ESCF); } catch (e) { console.log('escrow save:', e.message); } }
function escSync(r) {
  if (!r.eid) r.eid = rnd(5);
  try { Acc.flush(); } catch (e) { } // монеты на диск раньше записи о банке: после сбоя ставка не пропадёт и не вернётся дважды
  if (r.pot > 0 && !r.settled) ESC[r.eid] = { t: Date.now(), stake: r.stake, uids: r.stakers.map(m => m.uid) }; else if (ESC[r.eid]) delete ESC[r.eid]; else return;
  escSave();
}
function escRecover() {
  const ids = Object.keys(ESC); if (!ids.length) return;
  let n = 0; for (const k of ids) { const e = ESC[k]; for (const uid of e.uids || []) { if (Acc.exists(uid)) { Acc.addCoins(uid, e.stake); n++; } } }
  ESC = {}; escSave(); console.log('escrow: возвращено ставок после перезапуска:', n);
  if (n) setTimeout(() => alertAdmin('esc', '↩️ После перезапуска возвращены ставки: ' + n), 4000).unref();
}
function refund(r) { if (r.pot > 0 && !r.settled) { for (const m of r.stakers) { const c = Acc.addCoins(m.uid, r.stake); notify(r, m, { t: 'bal', coins: c }); } } r.pot = 0; r.settled = true; escSync(r); }
function notify(r, m, msg) { const ws = m.pid === 'h' ? r.host.ws : (r.guests.get(m.pid) || {}).ws; if (ws) send(ws, msg); }
function escrow(r) {
  refund(r);
  const stake = r.stake || 0; if (!stake) return { ok: true, pot: 0 };
  const mem = [{ pid: 'h', uid: r.huid }, ...[...r.guests].filter(([, g]) => g.ws && g.ws.readyState === 1).map(([id, g]) => ({ pid: id, uid: g.uid }))];
  const bad = mem.filter(m => !m.uid || !Acc.exists(m.uid));
  if (bad.length) return { ok: false, why: 'auth', who: bad.map(m => m.pid) };
  const poor = mem.filter(m => Acc.coins(m.uid) < stake);
  if (poor.length) return { ok: false, why: 'coins', who: poor.map(m => m.pid) };
  for (const m of mem) { const c = Acc.addCoins(m.uid, -stake); notify(r, m, { t: 'bal', coins: c }); }
  r.stakers = mem.map(m => ({ ...m, gone: false })); r.pot = stake * mem.length; r.settled = false; escSync(r); return { ok: true, pot: r.pot };
}
// ---- короны: только в играх, где за столом не меньше двух живых игроков ----
const MIN_RATED_MS = process.env.RATED_MIN_MS !== undefined ? +process.env.RATED_MIN_MS : 45e3, MAX_RATED_PER_H = 12;
const CR_WIN = { duel: 1, ffa: 3, teams: 2 }, CR_LOSE = { duel: 1, ffa: 1, teams: 2 };
function crownNotify(r, m, d) { const b0 = Acc.addCrowns(m.uid, 0), cr = Acc.addCrowns(m.uid, d); d = cr - b0; const ws = m.pid === 'h' ? r.host.ws : (r.guests.get(m.pid) || {}).ws; if (ws) send(ws, { t: 'cr', cr, d }); }
function gameStart(r, j) {
  r.game = null; r.gt0 = Date.now(); const noSeed = () => send(r.host.ws, { t: 'seed', gid: j.gid, seed: null });
  if (!CR_WIN[j.mode] || !Array.isArray(j.players)) return noSeed();
  const pl = [...new Set(j.players.filter(x => typeof x === 'string'))].slice(0, 4).map(pid => ({ pid, uid: pid === 'h' ? r.huid : (r.guests.get(pid) || {}).uid })).filter(m => m.uid && Acc.exists(m.uid));
  if (pl.length >= 2 && typeof j.gid === 'string') {
    // seed раздач выдаёт сервер: хозяин не может подобрать выгодную раздачу, а сервер потом повторит партию и проверит итог
    const seed = crypto.randomInt(2 ** 32), raw = new Set(j.players.filter(x => typeof x === 'string').slice(0, 4));
    r.game = { gid: j.gid.slice(0, 20), mode: j.mode, pl, done: false, seed, thr: Number.isInteger(j.thr) && j.thr >= 1 && j.thr <= 99 ? j.thr : 12, redeal: !!j.redeal, clock: Math.max(0, Math.min(3600, +j.clock || 0)), raw, gm: [], off: new Set(), penal: new Set() };
    return send(r.host.ws, { t: 'seed', gid: j.gid, seed });
  }
  noSeed();
}
// итог партии: сервер повторяет её по журналу; подделка итога не проходит
function finish(r, j) {
  const g = r.game; if (!Array.isArray(j.winners)) return;
  if (!g || g.done || g.gid !== String(j.gid).slice(0, 20)) { if (r.pot > 0 && !r.settled) refund(r); return; }
  const v = Verify({ seed: g.seed, mode: g.mode, thr: g.thr, redeal: g.redeal, clock: g.clock, pl: g.raw, gm: g.gm, off: g.off }, j);
  if (v.ok) { gameFin(r, { gid: j.gid, winners: v.winners, quit: v.quit }); return settle(r, v.winners); }
  g.done = true; console.log('verify failed:', v.why, 'room', [...rooms].find(([, x]) => x === r)?.[0]);
  alertAdmin('verify', '⚠️ Итог онлайн-партии не прошёл проверку (' + v.why + '). Ставка: ' + (r.stake || 0) + '.');
  // клиенты, открытые до обновления, журнал не присылают: два дня возвращаем ставки, потом это считается подделкой
  if (v.why === 'noseed' || (!Array.isArray(j.log) && Date.now() < Date.parse('2026-12-08T00:00:00Z'))) return refund(r);
  // подделка или сбой у хозяина: он проигрывает, оставшиеся делят банк
  const hm = g.pl.find(m => m.pid === 'h'); if (hm) crownNotify(r, hm, -CR_LOSE[g.mode]);
  if (r.pot > 0 && !r.settled) settle(r, r.stakers.filter(m => m.pid !== 'h' && !m.gone).map(m => m.pid));
}
function gameFin(r, j) {
  const g = r.game; if (!g || g.done || g.gid !== j.gid || !Array.isArray(j.winners)) return; g.done = true;
  const W = new Set(j.winners.filter(x => typeof x === 'string')), Q = new Set(Array.isArray(j.quit) ? j.quit : []);
  // сдавшиеся и ушедшие со стола теряют корону сразу, без ограничений по времени партии
  for (const m of g.pl) if (Q.has(m.pid) && !g.penal.has(m.pid)) { g.penal.add(m.pid); crownNotify(r, m, -CR_LOSE[g.mode]); }
  // защита рейтинга: слишком быстрая партия и слишком частые рейтинговые партии короны не меняют
  if (Date.now() - (r.gt0 || 0) < MIN_RATED_MS) return;
  for (const m of g.pl) { if (g.penal.has(m.pid)) continue; if (limited(m.uid, 'cg', MAX_RATED_PER_H, 3600e3)) continue; crownNotify(r, m, W.has(m.pid) ? CR_WIN[g.mode] : -CR_LOSE[g.mode]); }
}
function settle(r, winners) {
  if (!r.pot || r.settled) return; r.settled = true;
  const live = r.stakers.filter(m => !m.gone), win = live.filter(m => winners.includes(m.pid));
  const pay = win.length ? win : live; // победили только боты или ушедшие: банк делят оставшиеся игроки
  const share = pay.length ? Math.floor(r.pot / pay.length) : 0, rest = pay.length ? r.pot - share * pay.length : 0;
  pay.forEach((m, i) => { m.won = share + (i === 0 ? rest : 0); });
  for (const m of r.stakers) { const won = m.won || 0; const c = won ? Acc.addCoins(m.uid, won) : Acc.coins(m.uid); notify(r, m, { t: 'settled', net: won - r.stake, coins: c, stake: r.stake }); }
  r.pot = 0; escSync(r);
}
// ---- партия на сервере: сервер ведёт игру, хозяин только собирает стол ----
const cleanTxt = (t, n) => String(t == null ? '' : t).replace(/[<>&"]/g, '').trim().slice(0, n);
const cleanAva = a => typeof a === 'string' && (/^g:\d{1,2}$/.test(a) || (a.length < 300 && /^https:\/\//.test(a))) ? a : 'g:0';
function startSrvGame(r, j) {
  const bad = () => send(r.host.ws, { t: 'err', e: 'start' });
  if (r.sg && !r.sg.done) return;
  const N = { duel: 2, ffa: 3, teams: 4 }[j.mode]; if (!N || !Array.isArray(j.seats) || j.seats.length !== N) return bad();
  if (r.stake && !(r.pot > 0 && !r.settled)) return bad(); // ставка без взноса: стартовать нельзя
  const seats = [], used = new Set();
  for (const x of j.seats) {
    if (x && x.kind === 'bot') { seats.push({ kind: 'bot', name: cleanTxt(x.name, 24) || 'Бот', ava: cleanAva(x.ava) }); continue; }
    const pid = x && x.id; if (!(pid === 'h' || r.guests.has(pid)) || used.has(pid)) return bad();
    used.add(pid); seats.push({ kind: 'human', pid, name: cleanTxt(x.name, 24) || 'Игрок', ava: cleanAva(x.ava) });
  }
  if (!used.has('h') || [...r.guests.keys()].some(id => !used.has(id))) return bad(); // за столом должны сидеть все, кто в комнате
  const gidS = String(j.gid || Date.now()).slice(0, 20), cf = j.cfg || {};
  const hum = seats.filter(x => x.kind === 'human').map(x => ({ pid: x.pid, uid: x.pid === 'h' ? r.huid : (r.guests.get(x.pid) || {}).uid })).filter(m => m.uid && Acc.exists(m.uid));
  r.locked = true; r.gt0 = Date.now();
  r.game = CR_WIN[j.mode] && hum.length >= 2 ? { gid: gidS, mode: j.mode, pl: hum, done: false, penal: new Set(), gm: [], off: new Set(), raw: new Set(), seed: null } : null;
  const sendTo = (pid, m) => { if (pid === 'h') send(r.host.ws, { t: 'gm', m }); else { const g = r.guests.get(pid); if (g) send(g.ws, { t: 'm', m }); } };
  if (r.sg) r.sg.destroy();
  try {
    r.sg = new SrvGame({ mode: j.mode, cfg: { thr: cf.thr, redeal: cf.redeal, clock: cf.clock, lv: cf.lv, stake: r.stake || 0 }, seats, gid: gidS, send: sendTo, speed: +process.env.GAME_SPEED || 1,
      onEnd: res => { if (r.game) gameFin(r, { gid: gidS, winners: res.winners, quit: res.quit }); settle(r, res.winners); } });
  } catch (e) { return bad(); }
  r.sg.start();
}
function closeRoom(c, why) {
  const r = rooms.get(c); if (!r) return;
  clearTimeout(r.ht);
  if (r.sg && !r.sg.done && (why === 'host' || why === 'host-left')) r.sg.leave('h', 'left'); // хозяин ушёл посреди партии: поражение, остальные получают итог
  if (r.sg && r.sg.done && (why === 'host' || why === 'host-left') && r.guests.size) { // партия закончилась: оставшиеся игроки досматривают итог, комната закроется, когда выйдет последний
    r.hostGone = true; r.host.ws = null; r.token = null; return;
  }
  if (r.game && !r.game.done && (why === 'host' || why === 'host-left')) { r.game.done = true; const hm = r.game.pl.find(m => m.pid === 'h'); if (hm) crownNotify(r, hm, -CR_LOSE[r.game.mode]); } // хозяин ушёл посреди игры: проигрыш
  if (r.pot > 0 && !r.settled && (why === 'host' || why === 'host-left')) settle(r, r.stakers.filter(m => m.pid !== 'h' && !m.gone).map(m => m.pid)); // хозяин ушёл: он проигрывает
  refund(r); if (r.sg) r.sg.destroy();
  for (const g of r.guests.values()) { clearTimeout(g.t); send(g.ws, { t: 'closed', why }); }
  rooms.delete(c);
}
// ушёл со стола посреди партии (вышел сам или пропал): корона списывается сразу
function penalize(r, pid) {
  const g = r.game; if (!g || g.done || g.penal.has(pid)) return;
  const m = g.pl.find(x => x.pid === pid); if (!m) return; g.penal.add(pid); crownNotify(r, m, -CR_LOSE[g.mode]);
}
function dropGuest(r, id, gone, pen) {
  const g = r.guests.get(id); if (!g) return;
  if (r.sg && !r.sg.done) r.sg.leave(id, 'left'); else if (pen) penalize(r, id);
  clearTimeout(g.t); r.guests.delete(id); if (r.game && !r.game.done) r.game.off.add(id);
  const sm = r.stakers && r.stakers.find(m => m.pid === id); if (sm && !r.settled) sm.gone = true;
  send(r.host.ws, { t: 'peer', id, on: false, gone: true });
  if (r.hostGone && !r.guests.size) { if (r.sg) r.sg.destroy(); for (const [c, x] of rooms) if (x === r) rooms.delete(c); }
}

function meetAll(r) {
  const ids = [r.huid, ...[...r.guests.values()].map(g => g.uid)].filter(Boolean);
  for (let i = 0; i < ids.length; i++) for (let k = i + 1; k < ids.length; k++) Acc.meet(ids[i], ids[k]);
}
wss.on('connection', (ws, req) => {
  const ip = ipOf(req);
  if (limited(ip, 'ws', 40, 60e3)) { ws.close(); return; }
  ws.alive = true; ws.on('pong', () => { ws.alive = true; });
  let role = null, rc = null, gid = null, cnt = 0, wstart = Date.now(), uid = null;
  ws.on('message', raw => {
    const now = Date.now(); if (now - wstart > 1000) { wstart = now; cnt = 0; } if (++cnt > 50) return;
    let j; try { j = JSON.parse(raw); } catch (e) { return; }
    if (!j || typeof j !== 'object') return;
    if (j.t === 'ping') return send(ws, { t: 'pong' });
    if ((j.t === 'create' || j.t === 'join') && !role && j.initData) { const u = require('./accounts').verifyInitData(j.initData, BOT_TOKEN); uid = u ? u.id : null; }
    if (j.t === 'create' && !role) {
      const old = typeof j.code === 'string' && rooms.get(j.code);
      if (old && j.token && old.token === j.token) {
        clearTimeout(old.ht); if (old.host.ws && old.host.ws !== ws) try { old.host.ws.close(); } catch (e) {}
        old.host.ws = ws; role = 'h'; rc = j.code; if (uid) old.huid = uid;
        if (old.sg) setTimeout(() => { if (old.sg.done) old.sg.resync('h'); else old.sg.setOff('h', false); }, 50);
        send(ws, { t: 'created', sg: 1, code: rc, token: old.token, resumed: true, peers: [...old.guests].map(([id, g]) => ({ id, on: !!(g.ws && g.ws.readyState === 1) })) });
        for (const g of old.guests.values()) send(g.ws, { t: 'host', on: true });
        return;
      }
      if (rooms.size > 500) return send(ws, { t: 'err', e: 'busy' });
      const c = code(), token = rnd(12);
      rooms.set(c, { token, host: { ws }, guests: new Map(), locked: false, born: now, ht: null, stake: STAKES.includes(j.stake) ? j.stake : 0, pot: 0, settled: true, stakers: [] });
      rooms.get(c).huid = uid; role = 'h'; rc = c; return send(ws, { t: 'created', sg: 1, code: c, token, peers: [] });
    }
    if (j.t === 'join' && !role) {
      const r = typeof j.code === 'string' && rooms.get(j.code.toUpperCase());
      if (!r) return send(ws, { t: 'err', e: 'noroom' });
      let id = null;
      if (j.token) for (const [i, g] of r.guests) if (g.token === j.token) id = i;
      if (!id && r.stake) { if (!uid) return send(ws, { t: 'err', e: 'auth' }); if (!(Acc.coins(uid) >= r.stake)) return send(ws, { t: 'err', e: 'coins', stake: r.stake }); }
      if (id) { const g = r.guests.get(id); clearTimeout(g.t); if (g.ws && g.ws !== ws) try { g.ws.close(); } catch (e) {} g.ws = ws; }
      else {
        if (r.locked) return send(ws, { t: 'err', e: 'locked' });
        id = ['g1', 'g2', 'g3'].find(i => !r.guests.has(i));
        if (!id) return send(ws, { t: 'err', e: 'full' });
        r.guests.set(id, { ws, token: rnd(12), t: null });
      }
      if (uid) { r.guests.get(id).uid = uid; meetAll(r); }
      if (r.sg) setTimeout(() => { if (r.sg.done) r.sg.resync(id); else r.sg.setOff(id, false); }, 50);
      role = 'g'; rc = j.code.toUpperCase(); gid = id;
      send(ws, { t: 'joined', id, look: r.look || null, token: r.guests.get(id).token, hostOn: !!(r.host.ws && r.host.ws.readyState === 1) });
      return send(r.host.ws, { t: 'peer', id, on: true });
    }
    const r = rooms.get(rc); if (!r || !role) return;
    if (role === 'g') {
      if (j.t === 'm') {
        if (r.sg && j.m && typeof j.m === 'object' && ['play', 'surrender', 'ready', 'rx'].includes(j.m.t)) { if (!r.sg.done) r.sg.handle(gid, j.m); return; } // партия на сервере
        if (r.hostGone) return;
        const g = r.game, m = j.m; // ходы гостей запоминаем: итог проверяется по ним
        if (g && !g.done && m && typeof m === 'object' && (m.t === 'play' || m.t === 'surrender') && g.gm.length < 3000) g.gm.push({ pid: gid, t: m.t, c: m.t === 'play' && Array.isArray(m.cards) ? JSON.stringify(m.cards.slice(0, 4)) : '' });
        return send(r.host.ws, { t: 'm', from: gid, m });
      }
      if (j.t === 'leave') { dropGuest(r, gid, false, true); role = null; try { ws.close(); } catch (e) {} }
      return;
    }
    // хост
    if (j.t === 'look') { // оформление стола хозяина: только то, чем он владеет (бесплатное — любой)
      const ok = (list, id) => { const it = typeof id === 'string' && list.find(x => x.id === id); return it && (!it.price || Acc.owns(r.huid, id)) ? id : null; };
      r.look = { th: ok(Shop.TABLES, j.th) || 'emerald', bk: ok(Shop.BACKS, j.bk) || 'b_classic' };
      for (const g of r.guests.values()) send(g.ws, { t: 'look', ...r.look });
      return;
    }
    if (j.t === 'to') { const g = r.guests.get(j.id); if (g) send(g.ws, { t: 'm', m: j.m }); return; }
    if (j.t === 'all') { for (const g of r.guests.values()) send(g.ws, { t: 'm', m: j.m }); return; }
    if (j.t === 'lock') { r.locked = !!j.v; return; }
    if (j.t === 'cfg') { if (!r.locked && STAKES.includes(j.stake)) r.stake = j.stake; return; }
    if (j.t === 'escrow') { const e = escrow(r); return send(ws, { t: 'escrow', ...e, who: e.who }); }
    if (j.t === 'start') return startSrvGame(r, j);
    if (j.t === 'act') { if (r.sg && !r.sg.done) r.sg.handle('h', j.m); return; }
    if (j.t === 'gs') return gameStart(r, j);
    if (j.t === 'fin') return finish(r, j);
    if (j.t === 'kick') { const g = r.guests.get(j.id); if (g) { send(g.ws, { t: 'closed', why: 'kick' }); dropGuest(r, j.id); } return; }
    if (j.t === 'close') return closeRoom(rc, 'host');
  });
  ws.on('close', () => {
    const r = rooms.get(rc); if (!r) return;
    if (role === 'h' && r.host.ws === ws) {
      for (const g of r.guests.values()) send(g.ws, { t: 'host', on: false });
      if (r.sg && !r.sg.done) r.sg.setOff('h', true);
      r.ht = setTimeout(() => closeRoom(rc, 'host-left'), 300e3);
    } else if (role === 'g') {
      const g = r.guests.get(gid);
      if (g && g.ws === ws) { if (r.sg && !r.sg.done) r.sg.setOff(gid, true); if (r.game && !r.game.done) r.game.off.add(gid); send(r.host.ws, { t: 'peer', id: gid, on: false }); g.t = setTimeout(() => dropGuest(r, gid, false, true), 120e3); }
    }
  });
  ws.on('error', () => {});
});
setInterval(() => {
  wss.clients.forEach(w => { if (!w.alive) return w.terminate(); w.alive = false; try { w.ping(); } catch (e) {} });
  const now = Date.now(); for (const [c, r] of rooms) if (now - r.born > 12 * 3600e3) closeRoom(c, 'old');
}, 25e3).unref();

escRecover();
server.listen(PORT, '0.0.0.0', () => console.log('burkozel on', PORT));
let stopBot = null;
// уведомления владельцу в Telegram: не чаще одного раза в 10 минут на одинаковый текст
const alertSeen = new Map();
function alertAdmin(key, text) {
  const now = Date.now(); if (now - (alertSeen.get(key) || 0) < 600e3) return; alertSeen.set(key, now); if (alertSeen.size > 200) alertSeen.clear();
  try { if (stopBot && stopBot.notify) stopBot.notify(text); } catch (e) { }
}
const VER = (process.env.RENDER_GIT_COMMIT || '').slice(0, 7);
const Pay = require('./payments')(DATA), CONTACT = process.env.SUPPORT_CONTACT || '@miktysn';
function payOnPre(uid, payload, total, cur) {
  const [pu, id] = String(payload || '').split(':'), it = Shop.get(id);
  if (!STARS_ON()) return { ok: false, err: 'Покупки пока закрыты' };
  if (cur !== 'XTR' || !it || !it.stars || String(uid) !== pu || total !== it.stars) return { ok: false, err: 'Товар не найден' };
  if (!Acc.exists(uid)) return { ok: false, err: 'Сначала откройте игру' };
  if (Acc.owns(uid, id)) return { ok: false, err: 'Уже куплено' };
  return { ok: true };
}
function payOnPaid(p) {
  const [pu, id] = String(p.payload || '').split(':'), it = Shop.get(id);
  if (!p.charge) return { ok: false };
  if (Pay.has(p.charge)) return { ok: true, dup: true };
  let status = 'ok';
  if (!it || String(p.uid) !== pu || p.stars !== it.stars) status = 'check';
  else { const g = Acc.grant(p.uid, id); if (!g.ok && g.why !== 'owned') status = 'check'; else if (g.why === 'owned') status = 'owned'; }
  Pay.add({ charge: p.charge, uid: p.uid, item: id, stars: p.stars, cur: p.cur, t: Date.now(), status });
  if (stopBot && stopBot.notify) stopBot.notify((status === 'ok' ? '💰 Оплата ⭐' : '⚠️ Оплата требует проверки (' + status + ') ⭐') + p.stars + ' · ' + (it ? it.name : id) + ' · игрок ' + p.uid + '\n' + p.charge);
  return { ok: status === 'ok' || status === 'owned' };
}
// команды администратора в боте: /pay <id игрока> — платежи, /give <id> <товар> — выдать вручную
function payAdmin(cmd, a) {
  if (cmd === 'pay') {
    if (!a[0]) { const r = Pay.all(); return 'Всего платежей: ' + r.length + ', ⭐' + r.reduce((s, x) => s + x.stars, 0) + '\nИгрок: /pay <id>  ·  платёж: /pay <номер платежа>'; }
    const c = Pay.byCharge(a[0]), L = c ? [c] : Pay.byUser(a[0]);
    return L.length ? L.map(r => new Date(r.t).toISOString().slice(0, 16) + ' ' + r.uid + ' ' + r.item + ' ⭐' + r.stars + ' ' + r.status + (c ? '\n' + r.charge : '')).join('\n') : 'Платежей не найдено';
  }
  if (cmd === 'give') {
    if (a[0] && a[1] === 'all') { // все платные рубашки и столы разом (для проверки владельцем); в журнал одна строка
      const ids = Shop.BACKS.concat(Shop.TABLES).filter(x => x.price > 0).map(x => x.id); let n = 0, bad = '';
      for (const id of ids) { const g = Acc.grant(a[0], id); if (g.ok) n++; else if (g.why === 'auth') bad = g.why; }
      if (bad) return 'Не выдано: аккаунт игрока не найден (сначала один раз откройте игру)';
      Pay.add({ charge: 'manual-all-' + Date.now(), uid: a[0], item: 'all', stars: 0, cur: 'manual', t: Date.now(), status: 'manual' });
      return 'Выдано новых украшений: ' + n + ' из ' + ids.length;
    }
    const it = Shop.get(a[1] || ''); if (!a[0] || !it) return 'Формат: /give <id игрока|me> <код товара|all>';
    const g = Acc.grant(a[0], it.id); Pay.add({ charge: 'manual-' + Date.now(), uid: a[0], item: it.id, stars: 0, cur: 'manual', t: Date.now(), status: g.ok ? 'manual' : g.why });
    return g.ok ? 'Выдано: ' + it.name : 'Не выдано: ' + g.why;
  }
  return '';
}
// Резервная копия: каждые сутки в 00:00 по Ташкенту (19:00 UTC) в чат владельца приходят аккаунты игроков, журнал платежей и отзывы
const zlib = require('zlib');
function backupNow(why) {
  if (!stopBot || !stopBot.sendFile) return;
  try { Acc.flush(); } catch (e) { }
  const day = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10), out = [];
  for (const f of ['accounts.json', 'payments.jsonl', 'feedback.jsonl']) {
    const p = path.join(DATA, f); if (!fs.existsSync(p) || !fs.statSync(p).size) continue;
    let q = p, name = f; if (fs.statSync(p).size > 20e6) { q = path.join(DATA, f + '.gz'); fs.writeFileSync(q, zlib.gzipSync(fs.readFileSync(p))); name += '.gz'; }
    out.push([q, name, fs.statSync(q).size]);
  }
  if (!out.length) return stopBot.notify && stopBot.notify('💾 Резервная копия (' + why + '): данных пока нет');
  stopBot.notify('💾 Резервная копия ' + day + ' (' + why + '): ' + out.map(x => x[1] + ' ' + Math.ceil(x[2] / 1024) + ' КБ').join(', '));
  (async () => { for (const [q, name] of out) { const t = path.join(DATA, day + '_' + name.replace(/\.gz$/, '') + (name.endsWith('.gz') ? '.gz' : '')); try { fs.copyFileSync(q, t); await stopBot.sendFile(t, '💾 ' + day + ' · ' + name); } catch (e) { console.log('backup:', e.message); } try { fs.unlinkSync(t); } catch (e) { } if (q.endsWith('.gz')) try { fs.unlinkSync(q); } catch (e) { } } })();
}
function scheduleBackup() {
  const every = +process.env.BACKUP_EVERY_MS || 0, H = process.env.BACKUP_HOUR_UTC !== undefined ? +process.env.BACKUP_HOUR_UTC : 19; // 19:00 UTC = 00:00 Ташкент
  let ms = every; if (!ms) { const n = new Date(), t = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), H, 0, 0)); if (t <= n) t.setUTCDate(t.getUTCDate() + 1); ms = t - n; }
  setTimeout(() => { backupNow('по расписанию'); scheduleBackup(); }, ms).unref();
}
if (process.env.BOT_TOKEN) stopBot = require('./bot')({ backup: backupNow, onPre: payOnPre, onPaid: payOnPaid, payAdmin, contact: CONTACT, token: process.env.BOT_TOKEN, adminKey: ADMIN_KEY, adminChat: process.env.ADMIN_CHAT, channel: process.env.CHANNEL, dataDir: DATA, appUrl: process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'https://burkozel-sgio.onrender.com', api: process.env.TG_API });
if (process.env.BOT_TOKEN) { scheduleBackup(); if (Acc.archive) setTimeout(() => { try { stopBot && stopBot.sendFile && stopBot.sendFile(Acc.archive, '📦 Профили игроков до «чистого листа» (на случай, если что-то понадобится вернуть)'); } catch (e) {} }, 8000); }
if (stopBot && process.env.RENDER) setTimeout(() => alertAdmin('start', '🟢 Сервер запущен' + (VER ? ' · версия ' + VER : '')), 3000).unref();
// мягкая остановка при обновлении: сообщаем клиентам, они переподключатся сами
process.on('SIGTERM', () => {
  if (process.env.RENDER) alertAdmin('stop', '🔄 Сервер перезапускается (новая версия или перезагрузка)');
  setTimeout(() => { if (stopBot) stopBot(); }, 600);
  console.log('SIGTERM: closing');
  wss.clients.forEach(w => { try { w.close(1012, 'restart'); } catch (e) {} });
  server.close(() => setTimeout(() => process.exit(0), 900)); setTimeout(() => process.exit(0), 5000).unref();
});

process.on('unhandledRejection', e => { const m = String((e && e.stack) || e).slice(0, 600); console.log('unhandledRejection', m); alertAdmin('ur' + m.slice(0, 80), '⚠️ Ошибка на сервере (необработанный отказ)\n' + m); });
process.on('uncaughtException', e => { const m = String((e && e.stack) || e).slice(0, 600); console.log('uncaughtException', m); alertAdmin('ue' + m.slice(0, 80), '🔴 Сервер упал\n' + m); setTimeout(() => process.exit(1), 1500).unref(); });
