import * as THREE from "three";
import { buildItemMesh } from "./models.js";
import { getItem } from "./items.js";
import { makeNameSprite } from "../ui/labels.js";
import { NAME_PRESETS, randomName } from "./names.js";

export class Placement {
  constructor({ scene, grid, state, camera, profile }) {
    this.scene = scene;
    this.grid = grid;
    this.state = state;
    this.camera = camera;
    this.profile = profile || null;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.activeItemId = null;
    this.ghost = null;
    this.ghostRotation = 0;
    this.placed = []; // { id, itemId, mesh, cell:{cx,cz}, w, d, rot, name }
    this.orderManager = null;
    this.onMutate = null;
    this.lastClick = 0;
    this.lastClickCell = null;

    this._groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._tmpVec = new THREE.Vector3();
    this._mouseWorld = new THREE.Vector3();
    this._lastEvent = null;

    const canvas = document.querySelector("#scene");
    canvas.addEventListener("mousemove", (e) => this._onMove(e));
    canvas.addEventListener("mousedown", (e) => this._onDown(e));
    canvas.addEventListener("dblclick", (e) => this._onDblClick(e));
    window.addEventListener("game:cancel", () => this.cancel());
    window.addEventListener("keydown", (e) => {
      if (e.code === "KeyR" && this.activeItemId) {
        this.ghostRotation += Math.PI / 2;
      }
    });
    this._useScreenCenter = false;
  }

  rotateGhost() {
    this.ghostRotation += Math.PI / 2;
  }

  priceFor(item) {
    if (!item) return 0;
    let p = item.price;
    const perk = this.profile?.perk;
    if (perk === "fast_dig" && item.id === "grave") p *= 0.5;
    if (perk === "cheap_items") p *= 0.9;
    return Math.max(1, Math.round(p));
  }

  placeAtCenter() {
    if (!this.activeItemId) return;
    // Prefer last mouse position on desktop; fall back to screen center on mobile.
    if (!this._lastEvent) this._useScreenCenter = true;
    const cell = this._mouseToCell();
    this._useScreenCenter = false;
    if (!cell) return;
    const item = getItem(this.activeItemId);
    if (!this._canPlace(cell.cx, cell.cz, item.size[0], item.size[1])) {
      this._toast("Здесь нельзя разместить", "bad");
      return;
    }
    const cost = this.priceFor(item);
    if (!this.state.spend(cost)) {
      this._toast("Не хватает золота", "bad");
      return;
    }
    this._place(item, cell.cx, cell.cz, this.ghostRotation, cost);
  }

  setOrderManager(om) {
    this.orderManager = om;
  }

  setActive(itemId) {
    this.cancel();
    this.activeItemId = itemId;
    if (!itemId) return;
    const ghost = buildItemMesh(itemId);
    ghost.traverse((c) => {
      if (c.isMesh) {
        c.material = c.material.clone();
        c.material.transparent = true;
        c.material.opacity = 0.6;
        c.material.depthWrite = false;
      }
    });
    this.ghost = ghost;
    this.scene.add(ghost);
  }

  cancel() {
    if (this.ghost) {
      this.scene.remove(this.ghost);
      disposeTree(this.ghost);
      this.ghost = null;
    }
    this.activeItemId = null;
    this.ghostRotation = 0;
  }

  setMobileMode(on) {
    this._mobileMode = !!on;
  }

  setSellMode(on) {
    this.sellMode = !!on;
    if (this.sellMode) this.cancel();
    document.body.classList.toggle("sell-mode", this.sellMode);
    const banner = document.getElementById("sell-banner");
    if (banner) banner.classList.toggle("hidden", !this.sellMode);
  }

  toggleSellMode() {
    this.setSellMode(!this.sellMode);
  }

  _placedAt(cx, cz) {
    return this.placed.find((p) => {
      const dx = cx - p.cell.cx;
      const dz = cz - p.cell.cz;
      return dx >= 0 && dx < p.w && dz >= 0 && dz < p.d;
    });
  }

  sellAtCell(cx, cz) {
    const entry = this._placedAt(cx, cz);
    if (!entry) return false;
    const item = getItem(entry.itemId);
    // Don't sell active order's grave/tombstone — would break order state.
    const cur = this.orderManager?.current;
    if (cur) {
      if (entry.id === cur.graveId) {
        this._toast("Нельзя продать могилу текущего заказа", "bad");
        return false;
      }
      if (item.cat === "tombstone") {
        const grave = this.graveForCurrentOrder();
        if (grave && this.tombstoneOnGrave(grave)?.id === entry.id) {
          this._toast("Нельзя продать надгробие текущего заказа", "bad");
          return false;
        }
      }
    }
    const refund = Math.max(1, Math.round(item.price * 0.5));
    this.state.earn(refund);
    // Free grid cells.
    for (let i = 0; i < entry.w; i++) {
      for (let j = 0; j < entry.d; j++) {
        const v = this.grid.get(entry.cell.cx + i, entry.cell.cz + j);
        if (v === entry.id) this.grid.set(entry.cell.cx + i, entry.cell.cz + j, null);
      }
    }
    this.effects?.burst(entry.mesh.position, {
      color: 0x8b6f4a, count: 14, speed: 1.4, gravity: -3, size: 0.09, life: 0.6,
    });
    this.scene.remove(entry.mesh);
    disposeTree(entry.mesh);
    const idx = this.placed.indexOf(entry);
    if (idx >= 0) this.placed.splice(idx, 1);
    this._toast(`Продано: +${refund} зол`, "good");
    this.onMutate?.();
    return true;
  }

  update() {
    if (!this.activeItemId || !this.ghost) return;
    const wasCentered = this._useScreenCenter;
    if (this._mobileMode && !this._lastEvent) this._useScreenCenter = true;
    const cell = this._mouseToCell();
    this._useScreenCenter = wasCentered;
    if (!cell) return;
    const item = getItem(this.activeItemId);
    const c = this.grid.cellCenter(cell.cx, cell.cz);
    const ok = this._canPlace(cell.cx, cell.cz, item.size[0], item.size[1]);
    this.ghost.position.set(c.x, 0, c.z);
    this.ghost.rotation.y = this.ghostRotation;
    this.ghost.traverse((m) => {
      if (m.isMesh && m.material && "color" in m.material) {
        if (!m.userData._origColor) {
          m.userData._origColor = m.material.color.getHex();
        }
        m.material.color.setHex(ok ? m.userData._origColor : 0xff5050);
      }
    });
  }

  _mouseToCell() {
    if (this._useScreenCenter) {
      this.pointer.x = 0;
      this.pointer.y = 0;
    } else {
      if (!this._lastEvent) return null;
      const rect = this._lastEvent.target.getBoundingClientRect();
      this.pointer.x = ((this._lastEvent.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((this._lastEvent.clientY - rect.top) / rect.height) * 2 + 1;
    }
    this.raycaster.setFromCamera(this.pointer, this.camera.camera);
    const hit = this.raycaster.ray.intersectPlane(this._groundPlane, this._mouseWorld);
    if (!hit) return null;
    const { cx, cz } = this.grid.worldToCell(hit.x, hit.z);
    if (!this.grid.inBounds(cx, cz)) return null;
    return { cx, cz };
  }

  _onMove(e) {
    this._lastEvent = e;
  }

  _onDown(e) {
    if (e.button !== 0) return;
    if (e.target.id !== "scene") return;
    this._lastEvent = e;
    if (this.sellMode) {
      const cell = this._mouseToCell();
      if (cell) this.sellAtCell(cell.cx, cell.cz);
      return;
    }
    if (!this.activeItemId) return;
    const cell = this._mouseToCell();
    if (!cell) return;
    const item = getItem(this.activeItemId);
    if (!this._canPlace(cell.cx, cell.cz, item.size[0], item.size[1])) {
      this._toast("Здесь нельзя разместить", "bad");
      return;
    }
    const cost = this.priceFor(item);
    if (!this.state.spend(cost)) {
      this._toast("Не хватает золота", "bad");
      return;
    }
    this._place(item, cell.cx, cell.cz, this.ghostRotation);
  }

  _onDblClick(e) {
    if (e.button !== 0) return;
    if (e.target.id !== "scene") return;
    this._lastEvent = e;
    const cell = this._mouseToCell();
    if (!cell) return;
    const placed = this.placed.find(
      (p) =>
        p.cell.cx === cell.cx &&
        p.cell.cz === cell.cz &&
        getItem(p.itemId).cat === "tombstone"
    );
    if (placed) {
      this._renameTombstone(placed);
    }
  }

  _canPlace(cx, cz, w, d) {
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < d; j++) {
        if (!this.grid.inBounds(cx + i, cz + j)) return false;
        const occ = this.grid.get(cx + i, cz + j);
        if (occ) {
          const ownerItemId = this.placed.find((p) => p.id === occ)?.itemId;
          const placingId = this.activeItemId;
          const placingCat = getItem(placingId).cat;
          const occCat = ownerItemId ? getItem(ownerItemId).cat : null;
          if (placingId === "grave") return false;
          if (placingCat === "path" && occCat === "path") return false;
          if (occCat === "grave") {
            if (placingCat === "tombstone" || placingCat === "flowers" || placingCat === "fence" || placingCat === "decor") {
              continue;
            }
            return false;
          }
          return false;
        }
      }
    }
    return true;
  }

  _place(item, cx, cz, rot, paidCost) {
    const cost = paidCost ?? this.priceFor(item);
    const mesh = buildItemMesh(item.id);
    const c = this.grid.cellCenter(cx, cz);
    mesh.position.set(c.x, 0, c.z);
    mesh.rotation.y = rot;
    this.scene.add(mesh);
    const id = `pl-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
    // Effect: dust burst when digging a grave, sparkle when placing decor.
    if (item.id === "grave") {
      this.effects?.burst({ x: c.x, y: 0, z: c.z }, {
        color: 0x8b6f4a, count: 18, speed: 1.6, gravity: -3, size: 0.1, life: 0.7,
      });
    } else {
      this.effects?.burst({ x: c.x, y: 0.1, z: c.z }, {
        color: 0xffd35a, count: 8, speed: 1.2, gravity: -1.5, size: 0.05, life: 0.5,
      });
    }
    const entry = {
      id,
      itemId: item.id,
      mesh,
      cell: { cx, cz },
      w: item.size[0],
      d: item.size[1],
      rot,
      name: null,
      label: null,
    };
    for (let i = 0; i < item.size[0]; i++) {
      for (let j = 0; j < item.size[1]; j++) {
        if (item.cat !== "path" && item.cat !== "decor" && item.cat !== "tombstone" && item.cat !== "flowers" && item.cat !== "fence") {
          this.grid.set(cx + i, cz + j, id);
        } else if (item.cat === "grave") {
          this.grid.set(cx + i, cz + j, id);
        } else {
          const cur = this.grid.get(cx + i, cz + j);
          if (!cur) this.grid.set(cx + i, cz + j, id);
        }
      }
    }
    this.placed.push(entry);

    if (this.orderManager?.current) {
      if (item.id === "grave") {
        this.orderManager.attachGrave(id, cost);
      } else {
        this.orderManager.recordPlacement({ ...item, price: cost });
      }
    }
    this.onMutate?.();

    if (item.cat === "tombstone") {
      this._renameTombstone(entry, true);
    }
  }

  _renameTombstone(entry, silent = false) {
    const dlg = document.getElementById("modal-name");
    const input = document.getElementById("modal-name-input");
    const list = document.getElementById("modal-name-list");
    const rnd = document.getElementById("modal-name-random");
    input.value = entry.name || "";
    const order = this.orderManager?.current;
    if (order && !entry.name) input.placeholder = order.deceasedName;
    if (typeof dlg.showModal !== "function") {
      const v = window.prompt("Имя усопшего", input.value || input.placeholder || "");
      if (v != null && v.trim()) this._setTombstoneName(entry, v.trim());
      return;
    }
    if (list) {
      list.innerHTML = "";
      const candidates = order?.deceasedName ? [order.deceasedName, ...NAME_PRESETS] : NAME_PRESETS;
      const seen = new Set();
      for (const n of candidates) {
        if (seen.has(n)) continue;
        seen.add(n);
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = n;
        b.addEventListener("click", () => {
          input.value = n;
        });
        list.appendChild(b);
      }
    }
    const onRandom = () => {
      input.value = randomName();
    };
    rnd?.addEventListener("click", onRandom);
    const onClose = () => {
      dlg.removeEventListener("close", onClose);
      rnd?.removeEventListener("click", onRandom);
      if (dlg.returnValue === "ok") {
        const v = input.value.trim() || input.placeholder;
        if (v) this._setTombstoneName(entry, v);
        else if (!silent) this._toast("Имя не указано", "bad");
      }
    };
    dlg.addEventListener("close", onClose);
    dlg.showModal();
  }

  _setTombstoneName(entry, name) {
    entry.name = name;
    if (entry.label) {
      entry.mesh.remove(entry.label);
      entry.label.userData.dispose?.();
    }
    const sprite = makeNameSprite(name);
    sprite.position.set(0, 1.55, 0);
    entry.mesh.add(sprite);
    entry.label = sprite;
    this._toast(`Имя записано: ${name}`, "good");
    this.onMutate?.();
  }

  restorePlaced(p) {
    const item = getItem(p.itemId);
    if (!item) return;
    const mesh = buildItemMesh(p.itemId);
    const c = this.grid.cellCenter(p.cell.cx, p.cell.cz);
    mesh.position.set(c.x, 0, c.z);
    mesh.rotation.y = p.rot || 0;
    this.scene.add(mesh);
    const entry = {
      id: p.id,
      itemId: p.itemId,
      mesh,
      cell: { cx: p.cell.cx, cz: p.cell.cz },
      w: item.size[0],
      d: item.size[1],
      rot: p.rot || 0,
      name: p.name || null,
      label: null,
    };
    for (let i = 0; i < item.size[0]; i++) {
      for (let j = 0; j < item.size[1]; j++) {
        const cur = this.grid.get(p.cell.cx + i, p.cell.cz + j);
        if (!cur) this.grid.set(p.cell.cx + i, p.cell.cz + j, p.id);
      }
    }
    this.placed.push(entry);
    if (entry.name) {
      const sprite = makeNameSprite(entry.name);
      sprite.position.set(0, 1.55, 0);
      entry.mesh.add(sprite);
      entry.label = sprite;
    }
  }

  graveForCurrentOrder() {
    const id = this.orderManager?.current?.graveId;
    if (!id) return null;
    return this.placed.find((p) => p.id === id) || null;
  }

  tombstoneOnGrave(grave) {
    if (!grave) return null;
    // Accept tombstones placed within the grave's footprint or in any of the
    // 8 surrounding cells — close enough to "belong" to that grave.
    return this.placed.find((p) => {
      if (getItem(p.itemId).cat !== "tombstone") return false;
      const dx = p.cell.cx - grave.cell.cx;
      const dz = p.cell.cz - grave.cell.cz;
      return dx >= -1 && dx <= grave.w && dz >= -1 && dz <= grave.d;
    });
  }

  hasNamedTombstoneForCurrentOrder() {
    const grave = this.graveForCurrentOrder();
    if (!grave) return false;
    const tomb = this.tombstoneOnGrave(grave);
    return !!(tomb && tomb.name);
  }

  _toast(text, kind = "") {
    const host = document.getElementById("toast-host");
    if (!host) return;
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.textContent = text;
    host.appendChild(el);
    setTimeout(() => el.remove(), 2400);
  }
}

function disposeTree(obj) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.geometry?.dispose?.();
      if (Array.isArray(c.material)) c.material.forEach((m) => m.dispose?.());
      else c.material?.dispose?.();
    }
  });
}
