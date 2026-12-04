// Каталог магазина: общий для клиента и сервера (цены задаёт только сервер, клиент берёт отсюда названия и картинки)
(function (root) {
  const TIERS = [{ k: 's', name: 'Простые' }, { k: 'x', name: 'Недорогие' }, { k: 'm', name: 'Средние' }, { k: 'r', name: 'Дорогие' }];
  const BACKS = [
    { id: 'b_classic', tier: 's', name: 'Классика', price: 0, img: 'cards/back.webp' },
    { id: 'b_emerald', tier: 's', name: 'Изумруд', price: 2000, img: 'shop/b_s1.webp' },
    { id: 'b_lapis', tier: 's', name: 'Лазурит', price: 3000, img: 'shop/b_s2.webp' },
    { id: 'b_ruby', tier: 's', name: 'Бордо', price: 4000, img: 'shop/b_s3.webp' },
    { id: 'b_sultan', tier: 'm', name: 'Султан', price: 9000, img: 'shop/b_m1.webp' },
    { id: 'b_ottoman', tier: 'm', name: 'Османский дамаск', price: 15000, img: 'shop/b_m2.webp' },
    { id: 'b_turq', tier: 'm', name: 'Бирюза Регистана', price: 25000, img: 'shop/b_m3.webp' },
    { id: 'b_lion', tier: 'r', name: 'Рубиновый лев', price: 40000, img: 'shop/b_e1.webp' },
    { id: 'b_emlat', tier: 'r', name: 'Изумрудная сетка', price: 50000, img: 'shop/b_e2.webp' },
    { id: 'b_sapph', tier: 'r', name: 'Сапфировая звезда', price: 60000, img: 'shop/b_e3.webp' },
    { id: 'b_crown', tier: 'r', name: 'Золотая корона', price: 70000, img: 'shop/b_e4.webp' },
    { id: 'b_filig', tier: 'r', name: 'Золотая филигрань', price: 80000, img: 'shop/b_e5.webp' },
    { id: 'b_pearl', tier: 'r', name: 'Перламутр', price: 90000, img: 'shop/b_e7.webp' },
    { id: 'b_royal', tier: 'r', name: 'Бриллиантовый пейсли', price: 100000, img: 'shop/b_e6.webp' },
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
    { id: 'b_c10', tier: 'm', name: 'Павлин', price: 10000, img: 'shop/b_c10.webp' }
  ];

  const TABLES = [
    { id: 'emerald', th: 'emerald', tier: 's', name: 'Изумруд', price: 0, img: 'table_emerald.webp', c: '#1c7c63' },
    { id: 'royal', th: 'royal', tier: 's', name: 'Лазурит', price: 0, img: 'table_royal.webp', c: '#2a559f' },
    { id: 'ruby', th: 'ruby', tier: 's', name: 'Рубин', price: 0, img: 'table_ruby.webp', c: '#9b2b3e' },
    { id: 'samarkand', th: 'samarkand', tier: 's', name: 'Самарканд', price: 0, img: 'table_samarkand.webp?v=5', c: '#1f8e99' },
    { id: 't_bordo', th: 'bordo', tier: 's', name: 'Бордо', price: 3000, img: 'shop/t_bordo.webp', c: '#7a1f2e' },
    { id: 't_black', th: 'black', tier: 'm', name: 'Чёрный бархат', price: 8000, img: 'shop/t_black.webp', c: '#2b2f33' },
    { id: 't_violet', th: 'violet', tier: 'm', name: 'Фиолетовая ночь', price: 15000, img: 'shop/t_violet.webp', c: '#5b2b8f' },
    { id: 't_chaikhana', th: 'chaikhana', tier: 'm', name: 'Чайхана', price: 30000, img: 'shop/t_chaikhana.webp', c: '#8a5a2b' },
    { id: 't_gold', th: 'gold', tier: 'r', name: 'Золотой зал', price: 60000, img: 'shop/t_gold.webp', c: '#a38a2a' }
  ];
  // Цена в Telegram Stars для средних и дорогих (покупки пока закрыты: STARS_OPEN=false)
  const STARS = { b_c1: 60, b_c2: 60, b_c3: 80, b_c4: 80, b_c5: 80, b_c6: 100, b_c7: 100, b_c8: 100, b_c9: 120, b_c10: 120, b_p1: 30, b_p2: 30, b_p3: 40, b_p4: 40, b_p5: 40, b_p6: 40, b_p7: 40, b_p8: 50, b_p9: 50, b_p10: 50, b_sultan: 50, b_ottoman: 75, b_turq: 100, t_black: 50, t_violet: 75, t_chaikhana: 120, b_lion: 150, b_emlat: 175, b_sapph: 200, b_crown: 225, b_filig: 250, b_pearl: 300, b_royal: 400, t_gold: 300 };
  const STARS_OPEN = false;
  BACKS.concat(TABLES).forEach(x => { if (STARS[x.id]) x.stars = STARS[x.id]; });
  const ALL = BACKS.concat(TABLES), api = { STARS_OPEN, TIERS, BACKS, TABLES, get: id => ALL.find(x => x.id === id) || null, byTh: th => TABLES.find(x => x.th === th) || null };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Shop = api;
})(this);
