export const CATEGORIES = [
  { id: "grave", label: "Могила" },
  { id: "tombstone", label: "Надгробия" },
  { id: "flowers", label: "Цветы" },
  { id: "fence", label: "Оградки" },
  { id: "path", label: "Дорожки" },
  { id: "decor", label: "Декор" },
];

export const CATALOG = [
  // Grave (special — must come first; cost is dig labour)
  {
    id: "grave",
    cat: "grave",
    name: "Вырыть могилу",
    price: 10,
    pomp: 0,
    size: [1, 2],
    desc: "Без неё никак. Кликни по земле.",
  },

  // Tombstones — pomp from cheap to luxurious
  { id: "cross_wood", cat: "tombstone", name: "Крест деревянный", price: 30, pomp: 1, size: [1, 1] },
  { id: "stone_simple", cat: "tombstone", name: "Простой камень", price: 60, pomp: 2, size: [1, 1] },
  { id: "stone_arch", cat: "tombstone", name: "Камень-арка", price: 110, pomp: 3, size: [1, 1] },
  { id: "obelisk", cat: "tombstone", name: "Обелиск", price: 200, pomp: 5, size: [1, 1] },
  { id: "angel", cat: "tombstone", name: "Скульптура ангела", price: 360, pomp: 8, size: [1, 1] },
  { id: "mausoleum", cat: "tombstone", name: "Мини-мавзолей", price: 600, pomp: 12, size: [2, 2] },

  // Flowers
  { id: "flower_white", cat: "flowers", name: "Белые ромашки", price: 8, pomp: 1, size: [1, 1] },
  { id: "flower_red", cat: "flowers", name: "Красные розы", price: 18, pomp: 2, size: [1, 1] },
  { id: "flower_blue", cat: "flowers", name: "Синие колокольчики", price: 14, pomp: 2, size: [1, 1] },
  { id: "flower_gold", cat: "flowers", name: "Золотые лилии", price: 40, pomp: 4, size: [1, 1] },
  { id: "wreath", cat: "flowers", name: "Венок", price: 80, pomp: 5, size: [1, 1] },

  // Fences (decorative around graves)
  { id: "fence_wood", cat: "fence", name: "Деревянная оградка", price: 25, pomp: 1, size: [1, 1] },
  { id: "fence_iron", cat: "fence", name: "Кованая оградка", price: 90, pomp: 4, size: [1, 1] },

  // Paths
  { id: "path_dirt", cat: "path", name: "Грунтовая дорожка", price: 6, pomp: 0, size: [1, 1] },
  { id: "path_stone", cat: "path", name: "Каменная дорожка", price: 18, pomp: 1, size: [1, 1] },
  { id: "path_marble", cat: "path", name: "Мраморная дорожка", price: 45, pomp: 3, size: [1, 1] },

  // Decor
  { id: "lantern", cat: "decor", name: "Фонарь", price: 70, pomp: 3, size: [1, 1] },
  { id: "bench", cat: "decor", name: "Скамейка", price: 90, pomp: 2, size: [2, 1] },
  { id: "tree_cyp", cat: "decor", name: "Кипарис", price: 50, pomp: 2, size: [1, 1] },
  { id: "urn", cat: "decor", name: "Каменная урна", price: 55, pomp: 3, size: [1, 1] },
];

const byId = new Map(CATALOG.map((it) => [it.id, it]));

export function getItem(id) {
  return byId.get(id);
}
