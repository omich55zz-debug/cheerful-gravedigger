// Procedural Canvas-based textures (CPU noise, then THREE.CanvasTexture).
// Tile-friendly: edges are wrapped so all textures repeat seamlessly.
import * as THREE from "three";

const cache = new Map();

function noise2D(seed) {
  // Simple deterministic PRNG-driven noise based on a seed.
  let s = seed >>> 0;
  return (x, y) => {
    s = (s + Math.floor(x) * 374761393 + Math.floor(y) * 668265263) >>> 0;
    s = (s ^ (s >>> 13)) >>> 0;
    s = Math.imul(s, 1274126177) >>> 0;
    return ((s ^ (s >>> 16)) >>> 0) / 0xffffffff;
  };
}

function smoothNoise(seed, scale) {
  const n = noise2D(seed);
  return (x, y) => {
    const ix = Math.floor(x / scale);
    const iy = Math.floor(y / scale);
    const fx = (x / scale) - ix;
    const fy = (y / scale) - iy;
    const a = n(ix, iy);
    const b = n(ix + 1, iy);
    const c = n(ix, iy + 1);
    const d = n(ix + 1, iy + 1);
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    return a * (1 - ux) * (1 - uy) + b * ux * (1 - uy) + c * (1 - ux) * uy + d * ux * uy;
  };
}

function fbm(seed, x, y, octaves = 4) {
  let amp = 1, freq = 1, sum = 0, norm = 0;
  for (let o = 0; o < octaves; o++) {
    const n = smoothNoise(seed + o * 17, 24 / freq);
    sum += n(x, y) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function makeCanvas(size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return c;
}

function toTex(canvas, repeatX = 4, repeatY = 4) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function paintNoise(ctx, size, baseColors, seed, blend = 0.6) {
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const f = fbm(seed, x, y);
      const idx = (y * size + x) * 4;
      const t = f * blend + (1 - blend) * 0.5;
      const colorIdx = Math.min(baseColors.length - 1, Math.floor(t * baseColors.length));
      const c = baseColors[colorIdx];
      img.data[idx] = c[0];
      img.data[idx + 1] = c[1];
      img.data[idx + 2] = c[2];
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function grassTexture() {
  if (cache.has("grass")) return cache.get("grass");
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  paintNoise(ctx, size, [
    [54, 86, 38],
    [62, 102, 44],
    [78, 122, 52],
    [94, 138, 60],
    [120, 156, 78],
  ], 1234, 0.85);
  // sprinkle blades
  const n = noise2D(7777);
  for (let i = 0; i < 1500; i++) {
    const x = Math.floor(n(i, 1) * size);
    const y = Math.floor(n(i, 2) * size);
    const len = 2 + Math.floor(n(i, 3) * 4);
    ctx.fillStyle = `rgb(${78 + Math.floor(n(i, 4) * 40)}, ${130 + Math.floor(n(i, 5) * 40)}, ${50})`;
    ctx.fillRect(x, y, 1, len);
  }
  const t = toTex(c, 18, 18);
  cache.set("grass", t);
  return t;
}

export function dirtTexture() {
  if (cache.has("dirt")) return cache.get("dirt");
  const size = 128;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  paintNoise(ctx, size, [
    [50, 32, 22],
    [70, 46, 30],
    [92, 60, 38],
    [108, 72, 46],
    [130, 92, 58],
  ], 4242, 0.85);
  const t = toTex(c, 1, 1);
  cache.set("dirt", t);
  return t;
}

export function pathTexture() {
  if (cache.has("path")) return cache.get("path");
  const size = 128;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  paintNoise(ctx, size, [
    [120, 110, 96],
    [140, 130, 116],
    [160, 150, 138],
    [178, 168, 156],
    [200, 192, 180],
  ], 3737, 0.7);
  // pebbles
  const n = noise2D(8888);
  for (let i = 0; i < 80; i++) {
    const x = Math.floor(n(i, 1) * size);
    const y = Math.floor(n(i, 2) * size);
    const r = 1 + Math.floor(n(i, 3) * 3);
    ctx.fillStyle = `rgb(${90 + Math.floor(n(i, 4) * 60)},${85 + Math.floor(n(i, 5) * 50)},${78})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = toTex(c, 1, 1);
  cache.set("path", t);
  return t;
}

export function stoneTexture() {
  if (cache.has("stone")) return cache.get("stone");
  const size = 128;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  paintNoise(ctx, size, [
    [108, 108, 110],
    [130, 130, 132],
    [152, 152, 154],
    [172, 172, 174],
    [192, 192, 194],
  ], 5151, 0.7);
  // cracks
  ctx.strokeStyle = "rgba(60,60,62,0.5)";
  ctx.lineWidth = 0.6;
  const n = noise2D(2929);
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    let x = n(i, 1) * size, y = n(i, 2) * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 8; s++) {
      x += (n(i, 3 + s) - 0.5) * 16;
      y += (n(i, 13 + s) - 0.5) * 16;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const t = toTex(c, 1, 1);
  cache.set("stone", t);
  return t;
}

export function marbleTexture() {
  if (cache.has("marble")) return cache.get("marble");
  const size = 128;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, "#f1eee6");
  grad.addColorStop(1, "#d8d3c5");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  // veins
  ctx.strokeStyle = "rgba(110,110,110,0.45)";
  ctx.lineWidth = 0.6;
  const n = noise2D(6666);
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    let x = n(i, 1) * size, y = n(i, 2) * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 12; s++) {
      x += (n(i, 3 + s) - 0.5) * 22;
      y += (n(i, 13 + s) - 0.5) * 22;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const t = toTex(c, 1, 1);
  cache.set("marble", t);
  return t;
}

export function woodTexture() {
  if (cache.has("wood")) return cache.get("wood");
  const size = 128;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  const palette = [
    [82, 50, 28],
    [102, 64, 36],
    [124, 80, 46],
    [148, 96, 56],
    [170, 116, 70],
  ];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // wavy stripes along x
      const v = (Math.sin((x + Math.sin(y * 0.05) * 6) * 0.4) + 1) / 2;
      const f = fbm(9999, x * 0.4, y * 0.4, 3);
      const t = v * 0.6 + f * 0.4;
      const c2 = palette[Math.min(palette.length - 1, Math.floor(t * palette.length))];
      ctx.fillStyle = `rgb(${c2[0]},${c2[1]},${c2[2]})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const t = toTex(c, 1, 1);
  cache.set("wood", t);
  return t;
}

export function ironTexture() {
  if (cache.has("iron")) return cache.get("iron");
  const size = 128;
  const c = makeCanvas(size);
  const ctx = c.getContext("2d");
  paintNoise(ctx, size, [
    [38, 40, 44],
    [54, 56, 60],
    [72, 74, 78],
    [92, 94, 98],
    [112, 114, 118],
  ], 1212, 0.6);
  // rust spots
  const n = noise2D(3434);
  for (let i = 0; i < 30; i++) {
    const x = Math.floor(n(i, 1) * size);
    const y = Math.floor(n(i, 2) * size);
    ctx.fillStyle = `rgba(120, 60, 30, ${0.25 + n(i, 3) * 0.3})`;
    ctx.beginPath();
    ctx.arc(x, y, 2 + n(i, 4) * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = toTex(c, 1, 1);
  cache.set("iron", t);
  return t;
}
