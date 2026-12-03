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
    return { id: String(u.id), name: u.first_name || '' };
  } catch (e) { return null; }
}

const num = (x, d) => (typeof x === 'number' && isFinite(x) && x >= 0 ? Math.min(Math.floor(x), 1e9) : d);
function cleanProfile(p) {
  p = p || {}; const st = {};
  for (const m of ['duel', 'ffa', 'trio', 'teams']) { const s = p.st && p.st[m]; if (s) st[m] = { g: num(s.g, 0), w: Math.min(num(s.w, 0), num(s.g, 0)) }; }
  const ava = typeof p.ava === 'string' && p.ava.length <= 20000 ? p.ava : 'g:0';
  return { name: String(p.name || 'Игрок').slice(0, 24), ava, coins: num(p.coins, 1000), xp: num(p.xp, 0), st };
}
// Слияние при расхождении: прогресс никогда не теряется (берём максимум), имя и аватар — с сервера.
function merge(srv, cli) {
  const out = { name: srv.name, ava: srv.ava, coins: Math.max(srv.coins, cli.coins), xp: Math.max(srv.xp, cli.xp), st: {} };
  for (const m of new Set([...Object.keys(srv.st), ...Object.keys(cli.st)])) {
    const a = srv.st[m] || { g: 0, w: 0 }, b = cli.st[m] || { g: 0, w: 0 };
    out.st[m] = { g: Math.max(a.g, b.g), w: Math.max(a.w, b.w) };
  }
  return out;
}

module.exports = function (dir) {
  const file = path.join(dir, 'accounts.json'); let db = {}, timer = null;
  try { db = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { db = {}; }
  function flush() {
    timer = null; try { const t = file + '.tmp'; fs.writeFileSync(t, JSON.stringify(db)); fs.renameSync(t, file); } catch (e) { }
  }
  const save = () => { if (!timer) { timer = setTimeout(flush, 1500); timer.unref && timer.unref(); } };
  return {
    flush, count: () => Object.keys(db).length,
    // rev — версия, которую клиент видел в прошлый раз (0 — новое устройство)
    sync(user, profile, rev) {
      const cli = cleanProfile(profile), now = Date.now();
      let a = db[user.id];
      if (!a) { a = db[user.id] = { profile: cli, rev: 1, created: now, seen: now }; save(); return { profile: a.profile, rev: a.rev, created: true }; }
      a.seen = now;
      if (profile && Number(rev) === a.rev) { a.profile = cli; a.rev++; }
      else if (profile) { a.profile = merge(a.profile, cli); a.rev++; }
      save(); return { profile: a.profile, rev: a.rev };
    }
  };
};
module.exports.verifyInitData = verifyInitData;
