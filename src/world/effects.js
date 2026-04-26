// Lightweight particle/decal helpers — no external libs.
// Pool-friendly: every effect cleans itself up and disposes geometry.
import * as THREE from "three";

export class EffectsManager {
  constructor(scene) {
    this.scene = scene;
    this.active = [];
  }

  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const e = this.active[i];
      e.t += dt;
      if (e.t >= e.life) {
        e.cleanup?.();
        this.active.splice(i, 1);
      } else {
        e.update?.(dt, e.t / e.life);
      }
    }
  }

  // Burst of dust/sparks at position. opts: color, count, speed, gravity, size, life.
  burst(position, opts = {}) {
    const color = new THREE.Color(opts.color ?? 0xffffff);
    const count = opts.count ?? 12;
    const speed = opts.speed ?? 2;
    const gravity = opts.gravity ?? -3.0;
    const size = opts.size ?? 0.08;
    const life = opts.life ?? 0.7;

    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = position.x;
      positions[i * 3 + 1] = position.y + 0.1;
      positions[i * 3 + 2] = position.z;
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * speed;
      velocities.push(new THREE.Vector3(
        Math.cos(a) * r,
        Math.random() * speed,
        Math.sin(a) * r,
      ));
    }
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color,
      size,
      transparent: true,
      opacity: 1,
      depthWrite: false,
    });
    const pts = new THREE.Points(geom, mat);
    this.scene.add(pts);

    const eff = {
      t: 0,
      life,
      update: (dt, p) => {
        const arr = geom.attributes.position.array;
        for (let i = 0; i < count; i++) {
          velocities[i].y += gravity * dt;
          arr[i * 3 + 0] += velocities[i].x * dt;
          arr[i * 3 + 1] += velocities[i].y * dt;
          arr[i * 3 + 2] += velocities[i].z * dt;
        }
        geom.attributes.position.needsUpdate = true;
        mat.opacity = 1 - p;
      },
      cleanup: () => {
        this.scene.remove(pts);
        geom.dispose();
        mat.dispose();
      },
    };
    this.active.push(eff);
  }

  // Floating text label (e.g., "+25" damage).
  floatText(position, text, color = "#ffd35a") {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.font = "bold 40px sans-serif";
    ctx.fillStyle = color;
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 4;
    ctx.textAlign = "center";
    ctx.strokeText(text, 128, 44);
    ctx.fillText(text, 128, 44);
    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(1.2, 0.3, 1);
    sp.position.copy(position);
    sp.position.y += 1.6;
    this.scene.add(sp);
    this.active.push({
      t: 0, life: 0.9,
      update: (dt, p) => { sp.position.y += dt * 0.7; mat.opacity = 1 - p; },
      cleanup: () => { this.scene.remove(sp); tex.dispose(); mat.dispose(); },
    });
  }

  // Ground decal: a flat dark splat (e.g., blood after kill).
  decal(position, color = 0x4a0a0a, radius = 0.6, life = 60) {
    const geom = new THREE.CircleGeometry(radius, 16);
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.7, depthWrite: false,
    });
    const m = new THREE.Mesh(geom, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(position.x, 0.02, position.z);
    this.scene.add(m);
    this.active.push({
      t: 0, life,
      update: (dt, p) => { mat.opacity = 0.7 * (1 - p); },
      cleanup: () => { this.scene.remove(m); geom.dispose(); mat.dispose(); },
    });
  }
}
