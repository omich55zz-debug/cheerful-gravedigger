// Buildings the player can erect on the cemetery. Each gives a passive bonus.
// All state is data-only; the visual is rendered by world.js / models.js
// based on `built[id]` flags.

export const BUILDINGS = [
  {
    id: "chapel",
    icon: "⛪",
    name: "Часовня",
    desc: "+8% к выплате за каждый сданный заказ.",
    levels: [
      { cost: 600, bonus: 0.08 },
      { cost: 1500, bonus: 0.18 },
      { cost: 4000, bonus: 0.32 },
    ],
  },
  {
    id: "bureau",
    icon: "🏛",
    name: "Похоронное бюро",
    desc: "Расширяет очередь заказов и снижает срок ожидания.",
    levels: [
      { cost: 800, queueExtra: 2 },
      { cost: 2000, queueExtra: 4 },
      { cost: 5000, queueExtra: 7 },
    ],
  },
  {
    id: "crematorium",
    icon: "🔥",
    name: "Крематорий",
    desc: "Иногда вместо могилы клиенты заказывают урну — заказ дешевле, но быстрее.",
    levels: [
      { cost: 1200, urnChance: 0.25 },
      { cost: 3000, urnChance: 0.45 },
    ],
  },
];

export function getBuilding(id) {
  return BUILDINGS.find((b) => b.id === id) || null;
}

export class Buildings {
  constructor() {
    this.built = {}; // id -> level (1..n); absent = not built
    this.onChange = null;
  }

  level(id) {
    return this.built[id] || 0;
  }

  isBuilt(id) {
    return this.level(id) > 0;
  }

  nextLevelCost(id) {
    const b = getBuilding(id);
    if (!b) return null;
    const cur = this.level(id);
    const nxt = b.levels[cur];
    return nxt ? nxt.cost : null;
  }

  upgrade(id, state) {
    const b = getBuilding(id);
    if (!b) return false;
    const cur = this.level(id);
    if (cur >= b.levels.length) return false;
    const cost = b.levels[cur].cost;
    if (!state.spend(cost)) return false;
    this.built[id] = cur + 1;
    this.onChange?.();
    return true;
  }

  // Aggregated effects:
  payoutBonus() {
    const lv = this.level("chapel");
    if (!lv) return 0;
    return getBuilding("chapel").levels[lv - 1].bonus;
  }

  queueExtra() {
    const lv = this.level("bureau");
    if (!lv) return 0;
    return getBuilding("bureau").levels[lv - 1].queueExtra;
  }

  urnChance() {
    const lv = this.level("crematorium");
    if (!lv) return 0;
    return getBuilding("crematorium").levels[lv - 1].urnChance;
  }

  serialize() {
    return { built: { ...this.built } };
  }

  apply(data) {
    if (data && data.built) this.built = { ...data.built };
    this.onChange?.();
  }
}
