import * as THREE from "three";

export class Player {
  constructor(scene, profile) {
    this.scene = scene;
    this.profile = profile;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.position = this.group.position;
    this.position.set(0, 0, 4);

    this._t = 0;
    this._target = new THREE.Vector3();

    this._build();
    if (profile?.subscribe) {
      profile.subscribe(() => this._rebuild());
    }
  }

  _rebuild() {
    while (this.group.children.length) {
      const c = this.group.children.pop();
      this.group.remove(c);
    }
    this._build();
  }

  _build() {
    const profile = this.profile;
    const cloakColor = profile ? profile.cloakColor() : 0x355042;
    const skin = new THREE.MeshStandardMaterial({ color: 0xe6c0a3, roughness: 0.7 });
    const cloth = new THREE.MeshStandardMaterial({ color: cloakColor, roughness: 0.85 });
    const cape = new THREE.MeshStandardMaterial({ color: shade(cloakColor, -0.25), roughness: 0.9 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xe8d29a, roughness: 0.7 });

    // Torso pivot: body + cape attach here so torso can sway.
    this.torso = new THREE.Group();
    this.group.add(this.torso);

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.6, 4, 8), cloth);
    body.position.y = 0.95;
    body.castShadow = true;
    this.torso.add(body);

    this.cape = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.0, 12, 1, true), cape);
    this.cape.position.y = 0.85;
    this.cape.rotation.x = Math.PI;
    this.cape.castShadow = true;
    this.torso.add(this.cape);

    this.head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), skin);
    this.head.position.y = 1.55;
    this.head.castShadow = true;
    this.torso.add(this.head);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      hairMat,
    );
    hair.position.y = 1.6;
    hair.castShadow = true;
    this.torso.add(hair);

    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), skin);
    earL.position.set(0.18, 1.6, 0);
    earL.rotation.z = -Math.PI / 2.2;
    this.torso.add(earL);
    const earR = earL.clone();
    earR.position.x = -0.18;
    earR.rotation.z = Math.PI / 2.2;
    this.torso.add(earR);

    const hat = buildHat(profile?.hatId() ?? "none", cloakColor);
    if (hat) {
      hat.position.y = 1.78;
      this.torso.add(hat);
    }

    // Legs as separate pivots for walk anim.
    const legMat = new THREE.MeshStandardMaterial({ color: shade(cloakColor, -0.4), roughness: 0.9 });
    this.legL = new THREE.Group();
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.18), legMat);
    legL.position.y = -0.25;
    legL.castShadow = true;
    this.legL.add(legL);
    this.legL.position.set(0.13, 0.55, 0);
    this.group.add(this.legL);
    this.legR = this.legL.clone(true);
    this.legR.position.x = -0.13;
    this.group.add(this.legR);

    // Right arm pivot — for swing animation (holds tool).
    this.armR = new THREE.Group();
    this.armR.position.set(0.32, 1.25, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.5, 0.13), legMat);
    upper.position.y = -0.18;
    upper.castShadow = true;
    this.armR.add(upper);
    const tool = buildTool(profile?.toolId() ?? "shovel");
    tool.position.set(0, -0.4, 0.15);
    tool.rotation.x = -0.3;
    this.armR.add(tool);
    this.tool = tool;
    this.group.add(this.armR);

    // Left arm — passive sway
    this.armL = new THREE.Group();
    this.armL.position.set(-0.32, 1.25, 0);
    const upperL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.5, 0.13), legMat);
    upperL.position.y = -0.18;
    upperL.castShadow = true;
    this.armL.add(upperL);
    this.group.add(this.armL);
  }

  triggerAttack() {
    this._attackT = 0.45;
  }

  update(dt, camTarget) {
    this._t += dt;
    const prev = this.group.position.clone();
    const desired = this._target.copy(camTarget).add(new THREE.Vector3(2.4, 0, 2.4));
    this.group.position.lerp(desired, Math.min(1, dt * 2.5));
    const lookAt = new THREE.Vector3(camTarget.x, this.group.position.y, camTarget.z);
    this.group.lookAt(lookAt);

    // Walk speed (planar)
    const dx = this.group.position.x - prev.x;
    const dz = this.group.position.z - prev.z;
    const speed = Math.sqrt(dx * dx + dz * dz) / Math.max(0.0001, dt);
    const moving = speed > 0.05 ? 1 : 0;
    this._walkT = (this._walkT || 0) + dt * (moving ? 8 : 0);
    const walk = Math.sin(this._walkT) * 0.5 * (moving ? 1 : 0);

    // Legs swing
    if (this.legL) this.legL.rotation.x = walk;
    if (this.legR) this.legR.rotation.x = -walk;
    // Bob
    this.group.position.y = (moving ? Math.abs(Math.sin(this._walkT * 2)) * 0.04 : 0) + Math.sin(this._t * 5) * 0.02;
    // Cape sway
    if (this.cape) this.cape.rotation.x = Math.PI + Math.sin(this._t * 3) * 0.06;
    // Head bob
    if (this.head) this.head.rotation.x = Math.sin(this._t * 1.2) * 0.04;

    // Idle arm sway
    if (this.armL && (this._attackT ?? 0) <= 0) {
      this.armL.rotation.x = Math.sin(this._walkT) * 0.4 * (moving ? 1 : 0.2);
      this.armR.rotation.x = -Math.sin(this._walkT) * 0.3 * (moving ? 1 : 0.2);
    }

    // Attack swing — overrides arm rotation while active.
    if (this._attackT && this._attackT > 0) {
      const phase = 1 - this._attackT / 0.45;
      // Bell curve: up at 0..0.5, down at 0.5..1
      const swing = Math.sin(Math.PI * phase);
      this.armR.rotation.x = -1.4 * swing;
      this.armR.rotation.z = -0.2 * swing;
      if (this.torso) this.torso.rotation.y = -0.25 * swing;
      this._attackT -= dt;
      if (this._attackT <= 0 && this.torso) this.torso.rotation.y = 0;
    } else if (this.torso) {
      this.torso.rotation.y *= 0.85;
    }
  }
}

function shade(hex, amt) {
  const r = ((hex >> 16) & 0xff) + Math.round(255 * amt);
  const g = ((hex >> 8) & 0xff) + Math.round(255 * amt);
  const b = (hex & 0xff) + Math.round(255 * amt);
  const cc = (v) => Math.max(0, Math.min(255, v));
  return (cc(r) << 16) | (cc(g) << 8) | cc(b);
}

function buildHat(id, cloakColor) {
  if (id === "none") return null;
  const group = new THREE.Group();
  if (id === "hood") {
    const mat = new THREE.MeshStandardMaterial({ color: shade(cloakColor, -0.15), roughness: 0.95 });
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    m.castShadow = true;
    group.add(m);
  } else if (id === "witch") {
    const mat = new THREE.MeshStandardMaterial({ color: 0x14121a, roughness: 0.95 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 16), mat);
    brim.castShadow = true;
    group.add(brim);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 16), mat);
    cone.position.y = 0.25;
    cone.castShadow = true;
    group.add(cone);
  } else if (id === "top") {
    const mat = new THREE.MeshStandardMaterial({ color: 0x18181c, roughness: 0.6 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 16), mat);
    brim.castShadow = true;
    group.add(brim);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 16), mat);
    cyl.position.y = 0.18;
    cyl.castShadow = true;
    group.add(cyl);
  } else if (id === "crown") {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xc9a14a,
      metalness: 0.7,
      roughness: 0.3,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 24), mat);
    ring.rotation.x = Math.PI / 2;
    ring.castShadow = true;
    group.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 6), mat);
      spike.position.set(Math.cos(a) * 0.22, 0.07, Math.sin(a) * 0.22);
      group.add(spike);
    }
  }
  return group;
}

function buildTool(id) {
  const group = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x5b3f2a, roughness: 0.9 });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xa6a8ad,
    roughness: 0.4,
    metalness: 0.6,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xc9a14a,
    metalness: 0.7,
    roughness: 0.35,
  });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 8), handleMat);
  handle.castShadow = true;
  group.add(handle);

  if (id === "shovel") {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.04), metalMat);
    blade.position.y = -0.55;
    blade.castShadow = true;
    group.add(blade);
  } else if (id === "staff") {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0x6effd1,
        emissive: 0x1da882,
        emissiveIntensity: 0.6,
      }),
    );
    orb.position.y = 0.55;
    orb.castShadow = true;
    group.add(orb);
  } else if (id === "scythe") {
    const blade = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.02, 6, 16, Math.PI * 0.7), metalMat);
    blade.position.set(0, 0.5, 0);
    blade.rotation.z = Math.PI / 2;
    blade.castShadow = true;
    group.add(blade);
  } else if (id === "lantern") {
    const cage = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.12), goldMat);
    cage.position.y = 0.55;
    cage.castShadow = true;
    group.add(cage);
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffd35a,
        emissive: 0xff8b1c,
        emissiveIntensity: 0.9,
      }),
    );
    flame.position.y = 0.55;
    group.add(flame);
  }
  return group;
}
