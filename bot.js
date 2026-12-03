'use strict';
// Telegram-бот: отвечает на /start и открывает игру. Работает только если задан BOT_TOKEN.
module.exports = function startBot(opts) {
  const token = opts.token, app = opts.appUrl, base = opts.api || 'https://api.telegram.org';
  let off = 0, stopped = false, ctl = null;
  const fs = require('fs'), path = require('path'), AF = opts.dataDir ? path.join(opts.dataDir, 'admins.json') : null;
  let admins = [];
  try { if (AF) admins = JSON.parse(fs.readFileSync(AF, 'utf8')); } catch (e) {}
  if (opts.adminChat) admins = [...new Set([...admins, ...String(opts.adminChat).split(',').map(x => x.trim()).filter(Boolean)])];
  const saveAdmins = () => { try { if (AF) fs.writeFileSync(AF, JSON.stringify(admins)); } catch (e) {} };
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
  let bannerId = null;
  async function hello(chat) {
    const text = HELLO, reply_markup = kb();
    try {
      const r = await call('sendPhoto', { chat_id: chat, photo: bannerId || app.replace(/\/+$/, '') + '/promo/banner.jpg', caption: text, parse_mode: 'HTML', reply_markup });
      if (!bannerId && r && r.photo && r.photo.length) bannerId = r.photo[r.photo.length - 1].file_id;
      return r;
    } catch (e) { console.log('bot photo:', clean(e.message)); bannerId = null; return call('sendMessage', { chat_id: chat, text, parse_mode: 'HTML', reply_markup }); }
  }
  const HELLO = '🎴 <b>Бур-козёл</b>\n\nКарточная игра для компании: дуэль, трое на трое и команды 2×2. Играйте с друзьями или с ботами.\n\nИгра для развлечения: монеты виртуальные и не имеют денежной стоимости.';
  async function onMsg(m) {
    if (!m || !m.chat || m.chat.type !== 'private') return;
    const t = (m.text || '').trim().split(/\s+/)[0].toLowerCase().replace(/@.*$/, '');
    if (t === '/admin') {
      const k = (m.text || '').trim().split(/\s+/)[1] || '';
      try { await call('deleteMessage', { chat_id: m.chat.id, message_id: m.message_id }); } catch (e) {}
      if (!opts.adminKey || k !== opts.adminKey) return;
      const id = String(m.chat.id); if (!admins.includes(id)) { admins.push(id); saveAdmins(); }
      return call('sendMessage', { chat_id: m.chat.id, text: '✅ Вы получаете новые отзывы и сообщения об ошибках. Отключить: /admin_off' });
    }
    if (t === '/admin_off') { admins = admins.filter(x => x !== String(m.chat.id)); saveAdmins(); return call('sendMessage', { chat_id: m.chat.id, text: 'Уведомления выключены.' }); }
    if (t === '/privacy') return call('sendMessage', { chat_id: m.chat.id, text: 'Политика конфиденциальности: ' + app.replace(/\/+$/, '') + '/privacy.html\nУсловия использования: ' + app.replace(/\/+$/, '') + '/terms.html' });
    if (t === '/help' || t === '/support') return call('sendMessage', { chat_id: m.chat.id, text: 'Нашли ошибку или хотите написать нам? Откройте игру: Настройки → «Оставить отзыв».', reply_markup: kb('⚙️ Открыть игру') });
    if (t === '/rules') return call('sendMessage', { chat_id: m.chat.id, text: 'Правила, очки карт и комбинации — в игре: раздел «Правила и обучение».', reply_markup: kb('📖 Открыть правила') });
    if (t === '/start' || t === '/play') return hello(m.chat.id);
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
      await call('setMyCommands', { commands: [{ command: 'start', description: 'Начать игру' }, { command: 'play', description: 'Открыть стол' }, { command: 'rules', description: 'Правила игры' }, { command: 'privacy', description: 'Конфиденциальность и условия' }, { command: 'help', description: 'Поддержка' }] });
      await call('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Играть', web_app: { url: app } } });
      console.log('bot: ready');
    } catch (e) { console.log('bot setup:', clean(e.message)); }
    loop();
  })();
  const stop = () => { stopped = true; try { ctl && ctl.abort(); } catch (e) {} };
  stop.notify = text => { for (const id of admins) call('sendMessage', { chat_id: id, text: String(text).slice(0, 3500) }).catch(e => console.log('bot notify:', clean(e.message))); };
  stop.invite = (toId, fromName, code) => {
    const link = (process.env.BOT_LINK || 'https://t.me/KozelBuraBot/Bura') + '?startapp=' + encodeURIComponent(code);
    call('sendMessage', { chat_id: toId, text: '🃏 ' + String(fromName || 'Друг').slice(0, 30) + ' зовёт вас сыграть в Бур-козёл.', reply_markup: { inline_keyboard: [[{ text: '▶️ Сесть за стол', url: link }]] } }).catch(e => console.log('bot invite:', clean(e.message)));
  };
  return stop;
};
