import * as THREE from "three";

export class Dog {
  constructor(scene) {
    const group = new THREE.Group();
    const fur = new THREE.MeshStandardMaterial({ color: 0x6f4a2a, roughness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3a2818, roughness: 0.9 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.32), fur);
    body.position.y = 0.4;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), fur);
    head.position.set(0.42, 0.55, 0);
    head.castShadow = true;
    group.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.18), dark);
    snout.position.set(0.6, 0.5, 0);
    group.add(snout);

    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 4), dark);
    earL.position.set(0.4, 0.74, 0.12);
    group.add(earL);
    const earR = earL.clone();
    earR.position.z = -0.12;
    group.add(earR);

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.4, 6), fur);
    tail.position.set(-0.4, 0.55, 0);
    tail.rotation.z = Math.PI / 3;
    group.add(tail);
    this.tail = tail;

    const legGeo = new THREE.BoxGeometry(0.1, 0.4, 0.1);
    [
      [0.25, -0.12],
      [0.25, 0.12],
      [-0.25, -0.12],
      [-0.25, 0.12],
    ].forEach(([x, z]) => {
      const leg = new THREE.Mesh(legGeo, dark);
      leg.position.set(x, 0.2, z);
      leg.castShadow = true;
      group.add(leg);
    });

    scene.add(group);
    this.group = group;
    this.position = group.position;
    this.position.set(2, 0, 6);
    this._target = new THREE.Vector3();
    this._t = 0;
  }

  update(dt, playerPos) {
    this._t += dt;
    this._target.copy(playerPos).add(new THREE.Vector3(-1.6, 0, 0.4));
    const dir = this._target.clone().sub(this.group.position);
    dir.y = 0;
    const dist = dir.length();
    if (dist > 0.05) {
      dir.normalize();
      const speed = THREE.MathUtils.clamp(dist * 1.6, 0.3, 3.0);
      this.group.position.addScaledVector(dir, speed * dt);
      const lookAt = this.group.position.clone().add(dir);
      this.group.lookAt(lookAt);
    }
    this.tail.rotation.x = Math.sin(this._t * 14) * 0.6;
    this.group.position.y = Math.sin(this._t * 8) * 0.03;
  }
}
