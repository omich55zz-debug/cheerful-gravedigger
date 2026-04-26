import * as THREE from "three";

export class Player {
  constructor(scene) {
    const group = new THREE.Group();

    const skin = new THREE.MeshStandardMaterial({ color: 0xe6c0a3, roughness: 0.7 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0x355042, roughness: 0.85 });
    const cloak = new THREE.MeshStandardMaterial({ color: 0x2a3a52, roughness: 0.85 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xe8d29a, roughness: 0.7 });

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.6, 4, 8), cloth);
    body.position.y = 0.95;
    body.castShadow = true;
    group.add(body);

    const cape = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.0, 12, 1, true), cloak);
    cape.position.y = 0.85;
    cape.rotation.x = Math.PI;
    cape.castShadow = true;
    group.add(cape);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), skin);
    head.position.y = 1.55;
    head.castShadow = true;
    group.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2), hairMat);
    hair.position.y = 1.6;
    hair.castShadow = true;
    group.add(hair);

    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), skin);
    earL.position.set(0.18, 1.6, 0);
    earL.rotation.z = -Math.PI / 2.2;
    group.add(earL);
    const earR = earL.clone();
    earR.position.x = -0.18;
    earR.rotation.z = Math.PI / 2.2;
    group.add(earR);

    const shovel = buildShovel();
    shovel.position.set(0.32, 0.9, 0.2);
    shovel.rotation.z = -0.4;
    group.add(shovel);

    scene.add(group);
    this.group = group;
    this.position = group.position;
    this.position.set(0, 0, 4);

    this._t = 0;
    this._target = new THREE.Vector3();
  }

  update(dt, camTarget) {
    this._t += dt;
    const desired = this._target.copy(camTarget).add(new THREE.Vector3(2.4, 0, 2.4));
    this.group.position.lerp(desired, Math.min(1, dt * 2.5));
    const lookAt = new THREE.Vector3(camTarget.x, this.group.position.y, camTarget.z);
    this.group.lookAt(lookAt);
    this.group.position.y = Math.sin(this._t * 5) * 0.04;
  }
}

function buildShovel() {
  const group = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x5b3f2a, roughness: 0.9 });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xa6a8ad,
    roughness: 0.4,
    metalness: 0.6,
  });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 8), handleMat);
  handle.castShadow = true;
  group.add(handle);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.04), metalMat);
  blade.position.y = -0.55;
  blade.castShadow = true;
  group.add(blade);
  return group;
}
