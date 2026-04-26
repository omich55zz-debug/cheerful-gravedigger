// Order themes — each order rolls a theme that hints at the family's wishes.
// `requires` is a list of catalog item IDs (any one of them counts).
// Match grants a payout multiplier and bonus XP.

export const THEMES = [
  {
    id: "dream",
    icon: "💭",
    name: "Могила-мечта",
    desc: "Семья мечтает о светлой памяти. Нужны цветы и фонарь.",
    requires: [
      ["flower_white", "flower_red", "flower_blue", "flower_gold", "wreath"],
      ["lantern", "tree_cyp"],
    ],
    bonusMul: 1.2,
    bonusXp: 10,
  },
  {
    id: "horror",
    icon: "👻",
    name: "Могила-ужас",
    desc: "Запугать соседей! Кованая оградка и кипарисы.",
    requires: [
      ["fence_iron"],
      ["tree_cyp", "urn"],
    ],
    bonusMul: 1.25,
    bonusXp: 14,
  },
  {
    id: "war",
    icon: "⚔️",
    name: "Воинская",
    desc: "Усопший — герой. Нужен обелиск и кованая оградка.",
    requires: [
      ["obelisk", "stone_arch", "mausoleum"],
      ["fence_iron"],
    ],
    bonusMul: 1.18,
    bonusXp: 12,
  },
  {
    id: "holy",
    icon: "✝️",
    name: "Святая",
    desc: "Скромная вера. Крест и белые цветы.",
    requires: [
      ["cross_wood", "stone_arch"],
      ["flower_white", "wreath"],
    ],
    bonusMul: 1.15,
    bonusXp: 8,
  },
  {
    id: "romantic",
    icon: "❤️",
    name: "Романтика",
    desc: "Светлая любовь. Скамейка и красные розы.",
    requires: [
      ["bench"],
      ["flower_red", "flower_gold"],
    ],
    bonusMul: 1.22,
    bonusXp: 10,
  },
  {
    id: "common",
    icon: "🪦",
    name: "Скромная",
    desc: "Обычное прощание без излишеств.",
    requires: [],
    bonusMul: 1.0,
    bonusXp: 5,
  },
];

export function pickTheme(rng) {
  const r = rng ?? Math.random();
  // 35% common, rest distributed across themed.
  if (r < 0.35) return THEMES.find((t) => t.id === "common");
  const themed = THEMES.filter((t) => t.id !== "common");
  return themed[Math.floor(((r - 0.35) / 0.65) * themed.length)];
}

export function getTheme(id) {
  return THEMES.find((t) => t.id === id) || THEMES[THEMES.length - 1];
}

// Returns { matched: boolean, missing: number[][] (group indices unmet) }
export function evaluateTheme(theme, placedItemIds) {
  if (!theme || !theme.requires.length) return { matched: true, missing: [] };
  const set = new Set(placedItemIds);
  const missing = [];
  for (let i = 0; i < theme.requires.length; i++) {
    const group = theme.requires[i];
    if (!group.some((id) => set.has(id))) missing.push(i);
  }
  return { matched: missing.length === 0, missing };
}
