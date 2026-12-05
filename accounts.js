'use strict';
// Аккаунты игроков: личность подтверждается подписью Telegram (initData), пароли не нужны.
const fs = require('fs'), path = require('path'), crypto = require('crypto');

function verifyInitData(initData, token, maxAgeSec) {
  try {
    if (!initData || !token || typeof initData !== 'string' || initData.length > 4096) return null;
    const p = new URLSearchParams(initData), hash = p.get('hash'); if (!hash) return null;
    p.delete('hash');
    const data = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
    const secret = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
    const h = crypto.createHmac('sha256', secret).update(data).digest('hex');
    const a = Buffer.from(h), b = Buffer.from(hash);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const age = Date.now() / 1000 - Number(p.get('auth_date') || 0);
    if (!(age >= -300 && age < (maxAgeSec || 7 * 86400))) return null;
    const u = JSON.parse(p.get('user') || 'null'); if (!u || !u.id) return null;
    return { id: String(u.id), name: u.first_name || '', photo: typeof u.photo_url === 'string' ? u.photo_url : '' };
  } catch (e) { return null; }
}

const PHOTO = /^https:\/\/(t\.me\/i\/userpic\/\d+\/[\w-]+\.(jpg|jpeg|png|svg|webp)|cdn\d*\.(cdn-telegram\.org|telesco\.pe)\/[\w\/.-]+)(\?[\w=&%.-]*)?$/;
// уровень растёт всё медленнее: уровень 2 = 150 опыта, 5 = 1200, 10 = 4050, 20 = 12400
const lvOf = xp => 1 + Math.floor(Math.pow(Math.max(0, xp) / 150, 2 / 3) + 1e-9);
const num = (x, d) => (typeof x === 'number' && isFinite(x) && x >= 0 ? Math.min(Math.floor(x), 1e9) : d);
function cleanProfile(p) {
  p = p || {}; const st = {};
  for (const m of ['duel', 'ffa', 'trio', 'teams']) { const s = p.st && p.st[m]; if (s) st[m] = { g: num(s.g, 0), w: Math.min(num(s.w, 0), num(s.g, 0)) }; }
  const ava = typeof p.ava === 'string' && p.ava.length <= 20000 ? p.ava : 'g:0';
  const out = { name: String(p.name || 'Игрок').slice(0, 24), ava, coins: num(p.coins, 1000), xp: num(p.xp, 0), st, tg: p.tg === 0 ? 0 : 1, v: num(p.v, 1) };
  const q = p.dq; if (q && typeof q.d === 'string' && /^\d{4}-\d\d-\d\d$/.test(q.d)) {
    const a3 = (x, f) => [0, 1, 2].map(i => f(Array.isArray(x) ? x[i] : 0));
    out.dq = { d: q.d, p: a3(q.p, v => Math.min(99, num(v, 0))), c: a3(q.c, v => (v ? 1 : 0)), s: Math.min(999, num(q.s, 0)), l: /^\d{4}-\d\d-\d\d$/.test(q.l || '') ? q.l : '' };
  }
  return out;
}
// Слияние при расхождении: прогресс никогда не теряется (берём максимум), имя и аватар — с сервера.
function merge(srv, cli) {
  const out = { tg: cli.tg, v: 2, cr: srv.cr || 0, own: srv.own || [], name: srv.name, ava: srv.ava, coins: Math.max(srv.coins, cli.coins), xp: Math.max(srv.xp, cli.xp), st: {} };
  const dq = [srv.dq, cli.dq].filter(Boolean).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : (b.c.reduce((x, y) => x + y, 0) + b.s) - (a.c.reduce((x, y) => x + y, 0) + a.s)))[0]; if (dq) out.dq = dq;
  for (const m of new Set([...Object.keys(srv.st), ...Object.keys(cli.st)])) {
    const a = srv.st[m] || { g: 0, w: 0 }, b = cli.st[m] || { g: 0, w: 0 };
    out.st[m] = { g: Math.max(a.g, b.g), w: Math.max(a.w, b.w) };
  }
  return out;
}

// Бюджет начислений: сервер не верит заявкам приложения на любые суммы. Копится со временем,
// предел — скорость честной игры (≈ одна партия с ботами в минуту: до 70 монет, 20 опыта).
const BUD = { coins: [70, 2000], xp: [20, 400], g: [1, 20] }; // [прирост в минуту, потолок]
function refill(b, now) {
  const dt = Math.max(0, Math.min(now - ((b && b.t) || now), 7 * 864e5)) / 60e3, o = { t: now };
  for (const k in BUD) o[k] = Math.min(BUD[k][1], ((b && typeof b[k] === 'number') ? b[k] : BUD[k][1]) + dt * BUD[k][0]);
  return o;
}
// ограничить заявку клиента бюджетом; вернуть допустимое
function clampCli(srv, cli, earn, bud) {
  const e = Math.min(num(earn, 0), Math.floor(bud.coins)); bud.coins -= e;
  const dx = Math.max(0, Math.min(cli.xp - srv.xp, Math.floor(bud.xp))); bud.xp -= dx; cli.xp = srv.xp + dx;
  for (const m of Object.keys(cli.st)) {
    const a = srv.st[m] || { g: 0, w: 0 }, b = cli.st[m], dg = Math.max(0, Math.min(b.g - a.g, Math.floor(bud.g)));
    bud.g -= dg; b.g = a.g + dg; b.w = Math.min(b.g, a.w + Math.min(Math.max(0, b.w - a.w), dg));
  }
  return e;
}

const EPOCH = 2; // номер «чистого листа»: при увеличении все игроки начинают с нуля
module.exports = function (dir) {
  const file = path.join(dir, 'accounts.json'); let db = {}, timer = null;
  try { db = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { db = {}; }
  // «чистый лист»: при смене EPOCH все профили начинаются заново. Старый файл не удаляется, а откладывается рядом (accounts.до_сброса_<EPOCH>.json)
  let archive = null;
  try {
    const ef = path.join(dir, 'epoch'); let cur = 0; try { cur = +fs.readFileSync(ef, 'utf8') || 0; } catch (e) {}
    if (cur !== EPOCH) {
      if (Object.keys(db).length) { try { archive = path.join(dir, 'accounts.before_reset_' + EPOCH + '.json'); fs.writeFileSync(archive, JSON.stringify(db)); } catch (e) { console.log('epoch archive:', e.message); } }
      // оплаченные Звёздами покупки сохраняются: игрок остаётся владельцем (по журналу платежей), всё остальное начинается заново
      const paid = {}; try { for (const l of fs.readFileSync(path.join(dir, 'payments.jsonl'), 'utf8').split('\n').filter(Boolean)) { let r; try { r = JSON.parse(l); } catch (e) { continue; } if (r && r.cur === 'XTR' && (r.status === 'ok' || r.status === 'owned') && r.item && r.item !== 'all') (paid[r.uid] = paid[r.uid] || new Set()).add(r.item); } } catch (e) {}
      const old = db; db = {};
      for (const uid in paid) { const o = old[uid] && old[uid].profile || {}; db[uid] = { profile: { name: o.name || 'Игрок', ava: o.ava || 'g:0', coins: 1000, xp: 0, st: {}, tg: 1, v: 2, cr: 0, own: [...paid[uid]] }, rev: 1, friends: [], recent: [], created: Date.now(), seen: Date.now(), pic: (old[uid] && old[uid].pic) || '' }; }
      try { fs.writeFileSync(file, JSON.stringify(db)); } catch (e) {} fs.writeFileSync(ef, String(EPOCH));
      console.log('accounts: reset to epoch', EPOCH);
    }
  } catch (e) { console.log('epoch:', e.message); }
  function flush() {
    timer = null; try { const t = file + '.tmp'; fs.writeFileSync(t, JSON.stringify(db)); fs.renameSync(t, file); } catch (e) { }
  }
  const save = () => { if (!timer) { timer = setTimeout(flush, 1500); timer.unref && timer.unref(); } };
  const info = id => { const a = db[id]; if (!a) return null; const av = a.profile.ava; return { id, name: a.profile.name, ava: a.pic && PHOTO.test(a.pic) ? a.pic : /^g:\d{1,2}$/.test(av) ? av : 'g:0', lv: lvOf(a.profile.xp), seen: a.seen }; };
  const ensure = id => { const a = db[id]; if (a) { a.friends = a.friends || []; a.recent = a.recent || []; } return a; };
  return {
    flush, count: () => Object.keys(db).length,
    // встретились за одним столом: запоминаем в «Недавних»
    meet(x, y) {
      if (x === y) return; let ch = false;
      for (const [me, o] of [[x, y], [y, x]]) {
        const a = ensure(me); if (!a || !db[o]) continue;
        a.recent = a.recent.filter(r => r.id !== o); a.recent.unshift({ id: o, ts: Date.now() }); a.recent.length = Math.min(a.recent.length, 30); ch = true;
      }
      if (ch) save();
    },
    // рейтинг по коронам: 25 за каждую победу; в списке только имя, аватар-пресет, уровень и короны (без идентификаторов)
    top(uid, n) {
      const crowns = a => a.profile.cr || 0;
      const all = Object.entries(db).map(([id, a]) => ({ id, a, c: crowns(a) })).filter(x => x.c > 0 || x.id === String(uid)).sort((x, y) => y.c - x.c || y.a.profile.xp - x.a.profile.xp || String(x.id).localeCompare(String(y.id)));
      const row = (x, i) => { const i2 = info(x.id); return { rank: i + 1, name: i2.name, ava: i2.ava, lv: i2.lv, crowns: x.c, me: x.id === String(uid) }; };
      const at = all.findIndex(x => x.id === String(uid));
      return { list: all.slice(0, n || 20).map(row), me: at >= 0 ? row(all[at], at) : null, total: all.length };
    },
    social(uid) {
      const a = ensure(uid); if (!a) return { friends: [], recent: [] };
      const fs_ = new Set(a.friends);
      return { friends: a.friends.map(info).filter(Boolean), recent: a.recent.filter(r => !fs_.has(r.id)).map(r => ({ ...info(r.id), ts: r.ts })).filter(r => r.id) };
    },
    addFriend(uid, id) {
      const a = ensure(uid); if (!a || !db[id] || id === uid) return false;
      if (!a.recent.some(r => r.id === id) && !a.friends.includes(id)) return false; // только тех, кого встречал
      if (!a.friends.includes(id)) { if (a.friends.length >= 100) return false; a.friends.push(id); save(); } return true;
    },
    removeFriend(uid, id) { const a = ensure(uid); if (!a) return; a.friends = a.friends.filter(x => x !== id); save(); },
    hideRecent(uid, id) { const a = ensure(uid); if (!a) return; a.recent = a.recent.filter(r => r.id !== id); save(); },
    isFriend(uid, id) { const a = ensure(uid); return !!(a && a.friends.includes(id)); },
    // личная ссылка «добавь меня в друзья»: непрозрачный код, а не Telegram-ID
    fcode(uid) { const a = ensure(uid); if (!a) return null; if (!a.fc) { a.fc = crypto.randomBytes(6).toString('hex'); save(); } return a.fc; },
    befriend(uid, code) {
      const a = ensure(uid); if (!a || typeof code !== 'string' || !/^[a-f0-9]{12}$/.test(code)) return null;
      const oid = Object.keys(db).find(k => db[k].fc === code); if (!oid || oid === uid) return null;
      const b = ensure(oid); if (a.friends.length >= 100 || b.friends.length >= 100) return null;
      if (!a.friends.includes(oid)) a.friends.push(oid); if (!b.friends.includes(uid)) b.friends.push(uid);
      a.recent = a.recent.filter(r => r.id !== oid); b.recent = b.recent.filter(r => r.id !== uid); save(); return info(oid);
    },
    info, exists: id => !!db[id],
    // rev — версия, которую клиент видел в прошлый раз (0 — новое устройство)
    coins: id => (db[id] ? db[id].profile.coins : null),
    owns: (uid, id) => !!(uid && db[uid] && (db[uid].profile.own || []).includes(id)),
    addCrowns(id, d) { const a = db[id]; if (!a) return null; a.profile.cr = Math.max(0, Math.min(1e9, (a.profile.cr || 0) + Math.floor(d))); save(); return a.profile.cr; },
    buy(uid, id, price) {
      const a = db[uid]; if (!a) return { ok: false, why: 'auth' }; const own = a.profile.own = a.profile.own || [];
      if (own.includes(id)) return { ok: false, why: 'owned' };
      if (a.profile.coins < price) return { ok: false, why: 'coins' };
      a.profile.coins -= price; own.push(id); save(); return { ok: true, coins: a.profile.coins, own };
    },
    // выдача оплаченного товара (Звёзды): без цены, повтор безопасен
    grant(uid, id) { const a = db[uid]; if (!a) return { ok: false, why: 'auth' }; const own = a.profile.own = a.profile.own || []; if (own.includes(id)) return { ok: false, why: 'owned', own }; own.push(id); flush(); return { ok: true, own }; },
    addCoins(id, d) { const a = db[id]; if (!a) return null; a.profile.coins = Math.max(0, Math.min(1e9, a.profile.coins + Math.floor(d))); save(); return a.profile.coins; },
    epoch: EPOCH, archive,
    sync(user, profile, rev, earn, ep) {
      const cli = cleanProfile(profile), now = Date.now();
      let a = db[user.id];
      if (ep !== EPOCH) { cli.xp = 0; cli.st = {}; } // клиент прошлого сезона не приносит старый прогресс
      if (!a) { cli.coins = 1000; /* приветственный баланс: любой новый игрок стартует с 1000 монет */ cli.xp = Math.min(cli.xp, 1500); for (const m in cli.st) { cli.st[m].g = Math.min(cli.st[m].g, 300); cli.st[m].w = Math.min(cli.st[m].w, cli.st[m].g); } if (cli.v !== 2) cli.xp = 0; cli.v = 2; cli.cr = 0; cli.own = []; a = db[user.id] = { profile: cli, rev: 1, created: now, seen: now, pic: cli.tg !== 0 && PHOTO.test(user.photo || '') ? user.photo : '' }; save(); return { profile: a.profile, rev: a.rev, created: true, epoch: EPOCH }; }
      if ((a.profile.v || 1) < 2) { a.profile.xp = 0; a.profile.cr = 0; a.profile.v = 2; } // рейтинг и уровни пересчитаны: старт с нуля
      if (cli.v !== 2) cli.xp = 0; const cr = a.profile.cr || 0, own = a.profile.own || [];
      a.seen = now; if (profile) a.pic = cli.tg !== 0 && PHOTO.test(user.photo || '') ? user.photo : '';
      // монеты ведёт сервер (ставки); клиент присылает только заработанное в играх с ботами
      const bud = refill(a.bud, now), got = profile ? clampCli(a.profile, cli, earn, bud) : 0; a.bud = bud;
      const coins = Math.min(1e9, a.profile.coins + got);
      if (profile && Number(rev) === a.rev) { a.profile = { ...cli, coins, cr, own, v: 2 }; a.rev++; }
      else if (profile) { a.profile = { ...merge(a.profile, cli), coins, cr, own, v: 2 }; a.rev++; }
      save(); return { profile: a.profile, rev: a.rev, epoch: EPOCH };
    }
  };
};
module.exports.verifyInitData = verifyInitData;
