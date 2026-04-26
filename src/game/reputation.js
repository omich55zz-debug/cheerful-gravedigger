// Lightweight reputation / leveling system.
// XP rewards come from completed orders (closeness to ideal pomp + theme bonus).
// Levels affect the variety/wealth of incoming orders.

export const LEVELS = [
  { lvl: 1, title: "Подмастерье", xp: 0 },
  { lvl: 2, title: "Гробовщик", xp: 60 },
  { lvl: 3, title: "Мастер похорон", xp: 180 },
  { lvl: 4, title: "Архимагистр", xp: 400 },
  { lvl: 5, title: "Легенда кладбищ", xp: 900 },
];

export class Reputation {
  constructor() {
    this.xp = 0;
    this.onChange = null;
  }

  add(n) {
    if (!Number.isFinite(n) || n <= 0) return null;
    const prev = this.level();
    this.xp += Math.round(n);
    const cur = this.level();
    this.onChange?.();
    if (cur.lvl > prev.lvl) return cur;
    return null;
  }

  level() {
    let cur = LEVELS[0];
    for (const lv of LEVELS) {
      if (this.xp >= lv.xp) cur = lv;
    }
    return cur;
  }

  next() {
    const cur = this.level();
    return LEVELS.find((l) => l.lvl === cur.lvl + 1) || null;
  }

  progressToNext() {
    const cur = this.level();
    const nxt = this.next();
    if (!nxt) return { pct: 100, have: this.xp, need: this.xp };
    const span = nxt.xp - cur.xp;
    const have = this.xp - cur.xp;
    return { pct: Math.round((have / span) * 100), have, need: span };
  }

  serialize() {
    return { xp: this.xp };
  }
  apply(data) {
    if (data && Number.isFinite(data.xp)) this.xp = data.xp;
    this.onChange?.();
  }
}
