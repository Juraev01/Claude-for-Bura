// Каталог магазина: общий для клиента и сервера (цены задаёт только сервер, клиент берёт отсюда названия и картинки)
(function (root) {
  const BACKS = [
    { id: 'b_classic', name: 'Классика', price: 0, img: 'cards/back.webp' },
    { id: 'b_emerald', name: 'Изумруд', price: 2000, img: 'shop/b_emerald.webp' },
    { id: 'b_ruby', name: 'Рубин', price: 4000, img: 'shop/b_ruby.webp' },
    { id: 'b_night', name: 'Ночной шёлк', price: 9000, img: 'shop/b_night.webp' },
    { id: 'b_gold', name: 'Золото Востока', price: 25000, img: 'shop/b_gold.webp' },
    { id: 'b_royal', name: 'Императорская', price: 100000, img: 'shop/b_royal.webp' }
  ];
  const TABLES = [
    { id: 'emerald', th: 'emerald', name: 'Изумруд', price: 0, img: 'table_emerald.webp', c: '#1c7c63' },
    { id: 'royal', th: 'royal', name: 'Лазурит', price: 0, img: 'table_royal.webp', c: '#2a559f' },
    { id: 'ruby', th: 'ruby', name: 'Рубин', price: 0, img: 'table_ruby.webp', c: '#9b2b3e' },
    { id: 'samarkand', th: 'samarkand', name: 'Самарканд', price: 0, img: 'table_samarkand.webp?v=5', c: '#1f8e99' },
    { id: 't_bordo', th: 'bordo', name: 'Бордо', price: 3000, img: 'shop/t_bordo.webp', c: '#7a1f2e' },
    { id: 't_black', th: 'black', name: 'Чёрный бархат', price: 8000, img: 'shop/t_black.webp', c: '#2b2f33' },
    { id: 't_violet', th: 'violet', name: 'Фиолетовая ночь', price: 15000, img: 'shop/t_violet.webp', c: '#5b2b8f' },
    { id: 't_chaikhana', th: 'chaikhana', name: 'Чайхана', price: 30000, img: 'shop/t_chaikhana.webp', c: '#8a5a2b' },
    { id: 't_gold', th: 'gold', name: 'Золотой зал', price: 60000, img: 'shop/t_gold.webp', c: '#a38a2a' }
  ];
  const ALL = BACKS.concat(TABLES), api = { BACKS, TABLES, get: id => ALL.find(x => x.id === id) || null, byTh: th => TABLES.find(x => x.th === th) || null };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Shop = api;
})(this);
