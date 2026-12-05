const WebSocket = require('ws'), { spawn } = require('child_process');
const PORT = 3122, DIR = '/tmp/sgws_' + Date.now(); require('fs').mkdirSync(DIR, { recursive: true });
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: DIR, GAME_SPEED: '0.02', BOT_MC_MS: '5' }, stdio: 'inherit' });
const bad = []; const ok = (c, m) => { if (!c) { bad.push(m); console.log('FAIL', m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const open = () => new Promise(res => { const w = new WebSocket('ws://localhost:' + PORT); w.msgs = []; w.on('message', d => w.msgs.push(JSON.parse(d))); w.on('open', () => res(w)); });
const has = (w, f) => w.msgs.some(f);
(async () => {
  await sleep(1200);
  const h = await open(); h.send(JSON.stringify({ t: 'create' })); await sleep(200);
  const code = h.msgs.find(m => m.t === 'created').code;
  const g = await open(); g.send(JSON.stringify({ t: 'join', code })); await sleep(200);
  ok(has(g, m => m.t === 'joined'), 'joined');
  h.send(JSON.stringify({ t: 'start', mode: 'duel', gid: 'x1', cfg: { thr: 11, clock: 0, lv: 'master' }, seats: [{ id: 'h', name: 'A' }, { id: 'g1', name: 'B' }] }));
  await sleep(500);
  ok(has(h, m => m.t === 'gm' && m.m && m.m.t === 'v'), 'host got view');
  ok(has(g, m => m.t === 'm' && m.m && m.m.t === 'v'), 'guest got view');
  const v = g.msgs.filter(m => m.t === 'm' && m.m.t === 'v').pop().m;
  ok(JSON.stringify(v).length < 6000, 'view small');
  // bad start: wrong seat count
  const h2 = await open(); h2.send(JSON.stringify({ t: 'create' })); await sleep(150);
  h2.send(JSON.stringify({ t: 'start', mode: 'duel', seats: [{ id: 'h' }] })); await sleep(150);
  ok(has(h2, m => m.t === 'err'), 'bad start rejected');
  // guest leaves -> host gets over view
  g.send(JSON.stringify({ t: 'leave' })); await sleep(600);
  const last = h.msgs.filter(m => m.t === 'gm' && m.m.t === 'v').pop().m;
  ok(JSON.stringify(last).includes('over'), 'host sees game over after guest leaves');
  console.log('PROBLEMS', bad); srv.kill(); process.exit(bad.length ? 1 : 0);
})();
