import * as THREE from "three";

export class Grid {
  constructor({ size = 36, cell = 2, scene }) {
    this.size = size;
    this.cell = cell;
    this.half = (size * cell) / 2;
    this.cells = new Map();

    const helper = new THREE.GridHelper(size * cell, size, 0x4a4030, 0x2c281c);
    helper.position.y = 0.01;
    helper.material.opacity = 0.18;
    helper.material.transparent = true;
    scene.add(helper);
    this.helper = helper;
  }

  worldToCell(x, z) {
    const cx = Math.floor((x + this.half) / this.cell);
    const cz = Math.floor((z + this.half) / this.cell);
    return { cx, cz };
  }

  cellCenter(cx, cz) {
    const x = cx * this.cell - this.half + this.cell * 0.5;
    const z = cz * this.cell - this.half + this.cell * 0.5;
    return { x, z };
  }

  inBounds(cx, cz) {
    return cx >= 0 && cx < this.size && cz >= 0 && cz < this.size;
  }

  key(cx, cz) {
    return `${cx},${cz}`;
  }

  get(cx, cz) {
    return this.cells.get(this.key(cx, cz));
  }

  set(cx, cz, value) {
    this.cells.set(this.key(cx, cz), value);
  }

  delete(cx, cz) {
    this.cells.delete(this.key(cx, cz));
  }

  setHelperVisible(v) {
    this.helper.visible = v;
  }
}
