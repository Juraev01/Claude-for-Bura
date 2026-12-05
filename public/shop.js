// Каталог магазина: общий для клиента и сервера (цены задаёт только сервер, клиент берёт отсюда названия и картинки)
(function (root) {
  const TIERS = [{ k: 's', name: 'Бесплатные' }, { k: 'x', name: 'Недорогие' }, { k: 'm', name: 'Средние' }, { k: 'r', name: 'Дорогие' }];
  const BACKS = [
    { id: 'b_classic', tier: 's', name: 'Классика', price: 0, img: 'cards/back.webp' },
    { id: 'b_emerald', tier: 's', name: 'Изумруд', price: 0, img: 'shop/b_s1.webp' },
    { id: 'b_lapis', tier: 's', name: 'Лазурит', price: 0, img: 'shop/b_s2.webp' },
    { id: 'b_ruby', tier: 's', name: 'Бордо', price: 0, img: 'shop/b_s3.webp' },
    { id: 'b_p1', tier: 'x', name: 'Красная решётка', price: 1500, img: 'shop/b_p1.webp' },
    { id: 'b_p2', tier: 'x', name: 'Синий ромб', price: 1500, img: 'shop/b_p2.webp' },
    { id: 'b_p3', tier: 'x', name: 'Зелёный лист', price: 2000, img: 'shop/b_p3.webp' },
    { id: 'b_p4', tier: 'x', name: 'Чёрная классика', price: 2000, img: 'shop/b_p4.webp' },
    { id: 'b_p5', tier: 'x', name: 'Бордовые полосы', price: 2500, img: 'shop/b_p5.webp' },
    { id: 'b_p6', tier: 'x', name: 'Бирюзовые волны', price: 2500, img: 'shop/b_p6.webp' },
    { id: 'b_p7', tier: 'x', name: 'Графит', price: 3000, img: 'shop/b_p7.webp' },
    { id: 'b_p8', tier: 'x', name: 'Гранат', price: 3500, img: 'shop/b_p8.webp' },
    { id: 'b_p9', tier: 'x', name: 'Слива', price: 3500, img: 'shop/b_p9.webp' },
    { id: 'b_p10', tier: 'x', name: 'Песок', price: 4000, img: 'shop/b_p10.webp' },
    { id: 'b_c1', tier: 'm', name: 'Сюзане', price: 10000, img: 'shop/b_c1.webp' },
    { id: 'b_c2', tier: 'm', name: 'Адрас', price: 10000, img: 'shop/b_c2.webp' },
    { id: 'b_c3', tier: 'm', name: 'Хивинский изразец', price: 10000, img: 'shop/b_c3.webp' },
    { id: 'b_c4', tier: 'm', name: 'Ар-деко', price: 10000, img: 'shop/b_c4.webp' },
    { id: 'b_c5', tier: 'm', name: 'Чёрный мрамор', price: 10000, img: 'shop/b_c5.webp' },
    { id: 'b_c6', tier: 'm', name: 'Изумрудная парча', price: 10000, img: 'shop/b_c6.webp' },
    { id: 'b_c7', tier: 'm', name: 'Серебряный дамаск', price: 10000, img: 'shop/b_c7.webp' },
    { id: 'b_c8', tier: 'm', name: 'Бордо барокко', price: 10000, img: 'shop/b_c8.webp' },
    { id: 'b_c9', tier: 'm', name: 'Гирих', price: 10000, img: 'shop/b_c9.webp' },
    { id: 'b_c10', tier: 'm', name: 'Павлин', price: 10000, img: 'shop/b_c10.webp' },
    { id: 'b_r1', tier: 'r', name: 'Рубиновый пейсли', price: 100000, img: 'shop/b_r1.webp' },
    { id: 'b_r2', tier: 'r', name: 'Сапфировые перья', price: 100000, img: 'shop/b_r2.webp' },
    { id: 'b_r3', tier: 'r', name: 'Изумрудный сад', price: 100000, img: 'shop/b_r3.webp' },
    { id: 'b_r4', tier: 'r', name: 'Золотая чешуя', price: 100000, img: 'shop/b_r4.webp' },
    { id: 'b_r5', tier: 'r', name: 'Чёрный бриллиант', price: 100000, img: 'shop/b_r5.webp' },
    { id: 'b_r6', tier: 'r', name: 'Жемчужный бархат', price: 100000, img: 'shop/b_r6.webp' },
    { id: 'b_r7', tier: 'r', name: 'Бирюзовая эмаль', price: 100000, img: 'shop/b_r7.webp' },
    { id: 'b_r8', tier: 'r', name: 'Ледяной кристалл', price: 100000, img: 'shop/b_r8.webp' },
    { id: 'b_r9', tier: 'r', name: 'Аметист', price: 100000, img: 'shop/b_r9.webp' },
    { id: 'b_r10', tier: 'r', name: 'Огненный опал', price: 100000, img: 'shop/b_r10.webp' }
  ];

  const TABLES = [
    { id: 'emerald', th: 'emerald', tier: 's', name: 'Изумруд', price: 0, img: 'table_emerald.webp', c: '#1c7c63' },
    { id: 'royal', th: 'royal', tier: 's', name: 'Лазурит', price: 0, img: 'table_royal.webp', c: '#2a559f' },
    { id: 'ruby', th: 'ruby', tier: 's', name: 'Рубин', price: 0, img: 'table_ruby.webp', c: '#9b2b3e' },
    { id: 'samarkand', th: 'samarkand', tier: 's', name: 'Самарканд', price: 0, img: 'table_samarkand.webp?v=5', c: '#1f8e99' },
    { id: 't_graphit', th: 'graphit', tier: 'x', name: 'Графит', price: 1, img: 'shop/t_graphit.webp', c: '#494c4e' },
    { id: 't_pine', th: 'pine', tier: 'x', name: 'Хвойный', price: 1, img: 'shop/t_pine.webp', c: '#355756' },
    { id: 't_ocean', th: 'ocean', tier: 'x', name: 'Океан', price: 1, img: 'shop/t_ocean.webp', c: '#2d5a61' },
    { id: 't_choco', th: 'choco', tier: 'x', name: 'Шоколад', price: 1, img: 'shop/t_choco.webp', c: '#372820' },
    { id: 't_plum', th: 'plum', tier: 'x', name: 'Слива', price: 1, img: 'shop/t_plum.webp', c: '#3f2434' },
    { id: 't_sand', th: 'sand', tier: 'x', name: 'Песок', price: 1, img: 'shop/t_sand.webp', c: '#caab90' },
    { id: 't_steel', th: 'steel', tier: 'x', name: 'Стальной', price: 1, img: 'shop/t_steel.webp', c: '#93a0a8' },
    { id: 't_olive', th: 'olive', tier: 'x', name: 'Оливка', price: 1, img: 'shop/t_olive.webp', c: '#857b50' },
    { id: 't_terra', th: 'terra', tier: 'x', name: 'Терракота', price: 1, img: 'shop/t_terra.webp', c: '#b6663a' },
    { id: 't_night', th: 'night', tier: 'x', name: 'Ночь', price: 1, img: 'shop/t_night.webp', c: '#192027' },
    { id: 't_leather', th: 'leather', tier: 'm', name: 'Чёрная кожа', price: 1, img: 'shop/t_leather.webp', c: '#1a1d22' },
    { id: 't_velvetg', th: 'velvetg', tier: 'm', name: 'Зелёный бархат', price: 1, img: 'shop/t_velvetg.webp', c: '#10362d' },
    { id: 't_walnut', th: 'walnut', tier: 'm', name: 'Орех', price: 1, img: 'shop/t_walnut.webp', c: '#132f28' },
    { id: 't_velvetb', th: 'velvetb', tier: 'm', name: 'Синий бархат', price: 1, img: 'shop/t_velvetb.webp', c: '#132463' },
    { id: 't_velvetr', th: 'velvetr', tier: 'm', name: 'Красный бархат', price: 1, img: 'shop/t_velvetr.webp', c: '#690c1e' },
    { id: 't_suzani', th: 'suzani', tier: 'm', name: 'Сюзане', price: 1, img: 'shop/t_suzani.webp', c: '#38383b' },
    { id: 't_marble', th: 'marble', tier: 'm', name: 'Зелёный мрамор', price: 1, img: 'shop/t_marble.webp', c: '#354439' },
    { id: 't_linen', th: 'linen', tier: 'm', name: 'Лён', price: 1, img: 'shop/t_linen.webp', c: '#a19b8f' },
    { id: 't_majolica', th: 'majolica', tier: 'm', name: 'Майолика', price: 1, img: 'shop/t_majolica.webp', c: '#1c2a49' },
    { id: 't_tweed', th: 'tweed', tier: 'm', name: 'Твид', price: 1, img: 'shop/t_tweed.webp', c: '#656465' },
    { id: 't_blkmarble', th: 'blkmarble', tier: 'r', name: 'Чёрный мрамор', price: 1, img: 'shop/t_blkmarble.webp', c: '#181818' },
    { id: 't_bordeaux', th: 'bordeaux', tier: 'r', name: 'Королевский бордо', price: 1, img: 'shop/t_bordeaux.webp', c: '#260a0f' },
    { id: 't_malachite', th: 'malachite', tier: 'r', name: 'Малахит', price: 1, img: 'shop/t_malachite.webp', c: '#0e492f' },
    { id: 't_lapis', th: 'lapis', tier: 'r', name: 'Ляпис', price: 1, img: 'shop/t_lapis.webp', c: '#0e2175' },
    { id: 't_crystal', th: 'crystal', tier: 'r', name: 'Хрустальный лёд', price: 1, img: 'shop/t_crystal.webp', c: '#0b1927' },
    { id: 't_cosmos', th: 'cosmos', tier: 'r', name: 'Космос', price: 1, img: 'shop/t_cosmos.webp', c: '#091521' },
    { id: 't_palace', th: 'palace', tier: 'r', name: 'Восточный дворец', price: 1, img: 'shop/t_palace.webp', c: '#064e5d' },
    { id: 't_brocade', th: 'brocade', tier: 'r', name: 'Золотая парча', price: 1, img: 'shop/t_brocade.webp', c: '#453925' },
    { id: 't_rubyhall', th: 'rubyhall', tier: 'r', name: 'Рубиновый зал', price: 1, img: 'shop/t_rubyhall.webp', c: '#510b17' },
    { id: 't_jade', th: 'jade', tier: 'r', name: 'Нефрит', price: 1, img: 'shop/t_jade.webp', c: '#bdc9bb' }
  ];
  // Цена в Telegram Stars для средних и дорогих (покупки пока закрыты: STARS_OPEN=false)
  const STARS = { b_r1: 150, b_r2: 150, b_r3: 175, b_r4: 200, b_r5: 225, b_r6: 225, b_r7: 250, b_r8: 300, b_r9: 350, b_r10: 400, b_c1: 60, b_c2: 60, b_c3: 80, b_c4: 80, b_c5: 80, b_c6: 100, b_c7: 100, b_c8: 100, b_c9: 120, b_c10: 120, b_p1: 40, b_p2: 40, b_p3: 40, b_p4: 40, b_p5: 40, b_p6: 40, b_p7: 40, b_p8: 50, b_p9: 50, b_p10: 50, t_leather: 60, t_velvetg: 60, t_walnut: 80, t_velvetb: 80, t_velvetr: 80, t_suzani: 100, t_marble: 100, t_linen: 100, t_majolica: 120, t_tweed: 120, t_blkmarble: 150, t_bordeaux: 150, t_malachite: 175, t_lapis: 175, t_crystal: 200, t_cosmos: 225, t_palace: 250, t_brocade: 300, t_rubyhall: 300, t_jade: 400, t_graphit: 40, t_pine: 40, t_ocean: 40, t_choco: 40, t_plum: 40, t_sand: 50, t_steel: 50, t_olive: 50, t_terra: 50, t_night: 50 };
  const STARS_OPEN = false;
  BACKS.concat(TABLES).forEach(x => { if (STARS[x.id]) x.stars = STARS[x.id]; });
  const ALL = BACKS.concat(TABLES), api = { STARS_OPEN, TIERS, BACKS, TABLES, get: id => ALL.find(x => x.id === id) || null, byTh: th => TABLES.find(x => x.th === th) || null };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Shop = api;
})(this);
