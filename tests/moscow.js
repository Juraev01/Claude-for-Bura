// Москва: три туза (с козырным) автоматически идут на стол, соперник отдаёт любые три карты, четвёртая карта остаётся у владельца
const { Game } = require('../public/engine.js');
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const C = (s, r) => ({ s, r });
for (const mode of ['duel', 'ffa', 'teams']) {
  const g = new Game({ mode, rng: () => 0.5 }); g.startRound();
  g.trump = 0;
  g.hands = Array.from({ length: g.n }, (_, i) => (i === 0 ? [C(0, 8), C(1, 8), C(2, 8), C(3, 0)] : [C(1, 0), C(2, 1), C(3, 2), C(1, 3)].map((c, k) => C((c.s + i) % 4, k + i))));
  g.deck = [C(1, 4), C(2, 4), C(3, 4), C(0, 4), C(1, 5), C(2, 5), C(3, 5), C(0, 5), C(1, 6), C(2, 6)];
  g.turn = 0; g.trick = null; g.phase = 'play'; g.cb = null;
  ok(g.checkCombos() && g.phase === 'combo' && g.cb.kind === 0 && g.cb.winner === 0, mode + ': Москва не найдена');
  g.reveal();
  ok(g.phase === 'play' && g.trick && g.trick.plays.length === 1 && g.trick.plays[0].cards.length === 3, mode + ': три туза не выложены на стол');
  ok(g.trick.plays[0].cards.every(c => c.r === 8) && g.trick.plays[0].cards.some(c => c.s === 0), mode + ': туза не те');
  ok(g.hands[0].length === 1 && g.hands[0][0].r === 0, mode + ': четвёртая карта должна остаться');
  ok(g.turn === g.order(0)[1] && g.trick.need === 3, mode + ': ход должен перейти к сопернику, нужно 3 карты');
  // остальные отдают по любым трём картам
  for (let k = 1; k < g.n; k++) { const s = g.turn, r = g.play(s, g.hands[s].slice(0, 3).map(c => ({ s: c.s, r: c.r }))); ok(r.ok && !r.beat, mode + ': ответ не принят ' + (r.err || '')); }
  ok(g.phase === 'resolve' && g.trick.winner === 0, mode + ': взятку должен забрать владелец Москвы');
  g.collect(); ok(g.taken[0].length === 3 * g.n && g.tk[0] === 1, mode + ': забрано карт ' + g.taken[0].length);
  ok(g.turn === 0 && g.order(0).every(s => g.hands[s].length <= 4), mode + ': следующий заход у владельца');
}
// другие комбинации по-прежнему вскрываются целиком
{ const g = new Game({ mode: 'duel', rng: () => 0.5 }); g.startRound(); g.trump = 0;
  g.hands = [[C(0, 3), C(0, 4), C(0, 5), C(0, 6)], [C(1, 0), C(2, 1), C(3, 2), C(1, 3)]]; g.turn = 0; g.trick = null; g.phase = 'play';
  g.checkCombos(); g.reveal(); ok(g.phase === 'resolve' && g.trick.special && g.hands[0].length === 0 && g.hands[1].length === 0, 'Бура должна вскрываться целиком'); }
console.log('PROBLEMS', bad);
