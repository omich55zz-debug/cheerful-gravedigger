// LocalStorage save/load coordinator.
const KEY = "cheerful-gravedigger:v1";
const VERSION = 2;

export class SaveManager {
  constructor({ state, orders, placement, dayCycle, profile, reputation, buildings }) {
    this.state = state;
    this.orders = orders;
    this.placement = placement;
    this.dayCycle = dayCycle;
    this.profile = profile;
    this.reputation = reputation;
    this.buildings = buildings;
    this._timer = null;
  }

  serialize() {
    return {
      v: VERSION,
      ts: Date.now(),
      state: {
        money: this.state.money,
        day: this.state.day,
        crystals: this.state.crystals,
      },
      cycle: {
        time: this.dayCycle.time,
      },
      orders: {
        queue: this.orders.queue,
        current: this.orders.current,
        completed: this.orders.completed,
        failed: this.orders.failed,
      },
      placed: this.placement.placed.map((p) => ({
        id: p.id,
        itemId: p.itemId,
        cell: p.cell,
        rot: p.rot,
        name: p.name,
      })),
      profile: this.profile?.serialize() ?? null,
      reputation: this.reputation?.serialize() ?? null,
      buildings: this.buildings?.serialize() ?? null,
    };
  }

  save() {
    try {
      const data = JSON.stringify(this.serialize());
      localStorage.setItem(KEY, data);
    } catch (e) {
      console.warn("Save failed", e);
    }
  }

  saveSoon() {
    if (this._timer) return;
    this._timer = setTimeout(() => {
      this._timer = null;
      this.save();
    }, 600);
  }

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      console.warn("Load failed", e);
      return null;
    }
  }

  reset() {
    try {
      localStorage.removeItem(KEY);
    } catch (e) {
      // ignore
    }
  }

  apply(snapshot) {
    if (!snapshot) return false;
    // Forward-compatible: accept v1 saves by ignoring missing extension fields.
    if (snapshot.v !== 1 && snapshot.v !== 2) return false;
    this.state.money = snapshot.state.money;
    this.state.day = snapshot.state.day;
    this.state.crystals = snapshot.state.crystals;
    if (typeof snapshot.cycle?.time === "number") {
      this.dayCycle.time = snapshot.cycle.time;
    }
    this.orders.queue = snapshot.orders.queue || [];
    this.orders.current = snapshot.orders.current || null;
    this.orders.completed = snapshot.orders.completed || 0;
    this.orders.failed = snapshot.orders.failed || 0;
    for (const p of snapshot.placed || []) {
      this.placement.restorePlaced(p);
    }
    this.profile?.apply(snapshot.profile);
    this.reputation?.apply(snapshot.reputation);
    this.buildings?.apply(snapshot.buildings);
    this.state.onChange?.();
    this.orders.onChange?.();
    return true;
  }
}
