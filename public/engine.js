// Ядро бур-козла на 2, 3 или 4 игроков. Без экрана и сети: только правила и боты.
// Места нумеруются по часовой стрелке. Режимы: duel (1-1), ffa (1-1-1), teams (2-2: места 0,2 против 1,3).
(function (root) {
  'use strict';
  const PT = [0, 0, 0, 0, 2, 3, 4, 10, 11];
  const CN = ['Москва', 'Молодка', '4 конца', 'Бура'];
  const key = c => c.s * 9 + c.r;
  const pts = a => a.reduce((t, c) => t + PT[c.r], 0);
  const mkDeck = () => { const d = []; for (let s = 0; s < 4; s++) for (let r = 0; r < 9; r++) d.push({ s, r }); return d; };
  const shuf = (a, rng) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const beats = (c, l, t) => (c.s === l.s ? c.r > l.r : (c.s === t && l.s !== t));
  const perms = a => (a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(p => [x, ...p])));
  const wins = (top, resp, t) => perms(resp).some(p => p.every((c, i) => beats(c, top[i], t)));
  const combos = (h, n) => { const o = []; const f = (i, a) => { if (a.length === n) { o.push(a); return; } for (let k = i; k < h.length; k++) f(k + 1, [...a, h[k]]); }; f(0, []); return o; };
  const pf2 = (p, t) => (p >= 60 ? 0 : p >= 31 ? 2 : p >= 1 ? 4 : t ? 4 : 6);
  const pf3 = (p, t) => (p >= 40 ? 0 : p >= 21 ? 2 : p >= 1 ? 4 : t ? 4 : 6);
  // 3 Бура, 2 «4 конца», 1 Молодка (4 карты одной не козырной масти), 0 Москва (3 туза, один из них козырной; 4-я карта любая), -1 нет
  function comboOf(h, t) {
    if (h.length !== 4) return -1;
    const n = h.filter(c => c.s === t).length;
    if (n === 4) return 3;
    if (n > 0 && h.every(c => c.r >= 7) && !h.every(c => c.r === 8)) return 2;
    if (n === 0 && h.every(c => c.s === h[0].s)) return 1;
    if (h.some(c => c.r === 8 && c.s === t) && h.filter(c => c.r === 8).length >= 3) return 0;
    return -1;
  }

  class Game {
    constructor(o) {
      o = o || {};
      this.mode = o.mode || 'duel';
      this.n = this.mode === 'duel' ? 2 : this.mode === 'ffa' ? 3 : 4;
      this.thr = o.thr || 12;
      this.redeal = !!o.redeal;
      this.rng = o.rng || Math.random; // раздача карт
      this.brng = o.brng || this.rng; // случайность ботов (отдельно, чтобы раздачи можно было повторить по seed)
      this.alive = Array(this.n).fill(true);
      this.pen = Array(this.mode === 'teams' ? 2 : this.n).fill(0);
      this.eggs = 0; this.round = 0; this.over = null; this.sum = null; this.cb = null; this.trick = null; this.rd = null;
      this.first = Math.floor(this.rng() * this.n);
      this.hands = Array.from({ length: this.n }, () => []);
      this.taken = Array.from({ length: this.n }, () => []);
      this.tk = Array(this.n).fill(0);
      this.deck = []; this.phase = 'new';
    }
    ent(s) { return this.mode === 'teams' ? s % 2 : s; }
    seatsOf(e) { return this.mode === 'teams' ? [0, 1, 2, 3].filter(s => s % 2 === e) : [e]; }
    partner(s) { return this.mode === 'teams' ? (s + 2) % 4 : -1; }
    nextAlive(s) { for (let i = 0; i < this.n; i++) { const x = (s + i) % this.n; if (this.alive[x]) return x; } return 0; }
    order(from) { const r = []; for (let i = 0; i < this.n; i++) { const s = (from + i) % this.n; if (this.alive[s]) r.push(s); } return r; }
    combosNow() { return this.hands.map((h, s) => (this.alive[s] ? comboOf(h, this.trump) : -1)); }

    startRound() {
      this.round++; this.seen = []; this.cb = null; this.rd = null; this.sum = null; this.trick = null; this.lastDraw = null;
      this.first = this.nextAlive(this.first);
      let tries = 0;
      for (;;) {
        const d = shuf(mkDeck(), this.rng);
        this.trump = d[0].s; this.tc = d[0];
        this.hands = Array.from({ length: this.n }, () => []);
        this.order(this.first).forEach(s => { this.hands[s] = d.splice(-4); });
        this.deck = d; tries++;
        const cs = this.combosNow(), i = cs.findIndex(c => c >= 0);
        if (this.redeal && i >= 0 && tries < 60) { this.rd = { seat: i, kind: cs[i] }; continue; }
        break;
      }
      this.taken = Array.from({ length: this.n }, () => []);
      this.tk = Array(this.n).fill(0);
      this.turn = this.first; this.phase = 'play';
      this.checkCombos();
    }
    checkCombos() {
      const cs = this.combosNow();
      if (!cs.some(c => c >= 0)) { this.phase = 'play'; return false; }
      const best = Math.max(...cs);
      const winner = this.order(this.turn).find(s => cs[s] === best);
      this.cb = { cs, winner, kind: best };
      this.phase = 'combo';
      return true;
    }
    // Москва: три туза (с козырным) автоматически выкладываются на стол как заход, соперник отдаёт любые три карты, четвёртая карта остаётся в руке
    moscow(w) {
      const h = this.hands[w], aces = h.filter(c => c.r === 8), tz = aces.find(c => c.s === this.trump);
      const lead = [tz, ...aces.filter(c => c !== tz)].slice(0, 3), ord = this.order(w);
      this.hands[w] = h.filter(c => !lead.includes(c));
      this.trick = { leader: w, need: 3, order: ord, plays: [{ seat: w, cards: lead, beat: true }], top: 0, special: false };
      (this.seen || (this.seen = [])).push(...lead);
      this.cb = null; this.turn = ord[1]; this.phase = 'play'; return true;
    }
    reveal() {
      if (this.phase !== 'combo') return false;
      if (this.cb.kind === 0) return this.moscow(this.cb.winner);
      const { winner, kind } = this.cb, ord = this.order(this.turn);
      const plays = ord.map(s => ({ seat: s, cards: this.hands[s].slice(), beat: s === winner }));
      ord.forEach(s => { this.hands[s] = []; });
      this.trick = { leader: ord[0], need: 4, order: ord, plays, top: plays.findIndex(p => p.seat === winner), special: true, kind, winner };
      this.phase = 'resolve'; return true;
    }
    play(seat, cards) {
      if (this.phase !== 'play') return { ok: false, err: 'phase' };
      if (seat !== this.turn || !this.alive[seat]) return { ok: false, err: 'turn' };
      if (!Array.isArray(cards) || !cards.length || cards.length > 4) return { ok: false, err: 'count' };
      const h = this.hands[seat], real = [];
      for (const c of cards) { const f = h.find(x => x.s === c.s && x.r === c.r); if (!f || real.includes(f)) return { ok: false, err: 'card' }; real.push(f); }
      let t = this.trick;
      if (!t) { if (real.some(c => c.s !== real[0].s)) return { ok: false, err: 'suit' }; }
      else if (real.length !== t.need) return { ok: false, err: 'count' };
      this.hands[seat] = h.filter(c => !real.includes(c));
      if (!t) t = this.trick = { leader: seat, need: real.length, order: this.order(seat), plays: [], top: -1, special: false };
      const beat = t.top < 0 ? true : wins(t.plays[t.top].cards, real, this.trump);
      t.plays.push({ seat, cards: real, beat });
      if (beat) { t.top = t.plays.length - 1; (this.seen || (this.seen = [])).push(...real); }
      if (t.plays.length === t.order.length) { t.winner = t.plays[t.top].seat; this.phase = 'resolve'; }
      else this.turn = t.order[t.plays.length];
      return { ok: true, beat };
    }
    draw(w) {
      const cnt = Array(this.n).fill(0), ord = this.order(w);
      let prog = true;
      while (prog && this.deck.length) {
        prog = false;
        for (const s of ord) if (this.hands[s].length < 4 && this.deck.length) { this.hands[s].push(this.deck.pop()); cnt[s]++; prog = true; }
      }
      this.lastDraw = cnt;
    }
    collect() {
      if (this.phase !== 'resolve') return false;
      const t = this.trick, w = t.winner, all = [];
      t.plays.forEach(p => all.push(...p.cards));
      this.taken[w].push(...all); this.tk[w]++;
      this.lastWinner = w; this.trick = null; this.turn = w; this.cb = null;
      this.draw(w);
      if (this.order(0).every(s => this.hands[s].length === 0)) { this.scoreRound(); return true; }
      this.checkCombos();
      return true;
    }
    scoreRound() {
      const teams = this.mode === 'teams', al = this.order(0), ents = teams ? [0, 1] : al;
      const P = {}, T = {};
      ents.forEach(e => { const ss = this.seatsOf(e).filter(s => this.alive[s]); P[e] = ss.reduce((a, s) => a + pts(this.taken[s]), 0); T[e] = ss.some(s => this.tk[s] > 0); });
      const k = ents.length, full = k === 3 ? 40 : 60, pf = k === 3 ? pf3 : pf2;
      const add = {}; let egg = false, burnt = false, mult = 1, out = [];
      if (ents.every(e => P[e] === full)) {
        this.eggs++; egg = true; if (this.eggs > 3) { this.eggs = 0; burnt = true; egg = false; }
        ents.forEach(e => { add[e] = 0; });
      } else {
        mult = this.eggs ? 2 ** this.eggs : 1; this.eggs = 0;
        ents.forEach(e => { add[e] = pf(P[e], T[e]) * mult; this.pen[e] += add[e]; });
      }
      this.over = null;
      const lim = ents.filter(e => this.pen[e] >= this.thr);
      if (lim.length) {
        if (teams || k === 2) {
          const loser = lim.slice().sort((a, b) => this.pen[b] - this.pen[a] || P[a] - P[b])[0];
          const win = ents.find(e => e !== loser);
          this.over = { losers: this.seatsOf(loser), winners: this.seatsOf(win) };
        } else {
          lim.forEach(e => { this.alive[e] = false; out.push(e); });
          let rem = al.filter(s => this.alive[s]);
          if (rem.length === 0) {
            const w = al.slice().sort((a, b) => this.pen[a] - this.pen[b])[0];
            this.alive[w] = true; out = out.filter(x => x !== w); rem = [w];
          }
          if (rem.length === 1) this.over = { winners: rem, losers: al.filter(s => s !== rem[0]) };
        }
      }
      this.sum = { ents, P, add, mult, egg, burnt, out, pen: this.pen.slice(), k };
      this.phase = 'scored';
    }
    // время хода вышло: игрок (или его команда) проигрывает партию целиком
    forfeit(seat, why) {
      if (this.phase === 'over') return false;
      const teams = this.mode === 'teams', al = this.order(0), losers = teams ? this.seatsOf(seat % 2) : [seat];
      this.over = { losers, winners: al.filter(s => !losers.includes(s)), why: why || 'time' };
      this.trick = null; this.cb = null; this.phase = 'over'; return true;
    }
    nextRound() {
      if (this.phase !== 'scored') return false;
      if (this.over) { this.phase = 'over'; return true; }
      // следующую раздачу начинает тот, кто забрал последнюю взятку прошлой раздачи (если он выбыл — следующий по кругу)
      this.first = this.lastWinner != null ? this.nextAlive(this.lastWinner) : this.nextAlive((this.first + 1) % this.n);
      this.startRound(); return true;
    }
    view(seat) {
      const t = this.trick;
      return {
        mode: this.mode, n: this.n, thr: this.thr, round: this.round, phase: this.phase, turn: this.turn, trump: this.trump,
        tc: this.tc ? [this.tc.s, this.tc.r] : null, dk: this.deck.length, eggs: this.eggs, alive: this.alive.slice(), pen: this.pen.slice(), tk: this.tk.slice(),
        me: seat, hand: seat != null && this.hands[seat] ? this.hands[seat].map(c => [c.s, c.r]) : [], hc: this.hands.map(h => h.length),
        trick: t ? { leader: t.leader, need: t.need, top: t.top, special: !!t.special, kind: t.kind == null ? null : t.kind, winner: t.winner == null ? null : t.winner,
          plays: t.plays.map(p => ({ seat: p.seat, beat: p.beat, n: p.cards.length, cards: p.beat ? p.cards.map(c => [c.s, c.r]) : null })) } : null,
        cb: this.cb ? { kind: this.cb.kind, winner: this.cb.winner, multi: this.cb.cs.filter(c => c >= 0).length > 1 } : null,
        sum: this.sum, over: this.over, rd: this.rd, first: this.first, lw: this.lastWinner == null ? null : this.lastWinner, draw: this.lastDraw
      };
    }
  }

  // ---------- боты ----------
  function botMoveH(g, seat) {
    const h = g.hands[seat], t = g.trick, tr = g.trump;
    const cost = c => PT[c.r] + (c.s === tr ? 9 : 0) + c.r * 0.1;
    const sc = a => a.reduce((x, c) => x + cost(c), 0);
    const byCost = (a, b) => sc(a) - sc(b);
    if (!t) {
      // Ход несколькими картами одной масти: «верхушка» масти, которую нечем перебить, плюс изредка сброс мелочи
      const known = h.concat(g.taken[seat] || [], g.tc ? [g.tc] : []);
      const have = (s2, r2) => known.some(c => c.s === s2 && c.r === r2);
      const trumpsLeft = 9 - known.filter(c => c.s === tr).length;
      let best = null, bestV = 0;
      for (let s2 = 0; s2 < 4; s2++) {
        const gr = h.filter(c => c.s === s2).sort((a, b) => b.r - a.r);
        for (let k = 2; k <= Math.min(3, gr.length); k++) {
          const L = gr.slice(0, k);
          let dom = true;
          for (let r2 = L[k - 1].r + 1; r2 < 9; r2++) if (!have(s2, r2)) dom = false;
          if (!dom || pts(L) < 10) continue;
          const risk = s2 === tr || trumpsLeft === 0 ? 0 : Math.min(1, trumpsLeft / 7);
          const prob = s2 === tr ? 0.9 : 0.95 - 0.5 * risk;
          const v = pts(L) * prob;
          if (g.brng() < prob && v > bestV) { best = L; bestV = v; }
        }
      }
      if (best) return best;
      // изредка выкладываем сразу две-три мелкие карты одной не козырной масти (сброс и маскировка)
      for (let s2 = 0; s2 < 4; s2++) {
        const junk = h.filter(c => c.s === s2 && s2 !== tr && c.r <= 3);
        if (junk.length >= 2 && h.length === 4 && g.brng() < 0.22) return junk.slice(0, junk.length >= 3 && g.brng() < 0.3 ? 3 : 2);
      }
      return [h.slice().sort((a, b) => cost(a) - cost(b))[0]];
    }
    const cs = combos(h, t.need), top = t.plays[t.top];
    const mate = g.mode === 'teams' && top.seat !== seat && (top.seat % 2) === (seat % 2);
    const wn = cs.filter(x => wins(top.cards, x, tr)).sort(byCost);
    const val = t.plays.filter(p => p.beat).reduce((a, p) => a + pts(p.cards), 0);
    const last = t.plays.length === t.order.length - 1;
    if (mate) {
      if (last) { // напарник берёт взятку и никто не перебьёт: подкидываем очки (не козыри)
        const give = cs.filter(x => x.every(c => c.s !== tr)).sort((a, b) => pts(b) - pts(a))[0];
        if (give && pts(give) > 0) return give;
      }
      return cs.slice().sort(byCost)[0];
    }
    if (wn.length) { const w = wn[0], gain = val + pts(w); if (gain >= 8 || sc(w) <= gain) return w; }
    return cs.slice().sort(byCost)[0];
  }


  // Сильный бот (дуэль): выбирает ход по множеству случайных раскладов скрытых карт соперника (метод Монте-Карло)
  const MC = { ms: 200, worlds: 150, min: 10 };
  function mcMove(g, seat) {
    const opp = 1 - seat, h = g.hands[seat], t = g.trick, tr = g.trump;
    let cand;
    if (!t) {
      cand = [];
      for (let s = 0; s < 4; s++) { const gr = h.filter(c => c.s === s); for (let k = 1; k <= Math.min(3, gr.length); k++) combos(gr, k).forEach(x => cand.push(x)); }
    } else cand = combos(h, t.need);
    if (cand.length <= 1) return cand[0] || [h[0]];
    const seen = g.seen || [], sk = new Set(seen.map(key));
    h.forEach(c => sk.add(key(c)));
    const deckN = g.deck.length, oppN = g.hands[opp].length;
    const tcIn = g.tc && deckN > 0 ? g.tc : null; // козырная карта лежит внизу колоды
    const forcedOpp = [];
    if (g.tc && deckN === 0 && !sk.has(key(g.tc))) forcedOpp.push(g.tc);
    if (tcIn) sk.add(key(tcIn));
    if (t) t.plays.forEach(p => p.cards.forEach(c => sk.add(key(c))));
    forcedOpp.forEach(c => sk.add(key(c)));
    const pool = mkDeck().filter(c => !sk.has(key(c)));
    const visible = new Set(seen.map(key));
    const tot = new Float64Array(cand.length); let worlds = 0; const t0 = Date.now();
    while (worlds < MC.worlds && (worlds < MC.min || Date.now() - t0 < MC.ms)) {
      worlds++;
      const pl = shuf(pool.slice(), g.brng);
      const needOpp = oppN - forcedOpp.length, oh = forcedOpp.concat(pl.splice(0, Math.max(0, needOpp)));
      const dk = pl.splice(0, tcIn ? deckN - 1 : deckN);
      const deck = tcIn ? [tcIn, ...dk] : dk;
      for (let i = 0; i < cand.length; i++) {
        const c = Object.create(Game.prototype);
        const hands = []; hands[seat] = h.slice(); hands[opp] = oh.slice();
        const taken = []; taken[seat] = g.taken[seat].slice(); taken[opp] = g.taken[opp].filter(x => visible.has(key(x)));
        Object.assign(c, { mode: g.mode, n: 2, thr: g.thr, redeal: false, rng: g.rng, brng: g.brng, alive: [true, true], pen: g.pen.slice(), eggs: g.eggs, round: g.round, over: null, sum: null, cb: null, rd: null, first: g.first,
          hands, taken, tk: g.tk.slice(), deck: deck.slice(), phase: 'play', trump: tr, tc: g.tc, turn: g.turn, lastWinner: g.lastWinner, seen: [], lastDraw: null,
          trick: t ? { leader: t.leader, need: t.need, order: t.order.slice(), plays: t.plays.map(p => ({ seat: p.seat, cards: p.cards.slice(), beat: p.beat })), top: t.top, special: false } : null });
        if (!c.play(seat, cand[i]).ok) { tot[i] -= 1e6; continue; }
        let guard = 0;
        while (c.phase !== 'scored' && guard++ < 200) {
          if (c.phase === 'combo') c.reveal();
          else if (c.phase === 'resolve') c.collect();
          else if (c.phase === 'play') c.play(c.turn, botMoveH(c, c.turn));
          else break;
        }
        if (c.sum) tot[i] += c.sum.add[opp] - c.sum.add[seat];
      }
    }
    let bi = 0; for (let i = 1; i < cand.length; i++) if (tot[i] > tot[bi]) bi = i;
    return cand[bi];
  }
  // Уровни: easy (иногда ошибается), normal (простые правила), master (Монте-Карло, только дуэль)
  function botMove(g, seat) {
    const lv = g.level || 'master';
    if (lv === 'master' && g.mode === 'duel' && MC.on !== false && g.n === 2) { try { return mcMove(g, seat); } catch (e) {} }
    if (lv === 'easy' && g.brng() < 0.35) {
      const h = g.hands[seat], t = g.trick;
      if (!t) { const gr = h.filter(c => c.s === h[Math.floor(g.brng() * h.length)].s), k = 1 + Math.floor(g.brng() * Math.min(2, gr.length)); return gr.slice(0, k); }
      const cs = combos(h, t.need); return cs[Math.floor(g.brng() * cs.length)];
    }
    return botMoveH(g, seat);
  }
  // детерминированный генератор по seed (mulberry32): раздачи онлайн-партий можно повторить на сервере
  const prng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const api = { prng, Game, botMove, botMoveH, MC, comboOf, wins, beats, combos, pts, key, PT, CN, pf2, pf3 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
