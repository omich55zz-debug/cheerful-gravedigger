import * as THREE from "three";

const DAY_SECONDS = 120;
const START_HOUR = 6;

export class DayCycle {
  constructor(scene, sky) {
    this.scene = scene;
    this.sky = sky;
    this.time = (START_HOUR / 24) * DAY_SECONDS;
    this.lastDay = 0;
    this.onTick = null;
    this._dayColor = new THREE.Color(0x9fbcd6);
    this._duskColor = new THREE.Color(0xd58a5a);
    this._nightColor = new THREE.Color(0x0c1424);
    this._tmp = new THREE.Color();
  }

  skipDay() {
    const before = this.dayIndex();
    this.time = (before + 1) * DAY_SECONDS + (START_HOUR / 24) * DAY_SECONDS;
    this._tick(0);
  }

  dayIndex() {
    return Math.floor(this.time / DAY_SECONDS);
  }

  hour() {
    return ((this.time % DAY_SECONDS) / DAY_SECONDS) * 24;
  }

  update(dt) {
    this.time += dt;
    this._tick(dt);
  }

  _tick() {
    const h = this.hour();
    const day = this.dayIndex() + 1;
    const dayChanged = day !== this.lastDay && this.lastDay !== 0;
    const dayJustStarted = this.lastDay !== day;
    this.lastDay = day;

    const sun = this.sky.sun;
    const moon = this.sky.moon;
    const hemi = this.sky.hemi;

    const t = h / 24;
    const angle = (t * Math.PI * 2) - Math.PI / 2;
    const r = 60;
    sun.position.set(Math.cos(angle) * r, Math.sin(angle) * r + 5, 20);

    const isDay = h > 5.5 && h < 19.5;
    const isDusk = (h > 4.5 && h < 7) || (h > 17 && h < 20);

    let bgColor, sunIntensity, hemiIntensity, moonIntensity;
    if (isDay && !isDusk) {
      bgColor = this._dayColor;
      sunIntensity = 1.6;
      hemiIntensity = 0.85;
      moonIntensity = 0;
    } else if (isDusk) {
      const mid = h < 12 ? 6 : 18;
      const k = 1 - Math.min(1, Math.abs(h - mid) / 2);
      bgColor = this._tmp.copy(this._dayColor).lerp(this._duskColor, k);
      sunIntensity = 0.6;
      hemiIntensity = 0.45;
      moonIntensity = 0.1;
    } else {
      bgColor = this._nightColor;
      sunIntensity = 0;
      hemiIntensity = 0.18;
      moonIntensity = 0.45;
    }
    this.scene.background = bgColor;
    if (this.scene.fog) this.scene.fog.color.copy(bgColor);
    sun.intensity = sunIntensity;
    hemi.intensity = hemiIntensity;
    moon.intensity = moonIntensity;

    this.onTick?.({
      hour: h,
      day,
      dayChanged: dayJustStarted && dayChanged,
      timeStr: formatHour(h),
    });
  }
}

function formatHour(h) {
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}
