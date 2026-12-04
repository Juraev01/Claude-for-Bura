const E = require('../public/engine.js');
const { Game, botMove, key, pts } = E;
E.MC.worlds = 6; E.MC.min = 2;
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const bad = [];
const stats = {};
function check(g, tag) {
  const all = [...g.hands.flat(), ...g.deck, ...g.taken.flat(), ...(g.trick ? g.trick.plays.flatMap(p => p.cards) : [])].map(key);
  if (all.length !== 36 || new Set(all).size !== 36) bad.push(tag + ' cards ' + all.length + '/' + new Set(all).size);
  const sizes = g.order(0).map(s => g.hands[s].length).filter(n => n > 0 || g.phase === 'play');
  if (g.phase === 'play' && !g.trick && new Set(g.order(0).map(s => g.hands[s].length)).size > 1) bad.push(tag + ' uneven hands ' + g.order(0).map(s => g.hands[s].length));
}
for (const mode of ['duel', 'ffa', 'teams']) {
  const st = stats[mode] = { games: 0, rounds: 0, tricks: 0, combos: 0, eggs: 0, eggBurn: 0, pts120: 0, bad120: 0, maxRounds: 0, outs: 0 };
  for (let seed = 1; seed <= 400; seed++) {
    const g = new Game({ mode, thr: [6, 8, 12][seed % 3], redeal: seed % 4 === 0, rng: mulberry(seed * 7919 + mode.length) });
    g.startRound(); let steps = 0;
    while (g.phase !== 'over' && steps++ < 4000) {
      check(g, mode + '#' + seed);
      if (g.phase === 'combo') {
        const before = g.combosNow().slice(), seats = g.order(g.turn);
        const best = Math.max(...before), w = seats.find(s => before[s] === best);
        if (g.cb.winner !== w || g.cb.kind !== best) bad.push(mode + '#' + seed + ' combo winner wrong');
        st.combos++; g.reveal(); continue;
      }
      if (g.phase === 'play') {
        const seat = g.turn, mv = botMove(g, seat);
        const r = g.play(seat, mv.map(c => ({ s: c.s, r: c.r })));
        if (!r.ok) { bad.push(mode + '#' + seed + ' bot illegal ' + r.err); break; }
        continue;
      }
      if (g.phase === 'resolve') {
        const t = g.trick; st.tricks++;
        // независимая проверка победителя обычной взятки
        if (!t.special) {
          let top = t.plays[0];
          for (const p of t.plays.slice(1)) { if (E.wins(top.cards, p.cards, g.trump)) top = p; }
          if (top.seat !== t.winner) bad.push(mode + '#' + seed + ' trick winner wrong');
          if (t.plays.some(p => p.cards.length !== t.need)) bad.push(mode + '#' + seed + ' wrong card count');
        }
        g.collect();
        if (g.phase === 'scored') {
          st.rounds++;
          const S = g.sum, total = Object.values(S.P).reduce((a, b) => a + b, 0);
          if (total === 120) st.pts120++; else { st.bad120++; bad.push(mode + '#' + seed + ' points ' + total); }
          if (S.egg) st.eggs++; if (S.burnt) st.eggBurn++; st.outs += S.out.length;
        }
        continue;
      }
      if (g.phase === 'scored') { const lw = g.lastWinner, over = !!g.over; g.nextRound(); if (!over && g.phase === 'play' && g.alive[lw] && g.first !== lw) bad.push(mode + '#' + seed + ' next round must start with last trick winner ' + lw + ' got ' + g.first); continue; }
    }
    if (g.phase !== 'over') bad.push(mode + '#' + seed + ' did not finish (phase ' + g.phase + ', steps ' + steps + ')');
    else {
      st.games++; st.maxRounds = Math.max(st.maxRounds, g.round);
      if (!g.over.winners.length || !g.over.losers.length) bad.push(mode + '#' + seed + ' empty result');
      if (g.over.winners.some(s => g.over.losers.includes(s))) bad.push(mode + '#' + seed + ' winner is loser');
    }
  }
}
console.log(JSON.stringify(stats, null, 1));
console.log('problems:', bad.length); bad.slice(0, 12).forEach(b => console.log(' -', b));
