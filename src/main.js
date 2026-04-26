import "./style.css";
import * as THREE from "three";
import { createScene } from "./engine/scene.js";
import { createCameraRig } from "./engine/camera.js";
import { buildWorld } from "./world/world.js";
import { Grid } from "./world/grid.js";
import { Player } from "./entities/player.js";
import { Dog } from "./entities/dog.js";
import { GameState } from "./game/state.js";
import { OrderManager } from "./game/orders.js";
import { Placement } from "./game/placement.js";
import { DayCycle } from "./game/dayCycle.js";
import { CATALOG, getItem } from "./game/items.js";
import { SaveManager } from "./game/save.js";
import { initUI } from "./ui/ui.js";
import { initMobileControls } from "./ui/mobile.js";

const canvas = document.getElementById("scene");
const { renderer, scene, sky } = createScene(canvas);
const camera = createCameraRig(canvas, renderer);

const grid = new Grid({ size: 36, cell: 2, scene });
buildWorld(scene, grid);

const state = new GameState();
const orders = new OrderManager(state);
const placement = new Placement({ scene, grid, state, camera });
const player = new Player(scene);
const dog = new Dog(scene);
const dayCycle = new DayCycle(scene, sky);

const save = new SaveManager({ state, orders, placement, dayCycle });

const ui = initUI({
  state,
  orders,
  placement,
  catalog: CATALOG,
  getItem,
  dayCycle,
  save,
});

initMobileControls({ camera, placement });

placement.onMutate = () => {
  ui.refreshOrder();
  save.saveSoon();
};
state.onChange = () => {
  ui.refreshHUD();
  save.saveSoon();
};
orders.onChange = () => {
  ui.refreshOrder();
  save.saveSoon();
};
dayCycle.onTick = (info) => {
  ui.setTime(info);
  if (info.dayChanged) {
    orders.tickDay();
    ui.refreshOrder();
    save.saveSoon();
  }
};

const snapshot = save.load();
if (snapshot) {
  save.apply(snapshot);
} else {
  orders.start();
}
ui.refreshHUD();
ui.refreshOrder();

window.addEventListener("beforeunload", () => save.save());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") save.save();
});

const clock = new THREE.Clock();

function loop() {
  const dt = Math.min(0.05, clock.getDelta());
  camera.update(dt);
  player.update(dt, camera.target);
  dog.update(dt, player.position);
  placement.update(dt);
  dayCycle.update(dt);
  renderer.render(scene, camera.camera);
  requestAnimationFrame(loop);
}
loop();

window.addEventListener("resize", () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.onResize();
});

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((err) => {
      console.warn("SW registration failed", err);
    });
  });
}
