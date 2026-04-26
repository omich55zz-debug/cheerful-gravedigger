import * as THREE from "three";
import { grassTexture, dirtTexture, woodTexture, stoneTexture, marbleTexture } from "./textures.js";

export function buildWorld(scene, grid) {
  const groundSize = grid.size * grid.cell;
  const groundGeo = new THREE.PlaneGeometry(groundSize, groundSize, 1, 1);
  const grassMap = grassTexture();
  const groundMat = new THREE.MeshStandardMaterial({
    map: grassMap,
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = "ground";
  scene.add(ground);

  const dirtMap = dirtTexture();
  dirtMap.repeat.set(3, 18);
  const dirtPath = new THREE.Mesh(
    new THREE.PlaneGeometry(6, groundSize),
    new THREE.MeshStandardMaterial({ map: dirtMap, roughness: 1 })
  );
  dirtPath.rotation.x = -Math.PI / 2;
  dirtPath.position.y = 0.02;
  dirtPath.position.x = -groundSize * 0.4;
  dirtPath.receiveShadow = true;
  scene.add(dirtPath);

  const fence = buildFence(groundSize);
  scene.add(fence);

  const trees = buildTrees(groundSize);
  scene.add(trees);

  const chapel = buildChapel();
  chapel.position.set(-groundSize * 0.42, 0, -groundSize * 0.42);
  scene.add(chapel);

  const distant = buildDistantHills(groundSize);
  scene.add(distant);
}

function buildFence(groundSize) {
  const group = new THREE.Group();
  const half = groundSize / 2;
  const postGeo = new THREE.BoxGeometry(0.2, 1.4, 0.2);
  const railGeo = new THREE.BoxGeometry(2, 0.12, 0.08);
  const woodMap = woodTexture();
  const mat = new THREE.MeshStandardMaterial({
    map: woodMap,
    color: 0x6c4f3a,
    roughness: 0.9,
  });
  const step = 2;
  const make = (x, z, rotY = 0) => {
    const post = new THREE.Mesh(postGeo, mat);
    post.position.set(x, 0.7, z);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);
    if (rotY !== null) {
      const rail = new THREE.Mesh(railGeo, mat);
      rail.position.set(x, 1.0, z);
      rail.rotation.y = rotY;
      rail.castShadow = true;
      group.add(rail);
      const rail2 = rail.clone();
      rail2.position.y = 0.5;
      group.add(rail2);
    }
  };
  for (let i = -half + step / 2; i < half; i += step) {
    make(i, -half, 0);
    make(i, half, 0);
    make(-half, i, Math.PI / 2);
    make(half, i, Math.PI / 2);
  }
  return group;
}

function buildTrees(groundSize) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x4a3525,
    roughness: 0.95,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2f4a2a,
    roughness: 0.85,
  });
  const half = groundSize / 2;
  const positions = [];
  const ring = half + 4;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r = ring + Math.random() * 6;
    positions.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  for (const [x, z] of positions) {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6),
      trunkMat
    );
    trunk.position.set(x, 0.8, z);
    trunk.castShadow = true;
    group.add(trunk);
    const leaves = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.4 + Math.random() * 0.4, 0),
      leafMat
    );
    leaves.position.set(x, 2.4, z);
    leaves.castShadow = true;
    group.add(leaves);
  }
  return group;
}

function buildChapel() {
  const group = new THREE.Group();
  const stoneMap = stoneTexture();
  const wallMat = new THREE.MeshStandardMaterial({
    map: stoneMap,
    color: 0xb6ada1,
    roughness: 0.9,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x4a2a22,
    roughness: 0.85,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 5), wallMat);
  body.position.y = 1.5;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.3, 2.2, 4), roofMat);
  roof.position.y = 4.1;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);
  const cross1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 1.2, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.5 })
  );
  cross1.position.y = 5.6;
  group.add(cross1);
  const cross2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.1, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.5 })
  );
  cross2.position.y = 5.7;
  group.add(cross2);
  return group;
}

function buildDistantHills(groundSize) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x6c8567,
    roughness: 1,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.1;
    const r = groundSize * 0.9;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(8, 12, 8), mat);
    hill.position.set(Math.cos(a) * r, -3, Math.sin(a) * r);
    hill.scale.set(1, 0.5, 1);
    group.add(hill);
  }
  return group;
}
