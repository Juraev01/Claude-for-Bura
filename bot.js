'use strict';
// Telegram-бот: отвечает на /start и открывает игру. Работает только если задан BOT_TOKEN.
module.exports = function startBot(opts) {
  const token = opts.token, app = opts.appUrl, base = opts.api || 'https://api.telegram.org';
  let off = 0, stopped = false, ctl = null;
  const clean = s => String(s).split(token).join('***');
  async function call(method, body, sig) {
    const r = await fetch(base + '/bot' + token + '/' + method, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}), signal: sig
    });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) { const e = new Error(method + ': ' + (j.description || r.status)); e.code = j.error_code || r.status; throw e; }
    return j.result;
  }
  const kb = text => ({ inline_keyboard: [[{ text: text || '🎴 Играть', web_app: { url: app } }]] });
  const HELLO = '🎴 <b>Бур-козёл</b>\n\nКарточная игра для компании: дуэль, трое на трое и команды 2×2. Играйте с друзьями или с ботами.\n\nТолько виртуальные монеты, без реальных ставок.';
  async function onMsg(m) {
    if (!m || !m.chat || m.chat.type !== 'private') return;
    const t = (m.text || '').trim().split(/\s+/)[0].toLowerCase().replace(/@.*$/, '');
    if (t === '/rules') return call('sendMessage', { chat_id: m.chat.id, text: 'Правила, очки карт и комбинации — в игре: раздел «Правила и обучение».', reply_markup: kb('📖 Открыть правила') });
    if (t === '/start' || t === '/play') return call('sendMessage', { chat_id: m.chat.id, text: HELLO, parse_mode: 'HTML', reply_markup: kb() });
    return call('sendMessage', { chat_id: m.chat.id, text: 'Нажмите кнопку, чтобы сесть за стол.', reply_markup: kb() });
  }
  async function loop() {
    let wait = 1000;
    while (!stopped) {
      try {
        ctl = new AbortController();
        const ups = await call('getUpdates', { offset: off, timeout: 25, allowed_updates: ['message'] }, ctl.signal);
        wait = 1000;
        for (const u of ups) { off = u.update_id + 1; try { await onMsg(u.message); } catch (e) { console.log('bot msg:', clean(e.message)); } }
      } catch (e) {
        if (stopped) break;
        console.log('bot poll:', clean(e.message));
        await new Promise(r => setTimeout(r, e.code === 409 ? 5000 : wait));
        wait = Math.min(wait * 2, 30000);
      }
    }
  }
  (async () => {
    try {
      await call('deleteWebhook', {});
      await call('setMyCommands', { commands: [{ command: 'start', description: 'Начать игру' }, { command: 'play', description: 'Открыть стол' }, { command: 'rules', description: 'Правила игры' }] });
      await call('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Играть', web_app: { url: app } } });
      console.log('bot: ready');
    } catch (e) { console.log('bot setup:', clean(e.message)); }
    loop();
  })();
  return () => { stopped = true; try { ctl && ctl.abort(); } catch (e) {} };
};
