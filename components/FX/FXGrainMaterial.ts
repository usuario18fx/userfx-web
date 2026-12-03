import * as THREE from "three";

/** Soft shaded solid grain (not a glowing additive point). Shared by the room and crown floor. */
export function createFxGrainSprite(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 48;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const light = ctx.createRadialGradient(15, 13, 1, 25, 25, 23);
  light.addColorStop(0, "#ffffff");
  light.addColorStop(.27, "#e6eef9");
  light.addColorStop(.62, "#98acc3");
  light.addColorStop(.87, "#46576d");
  light.addColorStop(1, "#182232");
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.arc(24,24,22,0,Math.PI*2); ctx.fill();
  return canvas;
}

export function createFxGrainTexture(): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(createFxGrainSprite());
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
