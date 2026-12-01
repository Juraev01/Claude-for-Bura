'use strict';
(function () {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const MODES = { duel: { n: 2, name: 'Дуэль 1×1' }, ffa: { n: 3, name: 'Втроём 1×1×1' }, teams: { n: 4, name: 'Парами 2×2' } };
const POS = { 2: ['bottom', 'top'], 3: ['bottom', 'left', 'right'], 4: ['bottom', 'left', 'top', 'right'] };
const LANE = { bottom: [195, 410], top: [195, 190], left: [88, 300], right: [302, 300] };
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
let P = ls.get('bk_pf', null) || { name: 'Игрок', ava: 'g:0', st: {} };
if (!/^(g:\d+|data:)/.test(P.ava || '')) P.ava = 'g:0';
let ST = ls.get('bk_st', null) || { th: 'emerald', thr: 12, redeal: true };
if (!P.st) P.st = {};
const savP = () => ls.set('bk_pf', P), savS = () => ls.set('bk_st', ST);
document.body.dataset.th = ST.th;
const avH = (a, cls) => { a = a || 'g:0'; if (a.startsWith('data:image/')) return `<span class="avw"><span class="av photo ${cls || ''}" style="--ap:url(${a})"></span></span>`; const n = /^g:(\d+)$/.test(a) ? +a.slice(2) : 0; return `<span class="avw"><span class="av g${n % 8} ${cls || ''}">${Art.crest(n)}</span></span>`; };

// ---------- экраны ----------
function scr(n) { ['home', 'join', 'lobby'].forEach(x => $('#' + x).hidden = x !== n); $('#gw').hidden = n !== 'game'; closeM(); }
function fit() { const s = Math.min(innerWidth / 390, innerHeight / 780); $('#st').style.transform = `translate(-50%,-50%) scale(${s})`; }
addEventListener('resize', fit); addEventListener('orientationchange', fit);
function fanUI() { const f = $('#fan'); if (f.dataset.d) return; f.dataset.d = 1; const rot = [-27, -9, 9, 27], suits = [0, 1, 3, 2]; f.innerHTML = '<svg class="halo" viewBox="0 0 24 24"><use href="#st8"/></svg>' + rot.map((r, i) => `<div class="fc" style="transform:translateX(-50%) rotate(${r}deg)">${Art.card(suits[i], 8)}</div>`).join(''); }
function homeUI() {
  fanUI();
  $('#meAv').innerHTML = avH(P.ava, 'lg');
  $('#meN').textContent = P.name;
  const t = Object.values(P.st).reduce((a, x) => [a[0] + x.g, a[1] + x.w], [0, 0]);
  $('#meS').textContent = t[0] ? `Игр: ${t[0]} · Побед: ${t[1]}` : 'Профиль и статистика';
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
    ws.onmessage = e => { let j; try { j = JSON.parse(e.data); } catch (_) { return; } try { this.on(j); } catch (x) { rep(x); } };
    ws.onclose = () => { clearInterval(this.pt); if (this.ws === ws) { netBadge(true); this.later(); } };
    ws.onerror = () => {};
  },
  later() { if (this.closed) return; clearTimeout(this.rt); this.rt = setTimeout(() => this.conn(), Math.min(5000, 800 + this.retry++ * 700)); },
  send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
  close() { this.closed = true; clearTimeout(this.rt); clearInterval(this.pt); const w = this.ws; this.ws = null; if (w) try { w.onclose = null; w.close(); } catch (e) {} netBadge(false); }
};
function netBadge(v) { $('#net').hidden = !(v && S && S.role !== 'local' && !$('#gw').hidden); }

// ---------- сессия ----------
let S = null, gidC = 0;
const seatsPub = () => S.seats.map(o => ({ name: o.name, ava: o.ava, kind: o.kind === 'peer' ? 'human' : o.kind === 'me' ? 'human' : o.kind, off: !!o.off }));
function botOcc(i) { return { kind: 'bot', name: BN[i % BN.length], ava: BA[i % BA.length] }; }
function meOcc() { return { kind: 'me', name: P.name, ava: P.ava }; }
function newSession(role, mode) {
  endSession();
  const n = MODES[mode].n;
  S = { role, mode, n, seats: [], me: 0, G: null, V: null, gid: 0, seen: new Set(), prevHand: new Set(), prevV: null, sel: new Set(), ready: new Set(), dt: null, counted: false, started: false, code: null };
  return S;
}
function endSession(keepNet) {
  if (S) { clearTimeout(S.dt); }
  if (!keepNet) Net.close();
  S = null; ss.set('bk_room', null);
}

// ---- локальная игра с ботами ----
function startLocal(mode) {
  newSession('local', mode);
  S.seats = [meOcc()]; for (let i = 1; i < S.n; i++) S.seats.push(botOcc(i + Math.floor(Math.random() * 3)));
  const used = new Set(); S.seats.forEach((o, i) => { if (i) { while (used.has(o.name)) o.name = BN[Math.floor(Math.random() * BN.length)]; used.add(o.name); } });
  S.started = true; newGame(); scr('game'); fit();
}
function newGame() {
  S.G = new Engine.Game({ mode: S.mode, thr: ST.thr, redeal: ST.redeal });
  S.gid = ++gidC + Date.now() % 100000; S.counted = false; S.ready = new Set(); S.sel = new Set(); S.seen = new Set(); S.prevHand = new Set(); S.prevV = null;
  S.G.startRound(); pushAll(); drive();
}
function pushAll() {
  if (!S || !S.G) return;
  S.seats.forEach((o, i) => {
    if (o.kind === 'me') gotView(S.G.view(i));
    else if (o.kind === 'peer' && !o.off) Net.send({ t: 'to', id: o.id, m: { t: 'v', v: S.G.view(i), g: S.gid } });
  });
}
const humanSeats = () => S.seats.map((o, i) => (o.kind === 'me' || (o.kind === 'peer' && !o.off)) ? i : -1).filter(i => i >= 0);
function drive() {
  if (!S || !S.G || S.role === 'guest') return;
  clearTimeout(S.dt);
  const G = S.G, ph = G.phase, s0 = S;
  const go = (f, ms) => { S.dt = tmo(() => { if (S === s0) f(); }, ms * SC); };
  if (ph === 'combo') go(() => { G.reveal(); pushAll(); drive(); }, 1600);
  else if (ph === 'resolve') go(() => { G.collect(); pushAll(); drive(); }, G.trick && G.trick.special ? 2300 : 1350);
  else if (ph === 'play') {
    const seat = G.turn, o = S.seats[seat];
    const auto = o.kind === 'bot' || (o.kind === 'peer' && o.off);
    if (auto) go(() => { if (G.phase === 'play' && G.turn === seat) { G.play(seat, Engine.botMove(G, seat)); pushAll(); drive(); } }, o.kind === 'bot' ? 750 + Math.random() * 350 : 4000);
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
    if (r.ok) { pushAll(); drive(); } else if (seat === S.me) toast('Так ходить нельзя'); 
  } else if (m.t === 'ready') { if (G.phase === 'scored') { S.ready.add(seat); checkReady(); } }
}

// ---- онлайн: хост ----
function startHostNet(mode) {
  newSession('host', mode);
  S.seats = [meOcc()]; for (let i = 1; i < S.n; i++) S.seats.push({ kind: 'empty', name: 'Свободно', ava: '' });
  S.sel2 = -1; scr('lobby'); lobbyUI();
  Net.open(() => { const r = ss.get('bk_room'); return r && r.role === 'h' ? { t: 'create', code: r.code, token: r.token } : { t: 'create' }; }, hostMsg);
}
function hostMsg(j) {
  if (!S || S.role !== 'host') return;
  if (j.t === 'err') { toast(j.e === 'file' ? 'Онлайн работает только с сервера' : 'Сервер занят'); if (!S.code) { endSession(); scr('home'); } return; }
  if (j.t === 'created') {
    S.code = j.code; ss.set('bk_room', { role: 'h', code: j.code, token: j.token });
    if (j.resumed) (j.peers || []).forEach(p => { const o = S.seats.find(x => x.id === p.id); if (o) { o.off = !p.on; } });
    if (S.started) { sendGo(); pushAll(); drive(); } else lobbyUI(); return;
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
      if (S.started) { sendGo(j.id); pushAll(); drive(); } else broadcastLobby();
    } else if (o) {
      if (!S.started) { const i = S.seats.indexOf(o); S.seats[i] = { kind: 'empty', name: 'Свободно', ava: '' }; broadcastLobby(); }
      else { o.off = true; if (j.gone) o.gone = true; S.ready.delete(S.seats.indexOf(o)); checkReady(); drive(); pushAll(); }
    }
    return;
  }
  if (j.t === 'm' && j.m && typeof j.m === 'object') {
    const i = S.seats.findIndex(x => x.id === j.from); if (i < 0) return; const o = S.seats[i];
    if (j.m.t === 'hello') { o.name = String(j.m.name || 'Гость').slice(0, 16); o.ava = typeof j.m.ava === 'string' && j.m.ava.length < 24000 && /^(g:\d{1,2}|data:image\/jpeg;base64,[A-Za-z0-9+\/=]+)$/.test(j.m.ava) ? j.m.ava : 'g:3'; if (!S.started) broadcastLobby(); else sendGo(); }
    else if (S.started) hostAct(i, j.m);
  }
}
function broadcastLobby() { lobbyUI(); S.seats.forEach((o, i) => { if (o.kind === 'peer') Net.send({ t: 'to', id: o.id, m: { t: 'lob', mode: S.mode, code: S.code, seats: seatsPub(), you: i } }); }); }
function sendGo(only) {
  S.seats.forEach((o, i) => { if (o.kind === 'peer' && (!only || o.id === only)) Net.send({ t: 'to', id: o.id, m: { t: 'go', mode: S.mode, seats: seatsPub(), you: i, g: S.gid } }); });
}
function hostStart() {
  for (let i = 0; i < S.n; i++) if (S.seats[i].kind === 'empty') S.seats[i] = botOcc(i + 2);
  const nm = new Set(); S.seats.forEach(o => { if (o.kind === 'bot') { while (nm.has(o.name) || S.seats.some(x => x !== o && x.name === o.name)) o.name = BN[Math.floor(Math.random() * BN.length)]; nm.add(o.name); } });
  S.me = S.seats.findIndex(o => o.kind === 'me');
  S.started = true; Net.send({ t: 'lock', v: true });
  newGame(); sendGo(); pushAll(); scr('game'); fit();
}

// ---- онлайн: гость ----
function startGuest(code) {
  const prev = ss.get('bk_room');
  newSession('guest', 'duel'); S.code = code; S.n = 2;
  scr('lobby'); $('#lbC').textContent = code; $('#lbM').textContent = 'Подключение…'; $('#lbS').innerHTML = ''; $('#lbGo').hidden = true; $('#lbShare').hidden = true; $('#lbH').textContent = '';
  let tok = prev && prev.role === 'g' && prev.code === code ? prev.token : undefined;
  Net.open(() => { const r = ss.get('bk_room'); if (r && r.role === 'g' && r.code === code) tok = r.token; return { t: 'join', code, token: tok }; }, guestMsg);
}
function guestMsg(j) {
  if (!S || S.role !== 'guest') return;
  if (j.t === 'err') {
    const t = { noroom: 'Комната не найдена или уже закрыта', locked: 'Игра уже началась', full: 'В комнате нет мест', file: 'Онлайн работает только с сервера' }[j.e] || 'Не удалось войти';
    endSession(); scr('join'); $('#jc').textContent = location.hash.slice(3); $('#jm').textContent = t; return;
  }
  if (j.t === 'joined') { ss.set('bk_room', { role: 'g', code: S.code, token: j.token }); Net.send({ t: 'm', m: { t: 'hello', name: P.name, ava: P.ava } }); if (!j.hostOn) $('#lbM').textContent = 'Хост переподключается…'; return; }
  if (j.t === 'closed') { const w = j.why; endSession(); scr('home'); toast(w === 'kick' ? 'Вас исключили' : 'Комната закрыта'); return; }
  if (j.t === 'host') { if (!j.on) toast('Хост потерял связь…'); return; }
  if (j.t !== 'm' || !j.m) return;
  const m = j.m;
  if (m.t === 'lob') { S.mode = m.mode; S.n = MODES[m.mode] ? MODES[m.mode].n : 2; S.seats = (m.seats || []); S.me = m.you; S.started = false; lobbyUI(); if ($('#gw').hidden) scr('lobby'); }
  else if (m.t === 'go') { S.mode = m.mode; S.n = MODES[m.mode].n; S.seats = m.seats; S.me = m.you; S.started = true; if ($('#gw').hidden) { scr('game'); fit(); } }
  else if (m.t === 'v') { if (S.gid !== m.g) { S.gid = m.g; S.seen = new Set(); S.prevHand = new Set(); S.prevV = null; S.sel = new Set(); S.counted = false; } if ($('#gw').hidden) { scr('game'); fit(); } gotView(m.v); }
}

// ---------- лобби ----------
function lobbyUI() {
  if (!S) return;
  const host = S.role === 'host';
  $('#lbM').textContent = MODES[S.mode].name; $('#lbC').textContent = S.code || '· · · · ·';
  $('#lbShare').hidden = !host; $('#lbGo').hidden = !host;
  const teams = S.mode === 'teams';
  $('#lbS').innerHTML = S.seats.map((o, i) => {
    const e = o.kind === 'empty';
    return `<button class="seat${e ? ' empty' : ''} ${teams ? 't' + (i % 2) : ''}${S.sel2 === i ? ' sel' : ''}" data-i="${i}">${e ? '<span class="avw"><span class="av"><svg class="cr" viewBox="0 0 24 24"><use href="#st8"/></svg></span></span>' : avH(o.ava)}<span style="min-width:0"><div class="nm">${esc(o.name)}${i === S.me || o.kind === 'me' ? ' (вы)' : ''}</div><div class="sb">${e ? 'ждём друга' : o.kind === 'bot' ? 'бот' : 'игрок'}${teams ? ' · ' + (i % 2 ? 'команда Б' : 'команда А') : ''}</div></span></button>`;
  }).join('');
  $('#lbH').textContent = host ? (teams ? 'Напарники сидят напротив: места 1 и 3 — команда А, 2 и 4 — команда Б. Коснитесь двух мест, чтобы поменять.' : 'Свободные места займут боты. Коснитесь двух мест, чтобы поменять.') : 'Ждём, пока хозяин начнёт игру…';
  $('#lbGo').disabled = !host || !S.code;
}
$('#lbS').onclick = e => {
  const b = e.target.closest('[data-i]'); if (!b || !S || S.role !== 'host') return; const i = +b.dataset.i;
  if (S.sel2 == null || S.sel2 < 0) S.sel2 = i; else { const a = S.sel2; S.sel2 = -1; if (a !== i) { [S.seats[a], S.seats[i]] = [S.seats[i], S.seats[a]]; S.me = S.seats.findIndex(o => o.kind === 'me'); broadcastLobby(); } }
  lobbyUI();
};
$('#lbGo').onclick = () => S && S.role === 'host' && hostStart();
$('#lbBack').onclick = () => { if (S && S.role === 'guest') Net.send({ t: 'leave' }); if (S && S.role === 'host') Net.send({ t: 'close' }); endSession(); history.replaceState(null, '', location.pathname); scr('home'); homeUI(); };
$('#lbShare').onclick = async () => {
  const url = location.origin + location.pathname + '#r=' + S.code, text = 'Сыграем в Бур-козёл? Заходи: ';
  try { if (navigator.share) { await navigator.share({ title: 'Бур-козёл', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('Ссылка скопирована'); } catch (e) { prompt('Скопируйте ссылку', url); }
};

// ---------- отрисовка игры ----------
const posOf = s => POS[S.n][(s - S.me + S.n) % S.n];
const entOf = s => S.mode === 'teams' ? s % 2 : s;
const nameOf = s => (S.seats[s] && S.seats[s].name) || '—';
const nm = s => s === S.me ? 'Вы' : nameOf(s);
function gotView(v) {
  const pv = S.V; S.V = v; S.me = v.me;
  // эффекты "сбор взятки": было на столе, теперь нет
  let sweep = null;
  if (pv && pv.trick && (!v.trick || v.round !== pv.round || trickId(pv) !== trickId(v)) && pv.trick.winner != null && v.phase !== 'new') sweep = { from: $('#pit').innerHTML, to: pv.trick.winner };
  render(v, sweep);
  if (v.phase === 'over' && !S.counted) { S.counted = true; const k = P.st[S.mode] || (P.st[S.mode] = { g: 0, w: 0 }); k.g++; if (v.over && v.over.winners.includes(v.me)) k.w++; savP(); }
}
const trickId = v => v.round + ':' + v.tk.reduce((a, b) => a + b, 0);
function panel(s, pos, v) {
  const o = S.seats[s] || { name: '?', ava: '' }, e = entOf(s), pn = v.pen[e];
  const out = !v.alive[s], turn = v.phase === 'play' && v.turn === s;
  const cc = Array.from({ length: Math.min(4, v.hc[s]) }, () => '<i></i>').join('');
  const team = S.mode === 'teams' ? ' t' + (s % 2) : '';
  const label = S.mode === 'teams' ? (s === S.me ? 'Вы' : (s === (S.me + 2) % 4 ? 'Партнёр' : nameOf(s))) : (s === S.me ? 'Вы' : nameOf(s));
  return `<div class="pn${team}${turn ? ' turn' : ''}${out ? ' out' : ''}${s === S.me ? ' me' : ''}">${avH(o.ava)}<div class="i"><div class="nm">${esc(label)}${o.off ? ' (нет связи)' : ''}</div><div class="pe">${out ? 'выбыл' : 'штраф ' + pn + '/' + v.thr}</div>${s === S.me ? `<div class="bar"><b style="width:${Math.min(100, 100 * pn / v.thr)}%"></b></div>` : `<div class="cc">${cc}</div>`}</div></div>`;
}
function laneH(p, v, isNew, win) {
  const pos = posOf(p.seat), cards = p.cards ? p.cards.map(c => Art.card(c[0], c[1], { tr: c[0] === v.trump })) : Array.from({ length: p.n }, () => Art.back());
  const tag = win ? `<div class="tag">${v.trick.special ? esc(CNAME[v.trick.kind]).toUpperCase() : 'БЕРЁТ'}</div>` : '';
  const [x, y] = LANE[pos];
  return `<div class="lane ${pos}${p.beat ? '' : ' nb'}${win ? ' win' : ''}" data-pos="${pos}" data-new="${isNew ? 1 : 0}" style="left:${x}px;top:${y}px">${cards.map(c => `<div class="pc">${c}</div>`).join('')}${tag}</div>`;
}
function render(v, sweep) {
  const n = v.n, ps = POS[n];
  // панели
  const put = (id, pos, x, y) => { const el = $(id); const s = (pos == null) ? -1 : [...Array(n).keys()].find(q => posOf(q) === pos); el.style.cssText = `left:${x}px;top:${y}px`; el.innerHTML = s >= 0 ? panel(s, pos, v) : ''; };
  put('#pTop', ps.includes('top') ? 'top' : null, 138, 62); put('#pL', ps.includes('left') ? 'left' : null, 20, 148); put('#pR', ps.includes('right') ? 'right' : null, 258, 148); put('#pMe', 'bottom', 97, 456);
  // козырь и колода
  const tr = v.tc ? Art.card(v.tc[0], v.tc[1], { tr: 1 }) : '';
  $('#tr').innerHTML = (v.dk > 0 ? `<div class="tcd">${tr}</div><div class="dk">${Art.back()}<div class="cnt">${v.dk}</div></div>` : '') + `<div class="med${Art.isRed(v.trump) ? ' red' : ''}" title="Козырь"><svg viewBox="0 0 24 24"><use href="#s${v.trump}"/></svg></div>`;
  $('#inf').innerHTML = `<b>Партия ${v.round}</b><span class="s">до ${v.thr} штрафных</span>` + (v.eggs ? `<br><span class="egg">Яйца ×${2 ** v.eggs}</span>` : '');
  // стол
  const t = v.trick, tid = trickId(v);
  let ph = '';
  if (t) t.plays.forEach(p => { const id = tid + ':' + p.seat; const isNew = !S.seen.has(id); S.seen.add(id); ph += laneH(p, v, isNew, t.winner != null && p.seat === t.winner); });
  $('#pit').innerHTML = ph;
  $$('#pit .lane[data-new="1"]').forEach(l => { const [dx, dy] = OFF[l.dataset.pos]; [...l.querySelectorAll('.pc')].forEach((c, i) => c.animate([{ transform: `translate(${dx}px,${dy}px) scale(.8) rotate(${dx ? 0 : (i % 2 ? 8 : -8)}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420 + i * 60, easing: 'cubic-bezier(.2,.85,.25,1)', fill: 'backwards' })); });
  if (sweep) {
    const sw = $('#sw'); sw.innerHTML = sweep.from; const [dx, dy] = OFF[posOf(sweep.to)];
    sw.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(.55)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.5,0,.8,.4)' }).onfinish = () => { sw.innerHTML = ''; };
  }
  // рука
  const hand = v.hand.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const keys = new Set(hand.map(c => c[0] * 9 + c[1]));
  S.sel = new Set([...S.sel].filter(k => keys.has(k)));
  $('#hand').innerHTML = hand.map(c => { const k = c[0] * 9 + c[1]; return `<button class="hc${S.sel.has(k) ? ' on' : ''}" data-k="${k}" data-new="${S.prevHand.has(k) ? 0 : 1}" aria-label="${Art.RL[c[1]]}${Art.SU[c[0]]}">${Art.card(c[0], c[1], { tr: c[0] === v.trump })}</button>`; }).join('');
  const nw = $$('#hand .hc[data-new="1"]'); nw.forEach((el, i) => el.animate([{ transform: 'translate(-170px,-440px) rotate(-25deg) scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: i * 90, easing: 'cubic-bezier(.2,.85,.25,1)', fill: 'backwards' }));
  S.prevHand = keys;
  // статус и кнопка
  const my = v.phase === 'play' && v.turn === v.me && v.alive[v.me];
  let msg = '';
  if (v.phase === 'play') msg = my ? (v.trick ? `Отбейте: ${v.trick.need} ${v.trick.need === 1 ? 'картой' : 'картами'}` : 'Ваш ход — одна масть, 1–4 карты') : `Ходит ${nameOf(v.turn)}…`;
  else if (v.phase === 'combo') msg = 'Комбинация!'; else if (v.phase === 'resolve' && t) msg = `Берёт ${nm(t.winner)}`;
  if (!v.alive[v.me] && v.phase !== 'over') msg = 'Вы выбыли — наблюдаете за игрой';
  $('#msg').textContent = msg;
  const act = $('#act'); act.textContent = my ? (v.trick ? 'Отбить' : 'Ходить') : 'Ждите хода'; act.disabled = !my || !S.sel.size;
  // комбо-баннер
  const bn = $('#bn'), cbk = v.phase === 'combo' && v.cb ? v.cb : (v.phase === 'resolve' && t && t.special ? { kind: t.kind, winner: t.winner, multi: false } : null);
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
  if (S.role === 'guest') { Net.send({ t: 'm', m: { t: 'play', cards } }); $('#act').disabled = true; }
  else hostAct(S.me, { t: 'play', cards });
};

// ---------- итоги ----------
function entName(e, v) { const ss = S.mode === 'teams' ? [e, e + 2] : [e]; return ss.map(nm).join(' + '); }
function summary(v) {
  const m = $('#md'); if (m.dataset.k === 'sum' && m.dataset.r === String(v.round) + ':' + v.phase) { updReady(); return; }
  const sm = v.sum; const rows = sm.ents.map(e => { const i = S.mode === 'teams' ? e : e; return `<tr><td>${esc(entName(e, v))}</td><td>${sm.P[e]}</td><td>${sm.egg ? '—' : '+' + sm.add[e]}</td><td><b>${sm.pen[S.mode === 'teams' ? e : e]}</b></td></tr>`; }).join('');
  const notes = (sm.egg ? `<p style="text-align:center;color:var(--gold2)">Яйца! Штрафы следующей партии ×${2 ** v.eggs}</p>` : '') + (sm.burnt ? '<p style="text-align:center;color:var(--gold2)">Яйца сгорели</p>' : '') + (sm.mult > 1 ? `<p style="text-align:center;color:var(--gold2)">Штраф умножен ×${sm.mult}</p>` : '') + (sm.out.length ? `<p style="text-align:center;color:#f0a0a0">Выбывает: ${sm.out.map(e => esc(nm(e))).join(', ')}</p>` : '');
  const lbl = v.over ? 'Итоги' : 'Дальше';
  openM(`<div class="sheet"><h2 class="gold">Партия ${v.round}</h2><table class="tbl"><tr><th></th><th>Очки</th><th>Штраф</th><th>Всего</th></tr>${rows}</table>${notes}<button class="btn g" id="nxt" style="width:100%;margin-top:14px">${lbl}</button><div class="hint" id="rdy"></div></div>`, 'sum');
  m.dataset.r = String(v.round) + ':' + v.phase;
  $('#nxt').onclick = () => { $('#nxt').disabled = true; if (S.role === 'guest') Net.send({ t: 'm', m: { t: 'ready' } }); else { S.ready.add(S.me); checkReady(); updReady(); } };
}
function updReady() { const r = $('#rdy'); if (!r || !S) return; if (S.role !== 'guest') { const h = humanSeats(), k = h.filter(s => S.ready.has(s)).length; r.textContent = S.ready.has(S.me) && h.length > 1 ? `Готовы: ${k} из ${h.length}` : ''; } }
function finale(v) {
  const m = $('#md'); if (m.dataset.k === 'fin') return;
  const win = v.over && v.over.winners.includes(v.me);
  const names = v.over ? v.over.winners.map(nm).join(' + ') : '';
  openM(`<div class="sheet" style="text-align:center"><div class="big gold">${win ? 'Победа!' : 'Поражение'}</div><p style="color:var(--mut);margin:0 0 6px">Победитель: ${esc(names)}</p><div style="font-size:54px;margin:8px 0">${win ? '🏆' : '🎴'}</div>` +
    (S.role === 'guest' ? '<p class="hint">Хозяин комнаты может начать новую игру</p>' : '<button class="btn g" id="again" style="width:100%;margin-bottom:10px">Играть ещё</button>') + '<button class="btn o" id="tomenu" style="width:100%">В меню</button></div>', 'fin');
  const a = $('#again'); if (a) a.onclick = () => { closeM(); newGame(); sendGo(); pushAll(); };
  $('#tomenu').onclick = leave;
}
function leave() {
  if (S && S.role === 'guest') Net.send({ t: 'leave' }); if (S && S.role === 'host') Net.send({ t: 'close' });
  endSession(); history.replaceState(null, '', location.pathname); scr('home'); homeUI();
}

// ---------- модальные окна ----------
function openM(h, k) { const m = $('#md'); m.innerHTML = `<div class="modal">${h}</div>`; m.dataset.k = k || ''; m.dataset.r = ''; }
function closeM() { const m = $('#md'); m.innerHTML = ''; m.dataset.k = ''; m.dataset.r = ''; }
function profileM() {
  const st = Object.entries(MODES).map(([k, d]) => { const x = P.st[k] || { g: 0, w: 0 }; return `<tr><td>${d.name}</td><td>${x.g}</td><td>${x.w}</td><td>${x.g ? Math.round(100 * x.w / x.g) + '%' : '—'}</td></tr>`; }).join('');
  openM(`<div class="sheet"><h2 class="gold">Профиль</h2><label>Аватар</label><div class="avs" id="avs">${AV.map(a => `<button data-a="${a}" class="${P.ava === a ? 'on' : ''}">${avH(a)}</button>`).join('')}${P.ava.startsWith('data:') ? `<button class="on">${avH(P.ava)}</button>` : ''}</div><label class="btn o" style="width:100%">Загрузить фото<input id="pf" type="file" accept="image/*" hidden></label><label>Имя</label><input type="text" id="pn" maxlength="16" value="${esc(P.name)}"><label>Статистика</label><table class="tbl"><tr><th>Режим</th><th>Игр</th><th>Побед</th><th>%</th></tr>${st}</table><button class="btn g" id="ok" style="width:100%;margin-top:16px">Готово</button></div>`, 'prof');
  $('#avs').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; P.ava = b.dataset.a; savP(); profileM(); homeUI(); };
  $('#pf').onchange = e => { const f = e.target.files[0]; if (!f) return; const im = new Image(), u = URL.createObjectURL(f); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), s = Math.min(im.width, im.height); x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 96, 96); P.ava = c.toDataURL('image/jpeg', .8); URL.revokeObjectURL(u); savP(); profileM(); homeUI(); }; im.onerror = () => toast('Не удалось открыть фото'); im.src = u; };
  $('#ok').onclick = () => { P.name = ($('#pn').value.trim() || 'Игрок').slice(0, 16); savP(); closeM(); homeUI(); };
}
function settingsM() {
  const live = S && S.role !== 'local' && S.role !== 'host' ? true : false;
  openM(`<div class="sheet"><h2 class="gold">Настройки</h2><label>Стол</label><div class="sw" id="sw2">${[['emerald', 'Изумруд', '#1c7c63'], ['royal', 'Лазурит', '#2a559f'], ['ruby', 'Рубин', '#9b2b3e'], ['samarkand', 'Самарканд', '#1f8e99']].map(t => `<button data-t="${t[0]}" class="${ST.th === t[0] ? 'on' : ''}" style="background:${t[2]}">${t[1]}</button>`).join('')}</div>
  <label>Игра до штрафных очков</label><select id="thr">${[6, 8, 12].map(x => `<option${ST.thr === x ? ' selected' : ''}>${x}</option>`).join('')}</select>
  <label style="display:flex;gap:10px;align-items:center;text-transform:none;letter-spacing:0;font-size:14px;color:var(--ink)"><input type="checkbox" id="rd" ${ST.redeal ? 'checked' : ''}> Пересдача, если на раздаче есть комбинация</label>
  <p class="hint" style="text-align:left">Правила игры применяются со следующей новой игры. В онлайне их задаёт хозяин комнаты.</p><button class="btn g" id="ok" style="width:100%;margin-top:10px">Готово</button></div>`, 'set');
  $('#sw2').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; ST.th = b.dataset.t; document.body.dataset.th = ST.th; savS(); $$('#sw2 button').forEach(x => x.classList.toggle('on', x === b)); };
  $('#ok').onclick = () => { ST.thr = +$('#thr').value; ST.redeal = $('#rd').checked; savS(); closeM(); };
}
function feedbackM() {
  openM(`<div class="sheet"><h2 class="gold">Отзыв</h2><p class="hint" style="margin:0 0 6px">Что понравилось, что неудобно, какие ошибки заметили?</p><textarea id="ft" maxlength="2000" placeholder="Ваш отзыв…"></textarea><label>Контакт (по желанию)</label><input type="text" id="fc" maxlength="100" placeholder="@telegram или телефон"><div style="display:flex;gap:10px;margin-top:16px"><button class="btn o" id="no" style="flex:1">Отмена</button><button class="btn g" id="go" style="flex:1">Отправить</button></div></div>`, 'fb');
  $('#no').onclick = closeM;
  $('#go').onclick = async () => { const text = $('#ft').value.trim(); if (!text) return toast('Напишите пару слов'); $('#go').disabled = true;
    try { const r = await fetch('/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, contact: $('#fc').value, ctx: (S ? S.mode + '/' + S.role : 'menu') + ' · ' + innerWidth + 'x' + innerHeight }) }); if (!r.ok) throw 0; closeM(); toast('Спасибо! Отзыв отправлен'); }
    catch (e) { $('#go').disabled = false; toast('Не удалось отправить, попробуйте позже'); } };
}
function gameMenuM() { openM(`<div class="sheet"><h2 class="gold">Меню</h2><button class="btn g" id="r1" style="width:100%;margin-bottom:10px">Продолжить</button><button class="btn o" id="r2" style="width:100%;margin-bottom:10px">Настройки</button><button class="btn o" id="r3" style="width:100%">Выйти в меню</button></div>`, 'gm'); $('#r1').onclick = closeM; $('#r2').onclick = settingsM; $('#r3').onclick = leave; }

// ---------- запуск ----------
$$('[data-m]').forEach(b => b.onclick = () => { const m = b.dataset.m; if (b.dataset.k === 'bots') startLocal(m); else startHostNet(m); });
$('#meBtn').onclick = profileM; $('#bSet').onclick = settingsM; $('#bFb').onclick = feedbackM;
$('#gMenu').onclick = gameMenuM; $('#gSet').onclick = settingsM;
$('#jgo').onclick = () => { const c = location.hash.slice(3).toUpperCase(); if (c) startGuest(c); };
$('#jmenu').onclick = () => { history.replaceState(null, '', location.pathname); scr('home'); homeUI(); };
function route() {
  const m = /^#r=([A-Za-z0-9]{3,8})$/.exec(location.hash);
  if (m && (!S || S.code !== m[1].toUpperCase())) { if (S) endSession(); scr('join'); $('#jc').textContent = m[1].toUpperCase(); $('#jm').textContent = ''; const r = ss.get('bk_room'); if (r && r.role === 'g' && r.code === m[1].toUpperCase()) startGuest(r.code); }
  else if (!m && !S) { scr('home'); homeUI(); }
}
addEventListener('hashchange', route);
fit(); route(); homeUI();
document.addEventListener('contextmenu', e => e.preventDefault());
window.__bk = { get S() { return S; }, startLocal };
})();
