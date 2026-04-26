import { pickTheme, getTheme, evaluateTheme } from "./themes.js";

const FIRST_NAMES = [
  "Иван", "Алексей", "Михаил", "Пётр", "Степан", "Анна", "Мария", "Ольга",
  "Екатерина", "Николай", "Тарас", "Гаврила", "Демьян", "Прасковья", "Глафира",
  "Кузьма", "Варвара", "Серафим", "Антонина", "Захар",
];

const LAST_NAMES = [
  "Воронин", "Соколов", "Кравцов", "Мельник", "Журавлёв", "Волков", "Долгов",
  "Седой", "Чёрный", "Белый", "Тихий", "Громов", "Гордеев", "Кузнецов",
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function rng(min, max) {
  return Math.floor(min + Math.random() * (max - min + 1));
}

export class OrderManager {
  constructor(state, opts = {}) {
    this.state = state;
    this.profile = opts.profile || null;
    this.reputation = opts.reputation || null;
    this.buildings = opts.buildings || null;
    this.queue = [];
    this.current = null;
    this.completed = 0;
    this.failed = 0;
    this.onChange = null;
  }

  start() {
    if (!this.queue.length) this._refillQueue();
  }

  _baseQueueSize() {
    return 3 + (this.buildings?.queueExtra() ?? 0);
  }

  _refillQueue() {
    const lvl = this.reputation?.level().lvl ?? 1;
    const tiers = [
      { min: 80, max: 180, days: 4, idealPomp: 4, label: "Бедный" },
      { min: 200, max: 380, days: 5, idealPomp: 8, label: "Купец" },
      { min: 450, max: 800, days: 6, idealPomp: 14, label: "Дворянин" },
      { min: 900, max: 1500, days: 8, idealPomp: 22, label: "Богач" },
      { min: 1800, max: 3000, days: 10, idealPomp: 32, label: "Государь" },
    ];
    const wealth = Math.min(tiers.length - 2, Math.floor((this.completed + lvl) / 2));
    const target = Math.max(1, this._baseQueueSize() - this.queue.length);
    for (let i = 0; i < target; i++) {
      const tier = tiers[Math.min(tiers.length - 1, rng(0, wealth + 1))];
      const budget = rng(tier.min, tier.max);
      const theme = pickTheme();
      this.queue.push({
        id: `ord-${Date.now()}-${i}-${Math.random().toString(16).slice(2, 6)}`,
        clientName: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
        deceasedName: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
        wealthLabel: tier.label,
        budget,
        idealPomp: tier.idealPomp + rng(-2, 2),
        days: tier.days,
        themeId: theme.id,
      });
    }
  }

  peekNext() {
    if (!this.queue.length) this._refillQueue();
    return this.queue[0];
  }

  takeNext() {
    if (this.current) return null;
    if (!this.queue.length) this._refillQueue();
    const o = this.queue.shift();
    this.current = {
      ...o,
      acceptedDay: this.state.day,
      deadlineDay: this.state.day + o.days,
      graveId: null,
      placements: [],
      placementItemIds: [],
      spent: 0,
      pomp: 0,
    };
    this.onChange?.();
    return this.current;
  }

  cancel() {
    this.current = null;
    this.onChange?.();
  }

  attachGrave(graveId, sunkSpend) {
    if (!this.current) return;
    this.current.graveId = graveId;
    this.current.spent += sunkSpend;
    this.onChange?.();
  }

  recordPlacement(item) {
    if (!this.current) return;
    const pompMod = this.profile?.perk === "extra_pomp" ? 1 : 0;
    this.current.placements.push(item.id);
    this.current.placementItemIds.push(item.id);
    this.current.spent += item.price;
    this.current.pomp += item.pomp + pompMod;
    this.onChange?.();
  }

  removePlacement(item) {
    if (!this.current) return;
    const pompMod = this.profile?.perk === "extra_pomp" ? 1 : 0;
    const idx = this.current.placements.indexOf(item.id);
    if (idx >= 0) this.current.placements.splice(idx, 1);
    const idx2 = this.current.placementItemIds.indexOf(item.id);
    if (idx2 >= 0) this.current.placementItemIds.splice(idx2, 1);
    this.current.spent = Math.max(0, this.current.spent - item.price);
    this.current.pomp = Math.max(0, this.current.pomp - (item.pomp + pompMod));
    this.onChange?.();
  }

  themeForCurrent() {
    return this.current ? getTheme(this.current.themeId) : null;
  }

  evaluate(grave, hasName) {
    const o = this.current;
    if (!o) return null;
    const overBudget = o.spent > o.budget;
    const pompDiff = o.pomp - o.idealPomp;
    const tooPoor = pompDiff < -3;
    const tooRich = pompDiff > 6;
    const hasGrave = !!grave;
    const reasons = [];
    if (!hasGrave) reasons.push("Не вырыта могила");
    if (!hasName) reasons.push("Не указано имя на надгробии");
    if (overBudget) reasons.push(`Перерасход (${o.spent}/${o.budget} зол)`);
    if (tooPoor) reasons.push("Слишком скромно — родственники обижены");
    if (tooRich) reasons.push("Слишком пышно — родственники не оплатят роскошь");

    const theme = getTheme(o.themeId);
    const themeEval = evaluateTheme(theme, o.placementItemIds || []);
    const acceptable = hasGrave && hasName && !overBudget && !tooPoor && !tooRich;

    let payout = 0;
    let bonus = 0;
    let xp = 0;
    let themeBonus = 0;
    if (acceptable) {
      const base = o.budget;
      const closeness = 1 - Math.min(1, Math.abs(pompDiff) / 4);
      const luckyMul = this.profile?.perk === "lucky" ? 1.25 : 1;
      bonus = Math.round(base * 0.15 * closeness * luckyMul);
      const themeMul = themeEval.matched ? theme.bonusMul : 1;
      themeBonus = Math.round(base * (themeMul - 1));
      const buildingBonus = this.buildings?.payoutBonus() ?? 0;
      payout = Math.round((base + bonus + themeBonus) * (1 + buildingBonus));
      const xpBase = 8 + Math.round(closeness * 12) + (themeEval.matched ? theme.bonusXp : 0);
      const xpMul = this.profile?.perk === "extra_xp" ? 1.5 : 1;
      xp = Math.round(xpBase * xpMul);
    }
    return {
      acceptable,
      reasons,
      payout,
      bonus,
      pompDiff,
      theme,
      themeMatched: themeEval.matched,
      themeMissing: themeEval.missing,
      themeBonus,
      xp,
    };
  }

  finishCurrent(grave, hasName) {
    const result = this.evaluate(grave, hasName);
    if (!result || !result.acceptable) return result;
    this.state.earn(result.payout);
    if (this.reputation && result.xp) {
      const lvlUp = this.reputation.add(result.xp);
      result.levelUp = lvlUp;
    }
    this.completed += 1;
    this.current = null;
    this.onChange?.();
    return result;
  }

  tickDay() {
    if (this.current) {
      const daysLeft = this.current.deadlineDay - this.state.day;
      if (daysLeft < 0) {
        this.failed += 1;
        const penalty = Math.round(this.current.budget * 0.5);
        this.state.spend(penalty);
        this.current = null;
        this.onChange?.();
        return { expired: true, penalty };
      }
    }
    return null;
  }
}
