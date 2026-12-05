// Повтор партии на сервере: честная партия проходит, подделка не проходит
const assert = require('assert'), Engine = require('../public/engine.js'), verify = require('../verify.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
// пишем журнал аккуратно: seat запоминаем до хода
function run(mode, seed, seats, opts) {
  const n = { duel: 2, ffa: 3, teams: 4 }[mode], G = new Engine.Game({ mode, thr: 5, rng: Engine.prng(seed), brng: Math.random }); G.level = 'normal'; G.startRound();
  const log = [], gm = [];
  for (let k = 0; k < 6000 && G.phase !== 'over'; k++) {
    if (G.phase === 'combo') G.reveal(); else if (G.phase === 'resolve') G.collect(); else if (G.phase === 'scored') G.nextRound();
    else if (G.phase === 'play') { const s = G.turn, mv = Engine.botMove(G, s), c = mv.map(x => [x.s, x.r]); if (G.play(s, mv).ok) { log.push(['p', s, c, 'h']); if (seats[s] !== 'h' && seats[s] !== 'b') gm.push({ pid: seats[s], t: 'play', c: JSON.stringify(c) }); } }
  }
  return { G, log, gm, winners: G.over.winners.map(s => seats[s]).filter(p => p !== 'b') };
}
for (const [mode, seats] of [['duel', ['h', 'g1']], ['ffa', ['h', 'g1', 'b']], ['teams', ['h', 'g1', 'g2', 'b']]]) {
  for (let seed = 1; seed <= 6; seed++) {
    const r = run(mode, seed * 7919, seats), g = { seed: seed * 7919, mode, thr: 5, redeal: false, clock: 0, pl: new Set(seats.filter(x => x !== 'b')), gm: r.gm, off: new Set() };
    const v = verify(g, { log: r.log, seats, winners: r.winners });
    ok(v.ok && JSON.stringify(v.winners.sort()) === JSON.stringify(r.winners.slice().sort()), mode + ' честная партия ' + seed + ' ' + JSON.stringify(v));
    // подделка 1: другой seed (хозяин подобрал раздачу): ходы не сойдутся
    ok(!verify({ ...g, seed: g.seed + 1 }, { log: r.log, seats, winners: r.winners }).ok, mode + ' чужой seed не проходит');
    // подделка 2: журнал обрезан (партия не закончена)
    ok(!verify(g, { log: r.log.slice(0, -3), seats, winners: r.winners }).ok, mode + ' обрезанный журнал');
    // подделка 3: ход гостя, которого он не делал
    if (r.gm.length) { const gm2 = r.gm.slice(1); ok(!verify({ ...g, gm: gm2 }, { log: r.log, seats, winners: r.winners }).ok, mode + ' ход гостя без подтверждения сервера'); }
    // подделка 4: сдача гостя без его сообщения
    const f = r.log.length > 4 ? [...r.log.slice(0, 4), ['f', seats.indexOf('g1'), 'surrender']] : null;
    if (f) ok(!verify(g, { log: f, seats, winners: ['h'] }).ok, mode + ' сдача гостя без сообщения');
    // подделка 5: нелегальный ход (карта не из руки)
    ok(!verify(g, { log: [['p', 0, [[0, 99]], 'h']], seats, winners: ['h'] }).ok, mode + ' нелегальная карта');
    // подделка 6: seats не те люди
    ok(!verify(g, { log: r.log, seats: seats.map(x => x === 'g1' ? 'g3' : x), winners: r.winners }).ok, mode + ' чужие игроки');
  }
}
// сдача гостя, подтверждённая сообщением, проходит; «таймаут» без часов не проходит
{ const seats = ['h', 'g1'], seed = 4242, g = { seed, mode: 'duel', thr: 5, redeal: false, clock: 0, pl: new Set(['h', 'g1']), gm: [{ pid: 'g1', t: 'surrender', c: '' }], off: new Set() };
  const v = verify(g, { log: [['f', 1, 'surrender']], seats, winners: ['h'] }); ok(v.ok && v.winners[0] === 'h', 'сдача по сообщению гостя');
  ok(!verify({ ...g, gm: [] }, { log: [['f', 1, 'surrender']], seats, winners: ['h'] }).ok, 'сдача без сообщения');
  ok(!verify(g, { log: [['f', 1, 'time']], seats, winners: ['h'] }).ok, 'таймаут без часов');
  ok(verify({ ...g, clock: 30 }, { log: [['f', 1, 'time']], seats, winners: ['h'] }).ok, 'таймаут при включённых часах');
  ok(!verify({ ...g, seed: null }, { log: [['f', 1, 'surrender']], seats, winners: ['h'] }).ok, 'без seed');
}
console.log('problems:', bad); process.exit(bad ? 1 : 0);
