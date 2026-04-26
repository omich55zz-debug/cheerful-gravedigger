import * as THREE from "three";
import {
  stoneTexture,
  marbleTexture,
  woodTexture,
  ironTexture,
  dirtTexture,
  pathTexture,
  grassTexture,
} from "../world/textures.js";

function makeMat(opts) {
  // Helper that clones the cached texture so per-mesh repeat doesn't bleed.
  const m = new THREE.MeshStandardMaterial({
    color: opts.color ?? 0xffffff,
    roughness: opts.roughness ?? 0.9,
    metalness: opts.metalness ?? 0,
  });
  if (opts.map) {
    const tex = opts.map.clone();
    tex.needsUpdate = true;
    if (opts.repeat) tex.repeat.set(opts.repeat[0], opts.repeat[1]);
    m.map = tex;
  }
  return m;
}

const stoneMat = makeMat({ map: stoneTexture(), color: 0xb6b8b9, roughness: 0.85, repeat: [1, 2] });
const darkStone = makeMat({ map: stoneTexture(), color: 0x6f7174, roughness: 0.95, repeat: [1, 1] });
const marbleMat = makeMat({ map: marbleTexture(), color: 0xf2efe6, roughness: 0.45, metalness: 0.05, repeat: [1, 2] });
const woodMat = makeMat({ map: woodTexture(), color: 0x8a5a30, roughness: 0.9, repeat: [1, 2] });
const ironMat = makeMat({ map: ironTexture(), color: 0x4c4e52, roughness: 0.55, metalness: 0.5, repeat: [1, 1] });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.35, metalness: 0.7 });
const dirtMat = makeMat({ map: dirtTexture(), color: 0x6f523a, roughness: 1, repeat: [1, 1] });
const grassMat = makeMat({ map: grassTexture(), color: 0x7e9c4a, roughness: 0.95, repeat: [1, 1] });
const pathStoneMat = makeMat({ map: pathTexture(), color: 0xc8c4b9, roughness: 0.9, repeat: [1, 1] });
const pathMarbleMat = makeMat({ map: marbleTexture(), color: 0xeae6da, roughness: 0.55, repeat: [1, 1] });
const pathDirtMat = makeMat({ map: dirtTexture(), color: 0x80623f, roughness: 1, repeat: [1, 1] });

const flowerColors = {
  flower_white: 0xeeeeee,
  flower_red: 0xc23a3a,
  flower_blue: 0x4a6cc3,
  flower_gold: 0xe7c156,
};

export function buildItemMesh(itemId) {
  switch (itemId) {
    case "grave":
      return buildGrave();
    case "cross_wood":
      return buildCrossWood();
    case "stone_simple":
      return buildStoneSimple();
    case "stone_arch":
      return buildStoneArch();
    case "obelisk":
      return buildObelisk();
    case "angel":
      return buildAngel();
    case "mausoleum":
      return buildMausoleum();
    case "flower_white":
    case "flower_red":
    case "flower_blue":
    case "flower_gold":
      return buildFlowerPatch(flowerColors[itemId]);
    case "wreath":
      return buildWreath();
    case "fence_wood":
      return buildFenceWood();
    case "fence_iron":
      return buildFenceIron();
    case "path_dirt":
      return buildPathTextured(pathDirtMat);
    case "path_stone":
      return buildPathTextured(pathStoneMat, true);
    case "path_marble":
      return buildPathTextured(pathMarbleMat, true);
    case "lantern":
      return buildLantern();
    case "bench":
      return buildBench();
    case "tree_cyp":
      return buildCypress();
    case "urn":
      return buildUrn();
    default:
      return new THREE.Group();
  }
}

function withShadows(mesh) {
  mesh.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return mesh;
}

function buildGrave() {
  const g = new THREE.Group();
  const pit = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.4, 1.95), dirtMat);
  pit.position.y = -0.18;
  pit.receiveShadow = true;
  g.add(pit);
  const mound = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.18, 2.15),
    new THREE.MeshStandardMaterial({ color: 0x5e4a30, roughness: 1 })
  );
  mound.position.y = 0.09;
  g.add(mound);
  return withShadows(g);
}

function buildCrossWood() {
  const g = new THREE.Group();
  const v = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), woodMat);
  v.position.y = 0.5;
  g.add(v);
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.1), woodMat);
  h.position.y = 0.78;
  g.add(h);
  return withShadows(g);
}

function buildStoneSimple() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.15, 0.4), darkStone);
  base.position.y = 0.075;
  g.add(base);
  const stone = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 0.18), stoneMat);
  stone.position.y = 0.5;
  g.add(stone);
  return withShadows(g);
}

function buildStoneArch() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.45), darkStone);
  base.position.y = 0.09;
  g.add(base);
  const stone = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 0.2), stoneMat);
  stone.position.y = 0.61;
  g.add(stone);
  const arch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.31, 0.2, 16, 1, false, 0, Math.PI),
    stoneMat
  );
  arch.position.set(0, 1.04, 0);
  arch.rotation.x = Math.PI / 2;
  g.add(arch);
  return withShadows(g);
}

function buildObelisk() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.2, 0.8), darkStone);
  base.position.y = 0.1;
  g.add(base);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.6, 0.45), stoneMat);
  shaft.position.y = 1.0;
  g.add(shaft);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.4, 4), stoneMat);
  cap.position.y = 1.95;
  cap.rotation.y = Math.PI / 4;
  g.add(cap);
  return withShadows(g);
}

function buildAngel() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.9), darkStone);
  base.position.y = 0.13;
  g.add(base);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.1, 12), marbleMat);
  body.position.y = 0.85;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), marbleMat);
  head.position.y = 1.55;
  g.add(head);
  const wingGeo = new THREE.BoxGeometry(0.05, 0.7, 0.4);
  const wingL = new THREE.Mesh(wingGeo, marbleMat);
  wingL.position.set(0.22, 1.1, 0);
  wingL.rotation.z = -0.4;
  g.add(wingL);
  const wingR = wingL.clone();
  wingR.position.x = -0.22;
  wingR.rotation.z = 0.4;
  g.add(wingR);
  return withShadows(g);
}

function buildMausoleum() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.2, 2.0), darkStone);
  base.position.y = 0.1;
  g.add(base);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.4, 1.7), stoneMat);
  body.position.y = 0.9;
  g.add(body);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.0, 0.05), darkStone);
  door.position.set(0, 0.7, 0.86);
  g.add(door);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.7, 4), darkStone);
  roof.position.y = 1.95;
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  for (let i = -1; i <= 1; i += 2) {
    for (let j = -1; j <= 1; j += 2) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 8), marbleMat);
      col.position.set(i * 0.75, 0.9, j * 0.75);
      g.add(col);
    }
  }
  return withShadows(g);
}

function buildFlowerPatch(color) {
  const g = new THREE.Group();
  const stem = new THREE.MeshStandardMaterial({ color: 0x3a5a2a, roughness: 0.95 });
  const petal = new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  for (let i = 0; i < 5; i++) {
    const x = (Math.random() - 0.5) * 0.7;
    const z = (Math.random() - 0.5) * 0.7;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 5), stem);
    s.position.set(x, 0.15, z);
    g.add(s);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), petal);
    p.position.set(x, 0.32, z);
    g.add(p);
  }
  return withShadows(g);
}

function buildWreath() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.08, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0x2f4a2a, roughness: 0.85 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.2;
  g.add(ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 6),
      new THREE.MeshStandardMaterial({
        color: i % 2 ? 0xc23a3a : 0xeeeeee,
        roughness: 0.85,
      })
    );
    p.position.set(Math.cos(a) * 0.35, 0.28, Math.sin(a) * 0.35);
    g.add(p);
  }
  return withShadows(g);
}

function buildFenceWood() {
  const g = new THREE.Group();
  for (let i = -1; i <= 1; i++) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), woodMat);
    post.position.set(i * 0.3, 0.25, 0);
    g.add(post);
    const post2 = post.clone();
    post2.position.z = 0.6;
    g.add(post2);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.05), woodMat);
  rail.position.set(0, 0.4, 0);
  g.add(rail);
  const rail2 = rail.clone();
  rail2.position.z = 0.6;
  g.add(rail2);
  const rail3 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.7), woodMat);
  rail3.position.set(-0.3, 0.4, 0.3);
  g.add(rail3);
  const rail4 = rail3.clone();
  rail4.position.x = 0.3;
  g.add(rail4);
  return withShadows(g);
}

function buildFenceIron() {
  const g = new THREE.Group();
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), ironMat);
    bar.position.set(i * 0.18, 0.35, 0);
    g.add(bar);
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.05), ironMat);
  top.position.set(0, 0.7, 0);
  g.add(top);
  const bot = top.clone();
  bot.position.y = 0.05;
  g.add(bot);
  return withShadows(g);
}

function buildPath(colorHex, isStone = false) {
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: isStone ? 0.7 : 1,
  });
  const tile = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 1.9), mat);
  tile.position.y = 0.03;
  tile.receiveShadow = true;
  return tile;
}

function buildPathTextured(mat) {
  const tile = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 1.9), mat);
  tile.position.y = 0.03;
  tile.receiveShadow = true;
  return tile;
}

function buildLantern() {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.4, 8), ironMat);
  post.position.y = 0.7;
  g.add(post);
  const cage = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.3, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6 })
  );
  cage.position.y = 1.45;
  g.add(cage);
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffcb6a })
  );
  flame.position.y = 1.45;
  g.add(flame);
  const light = new THREE.PointLight(0xffcb6a, 0.6, 5);
  light.position.y = 1.45;
  g.add(light);
  return withShadows(g);
}

function buildBench() {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.4), woodMat);
  seat.position.y = 0.4;
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.06), woodMat);
  back.position.set(0, 0.7, -0.17);
  g.add(back);
  for (let i = -1; i <= 1; i += 2) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.4), ironMat);
    leg.position.set(i * 0.7, 0.2, 0);
    g.add(leg);
  }
  return withShadows(g);
}

function buildCypress() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.5, 6), woodMat);
  trunk.position.y = 0.25;
  g.add(trunk);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.4, 1.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x2a4a2a, roughness: 0.85 })
  );
  cone.position.y = 1.25;
  g.add(cone);
  return withShadows(g);
}

function buildUrn() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), darkStone);
  base.position.y = 0.06;
  g.add(base);
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.18, 0),
        new THREE.Vector2(0.22, 0.1),
        new THREE.Vector2(0.18, 0.3),
        new THREE.Vector2(0.22, 0.45),
        new THREE.Vector2(0.18, 0.55),
        new THREE.Vector2(0.0, 0.55),
      ],
      16
    ),
    stoneMat
  );
  body.position.y = 0.12;
  g.add(body);
  return withShadows(g);
}

export { grassMat };
