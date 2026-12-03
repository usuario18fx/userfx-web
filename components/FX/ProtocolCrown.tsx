"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import * as THREE from "three";
import { createFxGrainTexture } from "./FXGrainMaterial";
import type { MotionValue } from "framer-motion";

export type CrownTL = {
  descend: [number, number];
  rise: [number, number];
  breakStart: number;
  fade: [number, number];
};

type Props =
  | { progress: MotionValue<number>; tl: CrownTL; active: boolean; step?: never; className?: string; interactive?: boolean }
  | { progress: number; step: number; className?: string; tl?: never; active?: never; interactive?: boolean };

const DEFAULT_TL: CrownTL = {
  descend: [0, 0.25],
  rise: [0.25, 0.6],
  breakStart: 0.72,
  fade: [0.85, 1],
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const PARTICLE_FLOOR_Y = -1.97;
// FX_CROWN_CLICK_FALL_V1
const CROWN_SIDE_RADIUS = 1.58; // Rounder when seen from the side (was 1.05)
const CROWN_RELEASE_MS = 2350; // Staggered free fall.
const FLOOR_CENTER_Z = -0.85;
const FLOOR_RADIUS_X = 3.25;
const FLOOR_RADIUS_Z = 2.15;

// Project landing targets onto the compact fixed floor, never onto the camera.
function floorFit(x: number, z: number): [number, number] {
  const dz = z - FLOOR_CENTER_Z;
  const norm = Math.hypot(x / FLOOR_RADIUS_X, dz / FLOOR_RADIUS_Z);
  const scale = norm > 1 ? 1 / norm : 1;
  return [x * scale, FLOOR_CENTER_Z + dz * scale];
}

// Independent release delays and accelerating gravity, with no synchronized easing-out.
function grainFall(t: number, phase: number): number {
  const delay = (phase / (Math.PI * 2)) * 0.19;
  const elapsed = clamp((t - delay) / (1 - delay));
  return elapsed * elapsed;
}
// FX_CROWN_VISIBLE_FALL_V3
const FALL_FADE_START = 0.86; // Keep grains visible until they reach the floor
const ease = (v: number) => {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
};
const range = (v: number, [a, b]: [number, number]) =>
  ease((v - a) / Math.max(b - a, 0.000001));

function crownGeometry(count: number) {
  let seed = 714221;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const scatter = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const color = new THREE.Color();
  const palette = ["#0b7775", "#149d98", "#22bdb8", "#39d3d0", "#3fd8d0", "#55e0d9"];
  const peak = (angle: number) =>
    Math.pow((Math.cos(7 * (angle - Math.PI / 2)) + 1) / 2, 5);
  const point = (index: number, x: number, y: number, z: number, highlight: number) => {
    const j = index * 3;
    positions[j] = x;
    positions[j + 1] = y;
    positions[j + 2] = z;
    phase[index] = rnd() * Math.PI * 2;
    const paletteIndex = highlight > 0.98 ? 5 : highlight > 0.87 ? 4 :
      highlight > 0.67 ? 3 : highlight > 0.36 ? 2 : highlight > 0.12 ? 1 : 0;
    color.set(palette[paletteIndex]);
    colors[j] = color.r;
    colors[j + 1] = color.g;
    colors[j + 2] = color.b;
    const angle = rnd() * Math.PI * 2;
    const radial = 1.0 + rnd() * 2.7;
    scatter[j] = Math.cos(angle) * radial;
    scatter[j + 1] = 0.65 + rnd() * 2.3;
    scatter[j + 2] = Math.sin(angle) * radial;
  };

  for (let i = 0; i < count; i++) {
    const theta = rnd() * Math.PI * 2;
    const c = Math.cos(theta), s = Math.sin(theta);
    const spike = peak(theta);
    const crownTop = 0.05 + 1.42 * spike;
    const mode = rnd();
    let y: number;
    let highlight = rnd() * 0.82;
    if (mode < 0.13) {
      // Sharp cyan contours across every peak.
      y = crownTop + (rnd() - 0.5) * 0.038;
      highlight = 0.75 + rnd() * 0.25;
    } else if (mode < 0.29) {
      // The heavy curved metal rim is also made entirely of grains.
      y = -1.04 + rnd() * 0.16;
      highlight = 0.73 + rnd() * 0.27;
    } else if (mode < 0.36) {
      y = -0.90 + rnd() * 0.04;
      highlight = 0.7 + rnd() * 0.29;
    } else {
      y = -0.95 + rnd() * (crownTop + 0.95);
    }
    // Two concentric particle layers give the crown real 3D thickness.
    const shell = rnd() < 0.16 ? 0.88 : 1;
    const rx = (1.79 + (rnd() - 0.5) * 0.065) * shell;
    const rz = (CROWN_SIDE_RADIUS + (rnd() - 0.5) * 0.055) * shell;
    point(i, rx * c, y, rz * s, highlight);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();
  return { geometry, original: positions.slice(), scatter, phase };
}

// FX_CROWN_PAINTED_OUTLINE_V1 · Contorno iluminado debajo de las particulas.
const CROWN_EDGE: ReadonlyArray<readonly [number, number]> = [
  [-1.79, -0.94], [-1.79, 0.44], [-1.37, -0.06],
  [-1.05, 0.79], [-0.43, 0.10], [0, 1.47],
  [0.43, 0.10], [1.05, 0.79], [1.37, -0.06],
  [1.79, 0.44], [1.79, -0.94], [-1.79, -0.94],
];

function makePaintedCrownOutline() {
  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 1; i < CROWN_EDGE.length; i++) {
    const [ax, ay] = CROWN_EDGE[i - 1];
    const [bx, by] = CROWN_EDGE[i];
    path.add(new THREE.LineCurve3(
      new THREE.Vector3(ax, ay, CROWN_SIDE_RADIUS + 0.02),
      new THREE.Vector3(bx, by, CROWN_SIDE_RADIUS + 0.02),
    ));
  }
  const glowGeometry = new THREE.TubeGeometry(path, 180, 0.042, 5, false);
  const edgeGeometry = new THREE.TubeGeometry(path, 180, 0.013, 5, false);
  const glowMaterial = new THREE.MeshBasicMaterial({
    color: "#3fd8d0", transparent: true, opacity: 0.20,
    depthTest: false, depthWrite: false, toneMapped: false,
    blending: THREE.AdditiveBlending,
  });
  const edgeMaterial = new THREE.MeshBasicMaterial({
    color: "#7afff5", transparent: true, opacity: 0.94,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const glow = new THREE.Mesh(glowGeometry, glowMaterial);
  const edge = new THREE.Mesh(edgeGeometry, edgeMaterial);
  glow.renderOrder = 0;
  edge.renderOrder = 1;
  return {
    glow, edge, glowMaterial, edgeMaterial,
    dispose: () => {
      glowGeometry.dispose();
      edgeGeometry.dispose();
      glowMaterial.dispose();
      edgeMaterial.dispose();
    },
  };
}




// Flat, upper-only silhouette: survives after the 3D particles fall.
function createUpperTrace() {
  const pathPoints = CROWN_EDGE.slice(1, 10).map(([x, y]) =>
    new THREE.Vector3(x, y, CROWN_SIDE_RADIUS + 0.045)
  );
  const curve = new THREE.CatmullRomCurve3(pathPoints, false, 'centripetal');
  const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(160));
  const material = new THREE.LineBasicMaterial({
    color: '#7afff5', transparent: true, opacity: 0,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const line = new THREE.Line(geometry, material);
  line.visible = false;
  line.renderOrder = 8;
  return { line, material, dispose: () => { geometry.dispose(); material.dispose(); } };
}

// FX_CROWN_RESTORE_V3: contorno 3D independiente, pintado debajo de las particulas.
function createFxCrownContour() {
  const outline = new THREE.Group();
  const materials: THREE.LineBasicMaterial[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const add = (coordinates: number[], opacity: number, closed: boolean) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(coordinates, 3));
    const material = new THREE.LineBasicMaterial({
      color: '#49e6ee',
      transparent: true,
      opacity,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const line = closed ? new THREE.LineLoop(geometry, material) : new THREE.Line(geometry, material);
    line.renderOrder = -1;
    outline.add(line);
    materials.push(material);
    geometries.push(geometry);
  };

  const crest: number[] = [];
  const rim: number[] = [];
  const orbit: number[] = [];
  for (let i = 0; i < 420; i++) {
    const a = (i / 420) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const peak = Math.pow((Math.cos(7 * (a - Math.PI / 2)) + 1) / 2, 5);
    crest.push(1.79 * c, 0.05 + 1.42 * peak, CROWN_SIDE_RADIUS * s);
    rim.push(1.79 * c, -1.0, CROWN_SIDE_RADIUS * s);
    orbit.push(2.08 * c, -1.2, (CROWN_SIDE_RADIUS + 0.23) * s);
  }
  add(crest, 0.46, true);
  add(rim, 0.82, true);
  add(orbit, 0.40, true);
  return { outline, materials, geometries, baseOpacity: [0.46, 0.82, 0.40] };
}

type CrownInteraction = {
  hoverX: number;
  hoverY: number;
  targetX: number;
  targetY: number;
  dragX: number;
  dragY: number;
  velocityX: number;
  velocityY: number;
  posX: number;
  posY: number;
  pointerId: number | null;
  lastX: number;
  lastY: number;
};

function advanceInteraction(motion: CrownInteraction) {
  motion.hoverX += (motion.targetX - motion.hoverX) * 0.12;
  motion.hoverY += (motion.targetY - motion.hoverY) * 0.12;
  if (motion.pointerId === null) {
    motion.dragX = (motion.dragX + motion.velocityX) * 0.92;
    motion.dragY = (motion.dragY + motion.velocityY) * 0.92;
    motion.velocityX *= 0.84;
    motion.velocityY *= 0.84;
  }
}

export default function ProtocolCrown({ progress, tl, active, className, interactive = false }: Props) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLCanvasElement>(null);
  const clickReleaseRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastTapRef = useRef(0);
  const floorMouseRef = useRef({ x: 0, y: 0, dx: 0, dy: 0, active: false, moved: false });
  const regenerationRef = useRef(0);
  const ignoreClickRef = useRef(false);
  const activeRef = useRef(active ?? true);
  const timeline = tl ?? DEFAULT_TL;
  const interactionRef = useRef<CrownInteraction>({
    hoverX: 0,
    hoverY: 0,
    targetX: 0,
    targetY: 0,
    dragX: 0,
    dragY: 0,
    velocityX: 0,
    velocityY: 0,
    posX: 0,
    posY: 0,
    pointerId: null,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    activeRef.current = active ?? true;
  }, [active]);

  // The actual WebGL crown is beneath the scroll narrative and has no
  // hit-testing of its own. Listen globally, but only react while it is visible.
  useEffect(() => {
    if (interactive) return;
    const motion = interactionRef.current;
    const moveTo = (clientX: number, clientY: number) => {
      if (!activeRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const x = (clientX - rect.left) / rect.width;
      const y = (clientY - rect.top) / rect.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) {
        if (motion.pointerId === null) {
          motion.targetX = 0;
          motion.targetY = 0;
        }
        return;
      }
      motion.targetX = Math.max(-0.4, Math.min(0.4, (0.48 - y) * 0.8));
      motion.targetY = Math.max(-0.7, Math.min(0.7, (x - 0.55) * 1.2));
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!activeRef.current || (event.pointerType === "mouse" && event.button !== 0)) return;
      const target = event.target;
      if (!(target instanceof Element) ||
          !target.closest(".pv") ||
          target.closest('a, button, input, textarea, select, [role="button"]')) return;
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = (event.clientX - rect.left) / Math.max(1, rect.width);
      const y = (event.clientY - rect.top) / Math.max(1, rect.height);
      // Drag only near the visible crown, not over text/navigation elsewhere.
      if (Math.abs(x - 0.55) > 0.3 || Math.abs(y - 0.48) > 0.35) return;
      if (event.cancelable && event.pointerType === "mouse")
        event.preventDefault();
      motion.pointerId = event.pointerId;
      motion.velocityX = 0;
      motion.velocityY = 0;
      motion.lastX = event.clientX;
      motion.lastY = event.clientY;
    };
    const onPointerMove = (event: PointerEvent) => {
      moveTo(event.clientX, event.clientY);
      if (motion.pointerId !== event.pointerId) return;
      motion.velocityY = Math.max(-0.24, Math.min(0.24, (event.clientX - motion.lastX) * 0.017));
      motion.velocityX = Math.max(-0.16, Math.min(0.16, (event.clientY - motion.lastY) * 0.011));
      motion.dragY = THREE.MathUtils.clamp(motion.dragY + motion.velocityY, -1.35, 1.35);
      motion.dragX = THREE.MathUtils.clamp(motion.dragX + motion.velocityX, -0.65, 0.65);
      motion.lastX = event.clientX;
      motion.lastY = event.clientY;
    };
    const onPointerEnd = (event: PointerEvent) => {
      if (motion.pointerId === event.pointerId) motion.pointerId = null;
    };
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches.item(0);
      if (touch) moveTo(touch.clientX, touch.clientY);
    };
    const onPointerLeave = () => {
      if (motion.pointerId === null) {
        motion.targetX = 0;
        motion.targetY = 0;
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      window.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [interactive]);


  const releaseOnClick = () => {
    if (!interactive || !activeRef.current) return;
    // The hit area already follows the crown: no second, overly strict canvas gate.
    const now = performance.now();
    if (now - lastTapRef.current < 420) return; // Prevent pointerup + click double toggle.
    lastTapRef.current = now;
    // Clicking again restores the original shape, allowing another demonstration.
    if (clickReleaseRef.current !== null) regenerationRef.current += 1;
    clickReleaseRef.current = clickReleaseRef.current === null ? now : null;
  };

  // Pointer capture is scoped to the dedicated crown stage only. No global drag or image ghost.
  const grab = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive || !activeRef.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    const motion = interactionRef.current;
        motion.pointerId = event.pointerId;
    motion.lastX = event.clientX;
    motion.lastY = event.clientY;
    pointerStartRef.current = { x: event.clientX, y: event.clientY };
    ignoreClickRef.current = false;
    if (event.pointerType === "mouse" || event.pointerType === "pen") {
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.grabbing = "true";
      event.preventDefault();
    }
    // Touch keeps native vertical scrolling; horizontal motion can rotate the crown.
  };
  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive || !activeRef.current) return;
    const motion = interactionRef.current;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width < 2 || rect.height < 2) return;
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    motion.targetX = THREE.MathUtils.clamp((0.48 - y) * 0.8, -0.35, 0.35);
    motion.targetY = THREE.MathUtils.clamp((x - 0.55) * 1.05, -0.55, 0.55);
    if (motion.pointerId !== event.pointerId) return;
    const dx = event.clientX - motion.lastX;
    const dy = event.clientY - motion.lastY;
    if (event.pointerType === "touch") {
      const start = pointerStartRef.current;
      if (!start) return;
      const totalX = Math.abs(event.clientX - start.x);
      const totalY = Math.abs(event.clientY - start.y);
      if (totalX < 10 || totalX <= totalY) return;
      ignoreClickRef.current = true;
      event.currentTarget.dataset.grabbing = "true";
    }
    const worldPerPixel = 5.4 / rect.height;
    motion.posX = THREE.MathUtils.clamp(motion.posX + dx * worldPerPixel, -2.2, 2.2);
    if (event.pointerType !== "touch") motion.posY = THREE.MathUtils.clamp(motion.posY - dy * worldPerPixel, -1.4, 1.4);
    motion.dragY = THREE.MathUtils.clamp(motion.dragY + dx * 0.009, -2.1, 2.1);
    if (event.pointerType !== "touch") motion.dragX = THREE.MathUtils.clamp(motion.dragX + dy * 0.006, -0.75, 0.75);
    motion.lastX = event.clientX;
    motion.lastY = event.clientY;
  };
    const release = (event: ReactPointerEvent<HTMLDivElement>) => {
    const motion = interactionRef.current;
    if (motion.pointerId !== event.pointerId) return;
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    motion.pointerId = null;
    delete event.currentTarget.dataset.grabbing;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    ignoreClickRef.current = event.type !== "pointerup" || ignoreClickRef.current || !start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 9;
    if (event.type === 'pointerup' && !ignoreClickRef.current) {
      releaseOnClick();
    }
  };
  const leave = () => {
    if (interactionRef.current.pointerId === null) {
      interactionRef.current.targetX = 0;
      interactionRef.current.targetY = 0;
    }
  };
    const keys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      releaseOnClick();
      return;
    }
    const motion = interactionRef.current;
    const amount = 0.18;
    if (["ArrowLeft", "ArrowRight"].includes(event.key) || (event.shiftKey && ["ArrowUp", "ArrowDown"].includes(event.key))) {
      event.preventDefault();
      const horizontal = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      const vertical = event.key === "ArrowUp" ? 1 : event.key === "ArrowDown" ? -1 : 0;
      if (event.shiftKey) {
        motion.dragY += horizontal * 0.2;
        motion.dragX -= vertical * 0.14;
      } else {
        motion.posX = THREE.MathUtils.clamp(motion.posX + horizontal * amount, -2.2, 2.2);
        motion.posY = THREE.MathUtils.clamp(motion.posY + vertical * amount, -1.4, 1.4);
      }
    }
    if (event.key === "Escape") { motion.posX = 0; motion.posY = 0; motion.dragX = 0; motion.dragY = 0; }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const fallbackCanvas = fallbackRef.current;
    if (!canvas || !fallbackCanvas) return;
    const fallbackContext = fallbackCanvas.getContext("2d", { alpha: true })!;
    if (!fallbackContext) return;

    // Draw the canvas 2D only when WebGL is unavailable; never overlay both particle layers.
    // This prevents an entirely blank Protocol background on GPU-limited devices.
    const fallbackData = crownGeometry(window.innerWidth < 700 ? 1200 : 2600);
    const fOriginal = fallbackData.original;
    const fScatter = fallbackData.scatter;
    const fColors = fallbackData.geometry.getAttribute("color").array as Float32Array;
    const fallbackPalette = ["#0b7775", "#149d98", "#22bdb8", "#39d3d0", "#3fd8d0", "#55e0d9"];
    let fallbackW = 1, fallbackH = 1;
    let useFallback = false;
    let lastFallbackFrame = -1000;
    const resizeFallback = () => {
      const rect = fallbackCanvas.getBoundingClientRect();
      fallbackW = Math.max(1, rect.width);
      fallbackH = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      fallbackCanvas.width = Math.round(fallbackW * dpr);
      fallbackCanvas.height = Math.round(fallbackH * dpr);
      fallbackContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const renderFallback = (ms: number) => {
      fallbackContext.clearRect(0, 0, fallbackW, fallbackH);
      const p = clamp(typeof progress === "number" ? progress : progress.get());
            const scrollBreak = ease((p - timeline.breakStart) / Math.max(0.0001, 1 - timeline.breakStart));
      const clickFall = clickReleaseRef.current === null ? 0 :
        clamp((ms - clickReleaseRef.current) / CROWN_RELEASE_MS);
      const broken = Math.max(scrollBreak, clickFall);
      const opacity = clickReleaseRef.current === null ? 1 - range(p, timeline.fade) : 1;
      if (opacity <= 0) return;
      const scale = Math.min(fallbackW * (fallbackW < 700 ? 0.29 : 0.22), fallbackH * 0.24);
      const motion = interactionRef.current;
      const cx = fallbackW * (fallbackW < 700 ? 0.51 : 0.56) + motion.posX * scale;
      const cy = fallbackH * 0.48 + (range(p, timeline.rise) - range(p, timeline.descend)) * scale * 0.25 - motion.posY * scale;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      advanceInteraction(motion);
      const turn = -0.20 + (reduced ? 0 : Math.sin(ms * 0.00055) * 0.10) + p * 0.30 + motion.hoverY + motion.dragY;
      const cos = Math.cos(turn), sin = Math.sin(turn);
      const free = broken;
      const floorVisibility = 1;
      fallbackContext.save();
      // Pintar el mismo borde antes que los puntos (modo sin WebGL).
      fallbackContext.beginPath();
      for (let j = 0; j < CROWN_EDGE.length; j++) {
        const [x, y] = CROWN_EDGE[j];
        const z = CROWN_SIDE_RADIUS + 0.02;
        const rx = x * cos - z * sin;
        const rz = x * sin + z * cos;
        const perspective = 5.8 / (5.8 - rz * 0.28);
        const px = cx + rx * scale * perspective;
        const py = cy - y * scale * perspective;
        if (j === 0) fallbackContext.moveTo(px, py);
        else fallbackContext.lineTo(px, py);
      }
      fallbackContext.strokeStyle = "#3fd8d0";
      fallbackContext.lineWidth = 2;
      fallbackContext.globalAlpha = clickReleaseRef.current === null ? opacity * (1 - broken) : opacity;
      fallbackContext.shadowColor = "#39d3d0";
      fallbackContext.shadowBlur = 8;
            fallbackContext.stroke();
      fallbackContext.shadowBlur = 0;
      if (false && clickFall > 0.01) {
        fallbackContext.beginPath();
        CROWN_EDGE.slice(1, 10).forEach(([x, y], j) => {
          const z = CROWN_SIDE_RADIUS + 0.045;
          const rx = x * cos - z * sin;
          const rz = x * sin + z * cos;
          const px = cx + rx * scale * (5.8 / (5.8 - rz * 0.28));
          const py = cy - y * scale * (5.8 / (5.8 - rz * 0.28));
          if (j === 0) fallbackContext.moveTo(px, py);
          else fallbackContext.lineTo(px, py);
        });
        fallbackContext.globalAlpha = opacity * ease((clickFall - 0.22) / 0.55);
        fallbackContext.lineWidth = 2;
        fallbackContext.strokeStyle = '#7afff5';
        fallbackContext.stroke();
      }
      fallbackContext.globalCompositeOperation = "lighter";
      // Single 2D outline; ground-ring remains under the particles.
      fallbackContext.globalAlpha = clickReleaseRef.current === null ? opacity * 0.35 * (1 - clickFall) : opacity * 0.35;
      fallbackContext.strokeStyle = "#2db9bf";
      fallbackContext.beginPath();
      fallbackContext.ellipse(fallbackW * (fallbackW < 700 ? 0.51 : 0.56), fallbackH * 0.48 - PARTICLE_FLOOR_Y * scale - scale * .12, scale * 1.62, scale * .14, 0, 0, Math.PI * 2);
      fallbackContext.stroke();

      for (let i = 0; i < fOriginal.length; i += 3) {
        const j = i / 3;
        const fall = grainFall(free, fallbackData.phase[j]);
        const [landX, landZ] = floorFit(fOriginal[i] + fScatter[i] * .34, fOriginal[i + 2] + fScatter[i + 2] * .3 - .52);
        const x = fOriginal[i] + (landX - fOriginal[i]) * fall;
        const y = fOriginal[i + 1] + (PARTICLE_FLOOR_Y + (j % 7) * .008 - fOriginal[i + 1]) * fall;
        const z = fOriginal[i + 2] + (landZ - fOriginal[i + 2]) * fall;
        const rx = x * cos - z * sin;
        const rz = x * sin + z * cos;
        const perspective = 5.8 / (5.8 - rz * 0.28);
        const px = cx + rx * scale * perspective;
        const py = cy - y * scale * perspective;
        if (px < -2 || px > fallbackW + 2 || py < -2 || py > fallbackH + 2) continue;
        const intensity = (fColors[i] + fColors[i + 1] + fColors[i + 2]) / 3;
        const shade = intensity > 0.73 ? 5 : intensity > 0.44 ? 4 : intensity > 0.27 ? 3 : intensity > 0.17 ? 2 : intensity > 0.11 ? 1 : 0;
        fallbackContext.globalAlpha = opacity * (shade >= 4 ? 0.88 : 0.58) * floorVisibility;
        fallbackContext.fillStyle = fallbackPalette[shade];
        const size = (shade >= 4 ? 1.5 : 1.0) * perspective;
        if (fall > .985) {
          // Only settled grains change appearance in the non-WebGL fallback.
          fallbackContext.beginPath();
          fallbackContext.arc(px, py, size * 1.12, 0, Math.PI * 2);
          fallbackContext.fill();
          fallbackContext.fillStyle = "#d8e4f5";
          fallbackContext.beginPath();
          fallbackContext.arc(px - size * .3, py - size * .35, size * .32, 0, Math.PI * 2);
          fallbackContext.fill();
        } else fallbackContext.fillRect(px, py, size, size);
      }
      fallbackContext.restore();
    };
    resizeFallback();
    const fallbackObserver = new ResizeObserver(resizeFallback);
    fallbackObserver.observe(fallbackCanvas);
    let fallbackFrame = 0;
    const fallbackLoop = (ms: number) => {
      fallbackFrame = requestAnimationFrame(fallbackLoop);
      if (useFallback && activeRef.current && !document.hidden && ms - lastFallbackFrame > 40) {
        lastFallbackFrame = ms;
        renderFallback(ms);
      }
    };
    fallbackFrame = requestAnimationFrame(fallbackLoop);
    const showFallback = () => {
      useFallback = true;
      fallbackCanvas.style.display = "block";
      fallbackCanvas.style.opacity = "1";
      canvas.style.display = "none";
    };
    const onContextLost = (event: Event) => {
      event.preventDefault();
      showFallback();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const floorPointer = floorMouseRef.current;
    let previousFloorX = 0;
    let previousFloorY = 0;
    const onFloorMouse = (event: PointerEvent) => {
      if (!interactive || !activeRef.current) return;
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / Math.max(rect.width, 1);
      const y = (event.clientY - rect.top) / Math.max(rect.height, 1);
      if (x < 0 || x > 1 || y < 0 || y > 1) {
        floorPointer.active = false;
        floorPointer.moved = false;
        return;
      }
      // The raycast below checks the real floor. No artificial screen Y band.
      const dx = (x - previousFloorX) * rect.width;
      const dy = (y - previousFloorY) * rect.height;
      floorPointer.dx = floorPointer.active ? THREE.MathUtils.clamp(dx, -35, 35) : 0;
      floorPointer.dy = floorPointer.active ? THREE.MathUtils.clamp(dy, -35, 35) : 0;
      floorPointer.x = x;
      floorPointer.y = y;
      floorPointer.moved = true;
      floorPointer.active = true;
      previousFloorX = x;
      previousFloorY = y;
    };
    const onFloorMouseLeave = () => { floorPointer.active = false; floorPointer.moved = false; };
    window.addEventListener("pointermove", onFloorMouse, { passive: true });
    document.addEventListener("pointerleave", onFloorMouseLeave);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas, alpha: true, antialias: false, powerPreference: "high-performance",
      });
    } catch {
      showFallback();
      return () => {
        window.removeEventListener("pointermove", onFloorMouse);
        document.removeEventListener("pointerleave", onFloorMouseLeave);
        cancelAnimationFrame(fallbackFrame);
        fallbackObserver.disconnect();
        fallbackData.geometry.dispose();
        canvas.removeEventListener("webglcontextlost", onContextLost);
      };
    }
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
    camera.position.set(0, 0.25, 7.7);
    camera.lookAt(0, -0.05, 0);

    const group = new THREE.Group();
    scene.add(group);
    const fxContour = createFxCrownContour();
    fxContour.outline.visible = false; // FX_CROWN_FRONT_FLOOR_V6: hide only faint rear outline
    group.add(fxContour.outline);
        const crownOutline = makePaintedCrownOutline();
    group.add(crownOutline.glow, crownOutline.edge);
    // FX_CROWN_FRONT_FLOOR_V6: subtle dark floor beneath the falling particles.
    const fxStageFloorCanvas = document.createElement("canvas");
    fxStageFloorCanvas.width = 256;
    fxStageFloorCanvas.height = 256;
    const fxStageFloorCtx = fxStageFloorCanvas.getContext("2d");
    if (fxStageFloorCtx) {
      const gradient = fxStageFloorCtx.createRadialGradient(128, 128, 8, 128, 128, 125);
      gradient.addColorStop(0, "rgba(13, 47, 56, 0.82)");
      gradient.addColorStop(0.37, "rgba(8, 31, 41, 0.68)");
      gradient.addColorStop(0.68, "rgba(5, 19, 27, 0.43)");
      gradient.addColorStop(0.89, "rgba(3, 12, 19, 0.15)");
      gradient.addColorStop(1, "rgba(2, 9, 15, 0)");
      fxStageFloorCtx.fillStyle = gradient;
      fxStageFloorCtx.fillRect(0, 0, 256, 256);
    }
    const fxStageFloorTexture = new THREE.CanvasTexture(fxStageFloorCanvas);
    fxStageFloorTexture.colorSpace = THREE.SRGBColorSpace;
    const fxStageFloorGeometry = new THREE.CircleGeometry(FLOOR_RADIUS_X + .15, 96);
    const fxStageFloorMaterial = new THREE.MeshBasicMaterial({
      map: fxStageFloorTexture,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const fxStageFloor = new THREE.Mesh(fxStageFloorGeometry, fxStageFloorMaterial);
    fxStageFloor.rotation.x = -Math.PI / 2;
    fxStageFloor.position.set(0, PARTICLE_FLOOR_Y - 0.045, FLOOR_CENTER_Z);
    fxStageFloor.scale.y = (FLOOR_RADIUS_Z + .15) / (FLOOR_RADIUS_X + .15);
    fxStageFloor.renderOrder = -2;
    scene.add(fxStageFloor); // Fixed world-space ground, outside draggable crown.

    const upperTrace = createUpperTrace();
    group.add(upperTrace.line);
    const isMobile = window.matchMedia("(max-width: 700px)").matches;
    const data = crownGeometry(isMobile ? 1200 : 2600);
    const material = new THREE.PointsMaterial({
      size: isMobile ? 0.022 : 0.017,
      vertexColors: true,
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
      depthTest: true,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(data.geometry, material);
    points.renderOrder = 3;
    points.frustumCulled = false;
    group.add(points);

    // Separate, larger and dimmer grains create a soft cyan halo.
    const haloMaterial = new THREE.PointsMaterial({
      size: isMobile ? 0.055 : 0.047,
      vertexColors: true,
      transparent: true,
      opacity: 0.035,
      depthWrite: false,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
    });
    const halo = new THREE.Points(data.geometry, haloMaterial);
    halo.renderOrder = 2;
    halo.frustumCulled = false;
    group.add(halo);

    // FX_FIXED_GROUND_V2: capped world-space deposits never inherit crown motion.
    const groundGrainTexture = createFxGrainTexture();
    const groundLayers = Array.from({ length: 3 }, () => {
      const geometry = data.geometry.clone();
      const material = new THREE.PointsMaterial({
        size: isMobile ? 0.033 : 0.029,
        map: groundGrainTexture,
        alphaTest: 0.18,
        vertexColors: true,
        transparent: true,
        opacity: 0.94,
        depthWrite: true,
        sizeAttenuation: true,
        blending: THREE.NormalBlending,
      });
      const particles = new THREE.Points(geometry, material);
      particles.visible = false;
      particles.frustumCulled = false;
      particles.renderOrder = 3;
      scene.add(particles);
      return { geometry, material, particles, velocityX: new Float32Array(data.phase.length), velocityZ: new Float32Array(data.phase.length), lift: new Float32Array(data.phase.length) };
    });
    let depositIndex = 0;
    let settledAt: number | null = null;
    let depositedCycle = -2;
    let renderedGeneration = -1;
    const pointWorld = new THREE.Vector3();
    const startWorld = new THREE.Vector3();
    const inverseWorld = new THREE.Matrix4();
    const paletteColor = new THREE.Color();
    const saveGroundDeposit = (positions: Float32Array) => {
      const layer = groundLayers[depositIndex % groundLayers.length];
      const attr = layer.geometry.getAttribute("position") as THREE.BufferAttribute;
      const stored = attr.array as Float32Array;
      for (let i = 0; i < positions.length; i += 3) {
        pointWorld.set(positions[i], positions[i + 1], positions[i + 2]).applyMatrix4(group.matrixWorld);
        stored[i] = pointWorld.x;
        stored[i + 1] = PARTICLE_FLOOR_Y + ((i / 3) % 7) * 0.008;
        stored[i + 2] = pointWorld.z;
      }
      attr.needsUpdate = true;
      const storedColors = layer.geometry.getAttribute("color") as THREE.BufferAttribute;
      storedColors.array.set((data.geometry.getAttribute("color") as THREE.BufferAttribute).array);
      storedColors.needsUpdate = true;
      layer.velocityX.fill(0);
      layer.velocityZ.fill(0);
      layer.lift.fill(0);
      layer.particles.visible = true;
      depositIndex += 1;
    };
    // Sweep settled grains in world space without moving the floor or crown.
    const floorRaycaster = new THREE.Raycaster();
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -PARTICLE_FLOOR_Y);
    const floorHit = new THREE.Vector3();
    const floorNdc = new THREE.Vector2();
    const moveGroundDeposits = () => {
      let hit = false;
      let impulseX = 0;
      let impulseZ = 0;
      if (floorPointer.active && floorPointer.moved && !reduced) {
        floorNdc.set(floorPointer.x * 2 - 1, 1 - floorPointer.y * 2);
        floorRaycaster.setFromCamera(floorNdc, camera);
        hit = floorRaycaster.ray.intersectPlane(floorPlane, floorHit) !== null
          && Math.hypot(floorHit.x / FLOOR_RADIUS_X, (floorHit.z - FLOOR_CENTER_Z) / FLOOR_RADIUS_Z) < 1.12;
        impulseX = THREE.MathUtils.clamp(floorPointer.dx * 0.0045, -0.13, 0.13);
        impulseZ = THREE.MathUtils.clamp(-floorPointer.dy * 0.006, -0.13, 0.13);
      }
      floorPointer.moved = false;
      for (const layer of groundLayers) {
        if (!layer.particles.visible) continue;
        const attr = layer.geometry.getAttribute("position") as THREE.BufferAttribute;
        const positions = attr.array as Float32Array;
        let changed = false;
        for (let j = 0; j < layer.velocityX.length; j++) {
          const i = j * 3;
          if (hit) {
            const dx = positions[i] - floorHit.x;
            const dz = positions[i + 2] - floorHit.z;
            const distance = Math.hypot(dx, dz);
            if (distance < 0.73) {
              const strength = 1 - distance / 0.73;
              layer.velocityX[j] += (impulseX + dx / Math.max(distance, 0.08) * 0.016) * strength;
              layer.velocityZ[j] += (impulseZ + dz / Math.max(distance, 0.08) * 0.016) * strength;
              layer.lift[j] = Math.min(.055, layer.lift[j] + .011 * strength);
            }
          }
          layer.velocityX[j] *= 0.93;
          layer.velocityZ[j] *= 0.93;
          layer.lift[j] *= .92;
          const floorY = PARTICLE_FLOOR_Y + (j % 7) * .008 + layer.lift[j];
          if (Math.abs(positions[i + 1] - floorY) > .0001) {
            positions[i + 1] += (floorY - positions[i + 1]) * .32;
            changed = true;
          }
          if (Math.abs(layer.velocityX[j]) + Math.abs(layer.velocityZ[j]) < 0.0001) continue;
          const [x, z] = floorFit(positions[i] + layer.velocityX[j], positions[i + 2] + layer.velocityZ[j]);
          positions[i] = x;
          positions[i + 2] = z;
          changed = true;
        }
        if (changed) attr.needsUpdate = true;
      }
    };
    let w = 1, h = 1, frame = 0;
    let visible = !document.hidden;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      camera.aspect = w / h;
      camera.position.z = w < 700 ? 10.8 : 7.7;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
      renderer.setSize(w, h, false);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const onVisibility = () => { visible = !document.hidden; };
    document.addEventListener("visibilitychange", onVisibility);

    const render = (ms: number) => {
      frame = requestAnimationFrame(render);
      if (!visible || !activeRef.current || useFallback) return;
      const p = clamp(typeof progress === "number" ? progress : progress.get());
            const scrollBreak = ease((p - timeline.breakStart) / Math.max(0.0001, 1 - timeline.breakStart));
      const clickFall = clickReleaseRef.current === null ? 0 :
        clamp((ms - clickReleaseRef.current) / CROWN_RELEASE_MS);
      const broken = Math.max(scrollBreak, clickFall);
      const descend = range(p, timeline.descend);
      const rise = range(p, timeline.rise);
      const opacity = clickReleaseRef.current === null ? 1 - range(p, timeline.fade) : 1;
      const time = ms * 0.001;
      const v = data.geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = v.array as Float32Array;
      const original = data.original;
      const scatter = data.scatter;
      if (settledAt !== null && broken < 0.005) {
        // Reset the crown only; deposits remain visible on the fixed floor.
        settledAt = null;
        depositedCycle = -2;
      }
      const rebirthElapsed = isMobile && settledAt !== null && !reduced
        ? ms - settledAt - 2600 : -1;
      const rebirthPhase = rebirthElapsed >= 0 ? rebirthElapsed % 6900 : -1;
      const rebirthCycle = rebirthElapsed >= 0 ? Math.floor(rebirthElapsed / 6900) : -1;
      const generation = isMobile && rebirthCycle >= 0
        ? rebirthCycle + 1 + regenerationRef.current * 4
        : regenerationRef.current;
      if (generation !== renderedGeneration) {
        renderedGeneration = generation;
        if (generation > 0) {
          const colorAttribute = data.geometry.getAttribute("color") as THREE.BufferAttribute;
          const colors = colorAttribute.array as Float32Array;
          for (let j = 0; j < colors.length / 3; j++) {
            paletteColor.setHSL((0.53 + generation * 0.16 + (j % 7) * 0.013) % 1, 0.82, 0.57);
            colors[j * 3] = paletteColor.r;
            colors[j * 3 + 1] = paletteColor.g;
            colors[j * 3 + 2] = paletteColor.b;
          }
          colorAttribute.needsUpdate = true;
        }
      }
      const mobileFree = rebirthPhase < 0 ? null
        : rebirthPhase < 1000 ? 1 - rebirthPhase / 1000
          : rebirthPhase < 3800 ? 0
            : Math.min(1, (rebirthPhase - 3800) / 1900);

      // The background, ground and deposited grains remain in scene space.
      // Only the crown edge and airborne grains inherit pointer transformations.
      const motion = interactionRef.current;
      advanceInteraction(motion);
      group.rotation.y = -0.18 + (reduced ? 0 : Math.sin(time * 0.55) * 0.10) + p * 0.3 + motion.hoverY + motion.dragY;
      group.rotation.x = -0.055 + motion.hoverX + motion.dragX;
      group.rotation.z = -0.07;
      group.position.set((w < 700 ? 0 : 0.55) + motion.posX,
        (rise - descend) * 1.0 + motion.posY, 0);
      group.updateMatrixWorld(true);
      inverseWorld.copy(group.matrixWorld).invert();

      // Gravity lands at the same world Y irrespective of crown tilt/drag.
      const free = mobileFree ?? broken;
      for (let i = 0; i < arr.length; i += 3) {
        const j = i / 3;
        startWorld.set(original[i], original[i + 1], original[i + 2]).applyMatrix4(group.matrixWorld);
        const fall = grainFall(free, data.phase[j]);
        const [landX, landZ] = floorFit(startWorld.x + scatter[i] * .34, startWorld.z + scatter[i + 2] * .30 - .52);
        const drift = reduced ? 0 : Math.sin(Math.PI * fall) * Math.sin(data.phase[j] + fall * 2.2) * .12;
        pointWorld.set(
          startWorld.x + (landX - startWorld.x) * fall + drift,
          startWorld.y + (PARTICLE_FLOOR_Y + (j % 7) * .008 - startWorld.y) * fall,
          startWorld.z + (landZ - startWorld.z) * fall + drift * .4,
        ).applyMatrix4(inverseWorld);
        arr[i] = pointWorld.x;
        arr[i + 1] = pointWorld.y;
        arr[i + 2] = pointWorld.z;
        if (!reduced && free < 0.001) {
          arr[i + 1] += Math.sin(time * 0.55 + data.phase[j]) * 0.002;
        }
      }
      v.needsUpdate = true;
      const isOnGround = free >= 0.999;
      if (isOnGround && settledAt === null) {
        saveGroundDeposit(arr);
        settledAt = ms;
        depositedCycle = -1;
      } else if (isMobile && isOnGround && rebirthCycle >= 0 &&
        rebirthPhase >= 5700 && depositedCycle !== rebirthCycle) {
        saveGroundDeposit(arr);
        depositedCycle = rebirthCycle;
      }
      // The previous 0.12-radian sway took ~45 seconds and looked static.
      // A continuous 20-second turn plus independent pointer tilt is visible.
      moveGroundDeposits();
      const floorVisibility = isOnGround && depositIndex > 0 ? 0 : 1;
      material.opacity = 0.92 * opacity * floorVisibility;
      haloMaterial.opacity = 0.075 * opacity * (1 - broken);
     fxContour.materials.forEach((material, index) => {
     material.opacity = clickReleaseRef.current === null ? (fxContour.baseOpacity[index] * opacity) : fxContour.baseOpacity[index] * opacity;
    });
      crownOutline.edgeMaterial.opacity = clickReleaseRef.current === null ? (0.94 * opacity) : 0.94 * opacity;
      crownOutline.glowMaterial.opacity = clickReleaseRef.current === null ? (0.20 * opacity) : 0.20 * opacity;
      upperTrace.line.visible = false;
      upperTrace.material.opacity = 0;
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onFloorMouse);
      document.removeEventListener("pointerleave", onFloorMouseLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      observer.disconnect();
      cancelAnimationFrame(fallbackFrame);
      fallbackObserver.disconnect();
      fallbackData.geometry.dispose();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      data.geometry.dispose();
      material.dispose();
      haloMaterial.dispose();
      for (const layer of groundLayers) { layer.geometry.dispose(); layer.material.dispose(); }
      groundGrainTexture.dispose();
      fxContour.geometries.forEach((geometry) => geometry.dispose());
      fxContour.materials.forEach((material) => material.dispose());
            fxStageFloorGeometry.dispose();
      fxStageFloorMaterial.dispose();
      fxStageFloorTexture.dispose();
      crownOutline.dispose();
      upperTrace.dispose();
      renderer.dispose();
    };
  }, [progress, timeline]);

  return (
    <div className="pv-crown-layer" aria-hidden={interactive ? undefined : true} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <canvas ref={fallbackRef} className={className ?? "pv-crown"} style={{display: "none", opacity: 1, position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      <canvas ref={canvasRef} className={className ?? "pv-crown"} style={{position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      {interactive && <div className="fx-crown-playground-hit" role="button" tabIndex={0} aria-label="Click to drop the crown particles to the floor; click again to rebuild. Drag to move or rotate. Enter or Space activates the fall. Left and right arrows move; Shift and arrow keys rotate; Escape resets the position." onPointerDown={grab} onPointerMove={move} onPointerUp={release} onClick={() => { if (!ignoreClickRef.current) releaseOnClick(); ignoreClickRef.current = false; }} onPointerCancel={release} onLostPointerCapture={release} onPointerLeave={leave} onDragStart={(event) => event.preventDefault()} onKeyDown={keys} />}
    </div>
  );
}
// FX_CROWN_EDGE_AND_FLOOR_PERSIST_V5
