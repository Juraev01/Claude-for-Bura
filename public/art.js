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
<linearGradient id="pap" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffefb"/><stop offset=".65" stop-color="#f9f5ea"/><stop offset="1" stop-color="#ece5d3"/></linearGradient>
<pattern id="bkp" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H9M0 0V9" stroke="#e8c877" stroke-opacity=".3" stroke-width=".55" fill="none"/></pattern>
</defs></svg>`;

  // ---- портреты (двойные фигуры) ----
  const SK = '#f4dcc0', GD = '#d9a62e', RD = '#b3261e', BL = '#26457f', DK = '#3a2a1d';
  const EY = `<circle cx='15.4' cy='14' r='.75' fill='#222'/><circle cx='20.6' cy='14' r='.75' fill='#222'/>`;
  const DBL = h => `<g>${h}</g><g transform='rotate(180 18 37)'>${h}</g><path d='M0 37H36' stroke='currentColor' stroke-width='.5' opacity='.35'/>`;
  const ART = {
    6: DBL(`<path d='M2 36Q3 26 18 24Q33 26 34 36Z' fill='${BL}' stroke='currentColor' stroke-width='.5'/><path d='M2 36Q3 28 9 26L12 36ZM34 36Q33 28 27 26L24 36Z' fill='${RD}'/><path d='M10 27Q18 34 26 27L24 30Q18 35 12 30Z' fill='${GD}'/><rect x='15.5' y='20' width='5' height='6' fill='${SK}'/><ellipse cx='18' cy='15' rx='6' ry='7.2' fill='${SK}' stroke='currentColor' stroke-width='.5'/><path d='M12.2 16Q12 27 18 27.5Q24 27 23.8 16Q21.5 20 18 20Q14.5 20 12.2 16Z' fill='${DK}'/>${EY}<path d='M11.5 9L12.5 1.5L15.5 5L18 .5L20.5 5L23.5 1.5L24.5 9Z' fill='${GD}' stroke='currentColor' stroke-width='.5' stroke-linejoin='round'/><circle cx='18' cy='6.8' r='1' fill='${RD}'/><path d='M30 36V12' stroke='${GD}' stroke-width='1.2'/><circle cx='30' cy='10.5' r='1.8' fill='${GD}'/>`),
    5: DBL(`<path d='M10.5 24Q6.5 8 18 5.5Q29.5 8 25.5 24Q27 31 24 36L12 36Q9 31 10.5 24Z' fill='#7a4a1d'/><path d='M3 36Q5 26 18 25Q31 26 33 36Z' fill='${RD}' stroke='currentColor' stroke-width='.5'/><path d='M11 27Q18 34 25 27' fill='none' stroke='${GD}' stroke-width='1.6'/><circle cx='14' cy='30' r='.9' fill='#fff'/><circle cx='18' cy='31.5' r='.9' fill='#fff'/><circle cx='22' cy='30' r='.9' fill='#fff'/><rect x='15.5' y='20' width='5' height='6' fill='${SK}'/><ellipse cx='18' cy='15' rx='5.8' ry='7' fill='${SK}' stroke='currentColor' stroke-width='.5'/>${EY}<path d='M16 19Q18 20.8 20 19' fill='none' stroke='#c0392b' stroke-width='1'/><path d='M12 8.5L13 3.5L15.5 6.5L18 2L20.5 6.5L23 3.5L24 8.5Z' fill='${GD}' stroke='currentColor' stroke-width='.5' stroke-linejoin='round'/><circle cx='18' cy='5' r='.9' fill='${RD}'/><circle cx='30' cy='29' r='2.6' fill='#e04a5a'/><circle cx='30' cy='29' r='1' fill='#b3261e'/>`),
    4: DBL(`<path d='M3 36Q5 26 18 25Q31 26 33 36Z' fill='${BL}' stroke='currentColor' stroke-width='.5'/><path d='M18 25V36' stroke='${GD}' stroke-width='2'/><path d='M3 36Q4 29 9 27L11 36Z' fill='${RD}'/><rect x='15.5' y='20' width='5' height='6' fill='${SK}'/><path d='M9.8 25Q8 9 18 7.5Q28 9 26.2 25Q22 21 18 21Q14 21 9.8 25Z' fill='#7a4a1d'/><ellipse cx='18' cy='15.5' rx='5.5' ry='6.5' fill='${SK}' stroke='currentColor' stroke-width='.5'/><path d='M12.4 12.5Q18 9 23.6 12.5Q18 11 12.4 12.5Z' fill='#7a4a1d'/>${EY}<path d='M16.4 19.5Q18 20.6 19.6 19.5' fill='none' stroke='#8a4b3a' stroke-width='.8'/><path d='M9.5 10Q10 2.5 20 3.5Q27.5 4.5 26.5 10.5Q18 7.5 9.5 10Z' fill='${RD}' stroke='currentColor' stroke-width='.5'/><path d='M24 5.5Q33 .5 33.5 8Q30 4.5 24 5.5Z' fill='${GD}'/><path d='M31 36V12' stroke='#c9c9c9' stroke-width='1'/><path d='M31 12L28.5 15L31 17Z' fill='#c9c9c9'/>`)
  };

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

  function card(s, r, o) {
    o = o || {};
    const lab = RL[r], face = r >= 4 && r <= 6, big = lab.length > 1;
    const idx = `<text class="ix" x="14" y="${big ? 24 : 25}" text-anchor="middle" font-size="${big ? 19 : 24}">${lab}</text><use href="#s${s}" x="6" y="30" width="16" height="16"/>`;
    let body = '';
    if (face) body = `<rect class="fr" x="25" y="11" width="62" height="118" rx="5" stroke="#b8923a" stroke-width="1.2"/><rect x="27.5" y="13.5" width="57" height="113" rx="3.5" fill="none" stroke="#b8923a" stroke-width=".5"/><svg x="28" y="14" width="56" height="112" viewBox="0 0 36 74" preserveAspectRatio="xMidYMid meet" overflow="hidden">${ART[r]}</svg>`;
    else if (r === 8) body = pip(s, 54, 70, s === 0 ? 54 : 46).replace(' transform="rotate(180 54 70)"', '');
    else body = PIPS[r === 7 ? 7 : r].map(p => pip(s, p[0] + 3, p[1], 19)).join('');
    return `<svg class="cd${isRed(s) ? ' red' : ''}${o.tr ? ' tr' : ''}${o.cls ? ' ' + o.cls : ''}" viewBox="0 0 100 140" role="img" aria-label="${lab}${SU[s]}"><rect class="bg" x=".6" y=".6" width="98.8" height="138.8" rx="9"/><rect class="in" x="4" y="4" width="92" height="132" rx="6.5" fill="none"/>${idx}<g transform="rotate(180 50 70)">${idx}</g>${body}</svg>`;
  }
  function back(cls) {
    return `<svg class="cd bk${cls ? ' ' + cls : ''}" viewBox="0 0 100 140" aria-hidden="true"><rect class="bkb" x=".6" y=".6" width="98.8" height="138.8" rx="9"/><rect x="6" y="6" width="88" height="128" rx="5" fill="url(#bk8)"/><rect class="bki" x="6" y="6" width="88" height="128" rx="5" fill="none"/><rect class="bki" x="9.5" y="9.5" width="81" height="121" rx="3" fill="none" stroke-width=".5"/><g transform="translate(50 70)"><circle class="bkc" r="21"/><circle class="bke" r="21" fill="none"/><circle class="bke" r="17.5" fill="none" stroke-width=".6"/><use href="#st8" class="bks" x="-13" y="-13" width="26" height="26"/></g></svg>`;
  }
  const CR = ['s0', 's1', 's2', 's3', 'st8', 'crw', 'mn', 's0', 's1', 's2', 's3', 'st8'];
  const crest = n => `<svg class="cr" viewBox="0 0 24 24" aria-hidden="true"><use href="#${CR[n % CR.length]}"/></svg>`;
  const suit = (s, z) => `<svg class="su${isRed(s) ? ' red' : ''}" viewBox="0 0 24 24" width="${z || 20}" height="${z || 20}" aria-hidden="true"><use href="#s${s}"/></svg>`;
  root.Art = { DEFS, card, back, suit, crest, NCR: CR.length, SU, RL, isRed };
})(window);
