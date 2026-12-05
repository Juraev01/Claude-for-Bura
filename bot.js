'use strict';
// Telegram-бот: отвечает на /start и открывает игру. Работает только если задан BOT_TOKEN.
// Ссылки в рассылке превращаются в кнопки: адреса вырезаются из текста, под постом появляются кнопки.
const LINKS = [[/t\.me\/KozelBuraBot/i, '🎮 Играть'], [/t\.me\/burkozel_chat/i, '💬 Чат игроков'], [/t\.me\/burkozel_news/i, '📣 Новости']];
function buttonize(text, entities) {
  text = String(text || ''); entities = entities || [];
  const cuts = [], btns = [], seen = new Set();
  const add = (url, label) => { if (seen.has(url)) return; seen.add(url); const k = LINKS.find(l => l[0].test(url)); btns.push({ text: k ? k[1] : (label ? '🔗 ' + label : '🔗 Открыть').slice(0, 40), url }); };
  for (const e of entities) {
    if (e.type === 'url') { const u = text.substr(e.offset, e.length); add(/^https?:\/\//i.test(u) ? u : 'https://' + u, ''); let a0 = e.offset, b0 = e.offset + e.length; while (a0 > 0 && /[ \t]/.test(text[a0 - 1])) a0--;
      // строка вида «Играть: <ссылка>» или просто ссылка: убираем строку целиком, остаётся одна кнопка
      const ls = text.lastIndexOf('\n', e.offset - 1) + 1, le = text.indexOf('\n', b0) < 0 ? text.length : text.indexOf('\n', b0), pre = text.slice(ls, e.offset), post = text.slice(b0, le);
      if (!post.trim() && (!pre.trim() || /^[^\n]{0,25}[:：–—-]\s*$/.test(pre))) { a0 = ls; b0 = Math.min(text.length, le + 1); }
      cuts.push([a0, b0]); }
    else if (e.type === 'text_link' && e.url) add(e.url, text.substr(e.offset, e.length).trim());
  }
  cuts.sort((a, b) => a[0] - b[0]);
  for (let i = cuts.length - 1; i > 0; i--) if (cuts[i][0] <= cuts[i - 1][1]) { cuts[i - 1][1] = Math.max(cuts[i - 1][1], cuts[i][1]); cuts.splice(i, 1); }
  const map = i => { let d = 0; for (const [a, b] of cuts) { if (i >= b) d += b - a; else if (i > a) d += i - a; } return i - d; };
  let out = '', pos = 0; for (const [a, b] of cuts) { out += text.slice(pos, a); pos = b; } out += text.slice(pos);
  const ents = []; for (const e of entities) {
    if (e.type === 'url') continue;
    const a = map(e.offset), b = map(e.offset + e.length); if (b > a) { const n = Object.assign({}, e, { offset: a, length: b - a }); if (e.type === 'text_link') { delete n.url; n.type = 'underline'; } ents.push(n); }
  }
  // убираем пустые строки и разделители, оставшиеся от вырезанных адресов
  const trimmed = out.replace(/\s+$/, '');
  const rows = [], play = btns.filter(b => /t\.me\/KozelBuraBot/i.test(b.url)), rest = btns.filter(b => !/t\.me\/KozelBuraBot/i.test(b.url));
  for (const b of play) rows.push([b]); for (let i = 0; i < rest.length; i += 2) rows.push(rest.slice(i, i + 2));
  return { text: trimmed, entities: ents.filter(e => e.offset + e.length <= trimmed.length), reply_markup: rows.length ? { inline_keyboard: rows } : undefined };
}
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
  const kb = text => ({ inline_keyboard: [[{ text: text || '🎴 Играть', web_app: { url: app } }], [{ text: '📣 Новости', url: 'https://t.me/burkozel_news' }, { text: '💬 Чат игроков', url: 'https://t.me/burkozel_chat' }]] });
  let bannerId = null;
  // Telegram кэширует картинки по адресу: меняем адрес при смене файла, чтобы подхватился новый баннер
  const bannerVer = () => { try { return require('crypto').createHash('md5').update(fs.readFileSync(path.join(__dirname, 'public', 'promo', 'banner.jpg'))).digest('hex').slice(0, 8); } catch (e) { return '1'; } };
  async function hello(chat) {
    const text = HELLO, reply_markup = kb();
    try {
      const r = await call('sendPhoto', { chat_id: chat, photo: bannerId || app.replace(/\/+$/, '') + '/promo/banner.jpg?v=' + bannerVer(), caption: text, parse_mode: 'HTML', reply_markup });
      if (!bannerId && r && r.photo && r.photo.length) bannerId = r.photo[r.photo.length - 1].file_id;
      return r;
    } catch (e) { console.log('bot photo:', clean(e.message)); bannerId = null; return call('sendMessage', { chat_id: chat, text, parse_mode: 'HTML', reply_markup }); }
  }
  const HELLO = '🎴 <b>Бур-козёл</b>\n\nКарточная игра для компании: дуэль, трое на трое и команды 2×2. Играйте с друзьями или с ботами.\n\nИгра для развлечения: монеты виртуальные и не имеют денежной стоимости.';
  // /post: админ присылает текст (или фото с подписью) со ссылками, бот показывает превью с кнопками и по подтверждению публикует в канал
  const pending = new Map();
  async function onPost(m) {
    const raw = m.text != null ? m.text : (m.caption || ''), ents0 = (m.text != null ? m.entities : m.caption_entities) || [];
    const cut = raw.search(/\s|$/), pre = raw.slice(0, cut), body = raw.slice(cut).replace(/^[ \t]*\n?/, '').replace(/^\s+/, '');
    const shift = raw.length - body.length;
    const b = buttonize(body, ents0.map(e => Object.assign({}, e, { offset: e.offset - shift })).filter(e => e.offset >= 0));
    const photo = m.photo && m.photo.length ? m.photo[m.photo.length - 1].file_id : null;
    if (!b.text && !photo) return call('sendMessage', { chat_id: m.chat.id, text: 'Напишите текст после команды: /post Текст со ссылками. Или пришлите фото с подписью, которая начинается с /post. Адреса превратятся в кнопки.' });
    const args = photo ? { photo, caption: b.text.slice(0, 1024), caption_entities: b.entities } : { text: b.text.slice(0, 4096), entities: b.entities, link_preview_options: { is_disabled: true } };
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    pending.set(id, { method: photo ? 'sendPhoto' : 'sendMessage', args, markup: b.reply_markup }); if (pending.size > 20) pending.delete(pending.keys().next().value);
    const ctl2 = { inline_keyboard: [...(b.reply_markup ? b.reply_markup.inline_keyboard : []), [{ text: '✅ Опубликовать в канале', callback_data: 'pub:' + id }, { text: '✖️ Отмена', callback_data: 'no:' + id }]] };
    await call('sendMessage', { chat_id: m.chat.id, text: 'Так пост будет выглядеть в канале:' });
    return call(photo ? 'sendPhoto' : 'sendMessage', Object.assign({ chat_id: m.chat.id, reply_markup: ctl2 }, args));
  }
  async function onCb(q) {
    const chat = q.message && q.message.chat && q.message.chat.id; if (!chat || !admins.includes(String(chat))) return call('answerCallbackQuery', { callback_query_id: q.id });
    const [act, id] = String(q.data || '').split(':'), p = pending.get(id);
    if (!p) return call('answerCallbackQuery', { callback_query_id: q.id, text: 'Черновик устарел: отправьте /post заново.', show_alert: true });
    pending.delete(id);
    if (act !== 'pub') { await call('answerCallbackQuery', { callback_query_id: q.id, text: 'Отменено' }); return call('editMessageReplyMarkup', { chat_id: chat, message_id: q.message.message_id, reply_markup: { inline_keyboard: [] } }).catch(() => {}); }
    try { await call(p.method, Object.assign({ chat_id: opts.channel || '@burkozel_news', reply_markup: p.markup }, p.args)); } catch (e) { return call('answerCallbackQuery', { callback_query_id: q.id, text: 'Не вышло: ' + clean(e.message).slice(0, 150), show_alert: true }); }
    await call('answerCallbackQuery', { callback_query_id: q.id, text: 'Опубликовано ✅' });
    return call('editMessageReplyMarkup', { chat_id: chat, message_id: q.message.message_id, reply_markup: { inline_keyboard: [] } }).catch(() => {});
  }
  async function onMsg(m) {
    if (!m || !m.chat || m.chat.type !== 'private') return;
    if (admins.includes(String(m.chat.id)) && /^\/post(@\w+)?(\s|$)/i.test(m.text != null ? m.text : (m.caption || ''))) return onPost(m);
    const t = (m.text || '').trim().split(/\s+/)[0].toLowerCase().replace(/@.*$/, '');
    if (t === '/admin') {
      const k = (m.text || '').trim().split(/\s+/)[1] || '';
      try { await call('deleteMessage', { chat_id: m.chat.id, message_id: m.message_id }); } catch (e) {}
      if (!opts.adminKey || k !== opts.adminKey) return;
      const id = String(m.chat.id); if (!admins.includes(id)) { admins.push(id); saveAdmins(); }
      return call('sendMessage', { chat_id: m.chat.id, text: '✅ Вы получаете новые отзывы и сообщения об ошибках. Отключить: /admin_off' });
    }
    if (t === '/backup' && admins.includes(String(m.chat.id)) && opts.backup) { call('sendMessage', { chat_id: m.chat.id, text: 'Готовлю резервную копию…' }).catch(() => {}); return opts.backup('вручную'); }
    if (t === '/admin_off') { admins = admins.filter(x => x !== String(m.chat.id)); saveAdmins(); return call('sendMessage', { chat_id: m.chat.id, text: 'Уведомления выключены.' }); }
    if (t === '/paysupport') return call('sendMessage', { chat_id: m.chat.id, text: 'Проблема с оплатой? Если оплата прошла, а товар не появился, напишите ' + (opts.contact || 'в поддержку') + ' и укажите, что и когда покупали. Мы проверим платёж вручную и исправим. Возврат Звёзд за выданные товары не предусмотрен.' });
    if ((t === '/pay' || t === '/give') && admins.includes(String(m.chat.id)) && opts.payAdmin) { const a = (m.text || '').trim().split(/\s+/).slice(1).map(x => x === 'me' ? String(m.chat.id) : x); return call('sendMessage', { chat_id: m.chat.id, text: String(opts.payAdmin(t.slice(1), a)).slice(0, 3500) }); }
    if (t === '/privacy') return call('sendMessage', { chat_id: m.chat.id, text: 'Политика конфиденциальности: ' + app.replace(/\/+$/, '') + '/privacy.html\nУсловия использования: ' + app.replace(/\/+$/, '') + '/terms.html' });
    if (t === '/help' || t === '/support') return call('sendMessage', { chat_id: m.chat.id, text: 'Нашли ошибку или хотите написать нам? Откройте игру: Настройки → «Оставить отзыв».', reply_markup: kb('⚙️ Открыть игру') });
    if (t === '/rules') return call('sendMessage', { chat_id: m.chat.id, text: 'Правила, очки карт и комбинации — в игре: раздел «Правила и обучение».', reply_markup: kb('📖 Открыть правила') });
    if (t === '/start' || t === '/play') return hello(m.chat.id);
    return call('sendMessage', { chat_id: m.chat.id, text: 'Нажмите кнопку, чтобы сесть за стол.', reply_markup: kb() });
  }
  // Оплата Звёздами: перед списанием Telegram спрашивает, можно ли; после списания присылает successful_payment
  async function onPre(q) {
    let ok = false, err = 'Покупка сейчас недоступна';
    try { const r = opts.onPre ? opts.onPre(q.from && q.from.id, q.invoice_payload, q.total_amount, q.currency) : { ok: false }; ok = !!(r && r.ok); if (r && r.err) err = r.err; } catch (e) { console.log('bot pre:', clean(e.message)); }
    return call('answerPreCheckoutQuery', ok ? { pre_checkout_query_id: q.id, ok: true } : { pre_checkout_query_id: q.id, ok: false, error_message: err });
  }
  async function onPaid(m) {
    const p = m.successful_payment; let r = null;
    try { r = opts.onPaid ? opts.onPaid({ uid: m.from && m.from.id, payload: p.invoice_payload, charge: p.telegram_payment_charge_id, stars: p.total_amount, cur: p.currency }) : null; } catch (e) { console.log('bot paid:', clean(e.message)); }
    const ok = r && r.ok;
    return call('sendMessage', { chat_id: m.chat.id, text: ok ? '✅ Оплата получена. Товар уже в вашем магазине: откройте игру.' : '⚠️ Оплата получена, но товар не выдался автоматически. Напишите ' + (opts.contact || 'в поддержку') + ': проверим и выдадим вручную.', reply_markup: kb('🎴 Открыть игру') });
  }
  async function loop() {
    let wait = 1000;
    while (!stopped) {
      try {
        ctl = new AbortController();
        const ups = await call('getUpdates', { offset: off, timeout: 25, allowed_updates: ['message', 'pre_checkout_query', 'callback_query'] }, ctl.signal);
        wait = 1000;
        for (const u of ups) { off = u.update_id + 1; try { if (u.callback_query) await onCb(u.callback_query); else if (u.pre_checkout_query) await onPre(u.pre_checkout_query); else if (u.message && u.message.successful_payment) await onPaid(u.message); else await onMsg(u.message); } catch (e) { console.log('bot msg:', clean(e.message)); } }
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
      await call('setMyCommands', { commands: [{ command: 'start', description: 'Начать игру' }, { command: 'play', description: 'Открыть стол' }, { command: 'rules', description: 'Правила игры' }, { command: 'privacy', description: 'Конфиденциальность и условия' }, { command: 'help', description: 'Поддержка' }, { command: 'paysupport', description: 'Проблема с оплатой' }] });
      await call('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Играть', web_app: { url: app } } });
      console.log('bot: ready');
    } catch (e) { console.log('bot setup:', clean(e.message)); }
    loop();
  })();
  const stop = () => { stopped = true; try { ctl && ctl.abort(); } catch (e) {} };
  stop.invoice = async (title, desc, payload, stars) => call('createInvoiceLink', { title: String(title).slice(0, 32), description: String(desc).slice(0, 255), payload, currency: 'XTR', prices: [{ label: String(title).slice(0, 32), amount: stars }] });
  stop.notify = text => { for (const id of admins) call('sendMessage', { chat_id: id, text: String(text).slice(0, 3500) }).catch(e => console.log('bot notify:', clean(e.message))); };
  // отправка файла всем администраторам (резервные копии)
  stop.sendFile = async (file, caption) => {
    const buf = fs.readFileSync(file), name = path.basename(file);
    for (const id of admins) { try {
      const f = new FormData(); f.append('chat_id', id); f.append('caption', String(caption || '').slice(0, 900)); f.append('document', new Blob([buf]), name);
      const r = await fetch(base + '/bot' + token + '/sendDocument', { method: 'POST', body: f }); const j = await r.json().catch(() => ({})); if (!j.ok) console.log('bot sendFile:', clean(j.description || r.status));
    } catch (e) { console.log('bot sendFile:', clean(e.message)); } }
  };
  // Красивое приглашение: готовое сообщение с картинкой и кнопкой, которое игрок отправляет в любой чат через Telegram (shareMessage)
  stop.prepareShare = async (userId, o) => {
    const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const pic = app.replace(/\/+$/, '') + '/promo/square.jpg?v=' + bannerVer();
    const r = await call('savePreparedInlineMessage', { user_id: userId, allow_user_chats: true, allow_bot_chats: false, allow_group_chats: true, allow_channel_chats: true,
      result: { type: 'photo', id: 'i' + Date.now().toString(36), photo_url: pic, thumbnail_url: pic, photo_width: 1024, photo_height: 1024, title: String(o.title).slice(0, 60), caption: o.caption, parse_mode: 'HTML',
        reply_markup: { inline_keyboard: [[{ text: o.btn, url: o.url }]] } } });
    return r && r.id;
  };
  stop.invite = (toId, fromName, code) => {
    const link = (process.env.BOT_LINK || 'https://t.me/KozelBuraBot/Bura') + '?startapp=' + encodeURIComponent(code);
    call('sendMessage', { chat_id: toId, text: '🃏 ' + String(fromName || 'Друг').slice(0, 30) + ' зовёт вас сыграть в Бур-козёл.', reply_markup: { inline_keyboard: [[{ text: '▶️ Сесть за стол', url: link }]] } }).catch(e => console.log('bot invite:', clean(e.message)));
  };
  return stop;
};
module.exports.buttonize = buttonize;
