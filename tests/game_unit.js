// Серверная партия без браузера: боты, люди, сдача, часы, отключение, чужих карт в видах нет
const SrvGame = require('../game.js'), Engine = require('../public/engine.js');
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
function run(opts) {
  return new Promise(resolve => {
    const log = { views: {}, rx: [], go: {} };
    const seats = opts.seats;
    let g;
    const send = (pid, m) => {
      if (m.t === 'go') log.go[pid] = m;
      if (m.t === 'rx') log.rx.push([pid, m]);
      if (m.t !== 'v') return;
      (log.views[pid] = log.views[pid] || []).push(m.v);
      const v = m.v;
      // в виде только свои карты
      if (v.hand.length !== v.hc[v.me]) bad.push('чужие карты в виде seat ' + v.me);
      if (opts.play && !(opts.stop && opts.stop(pid, v, g))) setImmediate(() => {
        if (g.done) return; const seat = g.seatOf(pid);
        if (v.phase === 'play' && v.turn === seat && g.G.phase === 'play' && g.G.turn === seat) g.handle(pid, { t: 'play', cards: Engine.botMove(g.G, seat).map(c => [c.s, c.r]) });
        else if (v.phase === 'scored') g.handle(pid, { t: 'ready' });
      });
    };
    g = new SrvGame({ mode: opts.mode, cfg: opts.cfg || { thr: 6, redeal: true }, seats, gid: 'x1', send, speed: opts.speed == null ? 0.004 : opts.speed, onEnd: res => resolve({ res, g, log }) });
    g.G.level = 'normal'; if (opts.setup) opts.setup(g, log);
    g.start();
    setTimeout(() => resolve({ res: null, g, log }), opts.timeout || 20000);
  });
}
(async () => {
  // 1. дуэль человек против бота: партия доходит до конца, итог согласован
  let r = await run({ mode: 'duel', seats: [{ kind: 'human', pid: 'a', name: 'A', ava: 'g:0' }, { kind: 'bot', name: 'Бот', ava: 'g:1' }], play: true });
  ok(r.res && r.res.gid === 'x1' && r.res.winners.length + r.res.losers.length === 1, 'duel finished ' + JSON.stringify(r.res));
  ok(r.res && (r.res.winners[0] || r.res.losers[0]) === 'a' && r.res.bots, 'result mapped to pid');
  ok(r.log.go.a && r.log.go.a.you === 0 && r.log.go.a.seats[1].kind === 'bot', 'go message');
  // 2. трое: два человека и бот, один человек отключается на середине: за него ходит автомат, партия доходит до конца
  let n = 0;
  r = await run({ mode: 'ffa', speed: 0.004, seats: [{ kind: 'human', pid: 'a', name: 'A', ava: '' }, { kind: 'human', pid: 'b', name: 'B', ava: '' }, { kind: 'bot', name: 'Бот', ava: '' }], play: true, stop: (pid, v, g) => { if (pid === 'b' && ++n > 3) { g.setOff('b', true); return true; } return false; } });
  ok(r.res && r.res.winners.concat(r.res.losers).length >= 1, 'ffa with offline player finished ' + JSON.stringify(r.res));
  // 3. сдача: проигрыш сдавшегося, пометка quit
  r = await run({ mode: 'duel', seats: [{ kind: 'human', pid: 'a', name: 'A', ava: '' }, { kind: 'human', pid: 'b', name: 'B', ava: '' }], play: false, setup: g => setTimeout(() => g.handle('b', { t: 'surrender' }), 50) });
  ok(r.res && r.res.winners[0] === 'a' && r.res.losers[0] === 'b' && r.res.quit.includes('b') && r.res.why === 'surrender', 'surrender ' + JSON.stringify(r.res));
  // 4. выход со стола
  r = await run({ mode: 'ffa', seats: [{ kind: 'human', pid: 'a', name: 'A', ava: '' }, { kind: 'human', pid: 'b', name: 'B', ava: '' }, { kind: 'bot', name: 'Бот', ava: '' }], play: false, setup: g => setTimeout(() => g.leave('a'), 50) });
  ok(r.res && r.res.losers[0] === 'a' && r.res.quit.includes('a') && r.res.winners.includes('b'), 'leave ' + JSON.stringify(r.res));
  // 4b. время на ход (без часов): игрок отключился и не ходит, по истечении времени проигрывает, победа второму
  r = await run({ mode: 'duel', speed: 0.01, seats: [{ kind: 'human', pid: 'a', name: 'A', ava: '' }, { kind: 'human', pid: 'b', name: 'B', ava: '' }], play: false, setup: g => setTimeout(() => g.setOff(g.G.turn === 0 ? 'a' : 'b', true), 20) });
  ok(r.res && r.res.why === 'time' && r.res.winners.length === 1 && r.res.losers.length === 1 && r.res.quit.length === 1, 'move timeout ' + JSON.stringify(r.res));
  // 5. часы: игрок не ходит, время кончается
  r = await run({ mode: 'duel', cfg: { thr: 6, clock: 1 }, speed: 1, timeout: 8000, seats: [{ kind: 'human', pid: 'a', name: 'A', ava: '' }, { kind: 'human', pid: 'b', name: 'B', ava: '' }], play: false });
  ok(r.res && r.res.why === 'time' && r.res.losers.length === 1 && r.res.quit.length === 1, 'clock timeout ' + JSON.stringify(r.res));
  // 6. нелегальный ход: игрок получает актуальный вид, партия не ломается
  r = await run({ mode: 'duel', timeout: 600, seats: [{ kind: 'human', pid: 'a', name: 'A', ava: '' }, { kind: 'human', pid: 'b', name: 'B', ava: '' }], play: false, setup: (g, log) => setTimeout(() => { const before = (log.views.a || []).length; g.handle('a', { t: 'play', cards: [[0, 99]] }); g.handle('a', { t: 'play', cards: 'x' }); g.handle('zzz', { t: 'play', cards: [[0, 1]] }); ok((log.views.a || []).length === before + 1, 'bad move -> one fresh view'); }, 80) });
  // 7. реакции: быстрые повторы режутся, чужая реакция уходит остальным
  r = await run({ mode: 'duel', timeout: 400, seats: [{ kind: 'human', pid: 'a', name: 'A', ava: '' }, { kind: 'human', pid: 'b', name: 'B', ava: '' }], play: false, setup: (g, log) => setTimeout(() => { g.handle('a', { t: 'rx', e: 'up' }); g.handle('a', { t: 'rx', e: 'down' }); g.handle('a', { t: 'rx', e: 'lol' }); ok(log.rx.length === 1 && log.rx[0][0] === 'b', 'rx relayed once ' + JSON.stringify(log.rx)); }, 50) });
  console.log('problems:', bad.length, bad); process.exit(bad.length ? 1 : 0);
})();
