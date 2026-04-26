// Night zombie spawner / AI / combat.
// - Spawns near placed graves at night.
// - Walks toward the player. Within range, stops & swings (damages player).
// - Dog targets nearest zombie and bites (deals damage when close).
// - Player attacks via melee (mouse click on zombie / 'Q' key / mobile button).
// - Killing a zombie awards gold + xp.
import * as THREE from "three";

const ZOMBIE_HEIGHT = 1.55;
const PLAYER_REACH = 2.0;
const ZOMBIE_REACH = 1.2;

export class ZombieManager {
  constructor({ scene, grid, state, dayCycle, placement, player, dog, reputation, camera, effects }) {
    this.scene = scene;
    this.grid = grid;
    this.state = state;
    this.dayCycle = dayCycle;
    this.placement = placement;
    this.player = player;
    this.dog = dog;
    this.reputation = reputation;
    this.camera = camera;
    this.effects = effects;
    this.zombies = [];
    this.lastSpawn = 0;
    this.maxAlive = 4;
    this.playerHp = 100;
    this.maxHp = 100;
    this.attackCooldown = 0;
    this.onChange = null;
    this._raycaster = new THREE.Raycaster();
    this._pointer = new THREE.Vector2();
    this._dead = false;

    const canvas = document.getElementById("scene");
    canvas?.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      this._tryAttackUnderMouse(e);
    });
    window.addEventListener("keydown", (e) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === "KeyQ") this._meleeNearest();
    });
    document.getElementById("mob-attack")?.addEventListener("click", () => this._meleeNearest());
  }

  isNight() {
    const h = this.dayCycle?.hour ? this.dayCycle.hour() : 12;
    return h < 5 || h > 20;
  }

  graveCount() {
    return this.placement.placed.filter((p) => p.itemId === "grave").length;
  }

  _tryAttackUnderMouse(e) {
    if (e.target.id !== "scene") return;
    if (!this.zombies.length) return;
    const rect = e.target.getBoundingClientRect();
    this._pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this._pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this._raycaster.setFromCamera(this._pointer, this.camera.camera);
    const meshes = this.zombies.map((z) => z.mesh);
    const hits = this._raycaster.intersectObjects(meshes, true);
    if (!hits.length) return;
    let m = hits[0].object;
    while (m && !m.userData.zombie) m = m.parent;
    if (!m) return;
    this._damageZombie(m.userData.zombie, this._playerDamage(), "click");
  }

  _meleeNearest() {
    const z = this._nearestZombie(this.player.position, PLAYER_REACH);
    if (z) this._damageZombie(z, this._playerDamage(), "melee");
  }

  _playerDamage() {
    const tool = this.player.profile?.tool ?? "shovel";
    if (tool === "scythe") return 60;
    if (tool === "staff") return 50;
    if (tool === "lantern") return 40;
    return 45; // shovel
  }

  _nearestZombie(pos, maxDist) {
    let best = null;
    let bestD = maxDist != null ? maxDist * maxDist : Infinity;
    for (const z of this.zombies) {
      if (z.dead) continue;
      const dx = z.mesh.position.x - pos.x;
      const dz = z.mesh.position.z - pos.z;
      const d = dx * dx + dz * dz;
      if (d < bestD) { bestD = d; best = z; }
    }
    return best;
  }

  _damageZombie(z, dmg, kind) {
    if (z.dead) return;
    z.hp -= dmg;
    z.flash = 0.2;
    if (this.player.triggerAttack && kind !== "dog") this.player.triggerAttack();
    this.effects?.burst(z.mesh.position, {
      color: kind === "dog" ? 0xff8b8b : this._sparkColor(),
      count: 14,
      speed: 2.4,
      gravity: -4,
      size: 0.07,
      life: 0.45,
    });
    this.effects?.floatText(z.mesh.position, `-${dmg}`, kind === "dog" ? "#ff8b8b" : "#ffd35a");
    if (z.hp <= 0) this._killZombie(z);
  }

  _sparkColor() {
    const tool = this.player.profile?.tool ?? "shovel";
    if (tool === "scythe") return 0xff5050;
    if (tool === "staff") return 0x6effd1;
    if (tool === "lantern") return 0xffd35a;
    return 0xc8d0d8;
  }

  _killZombie(z) {
    z.dead = true;
    const reward = 18 + Math.floor(Math.random() * 22);
    this.state.earn(reward);
    this.reputation?.add(5);
    this._toast(`Зомби повержен! +${reward} зол`, "good");
    this.effects?.decal(z.mesh.position, 0x4a0a0a, 0.7, 30);
    this.effects?.burst(z.mesh.position, {
      color: 0x6e8a52, count: 22, speed: 2.5, size: 0.09, life: 0.6,
    });
    // Dramatic fall + dissolve
    z.dyingT = 0.6;
    z.fall = 0;
  }

  _disposeZombie(z) {
    this.scene.remove(z.mesh);
    z.mesh.traverse((c) => {
      c.geometry?.dispose?.();
      if (c.material) {
        if (Array.isArray(c.material)) c.material.forEach((m) => m.dispose());
        else c.material.dispose();
      }
    });
    this.zombies = this.zombies.filter((zz) => zz !== z);
  }

  _toast(text, kind = "") {
    const host = document.getElementById("toast-host");
    if (!host) return;
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.textContent = text;
    host.appendChild(el);
    setTimeout(() => el.remove(), 1800);
  }

  _spawn() {
    const graves = this.placement.placed.filter((p) => p.itemId === "grave");
    let pos;
    if (graves.length) {
      const g = graves[Math.floor(Math.random() * graves.length)];
      const c = this.grid.cellCenter(g.cell.cx, g.cell.cz);
      pos = new THREE.Vector3(c.x + (Math.random() - 0.5), 0, c.z + (Math.random() - 0.5));
    } else {
      const a = Math.random() * Math.PI * 2;
      const r = 14 + Math.random() * 6;
      pos = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
    }
    const mesh = buildZombieMesh();
    mesh.position.copy(pos);
    mesh.position.y = -1.6; // start below ground
    this.scene.add(mesh);
    // Dust burst at spawn
    this.effects?.burst(pos, {
      color: 0x8b6f4a, count: 18, speed: 1.6, gravity: -3, size: 0.1, life: 0.8,
    });
    const zombie = {
      mesh,
      hp: 60,
      speed: 1.0 + Math.random() * 0.5,
      flash: 0,
      lastAttack: 0,
      dead: false,
      risingT: 1.2, // takes 1.2s to climb out of ground
      walkT: Math.random() * 6,
    };
    mesh.userData.zombie = zombie;
    mesh.children.forEach((c) => (c.userData.zombie = zombie));
    this.zombies.push(zombie);
  }

  update(dt) {
    if (this._dead) return;
    const night = this.isNight();
    // Spawn cadence: every ~6s at night, capped at maxAlive.
    if (night) {
      this.lastSpawn += dt;
      const cap = Math.min(this.maxAlive, 2 + Math.floor(this.graveCount() / 3));
      if (this.lastSpawn > 6 && this.zombies.length < cap) {
        this._spawn();
        this.lastSpawn = 0;
      }
    }
    const banner = document.getElementById("night-banner");
    if (banner) banner.classList.toggle("hidden", !(night && this.zombies.length > 0));

    // HP regen out of combat
    if (!this.zombies.length && this.playerHp < this.maxHp) {
      this.playerHp = Math.min(this.maxHp, this.playerHp + dt * 6);
      this._notifyHud();
    }

    if (this.attackCooldown > 0) this.attackCooldown -= dt;

    for (const z of [...this.zombies]) {
      // Flash decay
      if (z.flash > 0) z.flash -= dt;

      // Death animation (sink + fade)
      if (z.dead && z.dyingT != null) {
        z.dyingT -= dt;
        z.fall = (z.fall || 0) + dt;
        z.mesh.rotation.x = Math.min(Math.PI / 2, z.fall * 3);
        z.mesh.position.y -= dt * 0.6;
        z.mesh.traverse((c) => {
          if (c.material && "opacity" in c.material) {
            if (!c.material.transparent) c.material.transparent = true;
            c.material.opacity = Math.max(0, z.dyingT / 0.6);
          }
        });
        if (z.dyingT <= 0) this._disposeZombie(z);
        continue;
      }

      // Rising animation
      if (z.risingT > 0) {
        z.risingT -= dt;
        z.mesh.position.y = Math.min(0, -1.6 * (z.risingT / 1.2));
        // Visible dust while rising
        if (Math.random() < 0.3) {
          this.effects?.burst(z.mesh.position, {
            color: 0x8b6f4a, count: 4, speed: 0.8, size: 0.06, life: 0.5,
          });
        }
        continue; // can't act while climbing out
      }

      // Shamble walk animation
      z.walkT += dt * 4;
      const sway = Math.sin(z.walkT) * 0.15;
      z.mesh.rotation.z = sway;
      z.mesh.position.y = Math.abs(Math.sin(z.walkT * 2)) * 0.05;

      // Flash to red while damaged
      if (z.flash > 0) {
        z.mesh.traverse((c) => {
          if (c.material?.color && !c.material._origColor) {
            c.material._origColor = c.material.color.getHex();
            c.material.color.setHex(0xff5050);
          }
        });
      } else {
        z.mesh.traverse((c) => {
          if (c.material?._origColor != null) {
            c.material.color.setHex(c.material._origColor);
            c.material._origColor = null;
          }
        });
      }

      // Move toward player
      const target = this.player.position;
      const dir = new THREE.Vector3(target.x - z.mesh.position.x, 0, target.z - z.mesh.position.z);
      const dist = dir.length();
      if (dist > ZOMBIE_REACH * 0.9) {
        dir.normalize().multiplyScalar(z.speed * dt);
        z.mesh.position.x += dir.x;
        z.mesh.position.z += dir.z;
        z.mesh.lookAt(target.x, z.mesh.position.y + 1, target.z);
      } else {
        z.lastAttack += dt;
        if (z.lastAttack > 1.4) {
          z.lastAttack = 0;
          this.playerHp = Math.max(0, this.playerHp - 8);
          this.effects?.burst(this.player.position, {
            color: 0xff5050, count: 6, speed: 1.4, size: 0.05, life: 0.4,
          });
          this._toast("Зомби кусает! -8 HP", "bad");
          this._notifyHud();
          if (this.playerHp <= 0) this._playerDeath();
        }
      }

      // Dog assist: dog attacks the zombie nearest to it
      if (this.dog && !this.dog._zTarget) {
        const nz = this._nearestZombie(this.dog.position, 12);
        if (nz) this.dog._zTarget = nz;
      }
    }

    // Dog logic
    if (this.dog && this.dog._zTarget) {
      const z = this.dog._zTarget;
      if (z.dead || !this.zombies.includes(z)) {
        this.dog._zTarget = null;
      } else {
        const dx = z.mesh.position.x - this.dog.position.x;
        const dz = z.mesh.position.z - this.dog.position.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < 1.6) {
          this.dog._dogBite = (this.dog._dogBite || 0) + dt;
          if (this.dog._dogBite > 1.0) {
            this.dog._dogBite = 0;
            this._damageZombie(z, 18, "dog");
          }
        }
      }
    }

    // Day breaks → kill remaining zombies (start their dying animation)
    if (!night && this.zombies.some((z) => !z.dead)) {
      let any = false;
      for (const z of this.zombies) {
        if (!z.dead) {
          z.dead = true;
          z.dyingT = 0.6;
          z.fall = 0;
          any = true;
        }
      }
      if (any) this._toast("Рассвет — зомби разбежались", "good");
    }
  }

  _playerDeath() {
    if (this._dead) return;
    this._dead = true;
    this._toast("Тебя загрызли! Прогресс не потерян, но утром нашли в обмороке…", "bad");
    // Drop some gold and reset HP at next dawn
    const loss = Math.min(this.state.money, 50);
    if (loss) this.state.spend(loss);
    setTimeout(() => {
      this.playerHp = this.maxHp;
      this._dead = false;
      this._notifyHud();
    }, 2500);
  }

  _notifyHud() {
    this.onChange?.({ hp: this.playerHp, maxHp: this.maxHp, zombies: this.zombies.length });
  }

  serialize() {
    return { hp: Math.round(this.playerHp), maxHp: this.maxHp };
  }
  apply(data) {
    if (!data) return;
    if (Number.isFinite(data.hp)) this.playerHp = data.hp;
    if (Number.isFinite(data.maxHp)) this.maxHp = data.maxHp;
    this._notifyHud();
  }
}

function buildZombieMesh() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0x6e8a52, roughness: 0.85 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x322820, roughness: 0.95 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xff5050,
    emissive: 0xff2020,
    emissiveIntensity: 1.0,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.3), cloth);
  body.position.y = 0.7;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), skin);
  head.position.y = 1.3;
  head.castShadow = true;
  g.add(head);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), eyeMat);
  eyeL.position.set(0.1, 1.32, 0.21);
  g.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = -0.1;
  g.add(eyeR);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.12), skin);
  armL.position.set(0.32, 0.85, 0.15);
  armL.rotation.x = -0.6;
  g.add(armL);
  const armR = armL.clone();
  armR.position.x = -0.32;
  g.add(armR);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), cloth);
  legL.position.set(0.13, 0.25, 0);
  g.add(legL);
  const legR = legL.clone();
  legR.position.x = -0.13;
  g.add(legR);
  return g;
}
