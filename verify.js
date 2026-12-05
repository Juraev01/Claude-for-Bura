'use strict';
// Проверка итога онлайн-партии: сервер сам повторяет партию движком по своему seed и журналу ходов хозяина.
// Раздачи нельзя подобрать (seed выдаёт сервер), ходы гостей должны совпасть с теми, что прошли через сервер,
// а итог считается заново, поэтому хозяин не может объявить победителем кого захочет.
const Engine = require('./public/engine.js');
const N = { duel: 2, ffa: 3, teams: 4 };
const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;

// g: { seed, mode, thr, redeal, clock, pl (множество pid людей), gm (ходы гостей, прошедшие через сервер), off (кто отключался) }
function verify(g, j) {
  const bad = why => ({ ok: false, why });
  if (g.seed == null) return bad('noseed');
  const n = N[g.mode]; if (!n) return bad('mode');
  if (!Array.isArray(j.log) || j.log.length > 3000 || !Array.isArray(j.seats) || j.seats.length !== n) return bad('format');
  const seats = j.seats.map(String), humans = seats.filter(p => p !== 'b');
  if (new Set(humans).size !== humans.length || humans.length !== g.pl.size || humans.some(p => !g.pl.has(p))) return bad('seats');
  const G = new Engine.Game({ mode: g.mode, thr: g.thr, redeal: g.redeal, rng: Engine.prng(g.seed), brng: Math.random });
  G.startRound();
  const adv = () => { for (let i = 0; i < 600; i++) { const ph = G.phase; if (ph === 'combo') G.reveal(); else if (ph === 'resolve') G.collect(); else if (ph === 'scored') G.nextRound(); else break; } };
  const quit = [], rel = new Map(); for (const m of g.gm) { if (!rel.has(m.pid)) rel.set(m.pid, []); rel.get(m.pid).push(m); }
  for (const e of j.log) {
    if (!Array.isArray(e)) return bad('entry');
    const seat = e[1]; if (!int(seat, 0, n - 1)) return bad('seat');
    const pid = seats[seat];
    if (e[0] === 'p') {
      if (!Array.isArray(e[2]) || e[2].length < 1 || e[2].length > 4 || e[2].some(c => !Array.isArray(c) || !int(c[0], 0, 3) || !int(c[1], 0, 20))) return bad('cards');
      adv(); if (G.phase !== 'play') return bad('phase');
      if (pid !== 'b' && pid !== 'h') {
        const q = rel.get(pid) || [], key = JSON.stringify(e[2]), k = q.findIndex(m => m.t === 'play' && m.c === key);
        if (k >= 0) q.splice(0, k + 1);
        else if (!(e[3] === 'a' && g.off.has(pid))) return bad('guestmove');
      }
      if (!G.play(seat, e[2].map(c => ({ s: c[0], r: c[1] }))).ok) return bad('illegal');
    } else if (e[0] === 'f') {
      if (G.phase === 'over') return bad('over');
      const why = e[2];
      if (pid === 'b') return bad('botforfeit');
      if (pid !== 'h') {
        if (why === 'surrender') { const q = rel.get(pid) || []; if (!q.some(m => m.t === 'surrender')) return bad('surrender'); }
        else if (why === 'left') { if (!g.off.has(pid)) return bad('left'); }
        else if (why === 'time') { if (!(g.clock > 0)) return bad('time'); }
        else return bad('why');
      } else if (!['surrender', 'left', 'time'].includes(why)) return bad('why');
      if (pid !== 'b' && (why === 'surrender' || why === 'left')) quit.push(pid);
      G.forfeit(seat, why);
    } else return bad('op');
  }
  adv();
  if (G.phase !== 'over' || !G.over) return bad('unfinished');
  const winners = G.over.winners.map(s => seats[s]).filter(p => p !== 'b');
  return { ok: true, winners, quit };
}
module.exports = verify;
