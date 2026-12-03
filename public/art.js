// Векторные карты: масти, раскладка значков, портреты В/Д/К, рубашка.
(function (root) {
  'use strict';
  const SU = ['♠', '♥', '♦', '♣'], LB = ['6', '7', '8', '9', '10', 'В', 'Д', 'К', 'Т'];
  // ранги в движке: 0..8 = 6,7,8,9,В,Д,К,10,Т  → подписи в порядке движка:
  const RL = ['6', '7', '8', '9', 'В', 'Д', 'К', '10', 'Т'];
  const isRed = s => s === 1 || s === 2;

  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<symbol id="s0" viewBox="0 0 24 24"><path d="M12 1.5C10.2 5.6 3 9.4 3 14.7c0 2.7 2.1 4.7 4.6 4.7 1.5 0 2.8-.6 3.5-1.7-.1 2.1-.9 3.8-2.7 5.1h7.2c-1.8-1.3-2.6-3-2.7-5.1.7 1.1 2 1.7 3.5 1.7 2.5 0 4.6-2 4.6-4.7C21 9.4 13.8 5.6 12 1.5z" fill="currentColor"/></symbol>
<symbol id="s1" viewBox="0 0 24 24"><path d="M12 22.3C5.4 16.9 1.8 13.3 1.8 9 1.8 5.6 4.4 3.2 7.4 3.2c1.9 0 3.6 1 4.6 2.7 1-1.7 2.7-2.7 4.6-2.7 3 0 5.6 2.4 5.6 5.8 0 4.3-3.6 7.9-10.2 13.3z" fill="currentColor"/></symbol>
<symbol id="s2" viewBox="0 0 24 24"><path d="M12 1.2C14.3 5.7 18.4 9.1 22.4 12c-4 2.9-8.1 6.3-10.4 10.8C9.7 18.3 5.6 14.9 1.6 12c4-2.9 8.1-6.3 10.4-10.8z" fill="currentColor"/></symbol>
<symbol id="s3" viewBox="0 0 24 24"><g fill="currentColor"><circle cx="12" cy="6.7" r="4.8"/><circle cx="6.2" cy="14.4" r="4.8"/><circle cx="17.8" cy="14.4" r="4.8"/><path d="M12 11.5c0 4.9-.9 7.7-3.1 10.6h6.2c-2.2-2.9-3.1-5.7-3.1-10.6z"/></g></symbol>
<symbol id="st8" viewBox="0 0 24 24"><path d="M12 1.2l2.7 5.4 5.4-2.7-2.7 5.4L22.8 12l-5.4 2.7 2.7 5.4-5.4-2.7L12 22.8l-2.7-5.4-5.4 2.7 2.7-5.4L1.2 12l5.4-2.7-2.7-5.4 5.4 2.7z" fill="currentColor"/></symbol>
<symbol id="crw" viewBox="0 0 24 24"><path d="M3 18.5L2 7l5.2 4.4L12 4l4.8 7.4L22 7l-1 11.5zM4 20.2h16V22H4z" fill="currentColor"/></symbol>
<symbol id="mn" viewBox="0 0 24 24"><path d="M15.5 2.5a9.5 9.5 0 1 0 6 16.9A8 8 0 0 1 15.5 2.5z" fill="currentColor"/></symbol>
<pattern id="bk8" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M3.5 3.5H14.5V14.5H3.5ZM9 1.2L16.8 9L9 16.8L1.2 9Z" fill="none" stroke="#e8c877" stroke-opacity=".5" stroke-width=".55"/><circle cx="9" cy="9" r="1.1" fill="#e8c877" fill-opacity=".55"/></pattern>
<linearGradient id="trg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbea"/><stop offset=".6" stop-color="#f6e6ad"/><stop offset="1" stop-color="#ead594"/></linearGradient>
<linearGradient id="pap" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fcf2da"/><stop offset=".55" stop-color="#f8e9cc"/><stop offset="1" stop-color="#f1dfba"/></linearGradient>
<pattern id="bkp" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H9M0 0V9" stroke="#e8c877" stroke-opacity=".3" stroke-width=".55" fill="none"/></pattern>
</defs></svg>`;
  // контурные копии мастей для ажурной отделки тузов
  const OUT = [0, 1, 2, 3].map(n => { const m = DEFS.match(new RegExp('<symbol id="s' + n + '" viewBox="0 0 24 24">([\\s\\S]*?)</symbol>')); return `<symbol id="o${n}" viewBox="0 0 24 24">${m[1].replace(/fill="currentColor"/g, 'fill="none" stroke="currentColor" stroke-width=".55" stroke-linejoin="round"')}</symbol>`; }).join('');

  // ---- портреты (двойные фигуры), цвета и оружие зависят от масти ----
  const SK = '#f4dcc0', GD = '#d9a62e', ST = 'currentColor';
  const PAL = [
    { robe: '#2a3556', dark: '#1b2340', cloak: '#efe9d9', trim: '#cfd5e3', hair: '#3a2a1d', beard: '#4a3a2a', gem: '#5aa0e6' },
    { robe: '#b3261e', dark: '#7d1812', cloak: '#f4eddc', trim: '#e8c877', hair: '#8a5a2d', beard: '#d9d3c5', gem: '#2f8f5b' },
    { robe: '#26508f', dark: '#17325f', cloak: '#d9822b', trim: '#e8c877', hair: '#6a4a22', beard: '#6a4a22', gem: '#d33a3a' },
    { robe: '#6b4a22', dark: '#4a3016', cloak: '#2f7a5c', trim: '#e8c877', hair: '#c9a24a', beard: '#c9a24a', gem: '#d33a3a' }
  ];
  const EY = `<circle cx='15.4' cy='14' r='.75' fill='#222'/><circle cx='20.6' cy='14' r='.75' fill='#222'/>`;
  const DBL = h => `<g>${h}</g><g transform='rotate(180 18 37)'>${h}</g><path d='M0 37H36' stroke='currentColor' stroke-width='.5' opacity='.35'/>`;
  const WEP = [
    `<path d='M31 36V9' stroke='#cfd3da' stroke-width='1.3'/><path d='M31 9l-1.6 2.2h3.2z' fill='#cfd3da'/><path d='M28.4 27h5.2' stroke='${GD}' stroke-width='1.5'/>`,
    `<path d='M31 36V12' stroke='${GD}' stroke-width='1.2'/><circle cx='31' cy='10.3' r='2.1' fill='${GD}' stroke='#8f6c24' stroke-width='.4'/><path d='M29.6 10.3h2.8M31 8.9v2.8' stroke='#b3261e' stroke-width='.5'/>`,
    `<path d='M31 36V10' stroke='#8a6a3d' stroke-width='1.1'/><path d='M31 3.5l-2.2 7.5h4.4z' fill='#cfd3da' stroke='#8d939e' stroke-width='.3'/>`,
    `<path d='M31 36V13' stroke='#6b4a22' stroke-width='1.2'/><g fill='${GD}'><circle cx='31' cy='9.8' r='1.8'/><circle cx='28.9' cy='12.4' r='1.8'/><circle cx='33.1' cy='12.4' r='1.8'/></g>`
  ];
  const shoulders = p => `<path d='M2 36Q3 26 18 24Q33 26 34 36Z' fill='${p.robe}' stroke='${ST}' stroke-width='.5'/><path d='M2 36Q3 28 9 26L12 36ZM34 36Q33 28 27 26L24 36Z' fill='${p.cloak}' stroke='${ST}' stroke-width='.3'/><path d='M18 25V36' stroke='${p.trim}' stroke-width='1.6'/><path d='M12 27.5Q18 33 24 27.5L24.4 30Q18 35.5 11.6 30Z' fill='#f7f1e3'/><g fill='#222'><circle cx='14' cy='31' r='.45'/><circle cx='18' cy='33.1' r='.45'/><circle cx='22' cy='31' r='.45'/></g><rect x='15.5' y='20' width='5' height='6' fill='${SK}'/>`;
  const crown = (p, y) => `<path d='M11.5 ${y + 7.5}L12.5 ${y}L15.5 ${y + 3.5}L18 ${y - 1}L20.5 ${y + 3.5}L23.5 ${y}L24.5 ${y + 7.5}Z' fill='${GD}' stroke='${ST}' stroke-width='.5' stroke-linejoin='round'/><circle cx='18' cy='${y + 5.2}' r='1.1' fill='${p.gem}'/><circle cx='13.6' cy='${y + 5.6}' r='.6' fill='#fff'/><circle cx='22.4' cy='${y + 5.6}' r='.6' fill='#fff'/>`;
  const KING = (s) => { const p = PAL[s]; return DBL(`${shoulders(p)}<ellipse cx='18' cy='15' rx='6' ry='7.2' fill='${SK}' stroke='${ST}' stroke-width='.5'/><path d='M12.2 15.5Q12 28 18 28.5Q24 28 23.8 15.5Q21.5 20.5 18 20.5Q14.5 20.5 12.2 15.5Z' fill='${p.beard}'/><path d='M15.6 20.4Q18 19.2 20.4 20.4' fill='none' stroke='${p.dark}' stroke-width='.5'/>${EY}${crown(p, 1.5)}${WEP[s]}`); };
  const QUEEN = (s) => { const p = PAL[s]; return DBL(`<path d='M10.5 24Q6.5 8 18 5.5Q29.5 8 25.5 24Q27 31 24 36L12 36Q9 31 10.5 24Z' fill='${p.hair}'/>${shoulders(p)}<ellipse cx='18' cy='15' rx='5.8' ry='7' fill='${SK}' stroke='${ST}' stroke-width='.5'/>${EY}<path d='M16 19Q18 20.8 20 19' fill='none' stroke='#c0392b' stroke-width='1'/><path d='M9 8Q18 .5 27 8L26 24Q24 14 18 8Q12 14 10 24Z' fill='${p.cloak}' opacity='.55'/>${crown(p, 2.5)}<path d='M12 27Q18 31.5 24 27' fill='none' stroke='#fff' stroke-width='1' stroke-dasharray='1.2 1'/><circle cx='30' cy='29' r='2.6' fill='${s === 1 ? '#e04a5a' : p.trim}'/><circle cx='30' cy='29' r='1' fill='${p.dark}'/>`); };
  const JACK = (s) => { const p = PAL[s]; return DBL(`${shoulders(p)}<path d='M9.8 25Q8 9 18 7.5Q28 9 26.2 25Q22 21 18 21Q14 21 9.8 25Z' fill='${p.hair}'/><ellipse cx='18' cy='15.5' rx='5.5' ry='6.5' fill='${SK}' stroke='${ST}' stroke-width='.5'/><path d='M12.4 12.5Q18 9 23.6 12.5Q18 11 12.4 12.5Z' fill='${p.hair}'/>${EY}<path d='M16.4 19.5Q18 20.6 19.6 19.5' fill='none' stroke='#8a4b3a' stroke-width='.8'/><path d='M9.5 10Q10 2.5 20 3.5Q27.5 4.5 26.5 10.5Q18 7.5 9.5 10Z' fill='${p.dark === '#17325f' ? '#b3261e' : p.robe}' stroke='${ST}' stroke-width='.5'/><path d='M24 5.5Q33 .5 33.5 8Q30 4.5 24 5.5Z' fill='${p.trim}'/>${WEP[(s + 2) % 4].replace(/31/g, '31')}`); };
  const ART = { 4: JACK, 5: QUEEN, 6: KING };

  // ---- раскладка значков на 100x140 ----
  const L = 36, C = 50, R = 64;
  const PIPS = {
    0: [[L, 34], [R, 34], [L, 70], [R, 70], [L, 106], [R, 106]],
    1: [[L, 34], [R, 34], [L, 70], [R, 70], [L, 106], [R, 106], [C, 52]],
    2: [[L, 34], [R, 34], [L, 70], [R, 70], [L, 106], [R, 106], [C, 52], [C, 88]],
    3: [[L, 32], [R, 32], [L, 57.5], [R, 57.5], [L, 82.5], [R, 82.5], [L, 108], [R, 108], [C, 70]],
    7: [[L, 32], [R, 32], [L, 57.5], [R, 57.5], [L, 82.5], [R, 82.5], [L, 108], [R, 108], [C, 45], [C, 95]]
  };
  const pip = (s, x, y, z) => `<use href="#s${s}" x="${x - z / 2}" y="${y - z / 2}" width="${z}" height="${z}"${y > 72 ? ` transform="rotate(180 ${x} ${y})"` : ''}/>`;

  // Готовые картинки карт (пропорции 2:3). Добавьте файл в public/cards и строку сюда.
  const CARDIMG = {
    '0-8': 'cards/ace_spades.webp', '1-8': 'cards/ace_hearts.webp', '2-8': 'cards/ace_diamonds.webp', '3-8': 'cards/ace_clubs.webp',
    '0-6': 'cards/king_spades.webp', '1-6': 'cards/king_hearts.webp', '2-6': 'cards/king_diamonds.webp', '3-6': 'cards/king_clubs.webp',
    '0-3': 'cards/nine_spades.webp', '1-3': 'cards/nine_hearts.webp', '2-3': 'cards/nine_diamonds.webp', '3-3': 'cards/nine_clubs.webp',
    '0-2': 'cards/eight_spades.webp', '1-2': 'cards/eight_hearts.webp', '2-2': 'cards/eight_diamonds.webp', '3-2': 'cards/eight_clubs.webp',
    '0-1': 'cards/seven_spades.webp', '1-1': 'cards/seven_hearts.webp', '2-1': 'cards/seven_diamonds.webp', '3-1': 'cards/seven_clubs.webp',
    '0-0': 'cards/six_spades.webp', '1-0': 'cards/six_hearts.webp', '2-0': 'cards/six_diamonds.webp', '3-0': 'cards/six_clubs.webp',
    '0-4': 'cards/jack_spades.webp', '1-4': 'cards/jack_hearts.webp', '2-4': 'cards/jack_diamonds.webp', '3-4': 'cards/jack_clubs.webp',
    '0-7': 'cards/ten_spades.webp', '1-7': 'cards/ten_hearts.webp', '2-7': 'cards/ten_diamonds.webp', '3-7': 'cards/ten_clubs.webp',
    '0-5': 'cards/queen_spades.webp', '1-5': 'cards/queen_hearts.webp', '2-5': 'cards/queen_diamonds.webp', '3-5': 'cards/queen_clubs.webp'
  };
  const KX = 3.333, KS = 0.9333;           // карта 2:3 в слоте 5:7: ширина 93.3 по центру
  let BACKIMG = 'cards/back.webp';
  const PIPS_IMG = ['spades', 'hearts', 'diamonds', 'clubs'];
  const pipImg = (s, cls) => `<img class="pimg${cls ? ' ' + cls : ''}" src="cards/pip_${PIPS_IMG[s]}.webp" alt="" draggable="false">`;
  try { Object.values(CARDIMG).concat(BACKIMG).forEach(u => { const i = new Image(); i.src = u; }); } catch (e) {}
  function card(s, r, o) {
    o = o || {};
    const im = CARDIMG[s + '-' + r];
    if (im) return `<svg class="cd s${s}${isRed(s) ? ' red' : ''} img${o.tr ? ' tr' : ''}${o.cls ? ' ' + o.cls : ''}" viewBox="0 0 100 140" role="img" aria-label="${RL[r]}${SU[s]}"><image href="${im}" x="${KX}" y="0" width="${100 * KS}" height="140" preserveAspectRatio="xMidYMid meet"/></svg>`;
    const lab = RL[r], face = r >= 4 && r <= 6, big = lab.length > 1;
    const idx = `<text class="ix" x="14" y="${big ? 24 : 25}" text-anchor="middle" font-size="${big ? 19 : 24}">${lab}</text><use href="#s${s}" x="6" y="30" width="16" height="16"/>`;
    let body = '';
    if (face) body = `<rect class="fr" x="23" y="11" width="54" height="118" rx="5" stroke="#b8923a" stroke-width="1.2"/><rect x="25.5" y="13.5" width="49" height="113" rx="3.5" fill="none" stroke="#b8923a" stroke-width=".5"/><svg x="26" y="14" width="48" height="112" viewBox="0 0 36 74" preserveAspectRatio="xMidYMid meet" overflow="hidden">${ART[r](s)}</svg>`;
    else if (r === 8) {
      const z = s === 0 ? 76 : 68, cx = 52, cy = 70, gold = 'style="color:#f0d98a"';
      body = `<rect x="24" y="17" width="60" height="106" rx="10" fill="none" stroke="#b8923a" stroke-width=".6" opacity=".55"/><path d="M54 20v7M54 113v7M29 70h7M72 70h7" stroke="#b8923a" stroke-width=".8" opacity=".6"/><circle cx="54" cy="20" r="1.4" fill="#b8923a"/><circle cx="54" cy="120" r="1.4" fill="#b8923a"/>` +
        `<use href="#s${s}" x="${cx - z / 2}" y="${cy - z / 2}" width="${z}" height="${z}"/>` +
        `<use href="#o${s}" ${gold} x="${cx - z * .3}" y="${cy - z * .3 + (s === 3 ? 2 : 0)}" width="${z * .6}" height="${z * .6}" opacity=".9"/>` +
        `<use href="#o${s}" ${gold} x="${cx - z * .16}" y="${cy - z * .16 + (s === 3 ? 2 : 0)}" width="${z * .32}" height="${z * .32}" opacity=".75"/>` +
        `<circle cx="${cx}" cy="${cy + (s === 3 ? 2 : 0)}" r="1.3" fill="#f0d98a"/>`;
    }
    else body = PIPS[r === 7 ? 7 : r].map(p => pip(s, p[0] + 3, p[1], 19)).join('');
    return `<svg class="cd s${s}${isRed(s) ? ' red' : ''}${o.tr ? ' tr' : ''}${o.cls ? ' ' + o.cls : ''}" viewBox="0 0 100 140" role="img" aria-label="${lab}${SU[s]}"><g transform="translate(${KX} 0) scale(${KS} 1)"><rect class="bg" x=".6" y=".6" width="98.8" height="138.8" rx="9"/><rect class="in" x="4" y="4" width="92" height="132" rx="6.5" fill="none"/>${body}${idx}<g transform="rotate(180 50 70)">${idx}</g></g></svg>`;
  }
  function back(cls) {
    return `<svg class="cd bk img${cls ? ' ' + cls : ''}" viewBox="0 0 100 140" aria-hidden="true"><image href="${BACKIMG}" x="${KX}" y="0" width="${100 * KS}" height="140" preserveAspectRatio="xMidYMid meet"/></svg>`;
  }
  function backVector(cls) {
    const sm = (n, x, y) => `<use href="#s${n}" class="bks" x="${x - 5}" y="${y - 5}" width="10" height="10"/>`;
    return `<svg class="cd bk${cls ? ' ' + cls : ''}" viewBox="0 0 100 140" aria-hidden="true"><g transform="translate(${KX} 0) scale(${KS} 1)"><rect class="bkb" x=".6" y=".6" width="98.8" height="138.8" rx="9"/><rect x="6" y="6" width="88" height="128" rx="5" fill="url(#bk8)"/><rect class="bki" x="6" y="6" width="88" height="128" rx="5" fill="none"/><rect class="bki" x="9.5" y="9.5" width="81" height="121" rx="3" fill="none" stroke-width=".5"/>` +
      `<g class="bke" fill="none" stroke-width=".7"><path d="M14 22Q14 14 22 14M86 22Q86 14 78 14M14 118Q14 126 22 126M86 118Q86 126 78 126"/></g><use href="#st8" class="bks" x="12" y="12" width="7" height="7"/><use href="#st8" class="bks" x="81" y="12" width="7" height="7"/><use href="#st8" class="bks" x="12" y="121" width="7" height="7"/><use href="#st8" class="bks" x="81" y="121" width="7" height="7"/>` +
      `<g transform="translate(50 70)"><path class="bke" d="M0 -40L14 -24L0 -8L-14 -24Z M0 40L14 24L0 8L-14 24Z" fill="none" stroke-width=".7" opacity=".8"/><circle class="bkc" r="22"/><circle class="bke" r="22" fill="none"/><circle class="bke" r="18.5" fill="none" stroke-width=".6"/><text class="bkt" y="9.5" text-anchor="middle" font-size="27">Б</text></g>` +
      sm(0, 50, 36) + sm(1, 24, 70) + sm(3, 76, 70) + sm(2, 50, 104) + `</g></svg>`;
  }
  const CR = ['s0', 's1', 's2', 's3', 'st8', 'crw', 'mn', 's0', 's1', 's2', 's3', 'st8'];
  const crest = n => `<svg class="cr" viewBox="0 0 24 24" aria-hidden="true"><use href="#${CR[n % CR.length]}"/></svg>`;
  const suit = (s, z) => `<svg class="su${isRed(s) ? ' red' : ''}" viewBox="0 0 24 24" width="${z || 20}" height="${z || 20}" aria-hidden="true"><use href="#s${s}"/></svg>`;
  const IMGS = Object.values(CARDIMG).concat(BACKIMG);
  const setBack = u => { if (!u || u === BACKIMG) return; BACKIMG = u; IMGS[IMGS.length - 1] = u; try { const i = new Image(); i.src = u; } catch (e) {} };
  root.Art = { setBack, IMGS, pip: pipImg, DEFS: DEFS.replace('</defs></svg>', OUT + '</defs></svg>'), card, back, suit, crest, NCR: CR.length, SU, RL, isRed };
})(window);
