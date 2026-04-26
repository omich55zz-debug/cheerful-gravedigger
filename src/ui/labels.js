import * as THREE from "three";

export function makeNameSprite(text) {
  const canvas = document.createElement("canvas");
  const padding = 10;
  const fontSize = 36;
  const ctx = canvas.getContext("2d");
  ctx.font = `bold ${fontSize}px serif`;
  const metrics = ctx.measureText(text);
  canvas.width = Math.ceil(metrics.width) + padding * 2;
  canvas.height = fontSize + padding * 2;
  const ctx2 = canvas.getContext("2d");
  ctx2.fillStyle = "rgba(28,30,36,0.86)";
  ctx2.fillRect(0, 0, canvas.width, canvas.height);
  ctx2.strokeStyle = "rgba(201,161,74,0.8)";
  ctx2.lineWidth = 2;
  ctx2.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);
  ctx2.font = `bold ${fontSize}px serif`;
  ctx2.fillStyle = "#e0b85a";
  ctx2.textBaseline = "middle";
  ctx2.fillText(text, padding, canvas.height / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sprite = new THREE.Sprite(mat);
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(0.45 * aspect, 0.45, 1);
  sprite.userData.dispose = () => {
    tex.dispose();
    mat.dispose();
  };
  return sprite;
}
