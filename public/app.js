'use strict';
(function () {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const MODES = { duel: { n: 2, name: 'Дуэль 1×1' }, ffa: { n: 3, name: 'Втроём 1×1×1' }, teams: { n: 4, name: 'Парами 2×2' } };
const POS = { 2: ['bottom', 'top'], 3: ['bottom', 'left', 'right'], 4: ['bottom', 'left', 'top', 'right'] };
const LANE = { bottom: [195, 402], top: [195, 238], left: [88, 300], right: [302, 300] };
const OFF = { bottom: [0, 190], top: [0, -190], left: [-230, 0], right: [230, 0] };
const BN = ['Ваня', 'Азиз', 'Тимур', 'Сардор', 'Дилшод', 'Жасур', 'Рустам', 'Бекзод'], BA = ['g:1', 'g:2', 'g:3', 'g:4', 'g:5', 'g:6', 'g:7', 'g:8'];
const AV = Array.from({ length: 12 }, (_, i) => 'g:' + i);
const CNAME = Engine.CN, SC = /[?&]fast/.test(location.search) ? 0.1 : 1;
const tmo = (f, ms) => setTimeout(() => { try { f(); } catch (e) { rep(e); } }, ms);
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const ss = { get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let errN = 0;
function rep(e) { try { console.error(e); if (errN++ > 5) return; fetch('/log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ msg: String(e && (e.stack || e.message || e)).slice(0, 500), where: location.pathname + location.hash }) }).catch(() => {}); } catch (_) {} }
addEventListener('error', e => rep(e.error || e.message)); addEventListener('unhandledrejection', e => rep(e.reason));

$('#defs').innerHTML = Art.DEFS;
// ---------- Telegram Mini App ----------
const TG = window.Telegram && Telegram.WebApp && Telegram.WebApp.initData !== undefined && (Telegram.WebApp.platform && Telegram.WebApp.platform !== 'unknown' || Telegram.WebApp.initData) ? Telegram.WebApp : null;
const CI = '<svg class="ci" viewBox="0 0 32 32"><use href="#coin"/></svg>';
let TG_LINK = 'https://t.me/KozelBuraBot/Bura';
const tg = f => { try { return TG && f(TG); } catch (e) { rep(e); } };
tg(w => { w.ready(); w.expand(); w.setHeaderColor && w.setHeaderColor('#0a1220'); w.setBackgroundColor && w.setBackgroundColor('#0a1220'); w.disableVerticalSwipes && w.disableVerticalSwipes(); });
const tgStart = () => {
  let p = TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param;
  if (!p) { const m = /tgWebAppStartParam=([A-Za-z0-9_-]+)/.exec(location.hash + '&' + location.search); if (m) p = m[1]; }
  if (typeof p === 'string' && /^r?_?([A-Za-z0-9]{3,8})$/.test(p)) { const c = /^([A-Za-z0-9]{3,8})$/.test(p) ? p : p.replace(/^r?_/, ''); return /^[A-Za-z0-9]{3,8}$/.test(c) ? c.toUpperCase() : null; }
  return null;
};
const tgFriend = () => { let p = TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param; if (!p) { const m = /tgWebAppStartParam=([A-Za-z0-9_-]+)/.exec(location.hash + '&' + location.search); if (m) p = m[1]; } const m = typeof p === 'string' && /^f_([a-f0-9]{12})$/.exec(p); return m ? m[1] : null; };
const BADW = /(хуй|хуе|хуя|хуи|пизд|бляд|блят|залуп|пидор|пидар|мудак|гандон|ебан|ебат|ебал|ёбан|ёбал|шлюх|сука|суки|fuck|shit|nigg|cunt|bitch)/i;
const cleanName = s => { let n = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/(https?:\/\/\S*|t\.me\S*|www\.\S*|@\w+)/gi, '').replace(/\s+/g, ' ').trim().slice(0, 16); return !n || BADW.test(n.replace(/[\s._\-*0]/g, '')) ? 'Игрок' : n; };
const PHOTO = /^https:\/\/(t\.me\/i\/userpic\/\d+\/[\w-]+\.(jpg|jpeg|png|svg|webp)|cdn\d*\.(cdn-telegram\.org|telesco\.pe)\/[\w\/.-]+)(\?[\w=&%.-]*)?$/;
const safeAva = (a, n) => /^g:\d{1,2}$/.test(a || '') || (typeof a === 'string' && a.length < 300 && PHOTO.test(a)) ? a : 'g:' + ([...String(n || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) >>> 0) % 12;
let P = ls.get('bk_pf', null) || { name: 'Игрок', ava: 'g:0', st: {} };
if (!/^(g:\d+|data:)/.test(P.ava || '')) P.ava = 'g:0';
const TGPIC = (() => { try { const u = TG && TG.initDataUnsafe && TG.initDataUnsafe.user; return u && typeof u.photo_url === 'string' && PHOTO.test(u.photo_url) ? u.photo_url : ''; } catch (e) { return ''; } })();
const myAva = () => P.tgp !== false && TGPIC ? TGPIC : P.ava;
tg(w => { const u = w.initDataUnsafe && w.initDataUnsafe.user; if (u && u.first_name && (!P.name || P.name === 'Игрок')) { P.name = cleanName(u.first_name); ls.set('bk_pf', P); } });
if (typeof P.coins !== 'number') P.coins = 1000; if (typeof P.xp !== 'number') P.xp = 0;
if (P.v !== 2) { P.xp = 0; P.cr = 0; P.v = 2; ls.set('bk_pf', P); } // уровни и короны пересчитаны: старт с нуля
const xpFor = L => Math.ceil(150 * Math.pow(L - 1, 1.5)), lvl = () => 1 + Math.floor(Math.pow(Math.max(0, P.xp) / 150, 2 / 3) + 1e-9), RANKS = [[10, 'Гроссмейстер'], [6, 'Мастер'], [3, 'Игрок'], [0, 'Новичок']], rankOf = () => RANKS.find(r => lvl() >= r[0])[1];
const wins = () => Object.values(P.st).reduce((a, x) => a + x.w, 0);
let ST = ls.get('bk_st', null) || { th: 'emerald', thr: 12, redeal: true };
const CLK = { 0: 'Без часов', 120: 'Быстрая · 2 мин', 300: 'Долгая · 5 мин' };
const defCfg = () => ({ thr: [6, 8, 12].includes(ST.thr) ? ST.thr : 12, redeal: ST.redeal !== false, clock: [0, 120, 300].includes(ST.clk) ? ST.clk : 0, stake: 0 });
if (!ST.lv) ST.lv = 'master';
if (!P.st) P.st = {};
const savP = () => { ls.set('bk_pf', P); Acct.later(); }, savS = () => ls.set('bk_st', ST);
// аккаунт на сервере: вход по подписи Telegram, прогресс переезжает между устройствами
const Acct = {
  t: null, busy: false,
  on() { return !!(TG && TG.initData); }, init() { return this.on() ? TG.initData : undefined; },
  async social(op, id, code, extra) {
    if (!this.on()) return null;
    try { const r = await fetch('/api/social', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: TG.initData, op, id, code, ...extra }) }); return r.ok ? await r.json() : null; } catch (e) { return null; }
  },
  body() { return { name: P.name, ava: P.ava, coins: P.coins, xp: P.xp, st: P.st, v: P.v, dq: P.dq, tg: P.tgp === false ? 0 : 1 }; },
  key(b) { return JSON.stringify({ ...b, coins: 0 }); },
  later() { if (!this.on()) return; clearTimeout(this.t); this.t = setTimeout(() => this.sync(), 2000); },
  async sync(keep) {
    if (!this.on() || this.busy) { if (this.busy) this.later(); return; }
    this.busy = true; const sent = JSON.stringify(this.body()), sentKey = this.key(this.body());
    try {
      const earn = P.pend || 0, r = await fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: !!keep, body: JSON.stringify({ initData: TG.initData, profile: JSON.parse(sent), rev: ls.get('bk_rev', 0), earn, ep: ls.get('bk_ep', 0) }) });
      if (!r.ok) return; const j = await r.json(); ls.set('bk_rev', j.rev);
      // «чистый лист»: сервер начал новый сезон, локальный прогресс прошлого сезона сбрасывается (имя, аватар и настройки остаются)
      if (j.epoch && j.epoch !== ls.get('bk_ep', 0)) { ls.set('bk_ep', j.epoch); P.pend = 0; P.cr = 0; P.own = []; delete ST.bk; ST.th = 'emerald'; ls.set('bk_st', ST); }
      P.pend = Math.max(0, (P.pend || 0) - earn); P.coins = j.profile.coins + P.pend; P.cr = j.profile.cr || 0; P.own = j.profile.own || []; ls.set('bk_pf', P); const ce = document.querySelector('#coinN'); if (ce) ce.textContent = P.coins.toLocaleString('ru-RU');
      if (this.key(this.body()) !== sentKey) { this.later(); return; }
      const q = j.profile; if (!q || this.key(q) === sentKey) return;
      P.name = q.name; P.ava = q.ava; P.xp = q.xp; P.st = q.st; if (q.dq) P.dq = q.dq; if (q.tg !== undefined) P.tgp = q.tg !== 0; ls.set('bk_pf', P); if (typeof homeUI === 'function') homeUI();
    } catch (e) { } finally { this.busy = false; }
  }
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && Acct.t) { clearTimeout(Acct.t); Acct.t = null; Acct.sync(true); } });

// прогрев картинок: декодируем заранее, чтобы раздача и ходы не лагали
const AS = { done: new Set(), keep: [], t0: Date.now() };
function loadImg(u) { return new Promise(res => { if (AS.done.has(u)) return res(); const i = new Image(); i.decoding = 'async'; const f = () => { AS.done.add(u); res(); }; i.onload = () => { (i.decode ? i.decode() : Promise.resolve()).catch(() => { }).then(f); }; i.onerror = f; i.src = u; AS.keep.push(i); }); }
const tblUrl = t => { const i = Shop.byTh(t); return i ? i.img : 'table_emerald.webp'; };
const owns = id => { const it = Shop.get(id); return !it || !it.price || (P.own || []).includes(id); };
function applyTh(th, force) {
  const it = Shop.byTh(th); if (!force && (!it || !owns(it.id))) { th = 'emerald'; ST.th = th; } else if (!it) th = 'emerald';
  if (!$('#tbi-' + th)) { const im = document.createElement('img'); im.className = 'tbi'; im.id = 'tbi-' + th; im.src = tblUrl(th); im.alt = ''; im.draggable = false; const f = document.querySelector('.tbi'); if (f) f.before(im); else document.body.appendChild(im); }
  document.body.dataset.th = th;
}
function applyBack() { const it = Shop.get(ST.bk || 'b_classic'); Art.setBack(it && owns(it.id) ? it.img : 'cards/back.webp'); }
applyTh(ST.th); applyBack();
// оформление хозяина: гость видит стол и рубашку хозяина, если не выключил в настройках; иначе — стандартные
function ownLook() { applyTh(ST.th); applyBack(); }
function lookApply() {
  if (!S || S.role !== 'guest') return ownLook();
  const L = ST.lk !== false && S.look ? S.look : null, tb = L && Shop.get(L.th), bk = L && Shop.get(L.bk);
  applyTh(tb && tb.th || 'emerald', true); Art.setBack(bk ? bk.img : 'cards/back.webp');
}
// ---- реакции (эмодзи за столом) ----
const RX = [{ id: 'up', g: '👍', free: 1 }, { id: 'down', g: '👎', free: 1 }, { id: 'lol', g: '😂' }, { id: 'fire', g: '🔥' }], RXCD = 5000;
const RXPOS = { top: [143, 72, 93, 8], left: [24, 140, 96, 8], right: [262, 140, -66, 8], bottom: [143, 466, 92, -1] };
const rxOn = () => !!(S && (S.role === 'host' || S.role === 'guest') && !$('#gw').hidden);
function rxUI(v) {
  const on = !!(v && S && (S.role === 'host' || S.role === 'guest') && v.phase !== 'over');
  document.body.classList.toggle('rx', on); $('#emo').hidden = !on; if (!on) rxClose();
}
function rxClose() { $('#rxp').hidden = true; document.body.classList.remove('rxo'); }
function rxOpen() {
  $('#rxp').innerHTML = RX.map(r => `<button class="rxb${r.free ? '' : ' lk'}" data-e="${r.id}" aria-label="${r.g}"><span>${r.g}</span>${r.free ? '' : '<u>🔒</u>'}</button>`).join('');
  $('#rxp').hidden = false; document.body.classList.add('rxo');
}
function rxShow(seat, e) {
  if (!S || !S.n || !(seat >= 0 && seat < S.n) || !$('#gw') || $('#gw').hidden) return;
  const r = RX.find(x => x.id === e); if (!r) return;
  if (seat !== S.me && (ST.rxOff || (S.rxMute && S.rxMute.has(seat)))) return;
  const pos = posOf(seat), c = RXPOS[pos]; if (!c) return;
  const par = $('#act').parentElement, id = 'rxq-' + pos; const old = document.getElementById(id); if (old) old.remove();
  const b = document.createElement('div'); b.className = 'rxq'; b.id = id; b.textContent = r.g; b.style.left = (c[0] + c[2]) + 'px'; b.style.top = (c[1] + c[3]) + 'px'; par.appendChild(b);
  setTimeout(() => { b.classList.add('o'); setTimeout(() => b.remove(), 320); }, 2600);
}
function rxHost(seat, e) {
  if (!S || S.role !== 'host' || !S.started || !(seat >= 0 && seat < S.n) || !RX.some(r => r.id === e && r.free)) return;
  const now = Date.now(); S.rxLast = S.rxLast || {}; if (now - (S.rxLast[seat] || 0) < RXCD - 500) return; S.rxLast[seat] = now;
  if (seat !== S.me) rxShow(seat, e);
  S.seats.forEach((o, i) => { if (o.kind === 'peer' && !o.off && i !== seat) Net.send({ t: 'to', id: o.id, m: { t: 'rx', s: seat, e } }); });
}
function rxSend(e) {
  if (!rxOn() || !RX.some(r => r.id === e && r.free)) return; const now = Date.now(); if (now < (S.rxT || 0)) return;
  S.rxT = now + RXCD; rxClose(); const em = $('#emo'); em.classList.add('cd'); const s0 = S; setTimeout(() => { if (S === s0) em.classList.remove('cd'); }, RXCD);
  rxShow(S.me, e); if (S.srv) gsend({ t: 'rx', e }); else if (S.role === 'host') rxHost(S.me, e); else Net.send({ t: 'm', m: { t: 'rx', e } });
}
$('#emo').onclick = () => { if (!rxOn() || Date.now() < (S.rxT || 0)) return; rxOpen(); };
$('#rxp').onclick = e => { const b = e.target.closest('.rxb'); if (!b) return; if (b.classList.contains('lk')) return toast('Эти реакции скоро появятся'); rxSend(b.dataset.e); };
document.addEventListener('pointerdown', e => { if (!$('#rxp').hidden && !e.target.closest('#rxp')) rxClose(); }, true);
// заглушить игрока: удержать его аватар
{ let tm = null; const cancel = () => { clearTimeout(tm); tm = null; };
  ['#pTop', '#pL', '#pR'].forEach(id => { const el = $(id); el.addEventListener('pointerdown', () => { if (!rxOn()) return; cancel(); tm = setTimeout(() => {
    const pos = { '#pTop': 'top', '#pL': 'left', '#pR': 'right' }[id], s = [...Array(S.n).keys()].find(q => posOf(q) === pos); if (s == null || s === S.me || !S.seats[s] || S.seats[s].kind === 'bot') return;
    S.rxMute = S.rxMute || new Set(); const nm = nameOf(s); if (S.rxMute.has(s)) { S.rxMute.delete(s); toast('Реакции игрока ' + nm + ' включены'); } else { S.rxMute.add(s); toast('Реакции игрока ' + nm + ' скрыты'); } }, 650); });
    ['pointerup', 'pointerleave', 'pointercancel', 'pointermove'].forEach(t => el.addEventListener(t, cancel)); }); }
function sendLook() { if (S && S.role === 'host') Net.send({ t: 'look', th: (Shop.byTh(ST.th) || {}).id, bk: ST.bk || 'b_classic' }); }
const assetsCrit = () => [tblUrl(ST && ST.th || 'emerald'), Art.IMGS[Art.IMGS.length - 1], ...['spades', 'hearts', 'diamonds', 'clubs'].map(s => 'cards/pip_' + s + '.webp'), ...Array.from({ length: 12 }, (_, i) => 'ui/av' + i + '.webp'), 'ui/btn_gold.webp', 'ui/btn_dark.webp', 'ui/pill.webp', 'ui/coin.webp', 'ui/card_icon.webp', 'ui2/tag.webp', 'ui2/cnt.webp', ...Art.IMGS];
const assetsOK = () => Date.now() - AS.t0 > 20000 || assetsCrit().every(u => AS.done.has(u));
(function warm() {
  const q = [...new Set([...assetsCrit(), 'ui/plate_sq.webp', 'ui/badge_oval.webp', ...['emerald', 'royal', 'ruby', 'samarkand'].map(tblUrl), ...['lv_easy.webp','lv_normal.webp','lv_master.webp','b_gold.webp','b_grey.webp','b_red.webp','b_wood.webp','c_em.webp','c_ro.webp','c_ru.webp','c_sa.webp','cnt.webp','crown_g.webp','crown_s.webp','div.webp','f_cb.webp','f_cbon.webp','f_input.webp','f_select.webp','fl_l.webp','fl_r.webp','frame.webp','g_cup.webp','g_duel.webp','g_friends.webp','g_shop.webp','g_team.webp','g_trio.webp','home_bg.webp','i_book.webp','i_cart.webp','i_cup.webp','i_ppl.webp','i_spade.webp','i_swords.webp','logo.webp','out.webp','p_burg.webp','p_gold.webp','p_navy.webp','p_wood.webp','ribbon.webp','tag.webp','wreath.webp'].map(f => 'ui2/' + f)])];
  const w = () => { const u = q.shift(); if (!u) return; loadImg(u).then(w); };
  for (let k = 0; k < 6; k++) w();
})();
function needAssets(cb) {
  if (assetsOK()) return cb();
  let l = $('#ldr'); if (l) l.hidden = false;
  const t = setInterval(() => { if (assetsOK()) { clearInterval(t); if (l) l.hidden = true; cb(); } }, 120);
}
const avH = (a, cls) => { a = a || 'g:0'; if (a.startsWith('https://') && PHOTO.test(a)) return `<span class="avw"><span class="av photo ${cls || ''}" style='--ap:url("${a}")'></span></span>`; if (a.startsWith('data:image/')) return `<span class="avw"><span class="av photo ${cls || ''}" style="--ap:url(${a})"></span></span>`; const n = /^g:(\d+)$/.test(a) ? +a.slice(2) : 0; return `<span class="avw"><img class="av em ${cls || ''}" src="ui/av${n % 12}.webp" alt="" draggable="false"></span>`; };

// ---------- экраны ----------
function tgNav(n) { tg(w => { if (n === 'home') { w.BackButton.hide(); w.disableClosingConfirmation && w.disableClosingConfirmation(); } else { w.BackButton.show(); if (n === 'game') w.enableClosingConfirmation && w.enableClosingConfirmation(); } }); }
function scr(n) { tgNav(n); ['home', 'join', 'lobby'].forEach(x => $('#' + x).hidden = x !== n); $('#gw').hidden = n !== 'game'; closeM(); }
function fit() { const s = Math.min(innerWidth / 390, innerHeight / 780); $('#st').style.transform = `translate(-50%,-50%) scale(${s})`; }
addEventListener('resize', fit); addEventListener('orientationchange', fit);
function sceneUI() {
  const sc = $('#scene'); if (sc.dataset.d) return; sc.dataset.d = 1;
  const folds = (id, a, b) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="30" y2="0" spreadMethod="repeat"><stop offset="0" stop-color="${a}"/><stop offset=".35" stop-color="${b}"/><stop offset=".7" stop-color="${a}"/><stop offset="1" stop-color="${a}"/></linearGradient>`;
  const tassel = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-4 0h8l2 30h-12z" fill="url(#cg2)"/><circle cy="-2" r="7" fill="url(#cg2)" stroke="#6e4f12" stroke-width=".8"/><path d="M-6 30h12v26h-12z" fill="url(#cg2)" opacity=".85"/></g>`;
  sc.innerHTML = `<svg class="bg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice"><defs>${folds('fg', '#0d3526', '#1f7551')}${folds('fr', '#45101b', '#a02f42')}
  <linearGradient id="cg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2c4"/><stop offset=".6" stop-color="#d4ab4e"/><stop offset="1" stop-color="#8f6c24"/></linearGradient>
  <radialGradient id="bgl" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="#27795c" stop-opacity=".55"/><stop offset="1" stop-color="#0a1620" stop-opacity="0"/></radialGradient>
  <linearGradient id="tw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4220"/><stop offset=".5" stop-color="#4b2410"/><stop offset="1" stop-color="#2a1208"/></linearGradient>
  <filter id="gr2" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".008 .35" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 .12  0 0 0 0 .05  0 0 0 0 .02  0 0 0 1.6 -.5"/></filter>
  <linearGradient id="fd" x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient></defs>
  <rect width="390" height="844" fill="#0a1620"/><rect width="390" height="844" fill="url(#bgl)"/>
  <path d="M0 0H118C104 150 134 330 100 520L0 560Z" fill="url(#fg)"/><path d="M0 0H118C104 150 134 330 100 520L0 560Z" fill="url(#fd)" opacity=".7"/>
  <path d="M390 0H272C286 150 256 330 290 520L390 560Z" fill="url(#fr)"/><path d="M390 0H272C286 150 256 330 290 520L390 560Z" fill="url(#fd)" opacity=".7"/>
  <path d="M0 40H110" stroke="url(#cg2)" stroke-width="5" opacity="0"/>${tassel(84, 480)}${tassel(306, 480)}
  <path d="M0 540Q195 500 390 540V844H0Z" fill="url(#tw)"/><path d="M0 540Q195 500 390 540V844H0Z" filter="url(#gr2)"/><path d="M0 540Q195 500 390 540" fill="none" stroke="#d4a45a" stroke-opacity=".5" stroke-width="1.5"/>
  <rect width="390" height="844" fill="#000" opacity=".25"/></svg>`;
  const fl = [[-22, 130, -24, 3, 0, 8], [338, 60, 22, 1, 4, 8], [330, 520, 16, 2, 8, 6], [-14, 600, -12, 0, 8, 6], [-16, 400, -28, 1, 4, 8], [350, 290, 24, 3, 6, 8]];
  const ids = [[0, 8], [1, 6], [2, 7], [3, 4], [1, 8], [0, 5]];
  fl.forEach((f, i) => { const d = document.createElement('div'); d.className = 'fl'; d.style.cssText = `left:${f[0]}px;top:${f[1]}px;width:56px;height:79px;transform:rotate(${f[2]}deg)`; d.innerHTML = Art.card(ids[i][0], ids[i][1]); sc.appendChild(d); });
}
// ---------- ежедневные задания ----------
// type: play — сыграть партии; friend — онлайн-партия с другом; combo — особая комбинация; winreal — победа над живыми игроками
const DQ_KN = { 3: 2, 2: 3, 1: 3, 0: 2 }; // сколько раз собрать комбинацию (3 бура, 2 «4 конца», 1 молодка, 0 москва)
const DQ_KO = [3, 2, 1, 0], DQ_REW = [100, 200, 400], DQ_STREAK = 25;
const dqCombo = k => ({ id: 'c' + k, type: 'combo', kind: k, need: DQ_KN[k], text: `Собрать «${CNAME[k]}» ×${DQ_KN[k]}` });
function dqTasks(d) {
  const n = dqDays(d), ko = DQ_KO;
  const easy = [{ id: 'e1', type: 'play', need: 5, text: 'Сыграть 5 партий' }, { id: 'e2', type: 'play', need: 7, text: 'Сыграть 7 партий' }][n % 2];
  const mid = n % 2 ? { id: 'm1', type: 'friend', need: 2, text: 'Сыграть 2 партии онлайн с другом' } : dqCombo(ko[n % 4]);
  const hard = n % 2 ? dqCombo(ko[(n + 1) % 4]) : { id: 'h1', type: 'winreal', need: 5, text: 'Выиграть 5 партий у живых игроков' };
  return [easy, mid, hard];
}
const dqToday = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10); // сутки по Ташкенту
const dqDays = d => Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5);
function dqGet() {
  const d = dqToday(); let q = P.dq;
  if (!q || q.d !== d) { const alive = q && q.l && dqDays(d) - dqDays(q.l) <= 1; P.dq = q = { d, p: [0, 0, 0], c: [0, 0, 0], s: alive ? q.s : 0, l: q ? q.l : '' }; savP(); }
  return q;
}
function dqEv(type, n, kind) {
  const q = dqGet(), ts = dqTasks(q.d); let ch = false;
  ts.forEach((t, i) => { if (t.type === type && (t.kind === undefined || t.kind === kind) && !q.c[i] && q.p[i] < t.need) { q.p[i] = Math.min(t.need, q.p[i] + (n || 1)); ch = true; } });
  if (ch) { savP(); dqTile(); if ($('#md').dataset.k === 'dq') dailyM(); }
}
function dqReady() { const q = dqGet(), ts = dqTasks(q.d); return ts.filter((t, i) => !q.c[i] && q.p[i] >= t.need).length; }
function dqTile() {
  const b = $('#bDaily small'); if (!b) return; const q = dqGet(), done = q.c.filter(Boolean).length, rd = dqReady();
  b.textContent = rd ? `Награды ждут: ${rd}` : `Выполнено ${done} из 3`; $('#bDaily').classList.toggle('rdy', rd > 0);
}
function dqClaim(i) {
  const q = dqGet(), t = dqTasks(q.d)[i]; if (q.c[i] || q.p[i] < t.need) return;
  let r = DQ_REW[i], extra = 0;
  if (q.l !== q.d) { q.s = (q.l && dqDays(q.d) - dqDays(q.l) === 1) ? q.s + 1 : 1; q.l = q.d; extra = DQ_STREAK * Math.min(q.s, 7); }
  q.c[i] = 1; const all = q.c.every(Boolean), sum = r + extra;
  P.coins += sum; if (Acct.on()) P.pend = (P.pend || 0) + sum; savP();
  const ce = $('#coinN'); if (ce) ce.textContent = P.coins.toLocaleString('ru-RU');
  toast(`+${sum} монет${extra ? ' (серия: +' + extra + ')' : ''}`); dqTile(); dailyM();
}
function dailyM() {
  const q = dqGet(), ts = dqTasks(q.d), cur = q.s, claimed = q.l === q.d, next = DQ_STREAK * Math.min(claimed ? cur : cur + 1, 7);
  const left = Math.max(0, 864e5 - ((Date.now() + 5 * 3600e3) % 864e5)), hh = Math.floor(left / 36e5), mm = Math.floor(left % 36e5 / 6e4);
  const days = [...Array(7).keys()].map(k => `<i class="${k < cur ? 'on' : ''}${k === cur && !claimed ? ' nx' : ''}">${k + 1}</i>`).join('');
  const cards = ts.map((t, i) => { const pr = Math.min(q.p[i], t.need), ok = pr >= t.need, got = q.c[i];
    return `<div class="dqc t${i}${got ? ' got' : ''}"><div class="dqt"><span>${t.text}</span><b><svg viewBox="0 0 32 32"><use href="#coin"/></svg>${DQ_REW[i]}</b></div><div class="dqp"><div class="pb"><div class="bar"><i style="width:${100 * pr / t.need}%"></i></div><small>${pr}/${t.need}</small></div><button class="btn ${got ? 'o' : 'g'}" data-i="${i}" ${got || !ok ? 'disabled' : ''}>${got ? 'Получено' : ok ? 'Забрать' : 'Идёт'}</button></div></div>`; }).join('');
  const h = `<div class="sheet dq"><h2 class="gold">Ежедневные задания</h2><div class="dqs"><span>Серия дней: <b>${cur}</b></span><div class="dqd">${days}</div><small>За каждый день серии к первой награде добавляется бонус. Сегодня: +${next}</small></div>${cards}<p class="hint" style="text-align:center;margin:10px 0 0">Новые задания через ${hh} ч ${mm} мин</p><button class="btn o" id="dqX" style="width:100%;margin-top:10px">Закрыть</button></div>`;
  if ($('#md').dataset.k === 'dq' && $('#md .modal')) $('#md .modal').innerHTML = h; else openM(h, 'dq');
  $$('#md .dqc button[data-i]').forEach(b => b.onclick = () => dqClaim(+b.dataset.i)); $('#dqX').onclick = closeM;
}
const humanN = () => (S.seats || []).filter(o => o && (o.kind === 'me' || o.kind === 'peer' || o.kind === 'human')).length;
function dqGame(won) {
  dqEv('play', 1); const real = (S.role === 'host' || S.role === 'guest') && humanN() >= 2;
  if (!real) return;
  if (won) dqEv('winreal', 1);
  if (Acct.on() && S.code) Acct.social('tbl', null, S.code).then(r => { if (r && r.fr) dqEv('friend', 1); });
}
// ---------- магазин ----------
const fmtN = n => n.toLocaleString('ru-RU');
let STARS_ON = false;
async function starsPull() { try { const r = await fetch('/api/stars'); const j = r.ok ? await j0(r) : null; STARS_ON = !!(j && j.on); if (j && typeof j.link === 'string' && /^https:\/\/t\.me\/[\w]+\/[\w]+$/.test(j.link)) TG_LINK = j.link; } catch (e) { } }
const j0 = r => r.json();
async function starsBuy(it, tab) {
  openM(`<div class="sheet" style="text-align:center"><h2 class="gold">Купить за Звёзды?</h2><div class="shp ${tab}" style="width:120px;margin:0 auto 10px"><img src="${it.img}" alt="" draggable="false"></div><p style="margin:0 0 4px;font-size:17px"><b>${it.name}</b></p><p class="hint" style="margin:0 0 10px">${tab === 'backs' ? 'Рубашка карт' : 'Стол'}: украшение, на игру не влияет</p><button class="btn g" id="byY" style="width:100%">⭐ ${it.stars} · Оплатить</button><p class="hint" style="margin:10px 0 0;font-size:12px">Цифровой товар выдаётся сразу. Возврат не предусмотрен. Если оплата прошла, а товара нет, напишите в поддержку: /paysupport в боте.</p><button class="btn o" id="byN" style="width:100%;margin-top:10px">Отмена</button></div>`, 'buy');
  $('#byN').onclick = () => shopM(tab);
  $('#byY').onclick = async () => {
    $('#byY').disabled = true; let r = null;
    try { const x = await fetch('/api/invoice', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: TG.initData, id: it.id }) }); r = x.ok ? await x.json() : null; } catch (e) { }
    if (!r) { toast('Нет связи с сервером'); return shopM(tab); }
    if (!r.ok) { toast(r.why === 'closed' ? 'Покупки за Звёзды скоро откроются' : r.why === 'owned' ? 'Уже куплено' : 'Не удалось создать счёт'); return shopM(tab); }
    tg(w => w.openInvoice(r.url, async st => {
      if (st !== 'paid') { if (st === 'failed') toast('Оплата не прошла'); return shopM(tab); }
      toast('Оплата получена, выдаём товар…');
      for (let i = 0; i < 12 && !owns(it.id); i++) { await new Promise(z => setTimeout(z, 1200)); await Acct.sync(); }
      if (owns(it.id)) { if (tab === 'backs') { ST.bk = it.id; savS(); } else { ST.th = it.th; savS(); } ownLook(); sendLook(); toast('Куплено: ' + it.name); } else toast('Оплата прошла. Товар скоро появится, если нет — /paysupport в боте');
      shopM(tab);
    }));
  };
}
function shopM(tab) {
  tab = tab === 'tables' ? 'tables' : 'backs';
  const list = tab === 'backs' ? Shop.BACKS : Shop.TABLES, isEq = it => tab === 'backs' ? (ST.bk || 'b_classic') === it.id : ST.th === it.th;
  const card = it => {
    const own = owns(it.id), eq = own && isEq(it);
    const btn = eq ? '<button class="btn g" disabled>Выбрано</button>' : own ? `<button class="btn o" data-a="eq" data-id="${it.id}">Надеть</button>` : it.tier !== 's' ? `<button class="btn o stb" data-a="stars" data-id="${it.id}"${STARS_ON ? '' : ' disabled'}>⭐ ${it.stars}</button>` : `<button class="btn g${P.coins < it.price ? ' poor' : ''}" data-a="buy" data-id="${it.id}">${CI}${fmtN(it.price)}</button>`;
    return `<div class="shi${eq ? ' on' : ''}"><div class="shp ${tab}"><img src="${it.img}" alt="" draggable="false" loading="lazy"></div><b>${it.name}</b>${btn}</div>`;
  };
  const h = `<div class="sheet shop"><div class="shxw"><button class="shx" id="shXt" aria-label="Закрыть">✕</button></div><h2 class="gold">Магазин</h2><div class="shb"><span class="coins">${CI}<span>${fmtN(P.coins)}</span></span></div><div class="tabs2"><button data-t="backs" class="${tab === 'backs' ? 'on' : ''}">Рубашки карт</button><button data-t="tables" class="${tab === 'tables' ? 'on' : ''}">Столы</button></div>${Shop.TIERS.map(t => { const L = list.filter(x => x.tier === t.k); return L.length ? `<h3 class="sht">${t.name}</h3><div class="shg">${L.map(card).join('')}</div>` : ''; }).join('')}${Acct.on() ? '' : '<p class="hint" style="text-align:center;margin:8px 0 0">Покупки доступны в Telegram.</p>'}<p class="hint" style="text-align:center;margin:8px 0 0">Бесплатные украшения доступны всем, остальные покупаются за Звёзды Telegram ⭐. Украшения не влияют на игру.</p></div>`;
  if ($('#md').dataset.k === 'shop' && $('#md .modal')) { const sc = $('#md .shop').scrollTop; $('#md .modal').innerHTML = h; $('#md .shop').scrollTop = sc; } else openM(h, 'shop');
  $$('#md .tabs2 button').forEach(b => b.onclick = () => { if (b.dataset.t !== tab) shopM(b.dataset.t); });
  $('#shXt').onclick = closeM;
  $$('#md .shi button[data-a]').forEach(b => b.onclick = () => {
    const it = Shop.get(b.dataset.id); if (!it) return;
    if (b.dataset.a === 'eq') { if (tab === 'backs') { ST.bk = it.id; savS(); } else { ST.th = it.th; savS(); } ownLook(); sendLook(); return shopM(tab); }
    if (!Acct.on()) return toast('Покупки доступны в Telegram');
    if (b.dataset.a === 'stars') return starsBuy(it, tab);
    if (P.coins < it.price) return toast('Не хватает монет: нужно ' + fmtN(it.price));
    openM(`<div class="sheet" style="text-align:center"><h2 class="gold">Купить?</h2><p style="margin:0 0 6px;font-size:17px"><b>${it.name}</b></p><p class="hint" style="margin:0 0 14px">${tab === 'backs' ? 'Рубашка карт' : 'Стол'} за ${CI}${fmtN(it.price)}</p><button class="btn g" id="byY" style="width:100%">Купить</button><button class="btn o" id="byN" style="width:100%;margin-top:10px">Отмена</button></div>`, 'buy');
    $('#byN').onclick = () => shopM(tab);
    $('#byY').onclick = async () => {
      $('#byY').disabled = true; let r = null;
      try { const x = await fetch('/api/shop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: TG.initData, id: it.id }) }); r = x.ok ? await x.json() : null; } catch (e) { }
      if (!r) { toast('Нет связи с сервером'); return shopM(tab); }
      if (!r.ok) { toast(r.why === 'coins' ? 'Не хватает монет' : r.why === 'owned' ? 'Уже куплено' : 'Не удалось купить'); return shopM(tab); }
      P.own = r.own; P.coins = r.coins + (P.pend || 0); ls.set('bk_pf', P);
      if (tab === 'backs') { ST.bk = it.id; savS(); } else { ST.th = it.th; savS(); } ownLook(); sendLook();
      const ce = $('#coinN'); if (ce) ce.textContent = P.coins.toLocaleString('ru-RU'); toast('Куплено: ' + it.name); shopM(tab);
    };
  });
}
// ---------- топ игроков ----------
async function topM() {
  if (!Acct.on()) { openM('<div class="sheet"><h2 class="gold">Топ игроков</h2><p class="hint" style="text-align:center">Рейтинг работает в Telegram: игроков знаем по их аккаунтам.</p><button class="btn o" id="tpX" style="width:100%;margin-top:12px">Закрыть</button></div>', 'top'); $('#tpX').onclick = closeM; return; }
  const row = u => `<div class="lbr${u.me ? ' me' : ''}"><i class="rk r${u.rank <= 3 ? u.rank : 0}">${u.rank}</i><div class="fa">${avH(u.ava)}</div><div class="fn"><b>${esc(cleanName(u.name))}${u.me ? ' (вы)' : ''}</b><small>уровень ${u.lv}</small></div><span class="cw"><img src="ui2/crown_g.webp" alt="">${u.crowns}</span></div>`;
  const shell = inner => `<div class="sheet tps"><h2 class="gold">Топ игроков</h2><div class="trl">${inner}</div><button class="btn o" id="tpH" style="width:100%;margin-top:8px">Как зарабатывать короны</button><button class="btn o" id="tpX" style="width:100%;margin-top:10px">Закрыть</button></div>`;
  openM(shell('<p class="hint" style="text-align:center;margin:18px 0">Загрузка…</p>'), 'top'); $('#tpX').onclick = closeM; $('#tpH').onclick = () => growM(topM); const stamp = $('#md').dataset.s = String(Math.random());
  let d = null; try { const r = await fetch('/api/top', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: TG.initData }) }); d = r.ok ? await r.json() : null; } catch (e) { }
  if ($('#md').dataset.s !== stamp || $('#md').dataset.k !== 'top') return;
  const inner = !d ? '<p class="hint" style="text-align:center;margin:18px 0">Не удалось загрузить рейтинг. Проверьте связь.</p>' : !d.list.length ? '<p class="hint" style="text-align:center;margin:18px 0">Пока никого. Выиграйте партию, и вы попадёте в рейтинг.</p>' : d.list.map(row).join('') + (d.me && d.me.rank > d.list.length ? '<div class="trg">…</div>' + row(d.me) : '');
  $('#md .trl').innerHTML = inner;
}
function homeUI() {
  sceneUI();
  $('#meAv').innerHTML = avH(myAva()) + `<span class="lv">${lvl()}</span>`;
  $('#meN').textContent = P.name; $('#meR').textContent = rankOf();
  $('#meT').innerHTML = `<img class="cri" src="ui2/crown_g.webp" alt="">${P.cr || 0}`;
  $('#coinN').textContent = P.coins.toLocaleString('ru-RU'); dqTile();
  $('#topAv').innerHTML = [4, 7, 1, 5].map(n => `<i><img src="ui/av${n}.webp" alt=""></i>`).join('');
}
// красивое приглашение: картинка + кнопка через Telegram shareMessage; если нельзя, обычная ссылка (fallback)
async function shareRich(kind, code, fallback) {
  try {
    if (TG && Acct.on() && typeof TG.shareMessage === 'function' && (!TG.isVersionAtLeast || TG.isVersionAtLeast('8.0'))) {
      const r = await fetch('/api/share', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ initData: Acct.init(), kind, code }) }).then(x => x.ok ? x.json() : null).catch(() => null);
      if (r && r.ok && r.id) { TG.shareMessage(r.id); return; }
    }
  } catch (e) {}
  return fallback();
}
async function tgInvite() {
  return shareRich('game', '', tgInviteLink);
}
async function tgInviteLink() {
  const url = TG ? TG_LINK : location.origin + location.pathname, text = 'Сыграем в Бур-козёл? Заходи: ';
  if (TG) { tg(w => w.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text))); return; }
  try { if (navigator.share) { await navigator.share({ title: 'Бур-козёл', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('Ссылка скопирована'); } catch (e) { prompt('Скопируйте ссылку', url); }
}
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 1800); }

// ---------- сеть ----------
const Net = {
  ws: null, first: null, on: null, closed: true, retry: 0, pt: null,
  open(first, on) {
    this.close(); this.first = first; this.on = on; this.closed = false; this.retry = 0; this.conn();
  },
  conn() {
    if (this.closed) return;
    if (location.protocol === 'file:') { this.on({ t: 'err', e: 'file' }); return; }
    let ws; try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host); } catch (e) { return this.later(); }
    this.ws = ws;
    ws.onopen = () => { this.retry = 0; netBadge(false); ws.send(JSON.stringify(typeof this.first === 'function' ? this.first() : this.first)); clearInterval(this.pt); this.pt = setInterval(() => this.send({ t: 'ping' }), 20000); };
    ws.onmessage = e => { this.heard = Date.now(); let j; try { j = JSON.parse(e.data); } catch (_) { return; } try { this.on(j); } catch (x) { rep(x); } };
    ws.onclose = () => { clearInterval(this.pt); if (this.ws === ws) { netBadge(true); this.later(); } };
    ws.onerror = () => {};
  },
  // после разворачивания окна сокет мог тихо умереть: проверяем и переподключаем сразу
  check() {
    if (this.closed) return;
    const w = this.ws;
    if (!w || w.readyState > 1) { clearTimeout(this.rt); this.retry = 0; this.conn(); return; }
    if (w.readyState !== 1) return;
    const t0 = this.last = Date.now(); this.send({ t: 'ping' }); clearTimeout(this.ck);
    this.ck = setTimeout(() => { if (this.ws === w && !(this.heard > t0)) { try { w.onclose = null; w.close(); } catch (e) {} this.ws = null; clearTimeout(this.rt); this.retry = 0; netBadge(true); this.conn(); } }, 2500);
  },
  later() { if (this.closed) return; clearTimeout(this.rt); this.rt = setTimeout(() => this.conn(), Math.min(4000, 250 + this.retry++ * 600)); },
  send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
  close() { this.closed = true; clearTimeout(this.rt); clearInterval(this.pt); const w = this.ws; this.ws = null; if (w) try { w.onclose = null; w.close(); } catch (e) {} netBadge(false); }
};
function netBadge(v) { $('#net').hidden = !(v && S && S.role !== 'local' && !$('#gw').hidden); }

// ---------- сессия ----------
let S = null, gidC = 0;
const seatsPub = () => S.seats.map(o => ({ name: cleanName(o.name), ava: safeAva(o.ava, o.name), kind: o.kind === 'peer' ? 'human' : o.kind === 'me' ? 'human' : o.kind, off: !!o.off }));
function botOcc(i) { return { kind: 'bot', name: BN[i % BN.length], ava: BA[i % BA.length] }; }
function meOcc() { return { kind: 'me', name: P.name, ava: myAva() }; }
function newSession(role, mode) {
  endSession();
  const n = MODES[mode].n;
  S = { role, mode, n, seats: [], me: 0, G: null, V: null, gid: 0, seen: new Set(), prevHand: new Set(), prevV: null, sel: new Set(), ready: new Set(), dt: null, counted: false, started: false, code: null };
  return S;
}
function endSession(keepNet) {
  if (S) { clearTimeout(S.dt); }
  if (!keepNet) Net.close();
  S = null; ss.set('bk_room', null); ownLook(); rxUI();
}

// ---- локальная игра с ботами ----
function startLocal(mode) {
  newSession('local', mode);
  S.seats = [meOcc()]; const bo = Math.floor(Math.random() * 8); for (let i = 1; i < S.n; i++) S.seats.push(botOcc(i + bo));
  const used = new Set(); S.seats.forEach((o, i) => { if (i) { while (used.has(o.name)) o.name = BN[Math.floor(Math.random() * BN.length)]; used.add(o.name); } });
  S.started = true; newGame(); scr('game'); fit();
}
function newGame() {
  const cf = S.cfg || { thr: ST.thr, redeal: ST.redeal, clock: 0 };
  S.clk = S.seats.map(() => (cf.clock || 0) * 1000); S.clkRun = null; clearTimeout(S.ct);
  S.gid = ++gidC + Date.now() % 100000; S.counted = false; S.crd = null; S.ready = new Set(); S.sel = new Set(); S.seen = new Set(); S.prevHand = new Set(); S.prevV = null;
  const s0 = S, gid0 = S.gid, begin = seed => {
    if (S !== s0 || S.gid !== gid0 || S.G) return;
    // онлайн-партия: раздачи идут от seed, который выдал сервер, чтобы сервер мог повторить партию и проверить итог
    S.G = new Engine.Game({ mode: S.mode, thr: cf.thr, redeal: cf.redeal, rng: seed != null ? Engine.prng(seed) : undefined, brng: Math.random }); S.G.level = ST.lv;
    S.lg = []; S.seed = seed;
    S.G.startRound(); pushAll(); drive();
  };
  S.G = null;
  if (S.role === 'host' && S.code && Acct.on()) { S.seedCb = begin; sendGs(); setTimeout(() => { if (S === s0 && S.seedCb === begin) { S.seedCb = null; begin(null); } }, 2500); }
  else begin(null);
}
const lg = e => { if (S && S.lg) S.lg.push(e); };
// партия на сервере: игроки (и хозяин тоже) только отправляют действия и получают свой вид
const viaSrv = () => !!(S && (S.role === 'guest' || S.srv));
const gsend = m => Net.send(S.role === 'host' ? { t: 'act', m } : { t: 'm', m });
function pushAll() {
  if (!S || !S.G) return;
  S.seats.forEach((o, i) => {
    if (o.kind === 'me') gotView(withClock(S.G.view(i)));
    else if (o.kind === 'peer' && !o.off) Net.send({ t: 'to', id: o.id, m: { t: 'v', v: withClock(S.G.view(i)), g: S.gid } });
  });
}
// ---- время на ход: кольцо вокруг аватара тающей дугой ----
setInterval(() => {
  const mt = S && S.mt; if (!mt) return; const left = Math.max(0, mt.left - (performance.now() - mt.rt));
  $$('#gw .tm').forEach(el => { if (+el.dataset.s !== mt.s) return; el.style.setProperty('--t', (100 * left / mt.all).toFixed(1) + '%'); el.classList.toggle('low', left < 10000); });
}, 200);
// ---- шахматные часы: показ ----
const fmtT = ms => { const t = Math.ceil(ms / 1000); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
setInterval(() => {
  const ck = S && S.ck; if (!ck) return; const dt = performance.now() - ck.rt;
  $$('#gw .ck').forEach(el => { const i = +el.dataset.s, ms = Math.max(0, ck.c[i] - (ck.r === i ? dt : 0)), t = fmtT(ms); if (el._t !== t) { el.textContent = t; el._t = t; } el.classList.toggle('run', ck.r === i); el.classList.toggle('low', ms < 15000); });
}, 250);
// ---- шахматные часы (ведёт хозяин стола) ----
function withClock(v) {
  if (!S.cfg || !S.cfg.clock) return v; const now = Date.now(), r = S.clkRun;
  v.ck = { c: S.clk.map((x, i) => Math.max(0, r && r.seat === i ? x - (now - r.t0) : x)), r: r ? r.seat : -1 }; return v;
}
// часы пошли: сообщаем всем, иначе таймер у игроков стоит до следующего хода
function pushClock() {
  if (!S || !S.cfg || !S.cfg.clock) return; const ck = withClock({}).ck; if (!ck) return;
  S.ck = { c: ck.c, r: ck.r, rt: performance.now() };
  S.seats.forEach(o => { if (o.kind === 'peer' && !o.off) Net.send({ t: 'to', id: o.id, m: { t: 'ck', ck } }); });
}
function clockSettle() { const r = S.clkRun; if (r) { S.clk[r.seat] = Math.max(0, S.clk[r.seat] - (Date.now() - r.t0)); S.clkRun = null; } clearTimeout(S.ct); }
function clockSync() {
  if (!S.cfg || !S.cfg.clock || !S.G) return; const G = S.G;
  const o = G.phase === 'play' ? S.seats[G.turn] : null, human = o && (o.kind === 'me' || (o.kind === 'peer' && !o.off));
  if (!human) return clockSettle();
  if (S.clkRun && S.clkRun.seat === G.turn) return;
  clockSettle(); const seat = G.turn; S.clkRun = { seat, t0: Date.now() }; const s0 = S; pushClock();
  S.ct = setTimeout(() => { if (S !== s0 || !S.G || S.G.phase !== 'play' || S.G.turn !== seat) return; clockSettle(); S.clk[seat] = 0; if (S.G.forfeit(seat)) lg(['f', seat, 'time']); pushAll(); drive(); }, Math.max(0, S.clk[seat]) + 50);
}
const humanSeats = () => S.seats.map((o, i) => (o.kind === 'me' || (o.kind === 'peer' && !o.off)) ? i : -1).filter(i => i >= 0);
function drive() {
  if (!S || !S.G || S.role === 'guest') return;
  clearTimeout(S.dt);
  if (!assetsOK()) { const s1 = S; S.dt = setTimeout(() => { if (S === s1) drive(); }, 150); return; }
  const G = S.G, ph = G.phase, s0 = S;
  clockSync(); if (G.phase === 'over') { clockSettle(); }
  const go = (f, ms) => { S.dt = tmo(() => { if (S === s0) f(); }, ms * SC); };
  if (ph === 'combo') go(() => { G.reveal(); pushAll(); drive(); }, 1600);
  else if (ph === 'resolve') go(() => { G.collect(); pushAll(); drive(); }, G.trick && G.trick.special ? 2300 : 1350);
  else if (ph === 'play') {
    const seat = G.turn, o = S.seats[seat];
    const auto = o.kind === 'bot' || (o.kind === 'peer' && o.off);
    if (auto) go(() => { if (G.phase === 'play' && G.turn === seat) { const mv = Engine.botMove(G, seat); if (G.play(seat, mv).ok) lg(['p', seat, mv.map(c => [c.s, c.r]), o.kind === 'peer' ? 'a' : 'b']); pushAll(); drive(); } }, o.kind === 'bot' ? 750 + Math.random() * 350 : 4000);
  } else if (ph === 'scored' || ph === 'over') { checkReady(); if (S.G.phase === 'scored') go(() => nextStep(true), 30000); }
}
function checkReady() {
  if (!S || S.G.phase !== 'scored') return;
  if (humanSeats().every(s => S.ready.has(s))) nextStep();
}
function nextStep() {
  if (!S || !S.G || S.G.phase !== 'scored') return;
  S.ready = new Set(); S.G.nextRound(); pushAll(); drive();
}
function hostAct(seat, m) {
  if (!S || !S.G || !m || typeof m !== 'object') return;
  const G = S.G;
  if (m.t === 'play') {
    if (!Array.isArray(m.cards)) return;
    const cards = m.cards.slice(0, 4).map(c => Array.isArray(c) ? { s: c[0] | 0, r: c[1] | 0 } : null);
    if (cards.some(c => !c)) return;
    const r = G.play(seat, cards);
    if (r.ok) { lg(['p', seat, cards.map(c => [c.s, c.r]), 'h']); pushAll(); drive(); } else if (seat === S.me) toast('Так ходить нельзя'); 
  } else if (m.t === 'surrender') { if (G.phase !== 'over') { clockSettle(); if (G.forfeit(seat, 'surrender')) lg(['f', seat, 'surrender']); pushAll(); drive(); }
  } else if (m.t === 'rematch') { (S.rm = S.rm || new Set()).add(seat); toast(nm(seat) + ' предлагает реванш'); const a = $('#again'); if (a) a.textContent = 'Реванш · просят: ' + S.rm.size;
  } else if (m.t === 'ready') { if (G.phase === 'scored') { S.ready.add(seat); checkReady(); } }
}

// ---- онлайн: хост ----
function startHostNet(mode) {
  newSession('host', mode); S.cfg = defCfg();
  S.seats = [meOcc()]; for (let i = 1; i < S.n; i++) S.seats.push({ kind: 'empty', name: 'Свободно', ava: '' });
  S.sel2 = -1; scr('lobby'); lobbyUI();
  Net.open(() => { const r = ss.get('bk_room'); return r && r.role === 'h' ? { t: 'create', code: r.code, token: r.token, initData: Acct.init(), stake: S.cfg.stake || 0 } : { t: 'create', initData: Acct.init(), stake: S.cfg.stake || 0 }; }, hostMsg);
}
function hostMsg(j) {
  if (!S || S.role !== 'host') return;
  if (j.t === 'created') { sendLook(); S.sgOK = !!j.sg; }
  if (j.t === 'gm') return gameMsg(j.m);
  if (j.t === 'seed') { if (S.seedCb && String(S.gid) === String(j.gid)) { const cb = S.seedCb; S.seedCb = null; cb(j.seed == null ? null : j.seed); } return; }
  if (j.t === 'escrow') return escrowReply(j);
  if (j.t === 'bal') return bal(j);
  if (j.t === 'settled') return settled(j);
  if (j.t === 'cr') return crMsg(j);
  if (j.t === 'err' && j.e === 'start') { toast('Не удалось начать партию'); S.started = false; S.srv = false; Net.send({ t: 'lock', v: false }); lobbyUI(); return; }
  if (j.t === 'err') { toast(j.e === 'file' ? 'Онлайн работает только с сервера' : 'Сервер занят'); if (!S.code) { endSession(); scr('home'); } return; }
  if (j.t === 'created') {
    S.code = j.code; ss.set('bk_room', { role: 'h', code: j.code, token: j.token });
    if (j.resumed) {
      const ids = new Set((j.peers || []).map(p => p.id));
      (j.peers || []).forEach(p => {
        let o = S.seats.find(x => x.id === p.id);
        if (!o && !S.started) { const i = S.seats.findIndex(x => x.kind === 'empty'); if (i >= 0) { o = S.seats[i] = { kind: 'peer', id: p.id, name: 'Гость', ava: 'g:3' }; Net.send({ t: 'to', id: p.id, m: { t: 'who' } }); } }
        if (o) o.off = !p.on;
      });
      if (!S.started) S.seats.forEach((x, i) => { if (x.kind === 'peer' && !ids.has(x.id)) S.seats[i] = { kind: 'empty', name: 'Свободно', ava: '' }; });
    }
    if (S.started && S.srv) return;
    if (S.started) { sendGo(); pushAll(); drive(); sendFin(); } else { lobbyUI(); broadcastLobby(); } return;
  }
  if (j.t === 'peer') {
    let o = S.seats.find(x => x.id === j.id);
    if (j.on) {
      if (!o) {
        const i = S.seats.findIndex(x => x.kind === 'empty');
        if (i < 0 || S.started) { Net.send({ t: 'kick', id: j.id }); return; }
        o = S.seats[i] = { kind: 'peer', id: j.id, name: 'Гость', ava: 'g:3' };
      }
      o.off = false;
      if (S.started && S.srv) { /* сервер сам вернёт игрока в партию */ } else if (S.started) { sendGo(j.id); pushAll(); drive(); } else { broadcastLobby(); autoStart(); }
    } else if (o) {
      if (!S.started) { const i = S.seats.indexOf(o); S.seats[i] = { kind: 'empty', name: 'Свободно', ava: '' }; broadcastLobby(); autoStart(); }
      else {
        o.off = true; if (j.gone) o.gone = true; const si = S.seats.indexOf(o); S.ready.delete(si);
        if (S.srv) return;
        if (j.gone && S.G && S.G.phase !== 'over') { clockSettle(); if (S.G.forfeit(si, 'left')) lg(['f', si, 'left']); pushAll(); drive(); return; }
        checkReady(); drive(); pushAll();
      }
    }
    return;
  }
  if (j.t === 'm' && j.m && typeof j.m === 'object') {
    const i = S.seats.findIndex(x => x.id === j.from); if (i < 0) return; const o = S.seats[i];
    if (j.m.t === 'hello') { o.name = cleanName(j.m.name || 'Гость'); o.ava = safeAva(j.m.ava, o.name); if (!S.started) broadcastLobby(); else if (!S.srv) sendGo(); }
    else if (S.srv) { if (j.m.t === 'rematch') { (S.rm = S.rm || new Set()).add(i); toast(nm(i) + ' предлагает реванш'); const a = $('#again'); if (a) a.textContent = 'Реванш · просят: ' + S.rm.size; } }
    else if (j.m.t === 'rx') rxHost(i, j.m.e);
    else if (S.started) hostAct(i, j.m);
  }
}
function broadcastLobby() { lobbyUI(); S.seats.forEach((o, i) => { if (o.kind === 'peer') Net.send({ t: 'to', id: o.id, m: { t: 'lob', cd: S.cd, cfg: S.cfg, mode: S.mode, code: S.code, seats: seatsPub(), you: i } }); }); }
// все места заняты людьми: короткий отсчёт и старт без лишних кнопок
function autoStart() {
  if (!S || S.role !== 'host' || S.started) return;
  const full = S.seats.length > 1 && S.seats.every(o => o.kind === 'me' || o.kind === 'peer');
  if (!full) { if (S.cd != null) { clearInterval(S.cdt); S.cd = null; broadcastLobby(); } return; }
  if (S.cd != null) return;
  S.cd = 3; broadcastLobby(); const s0 = S;
  S.cdt = setInterval(() => {
    if (S !== s0 || S.started) return clearInterval(s0.cdt);
    if (!S.seats.every(o => o.kind === 'me' || o.kind === 'peer')) { clearInterval(S.cdt); S.cd = null; broadcastLobby(); return; }
    S.cd--; if (S.cd <= 0) { clearInterval(S.cdt); S.cd = null; hostStart(); } else broadcastLobby();
  }, 1000);
}
function sendGo(only) {
  S.seats.forEach((o, i) => { if (o.kind === 'peer' && (!only || o.id === only)) Net.send({ t: 'to', id: o.id, m: { t: 'go', cfg: S.cfg, mode: S.mode, seats: seatsPub(), you: i, g: S.gid } }); });
}
// ---- ставки ----
function sendGs() {
  if (S.role !== 'host' || !S.code || !Acct.on()) return;
  const pl = S.seats.filter(o => o && (o.kind === 'me' || o.kind === 'peer')).map(o => o.kind === 'me' ? 'h' : o.id);
  const cf = S.cfg || { thr: ST.thr, redeal: ST.redeal, clock: 0 };
  Net.send({ t: 'gs', gid: String(S.gid), mode: S.mode, players: pl, thr: cf.thr, redeal: !!cf.redeal, clock: cf.clock || 0 });
}
function sendFin() {
  if (!S || S.role !== 'host' || !S.code || !S.V || S.V.phase !== 'over' || !S.V.over) return;
  const w = S.V.over.winners.map(i => S.seats[i]).filter(o => o && (o.kind === 'me' || o.kind === 'peer')).map(o => o.kind === 'me' ? 'h' : o.id);
  Net.send({ t: 'fin', winners: w, gid: String(S.gid), seats: S.seats.map(o => o.kind === 'me' ? 'h' : o.kind === 'peer' ? o.id : 'b'), log: S.lg || [] });
}
function crMsg(j) { P.cr = j.cr; S.crd = j.d; ls.set('bk_pf', P); const el = $('#crd'); if (el) el.textContent = crText(); }
const crText = () => S && S.crd != null ? ' · короны: ' + (S.crd > 0 ? '+' : '') + S.crd : '';
function withEscrow(cb) {
  if (!S.cfg || !S.cfg.stake || !Acct.on()) return cb();
  S.escCb = cb; Net.send({ t: 'escrow' });
}
function escrowReply(j) {
  const cb = S.escCb; S.escCb = null;
  if (j.ok) { if (cb) cb(); return; }
  S.cd = null; clearInterval(S.cdt);
  const names = (j.who || []).map(id => id === 'h' ? 'у вас' : 'у ' + ((S.seats.find(o => o.id === id) || {}).name || 'игрока')).join(', ');
  toast(j.why === 'coins' ? 'Не хватает монет ' + names : 'Ставки доступны только игрокам из Telegram');
  broadcastLobby();
}
function bal(j) { P.coins = j.coins + (P.pend || 0); ls.set('bk_pf', P); const ce = document.querySelector('#coinN'); if (ce) ce.textContent = P.coins.toLocaleString('ru-RU'); }
function settled(j) {
  bal(j); S.settle = { net: j.net }; const el = $('#stk'); if (el) el.innerHTML = stkText();
}
const stkText = () => S && S.settle ? 'Ставка: ' + (S.settle.net > 0 ? '+' : '') + S.settle.net + CI : 'Расчёт ставки…';
function hostStart() {
  if (S.starting) return; S.starting = true; const s0 = S;
  withEscrow(() => { if (S !== s0) return; S.starting = false; doStart(); });
  setTimeout(() => { if (S === s0) S.starting = false; }, 4000);
}
function doStart() {
  for (let i = 0; i < S.n; i++) if (S.seats[i].kind === 'empty') S.seats[i] = botOcc(i + 2);
  const nm = new Set(); S.seats.forEach(o => { if (o.kind === 'bot') { while (nm.has(o.name) || S.seats.some(x => x !== o && x.name === o.name)) o.name = BN[Math.floor(Math.random() * BN.length)]; nm.add(o.name); } });
  S.me = S.seats.findIndex(o => o.kind === 'me');
  S.started = true; S.cd = null; clearInterval(S.cdt); Net.send({ t: 'lock', v: true });
  if (S.sgOK) { S.srv = true; srvStart(); return; }
  newGame(); sendGo(); pushAll(); scr('game'); fit();
}
// партию ведёт сервер: отправляем состав стола и настройки, дальше только получаем виды
function srvStart() {
  S.gid = ++gidC + Date.now() % 100000; S.counted = false; S.crd = null; S.settle = null; S.rm = null; S.escBusy = false;
  const cf = S.cfg || { thr: ST.thr, redeal: ST.redeal, clock: 0 };
  const seats = S.seats.map(o => o.kind === 'me' ? { id: 'h', name: cleanName(P.name), ava: myAva() } : (o.kind === 'peer' && !o.gone) ? { id: o.id, name: cleanName(o.name), ava: safeAva(o.ava, o.name) } : { kind: 'bot', name: cleanName(o.name), ava: safeAva(o.ava, o.name) });
  Net.send({ t: 'start', mode: S.mode, gid: String(S.gid), cfg: { thr: cf.thr, redeal: !!cf.redeal, clock: cf.clock || 0, lv: ST.lv }, seats });
}

// ---- онлайн: гость ----
function startGuest(code) {
  const prev = ss.get('bk_room');
  newSession('guest', 'duel'); S.code = code; S.n = 2;
  scr('lobby'); $('#lbM').textContent = 'Подключение…'; $('#lbS').innerHTML = ''; $('#lbGo').hidden = true; $('#lbShare').hidden = true; $('#lbH').textContent = '';
  let tok = prev && prev.role === 'g' && prev.code === code ? prev.token : undefined;
  const s0 = S;
  // сначала убеждаемся, что аккаунт уже есть на сервере (при первом запуске по ссылке со ставкой)
  (Acct.on() && Acct.ready ? Promise.race([Acct.ready, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).then(() => { if (S !== s0) return;
  Net.open(() => { const r = ss.get('bk_room'); if (r && r.role === 'g' && r.code === code) tok = r.token; return { t: 'join', code, token: tok, initData: Acct.init() }; }, guestMsg); });
}
function guestMsg(j) {
  if (!S || S.role !== 'guest') return;
  if (j.t === 'bal') return bal(j);
  if (j.t === 'settled') return settled(j);
  if (j.t === 'cr') return crMsg(j);
  if (j.t === 'err') {
    const t = { noroom: 'Комната не найдена или уже закрыта', locked: 'Игра уже началась', full: 'В комнате нет мест', coins: 'Не хватает монет для ставки ' + (j.stake || ''), auth: 'Стол со ставкой доступен только в Telegram', file: 'Онлайн работает только с сервера' }[j.e] || 'Не удалось войти';
    endSession(); scr('join'); $('#jc').textContent = location.hash.slice(3); $('#jm').textContent = t; return;
  }
  if (j.t === 'look') { S.look = j; return lookApply(); }
  if (j.t === 'joined') { S.look = j.look || null; lookApply(); ss.set('bk_room', { role: 'g', code: S.code, token: j.token }); Net.send({ t: 'm', m: { t: 'hello', name: P.name, ava: myAva() } }); if (!j.hostOn) $('#lbM').textContent = 'Хост переподключается…'; return; }
  if (j.t === 'closed') { const w = j.why; endSession(); scr('home'); toast(w === 'kick' ? 'Вас исключили' : 'Комната закрыта'); return; }
  if (j.t === 'host') { if (!j.on) toast('Хост потерял связь…'); return; }
  if (j.t !== 'm' || !j.m) return;
  const m = j.m;
  if (m.t === 'who') { Net.send({ t: 'm', m: { t: 'hello', name: P.name, ava: myAva() } }); return; }
  if (m.t === 'lob') { if (m.cfg) S.cfg = m.cfg; S.cd = m.cd == null ? null : m.cd; S.mode = m.mode; S.n = MODES[m.mode] ? MODES[m.mode].n : 2; S.seats = (m.seats || []).map(o => ({ ...o, name: cleanName(o.name), ava: o.ava ? safeAva(o.ava, o.name) : '' })); S.me = m.you; S.started = false; lobbyUI(); if ($('#gw').hidden) scr('lobby'); }
  else gameMsg(m);
}
// сообщения партии: от сервера приходят и гостю, и хозяину
function gameMsg(m) {
  if (!S || !m) return;
  if (m.t === 'go') { if (m.cfg) S.cfg = { ...(S.cfg || {}), ...m.cfg }; S.mode = m.mode; S.n = MODES[m.mode].n; if (S.role === 'guest') S.seats = (m.seats || []).map(o => ({ ...o, name: cleanName(o.name), ava: o.ava ? safeAva(o.ava, o.name) : '' })); S.me = m.you; S.started = true; if (S.role === 'host') S.srv = true; if ($('#gw').hidden) { scr('game'); fit(); } }
  else if (m.t === 'rx') rxShow(m.s, m.e);
  else if (m.t === 'ck') { if (m.ck) S.ck = { c: m.ck.c, r: m.ck.r, rt: performance.now() }; }
  else if (m.t === 'v') { if (S.gid !== m.g) { S.gid = m.g; S.seen = new Set(); S.prevHand = new Set(); S.prevV = null; S.sel = new Set(); S.counted = false; S.crd = null; } if ($('#gw').hidden) { scr('game'); fit(); } gotView(m.v); }
}

// ---------- лобби ----------
function lobbyUI() {
  if (!S) return;
  const host = S.role === 'host';
  $('#lbM').textContent = MODES[S.mode].name; $('#lbC').textContent = S.code || '';
  $('#lbShare').hidden = !host; $('#lbGo').hidden = !host; $('#lbFr').hidden = !host || !Acct.on();
  const teams = S.mode === 'teams';
  $('#lbS').innerHTML = S.seats.map((o, i) => {
    const e = o.kind === 'empty';
    return `<button class="seat${e ? ' empty' : ''} ${teams ? 't' + (i % 2) : ''}${S.sel2 === i ? ' sel' : ''}" data-i="${i}">${e ? '<span class="avw"><span class="av"><svg class="cr" viewBox="0 0 24 24"><use href="#st8"/></svg></span></span>' : avH(o.ava)}<span style="min-width:0"><div class="nm">${esc(o.name)}${i === S.me || o.kind === 'me' ? ' (вы)' : ''}</div><div class="sb">${e ? 'ждём друга' : o.kind === 'bot' ? 'бот' : 'игрок'}${teams ? ' · ' + (i % 2 ? 'команда Б' : 'команда А') : ''}</div></span></button>`;
  }).join('');
  cfgUI();
  $('#lbH').textContent = S.cd != null ? 'Все в сборе. Игра начнётся через ' + S.cd + '…' : host ? (teams ? 'Напарники сидят напротив: места 1 и 3 — команда А, 2 и 4 — команда Б. Коснитесь двух мест, чтобы поменять.' : 'Свободные места займут боты. Коснитесь двух мест, чтобы поменять.') : 'Ждём, пока хозяин начнёт игру…';
  $('#lbGo').disabled = !host || !S.code;
}
function cfgUI() {
  const el = $('#lbCfg'), c = S.cfg; if (!el || !c) return; const host = S.role === 'host';
  const row = (k, t, opts) => `<div class="cr2"><label>${t}</label><div class="chips">${opts.map(([v, l]) => `<button data-k="${k}" data-v="${v}" class="${String(c[k]) === String(v) ? 'on' : ''}"${host ? '' : ' disabled'}>${l}</button>`).join('')}</div></div>`;
  const h = row('thr', 'Играть до штрафных', [[6, '6'], [8, '8'], [12, '12']]) + row('clock', 'Скорость игры', [[120, '<b>Быстрая</b><small>2 мин</small>'], [300, '<b>Долгая</b><small>5 мин</small>'], [0, '<b>Без часов</b><small>без лимита</small>']]) + row('redeal', 'Пересдача при комбинации на раздаче', [[true, 'Да'], [false, 'Нет']]) + (Acct.on() ? row('stake', 'Ставка с каждого игрока, монет', [[0, 'Без'], [50, CI + '50'], [100, CI + '100'], [500, CI + '500'], [1000, CI + '1000']]) : '');
  const hu = S.seats.filter(o => o.kind === 'me' || o.kind === 'peer').length, ph = c.stake ? `<p class="hint" style="margin:6px 0 0">Ставка ${c.stake}${CI} · победитель получает банк ${c.stake * Math.max(2, hu)}. Монеты виртуальные, у них нет денежной стоимости.</p>` : '';
  setH(el, h + ph + (c.clock ? '<p class="hint" style="margin:6px 0 0">Часы у каждого игрока свои и идут только на его ходу. Время вышло — игрок проигрывает партию.</p>' : ''));
}
$('#lbCfg').onclick = e => {
  const b = e.target.closest('button[data-k]'); if (!b || !S || S.role !== 'host' || S.started) return;
  const k = b.dataset.k; let v = b.dataset.v; v = v === 'true' ? true : v === 'false' ? false : +v; S.cfg[k] = v;
  if (k === 'stake') { if (v > P.coins) { S.cfg.stake = 0; return toast('Не хватает монет для такой ставки'); } Net.send({ t: 'cfg', stake: v }); } else if (k === 'thr') ST.thr = v; else if (k === 'redeal') ST.redeal = v; else if (k === 'clock') ST.clk = v; savS(); broadcastLobby();
};
$('#lbS').onclick = e => {
  const b = e.target.closest('[data-i]'); if (!b || !S || S.role !== 'host') return; const i = +b.dataset.i;
  if (S.sel2 == null || S.sel2 < 0) S.sel2 = i; else { const a = S.sel2; S.sel2 = -1; if (a !== i) { [S.seats[a], S.seats[i]] = [S.seats[i], S.seats[a]]; S.me = S.seats.findIndex(o => o.kind === 'me'); broadcastLobby(); } }
  lobbyUI();
};
$('#lbGo').onclick = () => S && S.role === 'host' && hostStart();
$('#lbBack').onclick = () => { if (S && S.role === 'guest') Net.send({ t: 'leave' }); if (S && S.role === 'host') Net.send({ t: 'close' }); endSession(); history.replaceState(null, '', location.pathname); scr('home'); homeUI(); };
$('#lbShare').onclick = () => shareRich('room', S.code, lbShareLink);
async function lbShareLink() {
  const url = TG ? TG_LINK + '?startapp=' + S.code : location.origin + location.pathname + '#r=' + S.code, text = 'Сыграем в Бур-козёл? Заходи: ';
  if (TG) { tg(w => w.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text))); return; }
  try { if (navigator.share) { await navigator.share({ title: 'Бур-козёл', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('Ссылка скопирована'); } catch (e) { prompt('Скопируйте ссылку', url); }
}

// ---------- отрисовка игры ----------
const posOf = s => POS[S.n][(s - S.me + S.n) % S.n];
const entOf = s => S.mode === 'teams' ? s % 2 : s;
const nameOf = s => (S.seats[s] && S.seats[s].name) || '—';
const nm = s => s === S.me ? 'Вы' : nameOf(s);
function gotView(v) {
  if (!assetsOK()) { const s0 = S; s0.pendV = v; if (!s0.pendW) { s0.pendW = 1; needAssets(() => { s0.pendW = 0; if (S === s0 && s0.pendV) { const pv2 = s0.pendV; s0.pendV = null; gotView(pv2); } }); } return; }
  const pv = S.V; S.V = v; S.me = v.me; S.ck = v.ck ? { c: v.ck.c, r: v.ck.r, rt: performance.now() } : null; S.mt = v.mt ? { s: v.mt.s, left: v.mt.left, all: v.mt.all, rt: performance.now() } : null;
  // эффекты "сбор взятки": было на столе, теперь нет
  let sweep = null;
  if (pv && pv.trick && (!v.trick || v.round !== pv.round || trickId(pv) !== trickId(v)) && pv.trick.winner != null && v.phase !== 'new') sweep = { from: $('#pit').innerHTML, to: pv.trick.winner };
  if (v.phase === 'over' && !S.counted) { S.counted = true; const k = P.st[S.mode] || (P.st[S.mode] = { g: 0, w: 0 }); k.g++; const won = v.over && v.over.winners.includes(v.me); if (won) k.w++; const stk = S.cfg && S.cfg.stake > 0; const liveG = (S.role === 'host' || S.role === 'guest') && humanN() >= 2, bx = ST.lv === 'master' ? 15 : ST.lv === 'normal' ? 10 : 5, xpG = liveG ? (won ? 20 : 5) : (won ? bx : 2); const quit = !won && v.over && ['surrender', 'left', 'time'].includes(v.over.why) && (v.over.losers || []).includes(v.me); S.reward = quit ? [0, 0] : (stk || liveG) ? [0, xpG] : won ? [100, xpG] : [20, xpG]; P.coins += S.reward[0]; if (Acct.on()) P.pend = (P.pend || 0) + S.reward[0]; P.xp += S.reward[1]; savP(); if (S.role === 'host' && !S.srv) sendFin(); dqGame(won); }
  render(v, sweep);

}
const trickId = v => v.round + ':' + v.tk.reduce((a, b) => a + b, 0);
function panel(s, pos, v) {
  const o = S.seats[s] || { name: '?', ava: '' }, e = entOf(s), pn = v.pen[e];
  const out = !v.alive[s], turn = v.phase === 'play' && v.turn === s;
  const cc = `<b class="bdg"><span>${v.hc[s]}</span><img src="ui/card_icon.webp" alt=""></b>`;
  const team = S.mode === 'teams' ? ' t' + (s % 2) : '';
  const me = s === S.me;
  const label = S.mode === 'teams' ? (me ? 'Вы' : (s === (S.me + 2) % 4 ? 'Партнёр' : nameOf(s))) : (me ? 'Вы' : nameOf(s));
  const pct = Math.min(100, 100 * pn / v.thr);
  return `<div class="pn${team}${turn ? ' turn' : ''}${out ? ' out' : ''}${me ? ' me' : ''}" aria-label="${esc(label)}: штраф ${pn} из ${v.thr}"><div class="rg" style="--p:${pct}%">${avH(o.ava)}${turn && v.mt && v.mt.s === s ? `<i class="tm" data-s="${s}"></i>` : ''}</div>${v.ck && o.kind !== 'bot' && !out ? `<i class="ck" data-s="${s}"></i>` : ''}${me ? '' : `<div class="nm">${esc(label)}${o.off ? ' ⚠' : ''}</div><div class="cc">${out ? '<span class="ou">выбыл</span>' : cc}</div>`}</div>`;
}
function laneH(p, v, isNew, win) {
  const pos = posOf(p.seat), cards = p.cards ? p.cards.map(c => Art.card(c[0], c[1], { tr: c[0] === v.trump })) : Array.from({ length: p.n }, () => Art.back());
  const tag = win ? `<div class="tag">${v.trick.special ? esc(CNAME[v.trick.kind]).toUpperCase() : 'БЕРЁТ'}</div>` : '';
  const [x, y] = LANE[pos];
  return `<div class="lane ${pos}${p.beat ? '' : ' nb'}${win ? ' win' : ''}" data-pos="${pos}" data-new="${isNew ? 1 : 0}" style="left:${x}px;top:${y}px">${cards.map(c => `<div class="pc">${c}</div>`).join('')}${tag}</div>`;
}
const setH = (el, h) => { if (el._h !== h) { el.innerHTML = h; el._h = h; } };
function render(v, sweep) {
  const n = v.n, ps = POS[n];
  // панели
  const put = (id, pos, x, y) => { const el = $(id); const s = (pos == null) ? -1 : [...Array(n).keys()].find(q => posOf(q) === pos); const css = `left:${x}px;top:${y}px`; if (el._c !== css) { el.style.cssText = css; el._c = css; } setH(el, s >= 0 ? panel(s, pos, v) : ''); };
  put('#pTop', ps.includes('top') ? 'top' : null, 143, 72); put('#pL', ps.includes('left') ? 'left' : null, 24, 140); put('#pR', ps.includes('right') ? 'right' : null, 262, 140); put('#pMe', 'bottom', 143, 466);
  // козырь и колода
  const tr = v.tc ? Art.card(v.tc[0], v.tc[1], { tr: 1 }) : '';
  setH($('#tr'), (v.dk > 0 ? `<div class="tcd">${tr}</div><div class="dk">${Art.back()}<div class="cnt">${v.dk}</div></div>` : '') + `<div class="tl">${Art.pip(v.trump)}<span>КОЗЫРЬ</span></div>`);
  $('#live').hidden = !(S && S.role !== 'local'); $('#sur').hidden = v.phase === 'over';
  const STK = !!(S.cfg && S.cfg.stake);
  setH($('#inf'), `<svg class="arc" viewBox="0 0 234 62"><defs><path id="arcp" d="M 38 33 Q 117 14 196 33"/></defs><text${STK ? ' class="t1"' : ''}><textPath href="#arcp" startOffset="50%" text-anchor="middle">Партия ${v.round}${v.eggs ? ` ×${2 ** v.eggs}` : ''}${STK ? ` · ${S.cfg.stake} монет` : ''}</textPath></text></svg>`);
  // стол
  const t = v.trick, tid = trickId(v);
  let ph = '';
  if (t) t.plays.forEach(p => { const id = tid + ':' + p.seat; const isNew = !S.seen.has(id); S.seen.add(id); ph += laneH(p, v, isNew, t.winner != null && p.seat === t.winner); });
  const psig = t ? v.trump + '|' + (t.kind || '') + '|' + t.plays.map(p => p.seat + ':' + (p.cards ? p.cards.map(c => c[0] * 9 + c[1]).join('.') : p.n) + ':' + (p.beat ? 1 : 0) + (t.winner === p.seat ? 'w' : '')).join('|') : '';
  const pitNew = $('#pit')._sig !== psig; if (pitNew) { $('#pit').innerHTML = ph; $('#pit')._sig = psig; }
  if (pitNew) $$('#pit .lane[data-new="1"]').forEach(l => { const [dx, dy] = OFF[l.dataset.pos]; [...l.querySelectorAll('.pc')].forEach((c, i) => c.animate([{ transform: `translate(${dx}px,${dy}px) scale(.8) rotate(${dx ? 0 : (i % 2 ? 8 : -8)}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420 + i * 60, easing: 'cubic-bezier(.2,.85,.25,1)', fill: 'backwards' })); });
  if (sweep) {
    const sw = $('#sw'); sw.innerHTML = sweep.from; const [dx, dy] = OFF[posOf(sweep.to)];
    sw.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(.55)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.5,0,.8,.4)' }).onfinish = () => { sw.innerHTML = ''; };
  }
  // рука
  const hand = v.hand.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const keys = new Set(hand.map(c => c[0] * 9 + c[1]));
  S.sel = new Set([...S.sel].filter(k => keys.has(k)));
  const hd = $('#hand');
  [...hd.children].forEach(b => { if (!keys.has(+b.dataset.k) || b._t !== v.trump) b.remove(); });
  const ex = new Map([...hd.children].map(b => [+b.dataset.k, b])), nw = [];
  hand.forEach((c, i) => {
    const k = c[0] * 9 + c[1], m = i - (hand.length - 1) / 2, rr = (m * 3.2).toFixed(1), yy = (m * m * 2.2).toFixed(1);
    let b = ex.get(k), fresh = false;
    if (!b) { const tp = document.createElement('template'); tp.innerHTML = `<button class="hc" data-k="${k}" aria-label="${Art.RL[c[1]]}${Art.SU[c[0]]}">${Art.card(c[0], c[1], { tr: c[0] === v.trump })}</button>`; b = tp.content.firstChild; b._t = v.trump; fresh = !S.prevHand.has(k); }
    const st = `--r:${rr}deg;--y:${yy}px`; if (b._st !== st) { b.style.cssText = st; b._st = st; }
    b._r = rr; b._y = yy;
    if (hd.children[i] !== b) hd.insertBefore(b, hd.children[i] || null);
    b.classList.toggle('on', S.sel.has(k));
    if (fresh) nw.push(b);
  });
  nw.forEach((el, i) => el.animate([{ transform: 'translate(-200px,-300px) rotate(-25deg) scale(.5)', opacity: 0 }, { transform: `translateY(${el._y}px) rotate(${el._r}deg)`, opacity: 1 }], { duration: 520, delay: i * 90, easing: 'cubic-bezier(.2,.85,.25,1)', fill: 'backwards' }));
  S.prevHand = keys;
  // статус и кнопка
  const my = v.phase === 'play' && v.turn === v.me && v.alive[v.me];
  let msg = '';
  if (v.phase === 'play') msg = my ? (v.trick ? `Отбейте: ${v.trick.need} ${v.trick.need === 1 ? 'картой' : 'картами'}` : 'Ваш ход') : `Ходит ${nameOf(v.turn)}…`;
  else if (v.phase === 'combo') msg = 'Комбинация!'; else if (v.phase === 'resolve' && t) msg = `Берёт ${nm(t.winner)}`;
  if (!v.alive[v.me] && v.phase !== 'over') msg = 'Вы выбыли — наблюдаете за игрой';
  $('#msg').textContent = msg; $('#msg').classList.toggle('my', !!my);
  const act = $('#act'); act.textContent = my ? (v.trick ? 'Отбить' : 'Ходить') : 'Ждите хода'; act.disabled = !my || !S.sel.size; act.classList.toggle('go', !!my); rxUI(v);
  // комбо-баннер
  const bn = $('#bn'), cbk = v.phase === 'combo' && v.cb ? v.cb : (v.phase === 'resolve' && t && t.special ? { kind: t.kind, winner: t.winner, multi: false } : null);
  if (v.phase === 'combo' && v.cb && v.cb.winner === v.me && S.cqR !== v.round) { S.cqR = v.round; dqEv('combo', 1, v.cb.kind); }
  if (cbk) { bn.hidden = false; bn.innerHTML = `<div><b class="gold">${esc(CNAME[cbk.kind])}!</b><span>${esc(nm(cbk.winner))}${cbk.multi ? ' · старшая комбинация' : ''}</span></div>`; } else bn.hidden = true;
  // оверлеи
  if (v.phase === 'scored') summary(v); else if (v.phase === 'over') finale(v); else if ($('#md').dataset.k === 'sum' || $('#md').dataset.k === 'fin') closeM();
  S.prevV = v;
}
$('#hand').onclick = e => {
  const b = e.target.closest('.hc'); if (!b || !S || !S.V) return; const k = +b.dataset.k, v = S.V;
  if (S.sel.has(k)) S.sel.delete(k);
  else {
    const first = [...S.sel][0];
    if (!v.trick && first != null && Math.floor(first / 9) !== Math.floor(k / 9)) S.sel = new Set();
    if (v.trick && S.sel.size >= v.trick.need) { const f = [...S.sel][0]; S.sel.delete(f); }
    if (S.sel.size >= 4) return;
    S.sel.add(k);
  }
  render(S.V, null);
};
$('#act').onclick = () => {
  const v = S && S.V; if (!v || v.phase !== 'play' || v.turn !== v.me || !S.sel.size) return;
  const cards = [...S.sel].map(k => [Math.floor(k / 9), k % 9]);
  if (!v.trick && cards.some(c => c[0] !== cards[0][0])) return toast('Ходить можно картами одной масти');
  if (v.trick && cards.length !== v.trick.need) return toast(`Нужно карт: ${v.trick.need}`);
  S.sel = new Set();
  if (viaSrv()) { gsend({ t: 'play', cards }); $('#act').disabled = true; }
  else hostAct(S.me, { t: 'play', cards });
};

// ---------- итоги ----------
function entName(e, v) { const ss = S.mode === 'teams' ? [e, e + 2] : [e]; return ss.map(nm).join(' + '); }
function summary(v) {
  const m = $('#md'); if (m.dataset.k === 'sum' && m.dataset.r === String(v.round) + ':' + v.phase) { updReady(); return; }
  const sm = v.sum; const rows = sm.ents.map(e => `<div class="sr"><div class="srn">${esc(entName(e, v))}</div><div class="src"><div><i>Очки</i><b>${sm.P[e]}</b></div><div><i>Штраф</i><b>${sm.egg ? '—' : '+' + sm.add[e]}</b></div><div class="tot"><i>Всего</i><b>${sm.pen[e]}</b></div></div></div>`).join('');
  const notes = (sm.egg ? `<p style="text-align:center;color:var(--gold2)">Яйца! Штрафы следующей партии ×${2 ** v.eggs}</p>` : '') + (sm.burnt ? '<p style="text-align:center;color:var(--gold2)">Яйца сгорели</p>' : '') + (sm.mult > 1 ? `<p style="text-align:center;color:var(--gold2)">Штраф умножен ×${sm.mult}</p>` : '') + (sm.out.length ? `<p style="text-align:center;color:#f0a0a0">Выбывает: ${sm.out.map(e => esc(nm(e))).join(', ')}</p>` : '');
  const lbl = v.over ? 'Итоги' : 'Дальше';
  openM(`<div class="sheet"><h2 class="gold">Партия ${v.round}</h2><div class="srs">${rows}</div>${notes}<button class="btn g" id="nxt" style="width:100%;margin-top:14px">${lbl}</button><div class="hint" id="rdy"></div></div>`, 'sum');
  m.dataset.r = String(v.round) + ':' + v.phase;
  $('#nxt').onclick = () => { $('#nxt').disabled = true; if (viaSrv()) gsend({ t: 'ready' }); else { S.ready.add(S.me); checkReady(); updReady(); } };
}
function updReady() { const r = $('#rdy'); if (!r || !S) return; if (!viaSrv()) { const h = humanSeats(), k = h.filter(s => S.ready.has(s)).length; r.textContent = S.ready.has(S.me) && h.length > 1 ? `Готовы: ${k} из ${h.length}` : ''; } }
function finale(v) {
  const m = $('#md'); if (m.dataset.k === 'fin') return; S.lastFin = v;
  const win = v.over && v.over.winners.includes(v.me);
  const names = v.over ? v.over.winners.map(nm).join(' + ') : '';
  const lo = v.over ? esc(v.over.losers.map(nm).join(' + ')) : '', why = v.over && v.over.why ? `<p style="color:#f0a0a0;margin:0 0 6px">${{ time: 'Время хода истекло: ', left: 'Покинул стол: ', surrender: 'Сдался: ' }[v.over.why] || ''}${lo}</p>` : '';
  openM(`<div class="sheet" style="text-align:center"><div class="big gold">${win ? 'Победа!' : 'Поражение'}</div>${why}<p style="color:var(--mut);margin:0 0 6px">Победитель: ${esc(names)}</p><div class="fin${win ? '' : ' lose'}"><i></i></div>` +
    `<p style="color:var(--gold2);margin:0 0 10px">${S.cfg && S.cfg.stake ? `<span id="stk">${stkText()}</span>` : `+${S.reward ? S.reward[0] : 0}${CI}`} · +${S.reward ? S.reward[1] : 0} опыта<span id="crd">${crText()}</span></p>` + (S.role === 'guest' ? '<button class="btn g" id="rmq" style="width:100%;margin-bottom:10px">Реванш?</button>' : `<button class="btn g" id="again" style="width:100%;margin-bottom:10px">${S.code ? 'Реванш' : 'Играть ещё'}</button>`) + '<button class="btn o" id="tomenu" style="width:100%">В меню</button></div>', 'fin');
  const a = $('#again'); if (a) { if (S.rm && S.rm.size) a.textContent = 'Реванш · просят: ' + S.rm.size; a.onclick = () => { if (S.escBusy) return; S.escBusy = true; const s0 = S; withEscrow(() => { S.escBusy = false; S.rm = null; S.settle = null; closeM(); if (S.srv) srvStart(); else { newGame(); sendGo(); pushAll(); } }); setTimeout(() => { if (S === s0) S.escBusy = false; }, 4000); }; }
  const rq = $('#rmq'); if (rq) rq.onclick = () => { Net.send({ t: 'm', m: { t: 'rematch' } }); rq.disabled = true; rq.textContent = 'Реванш предложен'; };
  $('#tomenu').onclick = leave;
  if (S.code && Acct.on()) { const h = document.createElement('button'); h.className = 'btn o'; h.style.cssText = 'width:100%;margin-top:10px'; h.textContent = 'Игроки за столом: в друзья'; h.onclick = () => friendsM('recent', null, 'fin'); $('#tomenu').after(h); }
}
function leave() {
  if (S && S.role === 'guest') Net.send({ t: 'leave' }); if (S && S.role === 'host') Net.send({ t: 'close' });
  endSession(); history.replaceState(null, '', location.pathname); scr('home'); homeUI();
}

// ---------- модальные окна ----------
function openM(h, k) { const m = $('#md'); m.innerHTML = `<div class="modal">${h}</div>`; m.dataset.k = k || ''; m.dataset.r = ''; }
function closeM() { const m = $('#md'); m.innerHTML = ''; m.dataset.k = ''; m.dataset.r = ''; }
function growM(back) {
  const L = [2, 5, 10, 15, 20].map(n => `<tr><td>Уровень ${n}</td><td>${xpFor(n).toLocaleString('ru-RU')}</td></tr>`).join('');
  openM(`<div class="sheet gr"><h2 class="gold">Как расти</h2>
  <h4>Короны</h4><p>Короны показывают место в рейтинге. Они считаются только в играх, где за столом есть другие живые игроки. С ботами короны не меняются.</p>
  <table class="tbl"><tr><th>Режим</th><th>Победа</th><th>Поражение</th></tr><tr><td>Дуэль 1×1</td><td>+1</td><td>−1</td></tr><tr><td>Втроём</td><td>+3</td><td>−1 каждому</td></tr><tr><td>Парами 2×2</td><td>+2 каждому</td><td>−2 каждому</td></tr></table>
  <p>Короны не уходят ниже нуля. Выход из партии, сдача и вылет по времени считаются поражением.</p>
  <h4>Опыт и уровень</h4>
  <table class="tbl"><tr><th>Игра</th><th>Победа</th><th>Поражение</th></tr><tr><td>С живыми игроками</td><td>+20</td><td>+5</td></tr><tr><td>С ботами</td><td>+5…15</td><td>+2</td></tr></table><p>Опыт за победу над ботом зависит от их сложности: лёгкий +5, обычный +10, мастер +15.</p>
  <p>Чем выше уровень, тем больше опыта нужно до следующего:</p>
  <table class="tbl"><tr><th>Уровень</th><th>Всего опыта</th></tr>${L}</table>
  <p>Звания: Новичок (1–2), Игрок (3–5), Мастер (6–9), Гроссмейстер (10 и выше).</p>
  <button class="btn g" id="grX" style="width:100%;margin-top:12px">Понятно</button></div>`, 'grow');
  $('#grX').onclick = () => back ? back() : closeM();
}
function profileM() {
  const st = Object.entries(MODES).map(([k, d]) => { const x = P.st[k] || { g: 0, w: 0 }; return `<tr><td>${d.name}</td><td>${x.g}</td><td>${x.w}</td><td>${x.g ? Math.round(100 * x.w / x.g) + '%' : '—'}</td></tr>`; }).join('');
  openM(`<div class="sheet"><h2 class="gold">Профиль</h2><label>Аватар</label><div class="avs" id="avs">${AV.map(a => `<button data-a="${a}" class="${P.ava === a ? 'on' : ''}">${avH(a)}</button>`).join('')}${P.ava.startsWith('data:') ? `<button class="on">${avH(P.ava)}</button>` : ''}</div><label class="btn o" style="width:100%">Загрузить фото<input id="pf" type="file" accept="image/*" hidden></label><label>Имя</label><input type="text" id="pn" maxlength="16" value="${esc(P.name)}"><label>Уровень и короны</label><div class="lvbox"><div class="lvh"><b>Уровень ${lvl()}</b><span><img src="ui2/crown_g.webp" alt="">${P.cr || 0}</span></div><div class="bar"><i style="width:${Math.min(100, 100 * (P.xp - xpFor(lvl())) / (xpFor(lvl() + 1) - xpFor(lvl())))}%"></i></div><small>Опыт ${P.xp} из ${xpFor(lvl() + 1)} до уровня ${lvl() + 1}</small></div><button class="btn o" id="how" style="width:100%;margin-top:8px">Как расти: короны и опыт</button><label>Статистика</label><table class="tbl"><tr><th>Режим</th><th>Игр</th><th>Побед</th><th>%</th></tr>${st}</table><button class="btn g" id="ok" style="width:100%;margin-top:16px">Готово</button></div>`, 'prof');
  $('#avs').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; P.ava = b.dataset.a; savP(); $('#avs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); const ma = $('#meAv'); if (ma) ma.innerHTML = avH(myAva()) + `<span class="lv">${lvl()}</span>`; };
  $('#pf').onchange = e => { const f = e.target.files[0]; if (!f) return; const im = new Image(), u = URL.createObjectURL(f); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), s = Math.min(im.width, im.height); x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 96, 96); P.ava = c.toDataURL('image/jpeg', .8); URL.revokeObjectURL(u); const pn0 = $('#pn') ? $('#pn').value : ''; savP(); profileM(); $('#pn').value = pn0; homeUI(); }; im.onerror = () => toast('Не удалось открыть фото'); im.src = u; };
  $('#how').onclick = () => growM(profileM);
  $('#ok').onclick = () => { P.name = cleanName($('#pn').value); savP(); closeM(); homeUI(); };
}
function settingsM() {
  const live = S && S.role !== 'local' && S.role !== 'host' ? true : false;
  openM(`<div class="sheet"><h2 class="gold">Настройки</h2>
  <label style="display:flex;gap:10px;align-items:center;text-transform:none;letter-spacing:0;font-size:14px;color:var(--ink);margin-top:14px"><input type="checkbox" id="lkc" ${ST.lk !== false ? 'checked' : ''}> Оформление стола и карт от хозяина</label><p class="hint" style="text-align:left;margin:4px 0 0">В онлайн-игре вы видите стол и рубашку карт хозяина. Если выключить, у вас всегда стандартный стол и стандартная рубашка.</p>
  <label style="display:flex;gap:10px;align-items:center;text-transform:none;letter-spacing:0;font-size:14px;color:var(--ink);margin-top:14px"><input type="checkbox" id="rxc" ${ST.rxOff ? '' : 'checked'}> Показывать реакции игроков</label><p class="hint" style="text-align:left;margin:4px 0 0">Чтобы скрыть реакции одного игрока, удерживайте его аватар за столом.</p>
  ${TG ? `<label style="display:flex;gap:10px;align-items:center;text-transform:none;letter-spacing:0;font-size:14px;color:var(--ink);margin-top:14px"><input type="checkbox" id="tgPic" ${P.tgp !== false ? 'checked' : ''}> Показывать моё фото из Telegram</label><p class="hint" style="text-align:left;margin:4px 0 0">Если выключить, вместо фото будет выбранный самоцвет. Фото видят другие игроки за столом и в рейтинге.</p>` : ''}<label>Бот</label><div class="sw" id="lvs">${[['easy', 'Лёгкий'], ['normal', 'Обычный'], ['master', 'Мастер']].map(t => `<button data-l="${t[0]}" class="${ST.lv === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
  <label>Игра до штрафных очков</label><select id="thr">${[6, 8, 12].map(x => `<option${ST.thr === x ? ' selected' : ''}>${x}</option>`).join('')}</select>
  <label style="display:flex;gap:10px;align-items:center;text-transform:none;letter-spacing:0;font-size:14px;color:var(--ink)"><input type="checkbox" id="rd" ${ST.redeal ? 'checked' : ''}> Пересдача, если на раздаче есть комбинация</label>
  <p class="hint" style="text-align:left">Правила игры применяются со следующей новой игры. В онлайне их задаёт хозяин комнаты.</p><p class="hint" style="margin:10px 0 0"><a href="privacy.html" target="_blank" rel="noopener">Конфиденциальность</a> · <a href="terms.html" target="_blank" rel="noopener">Условия</a></p><div style="display:flex;gap:8px;margin-top:10px"><button class="btn o" id="newsB" style="flex:1">📣 Новости</button><button class="btn o" id="chatB" style="flex:1">💬 Чат</button></div><button class="btn o" id="fbk" style="width:100%;margin-top:10px">Оставить отзыв</button><button class="btn g" id="ok" style="width:100%;margin-top:10px">Готово</button></div>`, 'set');
  const openTg = u => { if (TG) tg(w => w.openTelegramLink(u)); else window.open(u, '_blank', 'noopener'); };
  $('#newsB').onclick = () => openTg('https://t.me/burkozel_news'); $('#chatB').onclick = () => openTg('https://t.me/burkozel_chat');
  $('#fbk').onclick = feedbackM;
  $('#lvs').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; ST.lv = b.dataset.l; savS(); $$('#lvs button').forEach(x => x.classList.toggle('on', x === b)); };
  $('#rxc').onchange = e => { ST.rxOff = !e.target.checked; savS(); };
  $('#lkc').onchange = e => { ST.lk = e.target.checked; savS(); lookApply(); };
  const tgc = $('#tgPic'); if (tgc) tgc.onchange = () => { P.tgp = tgc.checked; savP(); homeUI(); };
  $('#ok').onclick = () => { ST.thr = +$('#thr').value; ST.redeal = $('#rd').checked; savS(); closeM(); };
}
function feedbackM() {
  openM(`<div class="sheet"><h2 class="gold">Отзыв</h2><p class="hint" style="margin:0 0 6px">Что понравилось, что неудобно, какие ошибки заметили?</p><textarea id="ft" maxlength="2000" placeholder="Ваш отзыв…"></textarea><label>Контакт (по желанию)</label><input type="text" id="fc" maxlength="100" placeholder="@telegram или телефон"><div style="display:flex;gap:10px;margin-top:16px"><button class="btn o" id="no" style="flex:1">Отмена</button><button class="btn g" id="go" style="flex:1">Отправить</button></div></div>`, 'fb');
  $('#no').onclick = closeM;
  $('#go').onclick = async () => { const text = $('#ft').value.trim(); if (!text) return toast('Напишите пару слов'); $('#go').disabled = true;
    try { const r = await fetch('/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, contact: $('#fc').value, ctx: (S ? S.mode + '/' + S.role : 'menu') + ' · ' + innerWidth + 'x' + innerHeight }) }); if (!r.ok) throw 0; closeM(); toast('Спасибо! Отзыв отправлен'); }
    catch (e) { $('#go').disabled = false; toast('Не удалось отправить, попробуйте позже'); } };
}
function gameMenuM() { openM(`<div class="sheet"><h2 class="gold">Меню</h2>${S && S.role !== 'local' && S.V && S.V.phase !== 'over' ? '<p class="hint" style="text-align:center;margin:0 0 10px">Выход со стола засчитывается как поражение.</p>' : ''}<button class="btn g" id="r1" style="width:100%;margin-bottom:10px">Продолжить</button><button class="btn o" id="r2" style="width:100%;margin-bottom:10px">Настройки</button><button class="btn o" id="r3" style="width:100%">Выйти в меню</button></div>`, 'gm'); $('#r1').onclick = closeM; $('#r2').onclick = settingsM; $('#r3').onclick = leave; }

const MD = [['duel', 'Дуэль', 'Один на один', '<circle cx="32" cy="32" r="17" fill="#0e3a30" stroke="#c9a14a" stroke-width="1.5"/><circle cx="32" cy="9" r="6" fill="#ecd08a"/><circle cx="32" cy="55" r="6" fill="#ecd08a"/>'],
  ['ffa', 'Втроём', 'Каждый сам за себя', '<circle cx="32" cy="32" r="17" fill="#0e3a30" stroke="#c9a14a" stroke-width="1.5"/><circle cx="32" cy="9" r="6" fill="#ecd08a"/><circle cx="52" cy="43" r="6" fill="#ecd08a"/><circle cx="12" cy="43" r="6" fill="#ecd08a"/>'],
  ['teams', 'Парами 2×2', 'Напарник сидит напротив', '<circle cx="32" cy="32" r="17" fill="#0e3a30" stroke="#c9a14a" stroke-width="1.5"/><circle cx="32" cy="9" r="6" fill="#ecd08a"/><circle cx="32" cy="55" r="6" fill="#ecd08a"/><circle cx="9" cy="32" r="6" fill="#b9c6dc"/><circle cx="55" cy="32" r="6" fill="#b9c6dc"/>']];
function modeM(kind) {
  const net = kind === 'net';
  openM(`<div class="sheet"><h2 class="gold">${net ? 'Игра с друзьями' : 'Игра с ботами'}</h2>${MD.map(m => `<button class="mrow" data-m="${m[0]}"><svg class="tb" viewBox="0 0 64 64">${m[3]}</svg><span><b>${m[1]}</b><small>${m[2]}${net ? ' · до ' + MODES[m[0]].n + ' игроков' : ''}</small></span></button>`).join('')}<button class="btn o" id="no" style="width:100%;margin-top:14px">Закрыть</button></div>`, 'mode');
  $('#no').onclick = closeM;
  $$('#md .mrow').forEach(b => b.onclick = () => { const m = b.dataset.m; closeM(); net ? startHostNet(m) : startLocal(m); });
}

// ---------- друзья ----------
async function friendsM(tab, data, from) {
  tab = tab || 'friends'; if (from === undefined) from = S && S.fromFr;
  if (S) S.fromFr = from;
  const back = () => { if (S) S.fromFr = null; if (from === 'fin' && S && S.lastFin) { closeM(); finale(S.lastFin); } else closeM(); };
  if (!Acct.on()) { openM('<div class="sheet"><h2 class="gold">Друзья</h2><p class="hint" style="text-align:center">Список друзей работает в Telegram: игроков знаем по их аккаунту.</p><button class="btn g" id="frNet" style="width:100%;margin-top:12px">Игра с друзьями</button><button class="btn o" id="frX" style="width:100%;margin-top:10px">Закрыть</button></div>', 'fr'); $('#frNet').onclick = () => modeM('net'); $('#frX').onclick = back; return; }
  const rowsOf = (d, tb) => {
    if (d.loading) return '<p class="hint" style="text-align:center;margin:18px 0">Загрузка…</p>';
    const list = tb === 'friends' ? d.friends : d.recent;
    const empty = tb === 'friends' ? 'Пока никого. Сыграйте онлайн за одним столом: игроки появятся во вкладке «Недавние», оттуда их можно добавить.' : 'Здесь появятся игроки, с которыми вы сядете за один стол онлайн.';
    return list.map(u => `<div class="fr"><div class="fa">${avH(u.ava)}</div><div class="fn"><b>${esc(cleanName(u.name))}</b><small>уровень ${u.lv}</small></div>` +
      (tb === 'friends' ? `<button class="fb" data-op="invite" data-id="${u.id}">Позвать</button><button class="fx" data-op="remove" data-id="${u.id}" aria-label="Удалить">✕</button>` : `<button class="fb" data-op="add" data-id="${u.id}">В друзья</button><button class="fx" data-op="hide" data-id="${u.id}" aria-label="Скрыть">✕</button>`) + '</div>').join('') || `<p class="hint" style="text-align:center;margin:18px 6px">${empty}</p>`;
  };
  const cnt = (n, t) => t + (n ? ' · ' + n : '');
  const bind = (d, tb) => {
    $$('#md .tabs2 button').forEach(b => b.onclick = () => { if (b.dataset.t !== tb) draw(d, b.dataset.t); });
    $$('#md .fr button[data-op]').forEach(b => b.onclick = async () => {
      const op = b.dataset.op, id = b.dataset.id; b.disabled = true;
      if (op === 'invite') {
        if (!(S && S.code && S.role === 'host')) { toast('Сначала создайте стол'); b.disabled = false; return modeM('net'); }
        const r = await Acct.social('invite', id, S.code); toast(r && r.ok ? 'Приглашение отправлено' : 'Не удалось отправить'); b.disabled = false; if (r) draw(r, tb); return;
      }
      const r = await Acct.social(op, id); if (!r) { toast('Нет связи с сервером'); b.disabled = false; return; }
      if (op === 'add') toast(r.ok ? 'Добавлен в друзья' : 'Не удалось добавить');
      draw(r, tb);
    });
  };
  // перерисовка на месте: окно не пересоздаётся, поэтому нет мерцания
  const draw = (d, tb) => {
    const sh = $('#md .frs');
    if (sh && $('#md').dataset.k === 'fr') {
      const tbs = $$('#md .tabs2 button'); tbs[0].textContent = d.loading ? 'Друзья' : cnt(d.friends.length, 'Друзья'); tbs[1].textContent = d.loading ? 'Недавние' : cnt(d.recent.length, 'Недавние');
      tbs.forEach(b => b.classList.toggle('on', b.dataset.t === tb)); $('#md .frl').innerHTML = rowsOf(d, tb); bind(d, tb); return;
    }
    openM(`<div class="sheet frs"><h2 class="gold">Друзья</h2><div class="tabs2"><button data-t="friends" class="${tb === 'friends' ? 'on' : ''}">${cnt(d.friends.length, 'Друзья')}</button><button data-t="recent" class="${tb === 'recent' ? 'on' : ''}">${cnt(d.recent.length, 'Недавние')}</button></div><div class="frl">${rowsOf(d, tb)}</div><button class="btn o" id="frLink" style="width:100%;margin-top:12px">Добавить в друзья</button><button class="btn g" id="frNet" style="width:100%;margin-top:10px">${from === 'fin' ? 'Назад к итогам' : 'Создать стол'}</button><button class="btn o" id="frX" style="width:100%;margin-top:10px">Закрыть</button></div>`, 'fr');
    $('#frNet').onclick = () => from === 'fin' ? back() : modeM('net'); $('#frX').onclick = back; bind(d, tb);
    $('#frLink').onclick = async () => {
      const r = await Acct.social('mylink'); if (!r || !r.code) return toast('Не удалось создать ссылку');
      shareRich('friend', r.code, () => { const url = TG_LINK + '?startapp=f_' + r.code, text = 'Добавь меня в друзья в Бур-козле: ';
        tg(w => w.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text))); });
    };
  };
  if (data) return draw(data, tab);
  draw({ friends: [], recent: [], loading: true }, tab); const stamp = $('#md').dataset.s = String(Math.random());
  const d = await Acct.social('list'); if ($('#md').dataset.s !== stamp || $('#md').dataset.k !== 'fr') return;
  if (!d) { openM('<div class="sheet"><h2 class="gold">Друзья</h2><p class="hint" style="text-align:center">Не удалось загрузить список. Проверьте связь и попробуйте ещё раз.</p><button class="btn o" id="frX" style="width:100%;margin-top:12px">Закрыть</button></div>', 'fr'); $('#frX').onclick = back; return; }
  draw(d, tab);
}
function rulesM() {
  const pc = [[0, 8, 11], [0, 7, 10], [0, 6, 4], [0, 5, 3], [0, 4, 2]];
  openM(`<div class="sheet ru"><h2 class="gold">Правила</h2>
  <p>В колоде 36 карт, у каждого по 4. Открытая карта колоды задаёт козырь. Побеждает тот, кто набирает больше очков во взятках.</p>
  <h4>Очки карт</h4><div class="pts">${pc.map(c => `<div><div class="c">${Art.card(c[0], c[1])}</div><b>${c[2]}</b></div>`).join('')}</div><p>Шестёрки, семёрки, восьмёрки и девятки очков не дают. Всего в колоде 120 очков.</p>
  <h4>Ход</h4><p>Ходящий кладёт от одной до четырёх карт одной масти. Остальные кладут столько же карт. Карта бьёт карту той же масти, если она старше, а козырь бьёт любую не козырную. Если ответ не бьёт, карты кладутся рубашкой вверх. Взятку берёт тот, чья выкладка сильнее, и ходит следующим.</p>
  <h4>Комбинации</h4><table><tr><td>Бура: четыре козыря</td><td>старшая</td></tr><tr><td>4 конца: четыре десятки или туза, есть козырь</td><td></td></tr><tr><td>Молодка: четыре карты одной не козырной масти</td><td></td></tr><tr><td>Москва: три туза, один из них козырной, четвёртая карта любая</td><td>младшая</td></tr></table><p>Бура, «4 конца» и Молодка вскрываются сразу и забирают взятку. Москва выкладывает на стол три туза (с козырным), соперник отдаёт любые три карты, взятку забирает владелец Москвы, четвёртая карта остаётся у него.</p>
  <h4>Штрафы за партию</h4><table><tr><td>60 очков и больше</td><td>0</td></tr><tr><td>31–59</td><td>2</td></tr><tr><td>1–30</td><td>4</td></tr><tr><td>0 очков, но были взятки</td><td>4</td></tr><tr><td>Ни одной взятки</td><td>6</td></tr></table>
  <p>Ничья 60:60 называется «яйца». Штрафы следующей партии удваиваются, а три яйца подряд сгорают. Игру проигрывает тот, кто первым дошёл до лимита штрафов. Втроём нужно 40 очков вместо 60, а набравший лимит выбывает. Парами очки напарников складываются.</p>
  <button class="btn g" id="ok" style="width:100%;margin-top:14px">Понятно</button></div>`, 'rules');
  $('#ok').onclick = closeM;
}
// ---------- запуск ----------
function surrenderM() {
  const v = S && S.V; if (!v || v.phase === 'over' || !S.started && S.role !== 'local') return;
  const stk = S.cfg && S.cfg.stake > 0;
  openM(`<div class="sheet" style="text-align:center"><h2 class="gold">Сдаться?</h2><p class="hint">${stk ? 'Вы проиграете партию и ставку ' + S.cfg.stake + ' монет.' : 'Партия будет засчитана как поражение.'}</p><button class="btn o" id="surY" style="width:100%;margin-top:10px">Сдаться</button><button class="btn g" id="surN" style="width:100%;margin-top:10px">Продолжить игру</button></div>`, 'sur');
  $('#surN').onclick = closeM;
  $('#surY').onclick = () => { closeM(); if (!S || !S.G && !viaSrv()) return; if (viaSrv()) gsend({ t: 'surrender' }); else hostAct(S.me, { t: 'surrender' }); };
}
$('#sur').onclick = surrenderM;
$('#meBtn').onclick = profileM;
$('#bDaily').onclick = dailyM;
$('#bTop').onclick = topM;
$('#bShop').onclick = () => { shopM(); starsPull().then(() => { if ($('#md').dataset.k === 'shop' && STARS_ON) shopM($('#md .tabs2 .on') && $('#md .tabs2 .on').dataset.t); }); };
['#bTour', '#gemB'].forEach(q => $(q).onclick = () => toast('Скоро в игре'));
$('#bInv').onclick = () => tgInvite(); $('#lbFr').onclick = () => friendsM();
$('#bQuick').onclick = () => startLocal('duel'); $('#bFriends').onclick = () => modeM('net'); $('#bFr') && ($('#bFr').onclick = () => friendsM()); $('#bBots').onclick = () => modeM('bots'); $('#bRules').onclick = rulesM;
$$('.tabs button').forEach(b => b.onclick = () => { const t = b.dataset.tab; if (t === 'friends') friendsM(); else if (t === 'shop') { shopM(); starsPull().then(() => { if ($('#md').dataset.k === 'shop' && STARS_ON) shopM($('#md .tabs2 .on') && $('#md .tabs2 .on').dataset.t); }); } else if (t === 'league') toast('Скоро в игре'); else if (t === 'set') settingsM(); else closeM(); });
$('#gMenu').onclick = gameMenuM; $('#gSet').onclick = settingsM;
$('#jgo').onclick = () => { const c = location.hash.slice(3).toUpperCase(); if (c) startGuest(c); };
$('#jmenu').onclick = () => { history.replaceState(null, '', location.pathname); scr('home'); homeUI(); };
tg(w => w.BackButton.onClick(() => { if (!$('#md').firstChild && S) { if (S.role === 'local' || $('#gw').hidden === false) gameMenuM(); else $('#lbBack').click(); } else if ($('#md').firstChild) closeM(); else $('#jmenu').click(); }));
function route() {
  if (!/^#r=/.test(location.hash) && tgStart() && !S && !route.tg) { route.tg = 1; location.hash = '#r=' + tgStart(); return; }
  const fc = tgFriend();
  if (fc && !route.fr && !/^#r=/.test(location.hash)) {
    route.fr = 1; scr('home'); homeUI();
    (Acct.ready || Promise.resolve()).then(() => Acct.social('befriend', null, fc.slice(0), { code: fc })).then(r => {
      if (r && r.ok && r.friend) { toast('Вы теперь друзья с ' + cleanName(r.friend.name)); friendsM('friends', r); } else toast('Ссылка не сработала');
    });
    return;
  }
  const m = /^#r=([A-Za-z0-9]{3,8})$/.exec(location.hash);
  // по ссылке садимся за стол сразу, без экрана подтверждения
  if (m && (!S || S.code !== m[1].toUpperCase())) { if (S) endSession(); startGuest(m[1].toUpperCase()); }
  else if (!m && !S) { scr('home'); homeUI(); }
}
addEventListener('hashchange', route);
document.addEventListener('visibilitychange', () => { if (!document.hidden) Net.check(); });
addEventListener('pageshow', () => Net.check()); addEventListener('online', () => Net.check()); addEventListener('focus', () => Net.check());
dqGet(); // задания на сегодня создаём до первой синхронизации
Acct.ready = Acct.sync(); fit(); route(); homeUI();
document.addEventListener('contextmenu', e => e.preventDefault());
window.__bk = { get S() { return S; }, get P() { return P; }, startLocal, dqEv, dailyM, dqTasks, dqGet };
})();
