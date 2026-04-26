// Player customization: cloak color, hat, tool ("staff"), and a passive perk.
// Perks are pure-data flags consumed by other systems (orders, placement, reputation).

export const CLOAK_OPTIONS = [
  { id: "green", label: "Лесной зелёный", color: 0x355042 },
  { id: "blue", label: "Лунный синий", color: 0x2a3a52 },
  { id: "purple", label: "Тёмный пурпур", color: 0x4a2a5a },
  { id: "red", label: "Багряный", color: 0x5a2a2a },
  { id: "black", label: "Угольный", color: 0x1a1a20 },
  { id: "white", label: "Снежный", color: 0xd6cfc0 },
];

export const HAT_OPTIONS = [
  { id: "none", label: "Без головного убора" },
  { id: "hood", label: "Капюшон" },
  { id: "witch", label: "Шляпа ведьмы" },
  { id: "top", label: "Цилиндр" },
  { id: "crown", label: "Венок-корона" },
];

export const TOOL_OPTIONS = [
  { id: "shovel", label: "Лопата (стандарт)" },
  { id: "staff", label: "Магический посох" },
  { id: "scythe", label: "Коса" },
  { id: "lantern", label: "Фонарь дозорного" },
];

export const PERK_OPTIONS = [
  {
    id: "none",
    label: "Без перка",
    desc: "Старт. Ничего особенного.",
  },
  {
    id: "fast_dig",
    label: "Быстрая копка",
    desc: "Могилы стоят на 50% дешевле.",
  },
  {
    id: "cheap_items",
    label: "Скидка у каменотёса",
    desc: "−10% к цене всего каталога.",
  },
  {
    id: "extra_xp",
    label: "Слава эльфа",
    desc: "+50% репутации за заказ.",
  },
  {
    id: "extra_pomp",
    label: "Утончённый вкус",
    desc: "+1 к пышности у каждого предмета.",
  },
  {
    id: "lucky",
    label: "Везение",
    desc: "Бонус-выплата выше на 25%.",
  },
];

export class Profile {
  constructor() {
    this.cloak = "green";
    this.hat = "none";
    this.tool = "shovel";
    this.perk = "none";
    this._listeners = new Set();
  }

  set onChange(fn) {
    if (typeof fn === "function") this._listeners.add(fn);
  }
  // Allow multiple subscribers (Player + main wiring both listen).
  subscribe(fn) {
    if (typeof fn === "function") this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }
  _emit() {
    for (const fn of this._listeners) {
      try { fn(); } catch (e) { console.warn(e); }
    }
  }

  setCloak(id) {
    this.cloak = id;
    this._emit();
  }
  setHat(id) {
    this.hat = id;
    this._emit();
  }
  setTool(id) {
    this.tool = id;
    this._emit();
  }
  setPerk(id) {
    this.perk = id;
    this._emit();
  }

  cloakColor() {
    const opt = CLOAK_OPTIONS.find((o) => o.id === this.cloak);
    return opt?.color ?? 0x355042;
  }

  hatId() {
    return this.hat;
  }
  toolId() {
    return this.tool;
  }

  serialize() {
    return { cloak: this.cloak, hat: this.hat, tool: this.tool, perk: this.perk };
  }

  apply(data) {
    if (!data) return;
    if (data.cloak) this.cloak = data.cloak;
    if (data.hat) this.hat = data.hat;
    if (data.tool) this.tool = data.tool;
    if (data.perk) this.perk = data.perk;
    this._emit();
  }
}
