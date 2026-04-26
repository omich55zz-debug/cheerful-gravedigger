import * as THREE from "three";

export function createCameraRig(canvas) {
  const camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / window.innerHeight,
    0.1,
    400
  );

  const target = new THREE.Vector3(0, 0, 0);
  let yaw = Math.PI * 0.25;
  let pitch = THREE.MathUtils.degToRad(58);
  let distance = 30;

  const minDist = 8;
  const maxDist = 80;
  const minPitch = THREE.MathUtils.degToRad(20);
  const maxPitch = THREE.MathUtils.degToRad(80);

  const keys = new Set();
  window.addEventListener("keydown", (e) => {
    keys.add(e.code);
    if (e.code === "Escape") {
      window.dispatchEvent(new CustomEvent("game:cancel"));
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => keys.clear());

  let isRotating = false;
  let lastX = 0;
  let lastY = 0;
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 2) {
      isRotating = true;
      lastX = e.clientX;
      lastY = e.clientY;
    }
  });
  window.addEventListener("mouseup", (e) => {
    if (e.button === 2) isRotating = false;
  });
  window.addEventListener("mousemove", (e) => {
    if (!isRotating) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    yaw -= dx * 0.005;
    pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, minPitch, maxPitch);
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      distance = THREE.MathUtils.clamp(
        distance * (1 + e.deltaY * 0.0015),
        minDist,
        maxDist
      );
    },
    { passive: false }
  );

  // Touch: 1 finger = rotate, 2 fingers = pinch-zoom + pan
  const touches = new Map();
  let lastPinchDist = 0;
  canvas.addEventListener("touchstart", (e) => {
    for (const t of e.changedTouches) {
      touches.set(t.identifier, { x: t.clientX, y: t.clientY });
    }
    if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      lastPinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  }, { passive: true });
  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    if (touches.size === 1) {
      const t = e.changedTouches[0];
      const prev = touches.get(t.identifier);
      if (prev) {
        const dx = t.clientX - prev.x;
        const dy = t.clientY - prev.y;
        yaw -= dx * 0.005;
        pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, minPitch, maxPitch);
        touches.set(t.identifier, { x: t.clientX, y: t.clientY });
      }
    } else if (touches.size === 2) {
      for (const t of e.changedTouches) {
        touches.set(t.identifier, { x: t.clientX, y: t.clientY });
      }
      const [a, b] = [...touches.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastPinchDist > 0) {
        const k = lastPinchDist / d;
        distance = THREE.MathUtils.clamp(distance * k, minDist, maxDist);
      }
      lastPinchDist = d;
    }
  }, { passive: false });
  canvas.addEventListener("touchend", (e) => {
    for (const t of e.changedTouches) touches.delete(t.identifier);
    if (touches.size < 2) lastPinchDist = 0;
  });
  canvas.addEventListener("touchcancel", () => {
    touches.clear();
    lastPinchDist = 0;
  });

  // Touch joystick / button-driven inputs (set externally each frame).
  const ext = { mx: 0, my: 0, rotL: 0, rotR: 0, zoomIn: 0, zoomOut: 0 };

  function update(dt) {
    const speed = (distance * 0.6) * dt;
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

    if (keys.has("KeyW") || keys.has("ArrowUp"))
      target.addScaledVector(forward, speed);
    if (keys.has("KeyS") || keys.has("ArrowDown"))
      target.addScaledVector(forward, -speed);
    if (keys.has("KeyA") || keys.has("ArrowLeft"))
      target.addScaledVector(right, -speed);
    if (keys.has("KeyD") || keys.has("ArrowRight"))
      target.addScaledVector(right, speed);
    if (keys.has("KeyQ")) yaw += dt * 1.4;
    if (keys.has("KeyE")) yaw -= dt * 1.4;

    if (ext.mx) target.addScaledVector(right, ext.mx * speed);
    if (ext.my) target.addScaledVector(forward, -ext.my * speed);
    if (ext.rotL) yaw += dt * 1.4 * ext.rotL;
    if (ext.rotR) yaw -= dt * 1.4 * ext.rotR;
    if (ext.zoomIn) distance = THREE.MathUtils.clamp(distance * (1 - dt * 0.8 * ext.zoomIn), minDist, maxDist);
    if (ext.zoomOut) distance = THREE.MathUtils.clamp(distance * (1 + dt * 0.8 * ext.zoomOut), minDist, maxDist);

    const r = distance;
    const x = target.x + r * Math.cos(pitch) * Math.sin(yaw);
    const y = target.y + r * Math.sin(pitch);
    const z = target.z + r * Math.cos(pitch) * Math.cos(yaw);
    camera.position.set(x, y, z);
    camera.lookAt(target);
  }

  function setMobileInput(input) {
    ext.mx = input.mx ?? 0;
    ext.my = input.my ?? 0;
    ext.rotL = input.rotL ?? 0;
    ext.rotR = input.rotR ?? 0;
    ext.zoomIn = input.zoomIn ?? 0;
    ext.zoomOut = input.zoomOut ?? 0;
  }

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  return {
    camera,
    target,
    update,
    onResize,
    setMobileInput,
    get yaw() {
      return yaw;
    },
  };
}
