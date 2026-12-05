// Нагрузка: много одновременных партий с ботами на реальной скорости; смотрим задержку цикла событий
const WebSocket = require('ws'), { spawn } = require('child_process'), N = +process.argv[2] || 40, DUR = +process.argv[3] || 25e3;
const PORT = 3124, DIR = '/tmp/sgload_' + Date.now(); require('fs').mkdirSync(DIR, { recursive: true });
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DATA_DIR: DIR, GAME_SPEED: process.env.GAME_SPEED || '0.25' }, stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await sleep(1300); const ws = [];
  for (let i = 0; i < N; i++) {
    const h = new WebSocket('ws://localhost:' + PORT, { headers: { 'x-forwarded-for': '10.0.' + (i >> 8) + '.' + (i & 255) } }); h.n = 0; h.on('message', d => { const j = JSON.parse(d); if (j.t === 'gm') h.n++; });
    h.on('open', () => { h.send(JSON.stringify({ t: 'create' })); setTimeout(() => h.send(JSON.stringify({ t: 'start', mode: 'teams', gid: 'L' + i, cfg: { thr: 12, lv: 'master' }, seats: [{ id: 'h', name: 'A' }, { kind: 'bot', name: 'b1' }, { kind: 'bot', name: 'b2' }, { kind: 'bot', name: 'b3' }] })), 300); setTimeout(() => h.terminate(), 900); });
    ws.push(h);
  }
  // меряем отклик сервера: ping/pong по отдельному соединению
  const p = new WebSocket('ws://localhost:' + PORT); await new Promise(r => p.on('open', r)); const lat = [];
  p.on('message', d => { const j = JSON.parse(d); if (j.t === 'pong' && p.t0) { lat.push(Date.now() - p.t0); } });
  const t0 = Date.now(); while (Date.now() - t0 < DUR) { p.t0 = Date.now(); p.send(JSON.stringify({ t: 'ping' })); await sleep(250); }
  lat.sort((a, b) => a - b); const msgs = ws.reduce((a, h) => a + h.n, 0);
  console.log('games', N, 'view msgs', msgs, 'ping p50', lat[lat.length >> 1], 'p95', lat[Math.floor(lat.length * .95)], 'max', lat[lat.length - 1]);
  try { const f = require('fs').readFileSync('/proc/' + srv.pid + '/stat', 'utf8').split(' '); console.log('server cpu seconds', ((+f[13] + +f[14]) / 100).toFixed(1), 'of', DUR / 1000); } catch (e) {}
  srv.kill(); process.exit(0);
})();
