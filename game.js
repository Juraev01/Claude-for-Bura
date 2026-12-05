'use strict';
// Партия онлайн на сервере: сервер сам раздаёт, принимает ходы, ведёт ботов, часы и автоход для отключившихся.
// Игроки получают только свои карты (Engine.view), поэтому увидеть чужие карты или подделать итог нельзя.
const Engine = require('./public/engine.js');
const MOVE_MS = +process.env.MOVE_MS || 30000; // время на ход, если нет шахматных часов
const MC_MS = +process.env.BOT_MC_MS || 80; // «мастер»-бот считает не дольше этого времени на ход: сервер ведёт много партий сразу
if (Engine.MC) Engine.MC.ms = Math.min(Engine.MC.ms, MC_MS);

let ACTIVE = 0; // число идущих партий: чем больше нагрузка, тем меньше времени «мастер»-бот тратит на ход
const mcBudget = () => Math.max(6, Math.min(MC_MS, Math.floor(700 / Math.max(1, ACTIVE))));

class SrvGame {
  // o: { mode, cfg: { thr, redeal, clock, lv }, seats: [{ kind: 'human'|'bot', pid, name, ava }], gid, send(pid, msg), onEnd(res), speed }
  constructor(o) {
    this.o = o; this.mode = o.mode; this.gid = String(o.gid); this.send = o.send; this.onEnd = o.onEnd;
    this.sp = o.speed == null ? 1 : o.speed;
    const cf = o.cfg || {};
    this.cfg = { thr: [6, 8, 12].includes(cf.thr) ? cf.thr : 12, redeal: cf.redeal !== false, clock: Math.max(0, Math.min(600, +cf.clock || 0)), stake: cf.stake || 0 };
    this.seats = o.seats.map(s => ({ kind: s.kind === 'bot' ? 'bot' : 'human', pid: s.pid || null, name: s.name, ava: s.ava, off: false }));
    this.G = new Engine.Game({ mode: this.mode, thr: this.cfg.thr, redeal: this.cfg.redeal, rng: Engine.prng(require('crypto').randomInt(2 ** 32)), brng: Math.random });
    this.G.level = ['easy', 'normal', 'master'].includes(cf.lv) ? cf.lv : 'master';
    this.clk = this.seats.map(() => this.cfg.clock * 1000); this.clkRun = null;
    this.moves = 0; this.mk = null; this.ready = new Set(); this.quit = new Set(); this.rxLast = {}; this.dt = null; this.ct = null; this.done = false; this.t0 = Date.now();
    if (this.seats.length !== this.G.n) throw new Error('seats');
    ACTIVE++; this.counted = true;
  }
  seatOf(pid) { return this.seats.findIndex(s => s.kind === 'human' && s.pid === pid); }
  pids() { return this.seats.filter(s => s.kind === 'human').map(s => s.pid); }
  pub() { return this.seats.map(s => ({ name: s.name, ava: s.ava, kind: s.kind, off: !!s.off })); }
  start() {
    this.G.startRound(); this.sendGo(); this.pushAll(); this.drive();
  }
  sendGo(only) {
    this.seats.forEach((s, i) => { if (s.kind === 'human' && (!only || s.pid === only)) this.send(s.pid, { t: 'go', cfg: this.cfg, mode: this.mode, seats: this.pub(), you: i, g: this.gid }); });
  }
  // ---- рассылка видов ----
  withClock(v) {
    if (!this.cfg.clock) { if (this.mk && this.mdl && this.G.phase === 'play') v.mt = { s: this.G.turn, left: Math.max(0, Math.round((this.mdl - Date.now()) / this.sp)), all: MOVE_MS }; return v; } const now = Date.now(), r = this.clkRun;
    v.ck = { c: this.clk.map((x, i) => Math.max(0, r && r.seat === i ? x - (now - r.t0) : x)), r: r ? r.seat : -1 }; return v;
  }
  pushAll() {
    this.seats.forEach((s, i) => { if (s.kind === 'human' && !s.off) this.send(s.pid, { t: 'v', v: this.withClock(this.G.view(i)), g: this.gid }); });
  }
  pushTo(pid) { const i = this.seatOf(pid); if (i >= 0) this.send(pid, { t: 'v', v: this.withClock(this.G.view(i)), g: this.gid }); }
  pushClock() {
    if (!this.cfg.clock) return; const ck = this.withClock({}).ck; if (!ck) return;
    this.seats.forEach(s => { if (s.kind === 'human' && !s.off) this.send(s.pid, { t: 'ck', ck }); });
  }
  // ---- шахматные часы ----
  clockSettle() { const r = this.clkRun; if (r) { this.clk[r.seat] = Math.max(0, this.clk[r.seat] - (Date.now() - r.t0)); this.clkRun = null; } clearTimeout(this.ct); }
  clockSync() {
    if (!this.cfg.clock) return; const G = this.G;
    const o = G.phase === 'play' ? this.seats[G.turn] : null, human = o && o.kind === 'human' && !o.off;
    if (!human) return this.clockSettle();
    if (this.clkRun && this.clkRun.seat === G.turn) return;
    this.clockSettle(); const seat = G.turn; this.clkRun = { seat, t0: Date.now() }; this.pushClock();
    this.ct = setTimeout(() => { if (this.done || this.G.phase !== 'play' || this.G.turn !== seat) return; this.clockSettle(); this.clk[seat] = 0; this.end(seat, 'time'); }, Math.max(0, this.clk[seat]) + 50);
  }
  // ---- ход партии ----
  go(f, ms) { clearTimeout(this.dt); this.dt = setTimeout(() => { if (!this.done) { try { f(); } catch (e) { console.log('game:', e && e.stack || e); } } }, ms * this.sp); }
  drive() {
    if (this.done) return; const G = this.G, ph = G.phase;
    this.clockSync(); if (G.phase === 'over') this.clockSettle();
    if (ph !== 'play') this.mk = null, clearTimeout(this.mt);
    if (ph === 'combo') this.go(() => { G.reveal(); this.pushAll(); this.drive(); }, 1600);
    else if (ph === 'resolve') this.go(() => { G.collect(); this.pushAll(); this.drive(); }, G.trick && G.trick.special ? 2300 : 1350);
    else if (ph === 'play') {
      const seat = G.turn, o = this.seats[seat];
      if (o.kind === 'bot') this.go(() => { if (G.phase === 'play' && G.turn === seat) { G.play(seat, (Engine.MC && (Engine.MC.ms = mcBudget()), Engine.botMove(G, seat))); this.pushAll(); this.drive(); } }, 750 + Math.random() * 350);
      else this.moveTimer(seat);
    } else if (ph === 'scored') { this.checkReady(); if (G.phase === 'scored') this.go(() => this.nextStep(), 30000); }
    else if (ph === 'over') this.finish();
  }
  // время на ход: без шахматных часов у человека есть MOVE_MS на каждый ход (в том числе если он отключился).
  // Не успел: поражение, победа второй стороне. Автомат за человека не ходит.
  moveTimer(seat) {
    if (this.cfg.clock) return; const key = seat + ':' + this.moves;
    if (this.mk === key) return; clearTimeout(this.mt); this.mk = key; this.mdl = Date.now() + MOVE_MS * this.sp; this.pushAll(); // игроки получают срок хода
    this.mt = setTimeout(() => { if (!this.done && this.G.phase === 'play' && this.G.turn === seat && this.mk === key) this.end(seat, 'time'); }, MOVE_MS * this.sp);
  }
  humanSeats() { return this.seats.map((s, i) => s.kind === 'human' && !s.off ? i : -1).filter(i => i >= 0); }
  checkReady() { if (this.G.phase === 'scored' && this.humanSeats().every(s => this.ready.has(s))) this.nextStep(); }
  nextStep() { if (this.done || this.G.phase !== 'scored') return; this.ready = new Set(); this.G.nextRound(); this.pushAll(); this.drive(); }
  // ---- действия игроков ----
  handle(pid, m) {
    if (this.done || !m || typeof m !== 'object') return; const seat = this.seatOf(pid); if (seat < 0) return; const G = this.G;
    if (m.t === 'play') {
      if (!Array.isArray(m.cards) || m.cards.length > 4) return;
      const cards = m.cards.map(c => Array.isArray(c) ? { s: c[0] | 0, r: c[1] | 0 } : null); if (cards.some(c => !c)) return;
      if (G.play(seat, cards).ok) { this.moves++; this.pushAll(); this.drive(); } else this.pushTo(pid); // отказ: игрок получает актуальный вид и может ходить снова
    } else if (m.t === 'surrender') this.end(seat, 'surrender');
    else if (m.t === 'ready') { if (G.phase === 'scored') { this.ready.add(seat); this.checkReady(); } }
    else if (m.t === 'rx') this.reaction(seat, m.e);
  }
  reaction(seat, e) {
    if (e !== 'up' && e !== 'down') return; const now = Date.now(); if (now - (this.rxLast[seat] || 0) < 4500) return; this.rxLast[seat] = now;
    this.seats.forEach((s, i) => { if (s.kind === 'human' && !s.off && i !== seat) this.send(s.pid, { t: 'rx', s: seat, e }); });
  }
  // игрок вернулся после конца партии (или во время): присылаем ему актуальный вид, чтобы он увидел итог
  resync(pid) { const seat = this.seatOf(pid); if (seat < 0) return; this.seats[seat].off = false; this.sendGo(pid); this.pushTo(pid); }
  // игрок отключился/вернулся: пока его нет, за него ходит автомат
  setOff(pid, off) {
    const seat = this.seatOf(pid); if (seat < 0 || this.done) return; const s = this.seats[seat];
    if (s.off === !!off) return; s.off = !!off; this.ready.delete(seat);
    if (!off) { this.sendGo(pid); this.pushAll(); } else this.pushAll();
    this.checkReady(); this.drive();
  }
  // сдача, уход со стола или время: партия заканчивается поражением этого игрока
  end(seat, why) {
    if (this.done || this.G.phase === 'over') return; this.clockSettle();
    const s = this.seats[seat]; if (s && s.kind === 'human' && (why === 'surrender' || why === 'left' || why === 'time')) this.quit.add(s.pid);
    if (this.G.forfeit(seat, why)) { this.pushAll(); this.drive(); }
  }
  leave(pid, why) { const seat = this.seatOf(pid); if (seat >= 0) this.end(seat, why || 'left'); }
  finish() {
    if (this.done) return; this.done = true; this.release(); clearTimeout(this.dt); clearTimeout(this.ct); clearTimeout(this.mt);
    const G = this.G, over = G.over || { winners: [], losers: [] };
    const humans = s => s.map(i => this.seats[i]).filter(x => x && x.kind === 'human').map(x => x.pid);
    const res = { gid: this.gid, mode: this.mode, winners: humans(over.winners), losers: humans(over.losers), quit: [...this.quit], why: over.why || null, ms: Date.now() - this.t0, bots: this.seats.some(s => s.kind === 'bot') };
    try { this.onEnd && this.onEnd(res); } catch (e) { console.log('game end:', e && e.stack || e); }
  }
  release() { if (this.counted) { this.counted = false; ACTIVE--; } }
  destroy() { this.release(); this.done = true; clearTimeout(this.dt); clearTimeout(this.ct); clearTimeout(this.mt); }
}
module.exports = SrvGame;
