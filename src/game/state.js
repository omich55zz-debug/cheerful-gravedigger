export class GameState {
  constructor() {
    this.money = 250;
    this.day = 1;
    this.crystals = 0;
    this.onChange = null;
  }

  setMoney(v) {
    this.money = Math.max(0, Math.round(v));
    this.onChange?.();
  }

  earn(v) {
    this.setMoney(this.money + v);
  }

  spend(v) {
    if (this.money < v) return false;
    this.setMoney(this.money - v);
    return true;
  }

  nextDay() {
    this.day += 1;
    this.onChange?.();
  }

  addCrystals(n) {
    this.crystals += n;
    this.onChange?.();
  }
}
