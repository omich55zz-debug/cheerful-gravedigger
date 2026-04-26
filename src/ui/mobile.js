// Mobile touch controls: virtual joystick + action buttons.
// Detects touch capability; only enables UI if touch is supported.

export function initMobileControls({ camera, placement }) {
  const root = document.getElementById("mobile-controls");
  if (!root) return;

  const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  if (!isTouch) {
    root.classList.add("hidden");
    return;
  }
  root.classList.add("visible");
  placement.setMobileMode?.(true);

  // ----- Joystick -----
  const joy = document.getElementById("mobile-joystick");
  const knob = joy.querySelector(".joystick-knob");
  const state = { active: false, id: null, cx: 0, cy: 0, dx: 0, dy: 0 };
  const radius = 50;

  function setKnob(dx, dy) {
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  function applyMovement() {
    const mag = Math.min(1, Math.hypot(state.dx, state.dy) / radius);
    if (mag < 0.05) {
      camera.setMobileInput?.({ mx: 0, my: 0 });
      return;
    }
    const nx = state.dx / radius;
    const ny = state.dy / radius;
    camera.setMobileInput?.({ mx: nx * mag, my: ny * mag });
  }

  joy.addEventListener("touchstart", (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    const r = joy.getBoundingClientRect();
    state.active = true;
    state.id = t.identifier;
    state.cx = r.left + r.width / 2;
    state.cy = r.top + r.height / 2;
    state.dx = t.clientX - state.cx;
    state.dy = t.clientY - state.cy;
    const len = Math.hypot(state.dx, state.dy);
    if (len > radius) {
      state.dx = (state.dx / len) * radius;
      state.dy = (state.dy / len) * radius;
    }
    setKnob(state.dx, state.dy);
    applyMovement();
  }, { passive: false });

  window.addEventListener("touchmove", (e) => {
    if (!state.active) return;
    for (const t of e.changedTouches) {
      if (t.identifier !== state.id) continue;
      state.dx = t.clientX - state.cx;
      state.dy = t.clientY - state.cy;
      const len = Math.hypot(state.dx, state.dy);
      if (len > radius) {
        state.dx = (state.dx / len) * radius;
        state.dy = (state.dy / len) * radius;
      }
      setKnob(state.dx, state.dy);
      applyMovement();
      e.preventDefault();
    }
  }, { passive: false });

  function endTouch(e) {
    if (!state.active) return;
    for (const t of e.changedTouches) {
      if (t.identifier !== state.id) continue;
      state.active = false;
      state.id = null;
      state.dx = 0;
      state.dy = 0;
      setKnob(0, 0);
      camera.setMobileInput?.({ mx: 0, my: 0 });
    }
  }
  window.addEventListener("touchend", endTouch);
  window.addEventListener("touchcancel", endTouch);

  // ----- Hold buttons (rotate / zoom) -----
  function holdInput(buttonId, key) {
    const el = document.getElementById(buttonId);
    if (!el) return;
    let active = false;
    const start = (e) => {
      e.preventDefault();
      active = true;
      camera.setMobileInput?.({ ...currentMobileInput, [key]: 1 });
      currentMobileInput[key] = 1;
    };
    const end = (e) => {
      if (!active) return;
      active = false;
      currentMobileInput[key] = 0;
      camera.setMobileInput?.({ ...currentMobileInput });
    };
    el.addEventListener("touchstart", start, { passive: false });
    el.addEventListener("mousedown", start);
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    el.addEventListener("mouseup", end);
    el.addEventListener("mouseleave", end);
  }

  const currentMobileInput = { rotL: 0, rotR: 0, zoomIn: 0, zoomOut: 0 };
  holdInput("mob-rot-l", "rotL");
  holdInput("mob-rot-r", "rotR");
  holdInput("mob-zoom-in", "zoomIn");
  holdInput("mob-zoom-out", "zoomOut");

  // ----- Tap buttons -----
  const place = document.getElementById("mob-place");
  const rotItem = document.getElementById("mob-rotate-item");
  const cancel = document.getElementById("mob-cancel");

  place?.addEventListener("click", (e) => {
    e.preventDefault();
    placement.placeAtCenter?.();
  });
  rotItem?.addEventListener("click", (e) => {
    e.preventDefault();
    placement.rotateGhost?.();
  });
  cancel?.addEventListener("click", (e) => {
    e.preventDefault();
    placement.cancel?.();
    window.dispatchEvent(new CustomEvent("game:cancel"));
  });

  // Hide place/rotate/cancel until an item is selected.
  function refreshActions() {
    const has = !!placement.activeItemId;
    [place, rotItem, cancel].forEach((b) => {
      if (!b) return;
      b.style.opacity = has ? "1" : "0.35";
      b.style.pointerEvents = has ? "auto" : "none";
    });
  }
  refreshActions();
  const origSet = placement.setActive.bind(placement);
  placement.setActive = (id) => {
    origSet(id);
    refreshActions();
  };
  const origCancel = placement.cancel.bind(placement);
  placement.cancel = () => {
    origCancel();
    refreshActions();
  };
}
