"use client";
/**
 * CinematicTour — recorrido cinemático por scroll (v3: rendimiento + robustez).
 *
 * LO QUE SE CONSERVA DE LA v2
 * ───────────────────────────
 * · Muelle crítico con memoria de velocidad (SmoothDamp) para scroll → cámara.
 * · Hold asimétrico (frena al entrar, sale con impulso), look-ahead, FOV kick.
 * · Respiración + parallax en los stops, micro-roll, prefers-reduced-motion reactivo.
 * · Render bajo demanda y arranque coherente en deep-links.
 *
 * MEJORAS DE ESTA VERSIÓN
 * ───────────────────────
 * RENDIMIENTO
 *  1. El loop ya NO se queda a 60 fps en el pasillo por culpa de los vídeos:
 *     los vídeos solo despiertan el render cuando las pantallas pueden verse.
 *  2. Con el scroll parado y solo vídeo en marcha, el render se limita a ~30 fps
 *     (el contenido es de 24–30 fps; los 60 eran puro gasto).
 *  3. La TV se redibuja a ~30 fps y el HUD estático de cámara se pinta UNA vez en
 *     una capa aparte (antes: ~70 trazos de canvas + subida de textura 1280×720
 *     en cada frame). Solo el punto REC y el timecode son dinámicos.
 *  4. getImageData (comprobación de canvas "tainted") ya no se ejecuta en cada
 *     frame: basta con verificar una vez por vídeo.
 *  5. Pixel ratio más bajo en pantallas táctiles (1.25).
 *
 * ROBUSTEZ / BUGS
 *  6. Clics a través de las paredes: antes se podía "pulsar" la laptop o la TV
 *     desde el pasillo (el raycast solo mira los objetos interactivos). Ahora la
 *     interacción solo se activa cuando la cámara ya está en la habitación.
 *  7. Montaje con deep-link en bloque 3/4: las pantallas nacen con el vídeo
 *     correcto (antes hacían un fundido desde negro y disparaban onModeChange).
 *  8. speedCap (1.8) era menor que la velocidad máxima del muelle (2.6): el
 *     "cinturón de seguridad" sí se activaba y rompía la memoria de velocidad.
 *     Ahora el tope es coherente (y reajusta la velocidad si llega a actuar).
 *  9. timeToU protegido contra knots con t duplicado (división por cero → NaN).
 * 10. `abort`, `playTv` y flags de estado se declaran ANTES de usarse (antes
 *     dependían de que los callbacks se ejecutaran de forma asíncrona).
 * 11. Pérdida de contexto WebGL: se previene el default y se reanuda el render.
 * 12. Los refs de velocidad/vida se reinician al montar (StrictMode / remontajes).
 * 13. Hover y parallax ignoran punteros táctiles (no hay "hover" en un dedo).
 * 14. Código muerto eliminado (interfaceScreen, import de RoomEnvironment).
 * 15. aria-label en el contenedor para lectores de pantalla.
 *
 * Todos los valores finos están en TUNING.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { CSS3DObject, CSS3DRenderer } from "three/examples/jsm/renderers/CSS3DRenderer.js";
import { ENTER_AT, STEPS, stepIndex, STOP_T, type StepKey } from "./tourTimeline";
// Icono GLB de la rosa (reemplaza al <img src="/assets/rosaIcon.png">). Ajusta la ruta si lo guardas en otra carpeta.
import FxGlbIcon from "./FxGlbIcon";
import "./CinematicTour.css";

// Videos de la pantalla de la laptop (bucle 24/7): "gallery" en el bloque 1, "multimedia" en el 3.
const LAPTOP_VIDEOS = {
  gallery: "/assets/introFX.mp4",
  multimedia: "/assets/my-room/multimedia.mp4",
} as const;
type LaptopMode = keyof typeof LAPTOP_VIDEOS;

// ⬇️ USER FX
const USERFX_DROP_PX = 5;

// ⬆️ WELCOME
const WELCOME_LIFT_PX = 5;

// ⬆️ PRIVATE WORLD
const PRIVATE_WORLD_LIFT_PX = 5;

// ⬆️ CORONA 3D
const CROWN_LIFT_PX = 20;

// ⬆️ SCROLL DOWN TO ENTER
const SCROLL_LIFT_PX = 4;

// ──────────────────────────
// POSICIONES INDEPENDIENTES
const COVER_POSITION = {
  USER_FX:       { x: 0, y: 40 },
  WELCOME:       { x: 0, y: 30 },
  PRIVATE_WORLD: { x: 0, y: 49 },
  CROWN:         { x: 0, y: -15 },
  SCROLL:        { x: 0, y: -55 },
} as const;

const TUNING = {
  // Llegada del scroll (muelle amortiguado)
  smoothTime: 0.32,        // s: menor = más directo, mayor = más cinematográfico
  smoothTimeReduced: 0.06, // s: con prefers-reduced-motion (casi inmediato)
  baseSpeed: 0.6,          // progreso/s: velocidad base de crucero
  catchUp: 2.6,            // aceleración extra por unidad de distancia restante
  maxSpeed: 2.6,           // progreso/s: techo de velocidad del muelle
  speedCap: 3.2,           // progreso/s: red de seguridad (> maxSpeed, no debería activarse)

  // Anticipación de la mirada (en unidades de keyframe, segmento = 1)
  lookAhead: 0.09,         // keyframes de adelanto por (u/s) de velocidad
  lookAheadMax: 0.22,      // tope de adelanto

  // FOV dinámico
  fovKick: 0.8,            // grados de ensanchamiento por (u/s)
  fovKickMax: 1.8,         // tope del kick

  // Vida en los stops (respiración + parallax); todo en metros salvo roll
  fadeIn: 2.2,             // lambda de aparición/desaparición al parar/mover
  breathSide: 0.006,       // bob lateral de la posición
  breathUp: 0.005,         // bob vertical de la posición
  lookSway: 0.035,         // balanceo del punto de mirada
  parallax: 0.09,          // desplazamiento del punto de mirada con el puntero
  roll: 0.0022,            // micro-roll (~0.13°) sincronizado con la respiración

  // Tambaleo con el mouse en los pasos de bloqueo (estilo henryheffernan.com):
  // la cámara RODEA la pantalla siguiendo al cursor; la mirada casi no se mueve.
  wobblePosX: 0.30,        // m: desplazamiento lateral máximo de la cámara
  wobblePosY: 0.16,        // m: desplazamiento vertical máximo
  wobbleLookX: 0.04,       // m: deriva lateral de la mirada
  wobbleLookY: 0.02,       // m: deriva vertical de la mirada
  wobblePosLambda: 1.6,    // inercia de la posición (≈2.5 % por frame a 60 fps)
  wobbleLookLambda: 3.1,   // inercia de la mirada (≈5 % por frame a 60 fps)
  wobbleFixed: 0.10,       // fracción del tambaleo que queda cuando la cámara está "fijada" en la pantalla

  // Zoom al entrar el cursor en la pantalla
  zoomInTime: 0.55,        // s (smoothDamp): arranque rápido y asentamiento largo
  zoomOutTime: 0.85,       // s
  zoomLeaveDelayMs: 380,   // el cursor debe estar fuera de la pantalla este tiempo para que la cámara se aleje
  zoomKLaptop: 0.55,       // fracción de la distancia a la pantalla que queda al hacer zoom (menor = más cerca)
  zoomKTv: 0.60,

  // Rendimiento
  idleFrameMs: 30,         // ms mínimos entre renders cuando solo hay vídeo en marcha (~30 fps)
  tvDrawMs: 28,            // ms mínimos entre redibujados del canvas de la TV
  pixelRatio: 1.5,         // tope de pixel ratio en escritorio
  pixelRatioTouch: 1.25,   // tope en pantallas táctiles
} as const;

type TvMode = "videocall" | "stage";
type ScreenTarget = "laptop" | "tv";
type Props = {
  progress: number;
  onModeChange?: (mode: TvMode) => void;
  /** HTML que vive DENTRO de la pantalla 3D de la laptop (CSS3D, montado vía portal). */
  laptopScreen?: ReactNode;
  /** HTML que vive DENTRO de la pantalla 3D de la TV (CSS3D, montado vía portal). */
  tvScreen?: ReactNode;
  onSceneReady?: () => void;
};

const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const damp = (cur: number, target: number, lambda: number, dt: number) =>
  THREE.MathUtils.lerp(cur, target, 1 - Math.exp(-lambda * dt));

/**
 * Muelle amortiguado crítico con memoria de velocidad (port de SmoothDamp).
 * A diferencia del damping exponencial, la velocidad NO se reinicia con cada
 * cambio del objetivo: se acumula y se cede de forma continua. Resultado:
 * sin latigazos en cambios bruscos de dirección y con llegadas ease-out.
 */
const smoothDamp = (
  current: number,
  target: number,
  vel: { v: number },
  smoothTime: number,
  maxSpeed: number,
  dt: number
) => {
  smoothTime = Math.max(0.0001, smoothTime);
  const omega = 2 / smoothTime;
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const toTarget = target;
  let change = current - toTarget;
  const maxChange = maxSpeed * smoothTime;
  change = THREE.MathUtils.clamp(change, -maxChange, maxChange);
  target = current - change;
  const temp = (vel.v + omega * change) * dt;
  vel.v = (vel.v - omega * temp) * exp;
  let output = target + (change + temp) * exp;
  // Evitar overshoot alrededor del objetivo
  if ((toTarget - current > 0) === (output > toTarget)) {
    output = toTarget;
    vel.v = (output - toTarget) / Math.max(dt, 1e-4);
  }
  return output;
};

type Frame = {
  id: string;
  t: number;
  p: THREE.Vector3;
  l: THREE.Vector3;
  fov: number;
  hold?: number;
  /** avance residual durante el hold (unidades de keyframe): el stop "respira" en vez de congelarse */
  drift?: number;
};

/**
 * CÁMARAS POR STEP — los steps (tiempos y pausas) viven en ./tourTimeline.
 * Aquí solo se define DÓNDE está la cámara en cada uno.
 *
 *  BLOQUE 1 · Laptop My Gallery   gallery-a    · -b · -focus · -lock
 *  BLOQUE 2 · TV videollamada     videocall-a  · -b · -focus · -lock
 *  BLOQUE 3 · Laptop multimedia   multimedia-a · -b · -focus · -lock
 *  BLOQUE 4 · TV pasarela         stage-a      · -b · -focus · -lock
 *
 *  a / b  → dos ángulos distintos, sin interfaz (vacíos)
 *  focus  → encuadre EXACTO de la pantalla (TV o laptop)
 *  lock   → un paso atrás: la pantalla queda en el centro y los paneles
 *           (texto a la izquierda, botones a la derecha) la enmarcan.
 *
 * Si algún ángulo choca con un objeto de la escena, ajusta p / l / fov aquí.
 * `drift` = avance residual dentro de la pausa (el stop "respira").
 * Los frames "via-*" no son stops: solo reparten velocidad.
 */
type Cam = { p: THREE.Vector3; l: THREE.Vector3; fov: number; drift?: number };
const TV_LOOK = P(-4.58, 1.72, -2.0);        // centro de la pantalla de la TV
// El vídeo de la laptop permanece interactivo, ahora sobre la mesa frente al sofá.
const LAPTOP_LOOK = P(1.76, 0.97, -1.20);    // centro de la pantalla tras girar la laptop
// Centro REAL del panel (laptopGroup en (2.08,0,-1.20), rotY π/2+0.55, panel en (0,.97,-.327)) y su
// normal. Los pasos de bloqueo se colocan sobre esa normal: la pantalla queda de frente y la interfaz
// HTML que vive en ella (CSS3D) se lee sin deformarse.
const LAPTOP_SCREEN = P(1.80, 0.97, -1.03);
const LAPTOP_LOCK_POS = P(3.16, 1.24, -1.87);
const CAMERAS: Record<StepKey, Cam> = {
  welcome:           { fov: 58, p: P( 0.00, 1.62, 14.50), l: P( 0.00, 1.78,  6.00) },
  corridor:          { fov: 56, p: P( 0.14, 1.66,  9.10), l: P(-0.95, 1.96,  5.60), drift: 0.06 },
  "enter-room":      { fov: 60, p: P( 0.30, 1.82,  2.10), l: P(-0.30, 1.48, -3.60), drift: 0.03 },
  // BLOQUE 1 · Laptop (My Gallery)
  "gallery-a":       { fov: 44, p: P( 2.82, 1.68, -0.10), l: LAPTOP_LOOK, drift: 0.02 },
  "gallery-b":       { fov: 42, p: P( 2.75, 1.63, -2.20), l: LAPTOP_LOOK, drift: 0.02 },
  "gallery-focus":   { fov: 39, p: P( 2.98, 1.10, -1.20), l: LAPTOP_LOOK, drift: 0.01 },
  "gallery-lock":    { fov: 49, p: LAPTOP_LOCK_POS, l: LAPTOP_SCREEN, drift: 0.015 },
  // BLOQUE 2 · TV videollamada
  "videocall-a":     { fov: 34, p: P( 3.35, 1.48, -4.55), l: TV_LOOK, drift: 0.02 },   // desde la cama, junto a la ventana
  "videocall-b":     { fov: 42, p: P(-0.20, 2.20,  0.90), l: TV_LOOK, drift: 0.02 },   // diagonal alta
  "videocall-focus": { fov: 40, p: P(-1.75, 1.72, -2.00), l: TV_LOOK, drift: 0.01 },   // la TV llena el encuadre
  "videocall-lock":  { fov: 50, p: P(-0.70, 1.72, -2.00), l: TV_LOOK, drift: 0.015 },  // TV centrada, paneles a los lados
  // BLOQUE 3 · Laptop (multimedia): otros ángulos que el bloque 1
  "multimedia-a":    { fov: 43, p: P( 2.85, 1.55, -0.05), l: LAPTOP_LOOK, drift: 0.02 },
  "multimedia-b":    { fov: 42, p: P( 2.85, 1.93, -2.23), l: LAPTOP_LOOK, drift: 0.02 },
  "multimedia-focus":{ fov: 39, p: P( 2.98, 1.10, -1.20), l: LAPTOP_LOOK, drift: 0.01 },
  "multimedia-lock": { fov: 49, p: LAPTOP_LOCK_POS, l: LAPTOP_SCREEN, drift: 0.015 },
  // BLOQUE 4 · TV pasarela (Stage)
  "stage-a":         { fov: 46, p: P(-2.30, 2.40, -0.40), l: TV_LOOK, drift: 0.02 },
  "stage-b":         { fov: 46, p: P(-2.50, 1.55, -3.00), l: TV_LOOK, drift: 0.02 },
  "stage-focus":     { fov: 40, p: P(-1.75, 1.72, -2.00), l: TV_LOOK, drift: 0.01 },
  "stage-lock":      { fov: 50, p: P(-0.70, 1.72, -2.00), l: TV_LOOK },                // último frame: sin drift
};

// Frame de paso entre el pasillo y la habitación (recto, sin giros bruscos).
const ENTER_IDX = stepIndex("enter-room");
const VIA_EXIT: Frame = {
  id: "via-exit",
  t: STEPS[ENTER_IDX].t - STEPS[ENTER_IDX].hold / 2 - 0.003,
  fov: 58, p: P(0.00, 1.74, 5.60), l: P(0.00, 1.62, -0.80),
};
const frames: Frame[] = STEPS.flatMap((s): Frame[] => {
  const cam = CAMERAS[s.key];
  const frame: Frame = {
    id: s.key, t: s.t, hold: s.hold || undefined,
    fov: cam.fov, p: cam.p, l: cam.l, drift: cam.drift,
  };
  return s.key === "enter-room" ? [VIA_EXIT, frame] : [frame];
});

// Cada pantalla cambia de video mientras la cámara está sobre la OTRA (fuera de cuadro):
//  · TV: videollamada → pasarela, con la cámara sobre la laptop del bloque 3.
//  · Laptop: gallery → multimedia, con la cámara sobre la TV (bloque 2, step de botones).
const TV_STAGE_AT = (STOP_T[stepIndex("multimedia-focus")] + STOP_T[stepIndex("multimedia-lock")]) / 2;
const LAPTOP_MULTIMEDIA_AT = STOP_T[stepIndex("videocall-lock")];
const TV_ACTIVE_FROM = ENTER_AT[stepIndex("enter-room")];
// A partir de aquí las pantallas (y su interacción) pueden estar a la vista.
// Antes de este punto la cámara está en el pasillo: no se gasta nada en vídeo.
const SCREENS_ON_FROM = Math.min(TV_ACTIVE_FROM, VIA_EXIT.t);

// ─── TIMELINE: scroll → u (índice de keyframe), monótona y C1 ──────────────
type Knot = { t: number; u: number; d: number | null };
// Perfil del hold: se entra frenando (HOLD_IN < 1) y se sale con impulso
// (HOLD_OUT > 1). Ambos quedan dentro del margen [0..3] de Fritsch–Carlson,
// así que la curva sigue siendo monótona (sin overshoot) y C1.
const HOLD_IN = 0.62;
const HOLD_OUT = 1.38;
const knots: Knot[] = [];
const LAST = frames.length - 1;
frames.forEach((f, i) => {
  const half = (f.hold ?? 0) / 2;
  if (half > 0) {
    const dr = i === 0 || i === LAST ? 0 : f.drift ?? 0;
    const slope = dr / half;
    knots.push({ t: Math.max(0, f.t - half), u: i - dr, d: slope * HOLD_IN });
    knots.push({ t: Math.min(1, f.t + half), u: i + dr, d: slope * HOLD_OUT });
  } else {
    knots.push({ t: f.t, u: i, d: i === LAST ? 0 : null });
  }
});
knots.forEach((k, i) => {
  if (k.d !== null) return;
  const a = knots[i - 1], b = knots[i + 1];
  if (!a || !b) { k.d = 0; return; }
  const dtA = k.t - a.t, dtB = b.t - k.t;
  if (dtA <= 1e-9 || dtB <= 1e-9) { k.d = 0; return; }
  const s0 = (k.u - a.u) / dtA;
  const s1 = (b.u - k.u) / dtB;
  k.d = s0 > 0 && s1 > 0 ? (2 * s0 * s1) / (s0 + s1) : 0;
});
if (process.env.NODE_ENV !== "production") {
  knots.forEach((k, i) => {
    if (i && k.t <= knots[i - 1].t) console.warn("[CinematicTour] holds solapados cerca de t =", k.t);
  });
}
const timeToU = (t: number) => {
  let i = 0;
  while (i < knots.length - 2 && t > knots[i + 1].t) i++;
  const a = knots[i], b = knots[i + 1];
  const h = b.t - a.t;
  if (h <= 1e-9) return a.u; // knots duplicados: evita división por cero (NaN)
  const s = clamp((t - a.t) / h), s2 = s * s, s3 = s2 * s;
  return (
    (2 * s3 - 3 * s2 + 1) * a.u +
    (s3 - 2 * s2 + s) * h * (a.d as number) +
    (-2 * s3 + 3 * s2) * b.u +
    (s3 - s2) * h * (b.d as number)
  );
};

// ─── TRAYECTORIA: spline centrípeta (sin loops ni overshoot) ───────────────
const posCurve = new THREE.CatmullRomCurve3(frames.map((f) => f.p), false, "centripetal");
const lookCurve = new THREE.CatmullRomCurve3(frames.map((f) => f.l), false, "centripetal");
const SEGMENTS = frames.length - 1;
const fovAt = (u: number) => {
  const i = Math.max(0, Math.min(frames.length - 2, Math.floor(u)));
  const w = u - i;
  const f = (k: number) => frames[THREE.MathUtils.clamp(k, 0, frames.length - 1)].fov;
  const p0 = f(i - 1), p1 = f(i), p2 = f(i + 1), p3 = f(i + 2);
  const value = 0.5 * (
    2 * p1 + (-p0 + p2) * w +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * w * w +
    (-p0 + 3 * p1 - 3 * p2 + p3) * w * w * w
  );
  // Sin overshoot: la spline no inventa FOVs fuera del rango de los vecinos.
  const lo = Math.min(p0, p1, p2, p3);
  const hi = Math.max(p0, p1, p2, p3);
  return THREE.MathUtils.clamp(value, lo, hi);
};

/**
 * Muestrea la trayectoria en u. La MIRADA se muestrea `lead` keyframes por
 * delante: mientras la cámara recorre la ruta mira hacia donde va y, al
 * frenar en un stop (lead → 0), se asienta exactamente en el sujeto.
 */
const samplePath = (
  u: number,
  lead: number,
  position: THREE.Vector3,
  look: THREE.Vector3
) => {
  posCurve.getPoint(THREE.MathUtils.clamp(u / SEGMENTS, 0, 1), position);
  lookCurve.getPoint(THREE.MathUtils.clamp((u + lead) / SEGMENTS, 0, 1), look);
};

/**
 * 1 cerca de un stop (dentro de su hold, con un pequeño feather), 0 entre
 * stops. Gobierna la "vida" (respiración/parallax): solo respira donde hay
 * una pausa real, nunca en mitad de un travelling.
 */
const envelopeAt = (p: number, only?: (f: Frame) => boolean) => {
  let env = 0;
  const pad = 0.012;
  for (const f of frames) {
    if (only && !only(f)) continue;
    const half = (f.hold ?? 0) / 2;
    if (half <= 0) continue;
    const e =
      smooth(f.t - half - pad, f.t - half + pad * 0.5, p) *
      (1 - smooth(f.t + half - pad * 0.5, f.t + half + pad, p));
    if (e > env) env = e;
  }
  return env;
};
const stopEnvelope = (p: number) => envelopeAt(p);
/** Igual, pero solo en los pasos de bloqueo ("-lock"): donde hay interfaz en la pantalla. */
const lockEnvelope = (p: number) => envelopeAt(p, (f) => f.id.endsWith("-lock"));

// ─── COMPONENTE ────────────────────────────────────────────────────────────
// USERFX: los cuatro títulos se desvanecen por etapas según el scroll.
function fxStagedFade(progress: number, start: number, end: number) {
  const phase = Math.max(0, Math.min(1, progress / Math.max(0.0001, 0.18)));
  const t = Math.max(0, Math.min(1, (phase - start) / Math.max(0.0001, end - start)));
  return 1 - t * t * (3 - 2 * t);
}

// USERFX: desvanecimiento en orden SCROLL > WELCOME > USER FX > PRIVATE WORLD.
function fxCoverStep(progress: number, from: number, to: number) {
  const p = Math.max(0, Math.min(1, progress / Math.max(0.0001, 0.18)));
  const t = Math.max(0, Math.min(1, (p - from) / Math.max(0.0001, to - from)));
  return 1 - t * t * (3 - 2 * t);
}
function fxCoverReveal(progress: number, from: number, to: number) {
  return 1 - fxCoverStep(progress, from, to);
}

export default function CinematicTour({
  progress,
  onModeChange,
  laptopScreen,
  tvScreen,
  onSceneReady,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const target = useRef(0);
  const current = useRef(0);
  const progressVel = useRef({ v: 0 });   // memoria de velocidad del muelle
  const uPrev = useRef(0);                // u del frame anterior
  const uSpeed = useRef(0);               // velocidad suavizada en u (keyframes/s)
  const fovSmooth = useRef(frames[0].fov);
  const life = useRef(0);                 // 0..1: intensidad de la respiración
  const clock = useRef(0);                // reloj acumulado (fases de respiración)
  const pointerTarget = useRef({ x: 0, y: 0 });
  const pointer = useRef({ x: 0, y: 0 });
  const wobPos = useRef({ x: 0, y: 0 });  // tambaleo: posición de la cámara (con inercia)
  const wobLook = useRef({ x: 0, y: 0 }); // tambaleo: mirada (más ágil que la posición)
  const lockLife = useRef(0);             // 0..1: estamos en un paso de bloqueo y el scroll está parado
  const zoom = useRef(0);                 // 0..1: cuánto se ha acercado la cámara a la pantalla
  const zoomVel = useRef({ v: 0 });
  const laptopFocusRef = useRef(false);
  const focusExitRef = useRef<HTMLButtonElement>(null);
  // Contenedores HTML de las pantallas 3D (se crean en el efecto; React les monta contenido vía portal).
  const [hosts, setHosts] = useState<Record<ScreenTarget, HTMLElement | null>>({ laptop: null, tv: null });
  const wakeRender = useRef<(() => void) | null>(null);
  const onModeChangeRef = useRef(onModeChange);
  onModeChangeRef.current = onModeChange;
  const onSceneReadyRef = useRef(onSceneReady);
  onSceneReadyRef.current = onSceneReady;

  useEffect(() => {
    target.current = clamp(progress);
    wakeRender.current?.();
  }, [progress]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    // Estado de la instancia: se reinicia en cada montaje (StrictMode / remontajes).
    progressVel.current.v = 0;
    uSpeed.current = 0;
    life.current = 0;
    clock.current = 0;
    pointerTarget.current.x = pointerTarget.current.y = 0;
    pointer.current.x = pointer.current.y = 0;
    wobPos.current.x = wobPos.current.y = 0;
    wobLook.current.x = wobLook.current.y = 0;
    lockLife.current = 0;
    zoom.current = 0;
    zoomVel.current.v = 0;
    laptopFocusRef.current = false;

    // Ciclo de vida: todo lo asíncrono comprueba esta señal. Va PRIMERO.
    const abort = new AbortController();

    // Pantallas visibles / interacción activa (se actualiza en cada tick).
    let screensOn = false;
    const wakeForScreens = () => { if (screensOn) wakeRender.current?.(); };

    // prefers-reduced-motion reactivo: si el usuario cambia la preferencia
    // en vivo, la cámara se adapta sin recargar.
    const mql = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let reducedMotion = mql?.matches ?? false;
    const onReducedMotionChange = () => {
      reducedMotion = mql?.matches ?? false;
      wakeRender.current?.();
    };
    mql?.addEventListener?.("change", onReducedMotionChange);
    const coarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
    const isMobileViewport = window.matchMedia("(max-width: 767px)").matches;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#14121c");
    const camera = new THREE.PerspectiveCamera(frames[0].fov, 1, 0.08, 70);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, coarsePointer ? TUNING.pixelRatioTouch : TUNING.pixelRatio)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.55;
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    el.appendChild(renderer.domElement);

    // Pérdida de contexto WebGL (GPU ocupada, cambio de tarjeta, memoria): sin
    // preventDefault el contexto no se puede restaurar y la escena queda en negro.
    const onContextLost = (event: Event) => { event.preventDefault(); };
    const onContextRestored = () => { wakeRender.current?.(); };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    // ── Interactivos (laptop + TV) ──
    // Solo se activan cuando la cámara ya está en la habitación: el raycast solo
    // mira estos objetos, así que sin esta guarda se podía "hacer clic" en ellos
    // a través de las paredes del pasillo.
    let interactionsOn = false;
    let screenUiActive = false; // hay interfaz HTML montada en una pantalla 3D
    let pointerInside = false;  // el cursor está dentro del área del canvas
    const interactiveTargets: THREE.Object3D[] = [];
    const pickRay = new THREE.Raycaster();
    const pickPointer = new THREE.Vector2();
    const visitInteractive = (event: MouseEvent | PointerEvent) => {
      if (!interactionsOn) return undefined;
      const bounds = renderer.domElement.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return undefined;
      pickPointer.set(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        -((event.clientY - bounds.top) / bounds.height) * 2 + 1
      );
      pickRay.setFromCamera(pickPointer, camera);
      const hit = pickRay.intersectObjects(interactiveTargets, false)[0];
      if (!hit) return undefined;
      return hit.object.userData.fxDestination as string | undefined;
    };
    let retryTvPlayback = () => {};
    const onInteractiveClick = (event: MouseEvent) => {
      const destination = visitInteractive(event);
      // Click the live laptop screen to pin camera focus. Its actual
      // HTML buttons continue to receive their own click events.
      if (screenUiActive) {
        if (laptopRig.host.childElementCount > 0 && destination === "#/private-room/gallery") {
          event.preventDefault();
          laptopFocusRef.current = !laptopFocusRef.current;
          wakeRender.current?.();
        } else if (laptopFocusRef.current) {
          laptopFocusRef.current = false;
          wakeRender.current?.();
        }
        return;
      }
      if (!destination) return;
      event.preventDefault();
      event.stopPropagation();
      if (destination === "fx:play-tv") {
        retryTvPlayback();
        return;
      }
      if (destination.startsWith("https://")) {
        window.open(destination, "_blank", "noopener,noreferrer");
      } else {
        window.location.hash = destination;
      }
    };
    // El puntero alimenta el tambaleo y el zoom. Se escucha en `window` (no en el
    // canvas) porque sobre la pantalla 3D los botones HTML (CSS3D) capturan el
    // evento y el canvas dejaría de enterarse. Solo ratón/lápiz: un dedo no "flota".
    const onWindowMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const bounds = renderer.domElement.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const nx = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      const ny = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
      pointerInside = nx >= -1 && nx <= 1 && ny >= -1 && ny <= 1;
      pointerTarget.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.current.y = THREE.MathUtils.clamp(ny, -1, 1);
      pickPointer.set(nx, -ny);
      if (life.current > 0.002 || lockLife.current > 0.002) wakeRender.current?.();
      renderer.domElement.style.cursor = !screenUiActive && pointerInside && visitInteractive(event) ? "pointer" : "";
    };
    const onDocLeave = () => {
      pointerInside = false;
      pointerTarget.current.x = 0;
      pointerTarget.current.y = 0;
      renderer.domElement.style.cursor = "";
      wakeRender.current?.();
    };
    renderer.domElement.addEventListener("click", onInteractiveClick);
    window.addEventListener("pointermove", onWindowMove);
    document.documentElement.addEventListener("mouseleave", onDocLeave);
    const onFocusEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !laptopFocusRef.current) return;
      laptopFocusRef.current = false;
      wakeRender.current?.();
    };
    window.addEventListener("keydown", onFocusEscape, { signal: abort.signal });

    const mat = (color: string, roughness = 0.8, metalness = 0) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const dark = mat("#151919");
    const carpet = mat("#111817", 1);
    const black = mat("#0c1312");
    const box = (
      w: number, h: number, d: number,
      x: number, y: number, z: number,
      m: THREE.Material, parent: THREE.Object3D = scene
    ) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      parent.add(o);
      return o;
    };
    const canvas = (draw: (ctx: CanvasRenderingContext2D) => void, w = 512, h = 512) => {
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) throw Error("Canvas unsupported");
      draw(ctx);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };

    const print = (title: string, subtitle: string, color = "#58c9e6") =>
      new THREE.MeshBasicMaterial({
        map: canvas((ctx) => {
          const g = ctx.createLinearGradient(0, 0, 512, 768);
          g.addColorStop(0, "#06121c");
          g.addColorStop(0.55, "#133f51");
          g.addColorStop(1, "#07101c");
          ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 768);
          ctx.strokeStyle = "rgba(135,218,234,.42)"; ctx.lineWidth = 4;
          ctx.strokeRect(24, 24, 464, 720);
          for (let i = 0; i < 11; i++) {
            ctx.strokeStyle = i % 2 ? "rgba(66,139,212,.16)" : "rgba(94,231,213,.22)";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(256, 330, 64 + i * 23, 95 + i * 28, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = color; ctx.textAlign = "center";
          ctx.font = title === "USER" ? "bold 105px Arial" : "bold 170px Arial";
          ctx.fillText(title, 256, 368);
          ctx.fillStyle = "#edfaff"; ctx.font = "bold 48px Arial";
          ctx.fillText(subtitle, 256, 437);
          ctx.fillStyle = "#82acb9"; ctx.font = "22px Arial";
          ctx.fillText("PRIVATE WORLD  /  18", 256, 691);
        }, 512, 768),
        side: THREE.DoubleSide,
        toneMapped: false,
      });

    // Sin PointLight por cuadro: los materiales son Basic y los apliques ya iluminan el marco.
    const pic = (
      x: number, y: number, z: number, rotate: number,
      material: THREE.Material, width = 1.05, height = 1.55
    ) => {
      const group = new THREE.Group();
      group.position.set(x, y, z);
      group.rotation.y = rotate;
      scene.add(group);
      box(width + 0.13, height + 0.14, 0.07, 0, 0, 0, dark, group);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
      art.position.z = 0.044;
      group.add(art);
    };
    // Texturas originales del directorio public, con fallback al material existente.
    const applyImage = (material: THREE.MeshBasicMaterial, url: string) => {
      new THREE.TextureLoader().load(url, (texture) => {
        if (abort.signal.aborted) { texture.dispose(); return; }
        texture.colorSpace = THREE.SRGBColorSpace;
        material.map = texture;
        material.needsUpdate = true;
        wakeRender.current?.();
      }, undefined, () => {});
    };

    // ── Corredor ──
    const bronze = mat("#15bcef", 0.32, 0.68);
    const lacquer = mat("#00aebb", 0.27, 0.34);
    const wallPattern = canvas((ctx) => {
      ctx.fillStyle = "#0b1320"; ctx.fillRect(0, 0, 512, 512);
      for (let y = 15; y < 512; y += 76)
        for (let x = 16; x < 512; x += 76) {
          ctx.strokeStyle = "#e0e9e838"; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.ellipse(x, y + 20, 17, 26, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, y - 10);
          ctx.bezierCurveTo(x - 25, y + 13, x - 24, y + 40, x, y + 55);
          ctx.bezierCurveTo(x + 24, y + 40, x + 25, y + 13, x, y - 10); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(x, y + 20, 5, 18, 0, 0, Math.PI * 2); ctx.stroke();
        }
    });
    wallPattern.wrapS = THREE.RepeatWrapping;
    wallPattern.wrapT = THREE.RepeatWrapping;
    wallPattern.repeat.set(10, 2.8);
    const wallpaper = new THREE.MeshStandardMaterial({ map: wallPattern, roughness: 0.88 });
    const marbleTexture = canvas((ctx) => {
      ctx.fillStyle = "#090e0d"; ctx.fillRect(0, 0, 512, 512);
      for (let k = 0; k < 90; k++) {
        const x = (k * 97) % 512, y = (k * 61) % 512;
        ctx.strokeStyle = k % 4 === 0 ? "#67e1c29c" : "#b8bebd33";
        ctx.lineWidth = k % 7 === 0 ? 1.6 : 0.6;
        ctx.beginPath(); ctx.moveTo(x - 75, y + 42);
        ctx.bezierCurveTo(x - 10, y - 25, x + 25, y + 40, x + 135, y - 32); ctx.stroke();
      }
    });
    marbleTexture.wrapS = THREE.RepeatWrapping;
    marbleTexture.wrapT = THREE.RepeatWrapping;
    marbleTexture.repeat.set(2, 7);
    const marble = new THREE.MeshStandardMaterial({ map: marbleTexture, roughness: 0.13, metalness: 0.14 });
    box(3.7, 0.14, 14.7, 0, -0.1, 8.4, marble);
    box(0.18, 3.8, 13.35, -1.91, 1.83, 8.75, wallpaper);
    box(0.18, 3.8, 13.35, 1.91, 1.83, 8.75, wallpaper);
    box(3.85, 0.16, 13.35, 0, 3.77, 8.75, mat("#112c28", 0.66));
    const wallLogoLoader = new GLTFLoader();
    // Logo GLB del cuadro del pasillo (sin modificar; solo flota en el loop).
    let wallLogo: THREE.Group | null = null;
    const LOGO_Y = 2.06; // centro del cuadro
    for (const side of [-1, 1]) {
      const x = side * 1.78;
      box(0.13, 0.72, 13.35, x, 0.36, 8.75, lacquer);
      box(0.14, 0.11, 13.35, x, 0.77, 8.75, bronze);
      box(0.15, 0.13, 13.35, x, 3.56, 8.75, lacquer);
      box(0.17, 0.06, 13.35, x, 3.4, 8.75, bronze);
      for (const z of [12.45, 9.55, 6.65]) {
        const isRightWallLogo = side === 1 && z === 12.45;

        if (isRightWallLogo) {
          // CUADRO DE BIENVENIDA: fondo /wallpaper2.png (recortado tipo "cover")
          // + logo 3D /logoFX.glb delante, tal cual, sin modificar.
          const panelMat = print("USER", "ROOM");
          const PANEL_W = 1.13, PANEL_H = 1.65;
          new THREE.TextureLoader().load("/wallpaper2.png", (texture) => {
            if (abort.signal.aborted) { texture.dispose(); return; }
            texture.colorSpace = THREE.SRGBColorSpace;
            const img = texture.image as { width: number; height: number };
            const imgAspect = img.width / img.height;
            const aspectTarget = PANEL_W / PANEL_H;
            if (imgAspect > aspectTarget) { // imagen más ancha: recorta a los lados
              texture.repeat.x = aspectTarget / imgAspect;
              texture.offset.x = (1 - texture.repeat.x) / 2;
            } else {                        // imagen más alta: recorta arriba/abajo
              texture.repeat.y = imgAspect / aspectTarget;
              texture.offset.y = (1 - texture.repeat.y) / 2;
            }
            texture.anisotropy = 8;
            panelMat.map = texture;
            panelMat.needsUpdate = true;
            wakeRender.current?.();
          }, undefined, () => {});
          pic(side * 1.81, LOGO_Y, z, -Math.PI / 2, panelMat, PANEL_W, PANEL_H);

          wallLogoLoader.load(
            "/logoFX.glb",
            (gltf) => {
              if (abort.signal.aborted) return;
              const root = gltf.scene;
              // Sin tocar el diseño: las partes con textura se muestran con sus colores
              // exactos (la textura ya trae el brillo pintado), sin depender de las luces
              // del pasillo, que dejaban el logo oscuro.
              root.traverse((o) => {
                const mesh = o as THREE.Mesh;
                if (!mesh.isMesh) return;
                const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                const lit = list.map((m) => {
                  const std = m as THREE.MeshStandardMaterial;
                  if (!std.map) return m;
                  std.map.anisotropy = 8;
                  const basic = new THREE.MeshBasicMaterial({ map: std.map, side: std.side, toneMapped: false });
                  std.dispose();
                  return basic;
                });
                mesh.material = Array.isArray(mesh.material) ? lit : lit[0];
              });
              root.updateMatrixWorld(true);
              const box3 = new THREE.Box3().setFromObject(root);
              if (box3.isEmpty()) return;

              const size = box3.getSize(new THREE.Vector3());
              const center = box3.getCenter(new THREE.Vector3());

              // Keep the original 3D logo, but align its broad face with the
              // right wall (YZ plane) and fit its *rotated* bounds, not the
              // unrotated source bounds. This avoids the giant sideways logo.
              root.position.sub(center);
              const oriented = new THREE.Group();
              oriented.add(root);
              // Models authored Z-up need to be raised before mounting.
              if (size.y < size.z * 0.55 && size.y < size.x * 0.55) {
                oriented.rotation.x = -Math.PI / 2;
              } else if (size.x < size.z * 0.55 && size.x < size.y * 0.55) {
                oriented.rotation.y = Math.PI / 2;
              }
              const logo = new THREE.Group();
              logo.add(oriented);
              logo.rotation.y = -Math.PI / 2;
              logo.updateMatrixWorld(true);
              const wallBounds = new THREE.Box3().setFromObject(logo);
              const wallSize = wallBounds.getSize(new THREE.Vector3());
              const fit = Math.min(
                0.16 / Math.max(wallSize.x, 0.001),  // relieve
                0.86 / Math.max(wallSize.y, 0.001),  // alto dentro del cuadro
                0.96 / Math.max(wallSize.z, 0.001),  // ancho dentro del cuadro
              );
              logo.scale.setScalar(fit);
              logo.position.set(1.67, LOGO_Y, z);
              scene.add(logo);
              wallLogo = logo;
              wakeRender.current?.();
            },
            undefined,
            () => {},
          );
        } else {
          const portrait = print(z === 12.45 ? "FX" : "USER", "ROOM");
          // Last left print: portrait; second right print: user photo.
          const isLastLeft = side === -1 && z === 6.65;
          const isSecondRight = side === 1 && z === 9.55;
          const portraitUrl = isSecondRight
            ? "/assets/my-room/fx-ia.png"
            : isLastLeft
              ? "/portrait-pasillo.jpg"
              : z === 12.45
                ? "/wallpaper2.png"
                : "/wallpaperGeneral.png";
          applyImage(portrait, portraitUrl);
          pic(
            side * 1.81,
            2.06,
            z,
            side === -1 ? Math.PI / 2 : -Math.PI / 2,
            portrait,
            1.13,
            1.65,
          );
        }
        const sconce = new THREE.PointLight("#3c5757", 2.6, 3.7);
        sconce.position.set(side * 1.48, 2.97, z);
        scene.add(sconce);
        box(0.15, 0.065, 0.38, side * 1.66, 2.97, z, bronze);
      }
    }
    for (const z of [3.95, 7.55, 11.15, 14.65]) {
      for (const x of [-1.79, 1.79]) box(0.1, 3.54, 0.1, x, 1.8, z, lacquer);
      box(3.63, 0.12, 0.12, 0, 3.49, z, lacquer);
      box(3.63, 0.035, 0.12, 0, 3.36, z, bronze);
    }
    const door = new THREE.Group(); scene.add(door);
    door.position.set(1.8, 0, 14.6);
    box(0.08, 3.45, 1.65, 0, 1.7, 0, lacquer, door).rotation.y = Math.PI / 2;
    box(0.1, 0.13, 0.2, -0.12, 1.65, -0.7, bronze, door);
    for (const z of [12.7, 8.5, 4.7]) {
      const light = new THREE.PointLight("#2a7777", 7, 6);
      light.position.set(0, 3.32, z); scene.add(light);
      box(0.3, 0.05, 0.3, 0, 3.69, z,
        new THREE.MeshStandardMaterial({ color: "#517a7a", emissive: "#44afaf", emissiveIntensity: 1.4 }));
    }

    // ── Dormitorio ──
    box(10, 0.13, 9.8, 0, -0.11, -2.1, carpet);
    box(0.2, 4.6, 9.8, -5, 2.25, -2.1, mat("#172947"));
    box(0.2, 4.6, 9.8, 5, 2.25, -2.1, mat("#172947"));
    box(10, 0.2, 9.8, 0, 4.6, -2.1, mat("#101b31"));
    box(10, 4.6, 0.15, 0, 2.2, -6.95, mat("#162742"));
    box(2.4, 0.1, 2.0, -2.9, 0.03, -2.7, carpet);
    // Espejo vertical real: en la esquina izquierda, orientado hacia la cama.
    // Reflector renderiza la geometría actual (incluida la colcha roja) en tiempo real.
    const mirrorFrame = mat("#0b0d12", 0.35, 0.45);
    const mirrorAssembly = new THREE.Group();
    mirrorAssembly.position.set(-4.27, 1.72, -5.47);
    mirrorAssembly.rotation.y = 0.88; // diagonal hacia el dormitorio y la cama
    scene.add(mirrorAssembly);
    box(1.72, 3.35, 0.12, 0, 0, -0.09, mirrorFrame, mirrorAssembly);
    const mirrorReflection = new Reflector(new THREE.PlaneGeometry(1.49, 3.10), {
      color: 0xcbd7eb,
      textureWidth: window.innerWidth < 768 ? 256 : 512,
      textureHeight: window.innerWidth < 768 ? 512 : 1024,
      clipBias: 0.003,
    });
    mirrorReflection.position.z = 0.015;
    mirrorAssembly.add(mirrorReflection);
    abort.signal.addEventListener("abort", () => mirrorReflection.getRenderTarget().dispose(), { once: true });
    // Marco negro visible sin cubrir la superficie reflectante.
    const mirrorTrim = mat("#050608", 0.25, 0.2);
    box(1.67, 0.075, 0.08, 0, 1.615, 0.016, mirrorTrim, mirrorAssembly);
    box(1.67, 0.075, 0.08, 0, -1.615, 0.016, mirrorTrim, mirrorAssembly);
    box(0.075, 3.16, 0.08, -0.805, 0, 0.016, mirrorTrim, mirrorAssembly);
    box(0.075, 3.16, 0.08, 0.805, 0, 0.016, mirrorTrim, mirrorAssembly);

    // Lámpara de pie a la derecha de la cama.
    const lampBlack = mat("#11161f", 0.35, 0.45);
    const lampShadeMaterial = new THREE.MeshStandardMaterial({
      color: "#f1e7d2",
      emissive: "#ffdca8",
      emissiveIntensity: 0.9,
      roughness: 0.9,
      metalness: 0.02,
    });
    const floorLamp = new THREE.Group();
    floorLamp.position.set(4.48, 0, 1.38);
    scene.add(floorLamp);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.05, 28), lampBlack);
    lampBase.position.set(0, 0.025, 0);
    floorLamp.add(lampBase);
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.25, 18), lampBlack);
    lampPole.position.set(0, 1.14, 0);
    floorLamp.add(lampPole);
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.58, 28, 1, true), lampShadeMaterial);
    lampShade.position.set(0, 2.28, 0);
    floorLamp.add(lampShade);
    const lampTop = new THREE.Mesh(new THREE.CircleGeometry(0.34, 28), lampShadeMaterial);
    lampTop.rotation.x = -Math.PI / 2;
    lampTop.position.set(0, 2.57, 0);
    floorLamp.add(lampTop);
    const lampBottom = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28), lampShadeMaterial);
    lampBottom.rotation.x = Math.PI / 2;
    lampBottom.position.set(0, 1.99, 0);
    floorLamp.add(lampBottom);
    const lampBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 18, 14),
      new THREE.MeshStandardMaterial({
        color: "#fff5df",
        emissive: "#ffdca8",
        emissiveIntensity: 2.4,
        roughness: 0.2,
        metalness: 0,
      })
    );
    lampBulb.position.set(0, 2.25, 0);
    floorLamp.add(lampBulb);
    // Luces que iluminan más el cuarto
    const lampRoomLight = new THREE.PointLight("#ffd7a0", 14, 8.5);
    lampRoomLight.position.set(4.48, 2.24, 1.38);
    scene.add(lampRoomLight);
    const lampFillLight = new THREE.PointLight("#fff0cf", 7, 10);
    lampFillLight.position.set(3.1, 2.5, 0.7);
    scene.add(lampFillLight);

    const zebraCanvas = canvas((ctx) => {
      ctx.fillStyle = "#0e1011"; ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = "#3c5757"; ctx.beginPath(); ctx.ellipse(230, 270, 150, 195, -0.36, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#14171a";
      for (let i = 0; i < 12; i++) {
        ctx.save();
        ctx.translate(115 + i * 21, 110 + i * 20);
        ctx.rotate(-0.38 + i * 0.055);
        ctx.beginPath(); ctx.ellipse(0, 0, 12, 113, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = "#171217"; ctx.beginPath(); ctx.arc(338, 208, 12, 0, Math.PI * 2); ctx.fill();
    });
    // Atenuar el blanco de la cebra sin oscurecer el resto de la habitación.
    const zebraMaterial = new THREE.MeshBasicMaterial({
      map: zebraCanvas,
      color: "#a0a0a0",
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    pic(1.55, 2.62, -6.83, 0, zebraMaterial, 2.4, 2.5);
    const sunset = canvas((ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, "#253f87");
      grad.addColorStop(0.44, "#0075fc");
      grad.addColorStop(0.74, "#3c5757");
      grad.addColorStop(1, "#1d4147");
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 30; i++) {
        const x = i * 18, top = 330 - ((i * 47) % 103);
        ctx.fillStyle = "#223d39"; ctx.fillRect(x, top, 16, 512 - top);
        ctx.fillStyle = "#3c5757";
        for (let yy = top + 12; yy < 490; yy += 22) ctx.fillRect(x + 5, yy, 3, 4);
      }
    });
    const sunsetPane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.25),
      new THREE.MeshBasicMaterial({ map: sunset })
    );
    sunsetPane.position.set(-2.30, 2.68, -6.824); scene.add(sunsetPane);
    for (const x of [-3.55, -2.30, -1.05]) box(0.075, 2.45, 0.09, x, 2.68, -6.74, dark);
    for (const y of [1.48, 3.89]) box(2.57, 0.075, 0.09, -2.3, y, -6.74, dark);
    const windowGlow = new THREE.PointLight("#003db6", 3.8, 5.5);
    windowGlow.position.set(-2.35, 2.6, -5.9); scene.add(windowGlow);
    new THREE.TextureLoader().load(
      "/assets/my-room/zebra.png",
      (texture) => {
        if (abort.signal.aborted) { texture.dispose(); return; }
        texture.colorSpace = THREE.SRGBColorSpace;
        zebraMaterial.map = texture;
        zebraMaterial.needsUpdate = true;
        wakeRender.current?.();
      },
      undefined,
      () => {}
    );
    const pink = new THREE.PointLight("#003db6", 16, 9);
    pink.position.set(-3.1, 3.1, -3.1); scene.add(pink);
    const amber = new THREE.PointLight("#186370", 20, 11);
    amber.position.set(3.1, 2.6, -1); scene.add(amber);
    // Iluminacion original de toda la escena: mantener el look cinematografico.
    scene.add(new THREE.AmbientLight("#4c7279", 1.4));

    const fabricTexture = (base: string, accent: string, frequency = 140) => {
      const tex = canvas((ctx) => {
        ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < frequency * 20; i++) {
          const x = (i * 97.83) % 512, y = (i * 71.31) % 512;
          ctx.fillStyle = i % 3 === 0 ? accent : "#ffffff08";
          ctx.fillRect(x, y, 0.8 + (i % 3), 1 + (i % 4));
        }
      });
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 2);
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 1 });
    };
    const textureLoader = new THREE.TextureLoader();
    const polyHavenNormal = (
      material: THREE.MeshStandardMaterial, asset: string,
      rx: number, ry: number, strength: number
    ) => {
      const file = `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/${asset}/${asset}_nor_gl_1k.jpg`;
      textureLoader.load(file, (texture) => {
        if (abort.signal.aborted) { texture.dispose(); return; }
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(rx, ry);
        texture.colorSpace = THREE.NoColorSpace;
        material.normalMap = texture;
        material.normalScale.set(strength, strength);
        material.needsUpdate = true;
        wakeRender.current?.();
      }, undefined, () => {});
    };
    // Mismos materiales en todos los muebles: piel acolchonada negra, edredón rojo y sofá negro.
    const upholstery = fabricTexture("#111115", "#45424a32");
    upholstery.roughness = 0.52;
    const duvet = fabricTexture("#ac112b", "#ef435d25");
    const sofaFabric = fabricTexture("#101014", "#45404922");
    sofaFabric.roughness = 0.52;
    const sofaAccent = fabricTexture("#9e1029", "#ec3c5130");
    const rugFabric = fabricTexture("#111616", "#52605f1a", 260);
    polyHavenNormal(duvet, "velour_velvet", 3, 3, 0.17);
    polyHavenNormal(upholstery, "fabric_leather_01", 2, 2, 0.27);
    polyHavenNormal(rugFabric, "dirty_carpet", 7, 7, 0.25);

    const roundBox = (
      w: number, h: number, d: number, r: number,
      x: number, y: number, z: number, m: THREE.Material
    ) => {
      const sh = new THREE.Shape();
      sh.moveTo(-w / 2 + r, -h / 2);
      sh.lineTo(w / 2 - r, -h / 2);
      sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
      sh.lineTo(w / 2, h / 2 - r);
      sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
      sh.lineTo(-w / 2 + r, h / 2);
      sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
      sh.lineTo(-w / 2, -h / 2 + r);
      sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
      const geom = new THREE.ExtrudeGeometry(sh, {
        depth: d, bevelEnabled: true,
        bevelSize: Math.min(r * 0.3, 0.06),
        bevelThickness: 0.03, bevelSegments: 3, steps: 1, curveSegments: 5,
      });
      geom.translate(0, 0, -d / 2);
      const mesh = new THREE.Mesh(geom, m);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      return mesh;
    };
    // Alfombra oscura solamente en el área de estar (no tapa la habitación completa).
    box(3.65, 0.022, 2.85, 1.50, 0.017, -1.12, rugFabric);

    // SOFÁ NEGRO · junto a la pared derecha, paralelo a la cama y mirando a la TV izquierda.
    // Solo este grupo define el sofá; se conserva la geometría redondeada original.
    const sofaGroup = new THREE.Group();
    sofaGroup.position.set(4.20, 0, -1.20);
    sofaGroup.rotation.y = -Math.PI / 2;
    scene.add(sofaGroup);
    const sofaBack = new THREE.Group();
    sofaGroup.add(sofaBack);
    // Subgrupo en coordenadas originales, recolocado una sola vez.
    sofaBack.position.set(0.55, 0, 5.20);
    const sofaBox = (
      w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material
    ) => box(w, h, d, x, y, z, material, sofaBack);
    const sofaRound = (
      w: number, h: number, d: number, radius: number,
      x: number, y: number, z: number, material: THREE.Material
    ) => {
      const item = roundBox(w, h, d, radius, x, y, z, material);
      scene.remove(item);
      sofaBack.add(item);
      return item;
    };
    sofaBox(2.30, 0.30, 1.22, -0.55, 0.36, -5.20, dark);
    sofaRound(2.32, 1.02, 0.24, 0.20, -0.55, 0.92, -5.77, sofaFabric);
    for (const x of [-1.56, 0.46]) {
      sofaRound(0.29, 0.88, 1.28, 0.14, x, 0.72, -5.20, sofaFabric);
    }
    for (const x of [-1.09, -0.01]) {
      sofaRound(1.00, 0.20, 0.90, 0.09, x, 0.65, -5.08, sofaFabric);
      sofaRound(1.00, 0.76, 0.19, 0.13, x, 1.09, -5.56, sofaFabric);
    }
    for (const x of [-1.22, 0.11]) {
      const cushion = sofaRound(0.50, 0.51, 0.16, 0.12, x, 1.00, -5.42, sofaAccent);
      cushion.rotation.z = x < -0.5 ? -0.16 : 0.16;
    }
    // MESA DE CENTRO · mármol negro, frente al sofá y sin invadir el paso.
    const marbleMap = canvas((ctx) => {
      ctx.fillStyle = "#111017"; ctx.fillRect(0, 0, 512, 512);
      for (let k = 0; k < 35; k++) {
        ctx.strokeStyle = k % 4 === 0 ? "rgba(224,226,240,.5)" : "rgba(168,167,188,.16)";
        ctx.lineWidth = k % 5 === 0 ? 1.7 : 0.65;
        ctx.beginPath();
        const x = (k * 119) % 512, y = (k * 61) % 512;
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + 32, y - 24, x + 80, y + 32, x + 135, y - 25);
        ctx.stroke();
      }
    });
    marbleMap.wrapS = THREE.RepeatWrapping;
    marbleMap.wrapT = THREE.RepeatWrapping;
    const tableTop = new THREE.MeshStandardMaterial({ map: marbleMap, roughness: 0.19, metalness: 0.16 });
    const tableMetal = mat("#101016", 0.3, 0.5);
    box(1.75, 0.095, 1.17, 2.08, 0.47, -1.20, tableTop);
    for (const x of [1.30, 2.86]) {
      for (const z of [-1.72, -0.68]) {
        box(0.042, 0.4, 0.042, x, 0.23, z, tableMetal);
      }
    }
    box(1.6, 0.035, 1.02, 2.08, 0.13, -1.20, tableMetal);

    // LAPTOP UNICA: una sola geometria y un solo video dentro del mismo grupo.
    // La cara externa metalica y el logo miran hacia la camara al entrar.
    const laptopGroup = new THREE.Group();
    laptopGroup.position.set(2.08, 0, -1.20); // sobre la mesa de centro
    laptopGroup.rotation.y = Math.PI / 2 + 0.55;
    scene.add(laptopGroup);

    const laptopDark = mat("#0b1020", 0.33, 0.12);
    const laptopMetal = mat("#8c9bae", 0.31, 0.52);
    box(1.26, 0.045, 0.79, 0, 0.555, 0, laptopMetal, laptopGroup);
    box(1.13, 0.011, 0.62, 0, 0.584, -0.025, laptopDark, laptopGroup);
    // Teclas RGB: la textura original se conserva sin otra tapa encima.
    const keyboardTexture = canvas((ctx) => {
      ctx.fillStyle = "#080c16";
      ctx.fillRect(0, 0, 1024, 512);
      const rows = [14, 14, 13, 12, 8];
      rows.forEach((count, row) => {
        const left = 36;
        const gap = 5;
        const cellW = (952 - gap * (count - 1)) / count;
        const top = 42 + row * 78;
        for (let col = 0; col < count; col++) {
          const x = left + col * (cellW + gap);
          const shade = isMobileViewport ? "#343b45" : col % 3 === 0 ? "#24dcff" : col % 3 === 1 ? "#4d86ff" : "#9eeaff";
          ctx.fillStyle = isMobileViewport ? "#171b22" : "rgba(13, 26, 45, .98)";
          ctx.fillRect(x, top, cellW, 62);
          ctx.strokeStyle = shade;
          ctx.lineWidth = 3;
          ctx.strokeRect(x + 2, top + 2, cellW - 4, 58);
          ctx.fillStyle = isMobileViewport ? "#77818c" : "#e2f8ff";
          ctx.font = "bold 23px monospace";
          ctx.fillText(row === 4 && col === 3 ? "SPACE" : "FX1234567890QWERTY"[(row * 3 + col) % 18], x + 9, top + 34);
        }
      });
    }, 1024, 512);
    const keyboardTop = new THREE.Mesh(
      new THREE.PlaneGeometry(1.08, 0.46),
      new THREE.MeshBasicMaterial({ map: keyboardTexture, toneMapped: false, side: THREE.DoubleSide })
    );
    keyboardTop.rotation.x = -Math.PI / 2;
    keyboardTop.position.set(0, 0.592, -0.11);
    laptopGroup.add(keyboardTop);

    box(0.27, 0.005, 0.13, 0, 0.595, 0.258, mat("#a4afc1", 0.24, 0.28), laptopGroup);
    const keyboardGlow = new THREE.PointLight("#54caff", isMobileViewport ? 0 : 2.8, 1.7);
    keyboardGlow.position.set(0, 0.78, 0);
    laptopGroup.add(keyboardGlow);

    // Exterior gris plateado con ligero brillo: no depende solo de la luz ambiental.
    const laptopLidBack = new THREE.MeshStandardMaterial({
      color: "#9caaba",
      metalness: 0.42,
      roughness: 0.37,
      emissive: "#526173",
      emissiveIntensity: 0.07,
    });
    const laptopLidSide = mat("#8d9bae", 0.28, 0.52);
    const laptopLid = new THREE.Mesh(
      new THREE.BoxGeometry(1.28, 0.83, 0.055),
      [laptopLidSide, laptopLidSide, laptopLidSide, laptopLidSide, laptopDark, laptopLidBack]
    );
    laptopLid.position.set(0, 1.0, -0.365);
    laptopGroup.add(laptopLid);

    // Logo USER FX sobre el lado EXTERIOR (-Z) de la misma tapa.
    const fxLogoTexture = new THREE.TextureLoader().load(
      "/assets/userfx-logo-sin.png",
      () => wakeRender.current?.(),
      undefined,
      () => console.warn("[CinematicTour] No se encontro /assets/userfx-logo-sin.png")
    );
    fxLogoTexture.colorSpace = THREE.SRGBColorSpace;
    const fxBackLogo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 0.44),
      new THREE.MeshBasicMaterial({
        map: fxLogoTexture, transparent: true, side: THREE.DoubleSide,
        depthWrite: false, toneMapped: false,
      })
    );
    fxBackLogo.position.set(0, 1.035, -0.401);
    fxBackLogo.rotation.y = Math.PI;
    laptopGroup.add(fxBackLogo);

    // UNICA pantalla: permanece en laptopGroup, delante de la tapa (+Z).
    const videoVersion = encodeURIComponent(process.env.NEXT_PUBLIC_FX_VIDEO_VERSION || "fx-20261105-refresh");
    const makeLaptopVideo = (src: string) => {
      const v = document.createElement("video");
      v.crossOrigin = "anonymous";
      v.src = `${src}?v=${videoVersion}`;
      v.muted = true;
      v.defaultMuted = true;
      v.autoplay = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = "auto";
      return v;
    };
    const laptopVideos: Record<LaptopMode, HTMLVideoElement> = {
      gallery: makeLaptopVideo(LAPTOP_VIDEOS.gallery),
      multimedia: makeLaptopVideo(LAPTOP_VIDEOS.multimedia),
    };
    // Modo inicial coherente con el progreso (deep-link): sin fundidos desde negro.
    let laptopMode: LaptopMode = target.current >= LAPTOP_MULTIMEDIA_AT ? "multimedia" : "gallery";
    // Use an origin-checked canvas rather than uploading the raw video directly.
    // Cross-origin or redirected media cannot poison the whole WebGL scene.
    const laptopCanvas = document.createElement("canvas");
    laptopCanvas.width = 512;
    laptopCanvas.height = 320;
    const laptopCtx = laptopCanvas.getContext("2d", { willReadFrequently: true });
    const laptopVideoTexture = new THREE.CanvasTexture(laptopCanvas);
    laptopVideoTexture.colorSpace = THREE.SRGBColorSpace;
    laptopVideoTexture.minFilter = THREE.LinearFilter;
    laptopVideoTexture.magFilter = THREE.LinearFilter;
    laptopVideoTexture.generateMipmaps = false;
    let unsafeLaptopVideo = false;
    // La comprobación de "tainted" (getImageData) basta hacerla UNA vez por vídeo.
    const verifiedLaptop = new Set<LaptopMode>();
    const updateLaptopVideo = () => {
      const laptopVideo = laptopVideos[laptopMode];
      if (!laptopCtx || unsafeLaptopVideo || laptopVideo.readyState < 2) return;
      try {
        laptopCtx.drawImage(laptopVideo, 0, 0, laptopCanvas.width, laptopCanvas.height);
        laptopCtx.getImageData(0, 0, 1, 1);
        verifiedLaptop.add(laptopMode);
        laptopVideoTexture.needsUpdate = true;
      } catch (error) {
        // Resetting dimensions restores origin-clean state after a tainted draw.
        unsafeLaptopVideo = true;
        laptopCanvas.width = 512;
        laptopCanvas.height = 320;
        laptopCtx.fillStyle = "#05080d";
        laptopCtx.fillRect(0, 0, 512, 320);
        laptopVideoTexture.needsUpdate = true;
        if (process.env.NODE_ENV !== "production") {
          console.warn("[CinematicTour] Laptop video is not origin-clean:", error);
        }
      }
    };
    const laptopDisplay = new THREE.Mesh(
      new THREE.PlaneGeometry(0.97, 0.65),
      new THREE.MeshBasicMaterial({
        map: laptopVideoTexture,
        toneMapped: false,
        side: THREE.DoubleSide,
      })
    );
    laptopDisplay.position.set(0, 0.97, -0.327);
    laptopDisplay.userData.fxDestination = "#/private-room/gallery";
    interactiveTargets.push(laptopDisplay);
    laptopGroup.add(laptopDisplay);
    // Los vídeos solo despiertan el render si las pantallas pueden verse.
    for (const [mode, video] of Object.entries(laptopVideos) as [LaptopMode, HTMLVideoElement][]) {
      video.addEventListener("loadeddata", wakeForScreens, { signal: abort.signal });
      if ("requestVideoFrameCallback" in video) {
        const refreshFrame = () => {
          if (abort.signal.aborted) return;
          if (mode === laptopMode) wakeForScreens();
          video.requestVideoFrameCallback(refreshFrame);
        };
        video.requestVideoFrameCallback(refreshFrame);
      }
      // Bucle 24/7 (el listener cubre navegadores que ignoran loop)
      video.addEventListener("ended", () => {
        video.currentTime = 0;
        void video.play().catch(() => {});
      }, { signal: abort.signal });
      void video.play().catch(() => {});
    }
    // Limpieza al desmontar la escena
    abort.signal.addEventListener("abort", () => {
      for (const video of Object.values(laptopVideos)) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
      laptopVideoTexture.dispose();
    }, { once: true });

    const softSurface = (
      w: number, d: number, x: number, y: number, z: number,
      material: THREE.Material, amplitude: number
    ) => {
      const geometry = new THREE.PlaneGeometry(w, d, 42, 52);
      const positions = geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        const px = positions.getX(i), pz = -positions.getY(i);
        const edge =
          Math.pow(Math.max(0, 1 - Math.abs(px) / (w * 0.5)), 0.35) *
          Math.pow(Math.max(0, 1 - Math.abs(pz) / (d * 0.5)), 0.3);
        const ripples =
          Math.sin(pz * 5.7 + px * 1.25) * 0.48 +
          Math.sin(px * 9.3 - pz * 2.4) * 0.24 +
          Math.sin(pz * 15.1 + px * 2) * 0.1;
        positions.setZ(i, amplitude * ripples * edge);
      }
      geometry.computeVertexNormals();
      geometry.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      return mesh;
    };
    const paddedShape = (
      width: number, height: number, depth: number,
      x: number, y: number, z: number, material: THREE.Material
    ) => {
      const geometry = new THREE.SphereGeometry(1, 24, 18);
      geometry.scale(width * 0.5, height * 0.5, depth * 0.5);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      return mesh;
    };
    const bedObjectsStart = scene.children.length;
    box(3.36, 0.31, 3.78, 2.85, 0.31, -1.03, black);
    box(3.32, 0.31, 3.7, 2.85, 0.53, -1.03, upholstery);
    roundBox(3.58, 2.04, 0.32, 0.24, 2.85, 1.54, -2.97, upholstery);
    const tuftGeometry = new THREE.PlaneGeometry(3.22, 1.68, 72, 42);
    const tuftPositions = tuftGeometry.attributes.position;
    for (let i = 0; i < tuftPositions.count; i++) {
      const x = tuftPositions.getX(i), y = tuftPositions.getY(i);
      let inset = 0;
      for (let row = 0; row < 4; row++) {
        const cy = -0.62 + row * 0.41;
        for (let column = 0; column < 7; column++) {
          const cx = -1.36 + column * 0.455 + (row % 2 ? 0.225 : 0);
          const dx = (x - cx) / 0.19, dy = (y - cy) / 0.19;
          inset += 0.052 * Math.exp(-1.45 * (dx * dx + dy * dy));
        }
      }
      const broadPuff = 0.014 * Math.cos(x * 13.8) * Math.cos(y * 15.2);
      tuftPositions.setZ(i, 0.035 + broadPuff - inset);
    }
    tuftGeometry.computeVertexNormals();
    const tuftedPanel = new THREE.Mesh(tuftGeometry, upholstery);
    tuftedPanel.position.set(2.85, 1.54, -2.783);
    scene.add(tuftedPanel);
    const buttonMaterial = mat("#0b0a0e", 0.85);
    const studGeometry = new THREE.SphereGeometry(0.009, 10, 8);
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < 7; column++) {
        const x = -1.36 + column * 0.455 + (row % 2 ? 0.225 : 0);
        if (Math.abs(x) > 1.55) continue;
        const stud = new THREE.Mesh(studGeometry, buttonMaterial);
        stud.position.set(2.85 + x, 1.54 - 0.62 + row * 0.41, -2.815);
        scene.add(stud);
      }
    }
    roundBox(3.24, 0.22, 3.6, 0.1, 2.85, 0.73, -0.99, mat("#11121b", 1));
    roundBox(3.23, 0.31, 3.05, 0.16, 2.85, 0.79, -0.51, duvet);
    softSurface(3.12, 2.95, 2.85, 0.952, -0.51, duvet, 0.014);
    for (const px of [2.13, 3.57]) {
      const pillow = paddedShape(1.27, 0.29, 0.78, px, 1.08, -2.18, upholstery);
      pillow.rotation.y = px < 3 ? -0.07 : 0.07;
      const seam = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.012, 6, 48), mat("#0a0a0e", 1));
      seam.scale.set(1.48, 0.55, 1);
      seam.position.set(px, 1.085, -2.18);
      seam.rotation.x = Math.PI / 2;
      scene.add(seam);
    }
    const bedGroup = new THREE.Group();
    // Cabecera junto a la pared derecha, cama atravesada hacia la TV y
    // uno de sus laterales pegado a la pared de la ventana (z = -6.95).
    bedGroup.position.set(2.73, 0, -4.87);
    bedGroup.rotation.y = -Math.PI / 2;
    scene.add(bedGroup);
    const bedItems = scene.children.slice(bedObjectsStart).filter((item) => item !== bedGroup);
    for (const item of bedItems) {
      scene.remove(item);
      bedGroup.add(item);
      item.position.x -= 2.85;
      item.position.z += 1.0;
    }

    const consoleWood = mat("#171619", 0.45, 0.08);
    box(0.68, 0.48, 3.1, -4.42, 0.3, -2.0, consoleWood);
    box(0.74, 0.055, 3.2, -4.42, 0.57, -2.0, mat("#25202b", 0.23, 0.12));
    for (const z of [-2.96, -2.03, -1.1]) {
      box(0.018, 0.32, 0.82, -4.072, 0.31, z, mat("#26212d", 0.55));
    }
    box(0.1, 1.76, 2.82, -4.66, 1.72, -2.0, black);

    // ── TV 16:9: video completo, sin recortes, con transición de fundido ──
    const tvCanvas = document.createElement("canvas");
    tvCanvas.width = 1280;
    tvCanvas.height = 720;
    const tvCtx = tvCanvas.getContext("2d", { willReadFrequently: true });
    const tvTexture = new THREE.CanvasTexture(tvCanvas);
    const unsafeTvVideos = new WeakSet<HTMLVideoElement>();
    const verifiedTvVideos = new WeakSet<HTMLVideoElement>();
    tvTexture.colorSpace = THREE.SRGBColorSpace;

    // Reproducción: se declara ANTES de crear los vídeos que la usan.
    const pendingTvPlayback = new WeakSet<HTMLVideoElement>();
    const blockedTvPlayback = new WeakSet<HTMLVideoElement>();
    const playTv = (video: HTMLVideoElement, userGesture = false) => {
      if (abort.signal.aborted || !video.paused || pendingTvPlayback.has(video)) return;
      if (blockedTvPlayback.has(video) && !userGesture) return;
      pendingTvPlayback.add(video);
      void video.play().then(() => {
        blockedTvPlayback.delete(video);
        wakeForScreens();
      }).catch((error: unknown) => {
        if ((error as Error)?.name !== "AbortError") {
          blockedTvPlayback.add(video);
          if (process.env.NODE_ENV !== "production") {
            console.warn("[CinematicTour] TV playback could not start:", error);
          }
        }
      }).finally(() => {
        pendingTvPlayback.delete(video);
        wakeForScreens();
      });
    };

    const makeVideo = (src: string) => {
      const video = document.createElement("video");
      video.crossOrigin = "anonymous";
      // Changing the media version invalidates stale browser/CDN video copies.
      video.src = `${src}?v=${videoVersion}`;
      video.muted = true;
      video.defaultMuted = true;
      video.autoplay = true;
      video.loop = true;
      video.playsInline = true;
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      // All TV sources stay buffered and loop independently.
      video.preload = "auto";
      for (const event of ["loadeddata", "canplay", "playing", "seeked", "waiting", "stalled", "suspend"]) {
        video.addEventListener(event, wakeForScreens, { signal: abort.signal });
      }
      if ("requestVideoFrameCallback" in video) {
        const onVideoFrame = () => {
          if (abort.signal.aborted) return;
          wakeForScreens();
          video.requestVideoFrameCallback(onVideoFrame);
        };
        video.requestVideoFrameCallback(onVideoFrame);
      }
      // Bucle 24/7: si el navegador ignora `loop`, se reinicia al terminar.
      video.addEventListener("ended", () => {
        video.currentTime = 0;
        playTv(video, true);
      }, { signal: abort.signal });
      video.addEventListener("error", () => {
        const code = video.error?.code;
        if (process.env.NODE_ENV !== "production") {
          console.warn("[CinematicTour] Video could not be decoded or loaded:", src, code);
        }
        wakeForScreens();
      }, { signal: abort.signal });
      return video;
    };
    const tvVideos: Record<TvMode, HTMLVideoElement> = {
      videocall: makeVideo("/assets/my-room/Fx-2026-08-ROOM.mp4"),
      stage: makeVideo("/assets/my-room/pasarella2.mp4"),
    };
    const tvMaterial = new THREE.MeshBasicMaterial({
      map: tvTexture, toneMapped: false, side: THREE.DoubleSide,
    });
    const tvFace = new THREE.Mesh(new THREE.PlaneGeometry(2.70, 1.51875), tvMaterial);
    const tvBezel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.82, 1.64),
      new THREE.MeshBasicMaterial({ color: "#05080d", toneMapped: false, side: THREE.DoubleSide })
    );
    tvBezel.position.set(-4.595, 1.72, -2.0);
    tvBezel.rotation.y = Math.PI / 2;
    scene.add(tvBezel);
    tvFace.position.set(-4.58, 1.72, -2.0);
    tvFace.rotation.y = Math.PI / 2;
    tvFace.userData.fxDestination = "fx:play-tv";
    interactiveTargets.push(tvFace);
    scene.add(tvFace);

    // ── Interfaz HTML DENTRO de las pantallas 3D (CSS3D, como henryheffernan.com) ──
    // El CSS3DRenderer trabaja en píxeles (1 unidad de mundo = 1 px) y nuestra escena
    // está en metros: la cámara CSS y los objetos CSS se escalan por CSS_K. El HTML se
    // dibuja ENCIMA del canvas con la misma cámara, así que queda pegado a la pantalla.
    // Solo se muestra en los pasos de bloqueo (cámara de frente a la pantalla): no hay
    // oclusión con otros objetos de la escena.
    const CSS_K = 1000;
    const cssScene = new THREE.Scene();
    const cssCamera = new THREE.PerspectiveCamera(frames[0].fov, 1, 0.08 * CSS_K, 70 * CSS_K);
    const cssRenderer = new CSS3DRenderer();
    cssRenderer.domElement.className = "ct-css3d";
    el.appendChild(cssRenderer.domElement);

    const makeScreenRig = (
      target: ScreenTarget, mesh: THREE.Mesh, planeW: number,
      designW: number, designH: number, k: number
    ) => {
      const hostEl = document.createElement("div");
      hostEl.className = `ct-screen ct-screen--${target}`;
      hostEl.style.width = `${designW}px`;
      hostEl.style.height = `${designH}px`;
      const object = new CSS3DObject(hostEl);
      // CSS3DObject fuerza pointer-events:auto: un hueco vacío taparía el canvas.
      // Solo los botones (pointer-events:auto en su CSS) deben capturar el ratón.
      hostEl.style.pointerEvents = "none";
      scene.updateMatrixWorld(true);
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      const scl = new THREE.Vector3();
      mesh.matrixWorld.decompose(pos, quat, scl);
      object.position.copy(pos).multiplyScalar(CSS_K);
      object.quaternion.copy(quat);
      object.scale.setScalar((planeW * CSS_K) / designW);
      object.visible = false;
      cssScene.add(object);
      return { target, mesh, host: hostEl, object, k };
    };
    // Tamaño de diseño (px) con la misma proporción que cada pantalla.
    const laptopRig = makeScreenRig("laptop", laptopDisplay, 0.97, 1024, 686, TUNING.zoomKLaptop);
    const tvRig = makeScreenRig("tv", tvFace, 2.70, 1280, 720, TUNING.zoomKTv);
    const rigs = [laptopRig, tvRig];
    const hostObserver = new MutationObserver(() => wakeRender.current?.());
    for (const rig of rigs) hostObserver.observe(rig.host, { childList: true, subtree: true });

    // Modo inicial coherente con el progreso (deep-link): sin fundido desde negro.
    let screenMode: TvMode = target.current >= TV_STAGE_AT ? "stage" : "videocall";
    let lastVideoMode: TvMode = screenMode;
    let lastFrameTime = 0;
    let lastAdvanceAt = 0;
    let streamRetryCount = 0;
    let lastTvDraw = -Infinity;
    if (screenMode !== "videocall") onModeChangeRef.current?.(screenMode);

    retryTvPlayback = () => {
      for (const video of Object.values(tvVideos)) {
        blockedTvPlayback.delete(video);
        if (video.paused) playTv(video, true);
      }
      for (const video of Object.values(laptopVideos)) if (video.paused) void video.play().catch(() => {});
    };
    const resumeTvOnGesture = () => {
      retryTvPlayback();
    };
    window.addEventListener("pointerdown", resumeTvOnGesture, { signal: abort.signal });
    window.addEventListener("keydown", resumeTvOnGesture, { signal: abort.signal });
    document.addEventListener("visibilitychange", () => {
      // Never deliberately pause the players. Browsers may throttle hidden tabs.
      if (!document.hidden) retryTvPlayback();
      wakeRender.current?.();
    }, { signal: abort.signal });
    for (const video of Object.values(tvVideos)) playTv(video);

    let transitionStart = -1;
    const previousFrame = document.createElement("canvas");
    previousFrame.width = 1280;
    previousFrame.height = 720;
    const previousCtx = previousFrame.getContext("2d");

    // HUD de cámara ESTÁTICO: se pinta una sola vez en su propia capa. Solo el
    // punto REC y el timecode cambian y se dibujan por frame (antes: todo, siempre).
    const hudLayer = document.createElement("canvas");
    hudLayer.width = 1280;
    hudLayer.height = 720;
    {
      const h = hudLayer.getContext("2d");
      if (h) {
        h.textBaseline = "middle";
        h.textAlign = "left";
        // Four white corner markers, matching the supplied camera reference.
        const corner = (x: number, y: number, dx: number, dy: number) => {
          h.beginPath();
          h.moveTo(x + dx * 96, y);
          h.lineTo(x, y);
          h.lineTo(x, y + dy * 98);
          h.stroke();
        };
        h.lineWidth = 7;
        h.lineCap = "round";
        h.lineJoin = "round";
        h.strokeStyle = "#fafafa";
        corner(142, 112, 1, 1);
        corner(1138, 112, -1, 1);
        corner(142, 563, 1, -1);
        corner(1138, 563, -1, -1);

        // REC pill
        h.fillStyle = "#ffffff";
        h.beginPath();
        h.roundRect(93, 32, 86, 46, 10);
        h.fill();
        h.fillStyle = "#25252a";
        h.font = "bold 32px monospace";
        h.fillText("REC", 105, 55);

        // Camera-control labels (decorativos)
        h.fillStyle = "#ffffff";
        h.font = "bold 29px monospace";
        h.fillText("FPS60", 896, 56);
        h.fillText("HD", 1030, 56);
        h.beginPath();
        h.roundRect(1098, 31, 62, 48, 9);
        h.fill();
        h.fillStyle = "#24242a";
        h.fillText("4K", 1107, 56);
        h.fillStyle = "#ffffff";
        h.fillText("8K", 1175, 56);

        // Center focus reticle.
        h.beginPath();
        h.moveTo(618, 333);
        h.lineTo(667, 333);
        h.moveTo(642, 307);
        h.lineTo(642, 369);
        h.strokeStyle = "rgba(255,255,255,0.95)";
        h.lineWidth = 3;
        h.stroke();

        // Bottom exposure labels and level markings.
        h.fillStyle = "#ffffff";
        h.font = "bold 30px monospace";
        h.fillText("ISO100", 84, 630);
        h.fillText("F3.5", 253, 630);
        h.lineWidth = 3;
        h.strokeStyle = "#ffffff";
        h.beginPath();
        for (let i = 0; i <= 40; i++) {
          const x = 467 + i * 8;
          const height = i % 5 === 0 ? 23 : i % 2 === 0 ? 16 : 9;
          h.moveTo(x, 635);
          h.lineTo(x, 635 - height);
        }
        h.stroke();
        h.beginPath();
        h.moveTo(626, 656);
        h.lineTo(640, 643);
        h.lineTo(654, 656);
        h.closePath();
        h.fill();

        h.font = "bold 28px monospace";
        h.fillText("L", 861, 631);
        h.fillText("R", 1055, 631);
        h.beginPath();
        for (let i = 0; i < 11; i++) {
          const xL = 894 + i * 12;
          const xR = 1087 + i * 12;
          h.moveTo(xL, 611);
          h.lineTo(xL, 633);
          h.moveTo(xR, 611);
          h.lineTo(xR, 633);
        }
        h.stroke();
      }
    }
    const padTime = (value: number) => String(value).padStart(2, "0");

    const drawTv = (now: number) => {
      if (!tvCtx) return;
      tvCtx.fillStyle = "#05080d";
      tvCtx.fillRect(0, 0, 1280, 720);
      const video = tvVideos[screenMode];
      if (!unsafeTvVideos.has(video) && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        try {
          const factor = Math.min(1280 / video.videoWidth, 720 / video.videoHeight);
          const w = video.videoWidth * factor;
          const h = video.videoHeight * factor;
          tvCtx.drawImage(video, (1280 - w) / 2, (720 - h) / 2, w, h);
          // drawImage can succeed while silently tainting the canvas.
          // Verify it (once per video) before Three.js ever calls texSubImage2D.
          if (!verifiedTvVideos.has(video)) {
            tvCtx.getImageData(0, 0, 1, 1);
            verifiedTvVideos.add(video);
          }
        } catch (error) {
          unsafeTvVideos.add(video);
          tvCanvas.width = 1280;
          tvCanvas.height = 720;
          tvCtx.fillStyle = "#05080d";
          tvCtx.fillRect(0, 0, 1280, 720);
          previousFrame.width = 1280;
          previousFrame.height = 720;
          transitionStart = -1;
          if (process.env.NODE_ENV !== "production") {
            console.warn("[CinematicTour] Skipping unsafe TV video frame:", error);
          }
        }
      }
      if (transitionStart >= 0 && previousCtx) {
        const alpha = Math.max(0, 1 - (now - transitionStart) / 450);
        if (alpha > 0) {
          tvCtx.globalAlpha = alpha;
          tvCtx.drawImage(previousFrame, 0, 0);
          tvCtx.globalAlpha = 1;
        } else transitionStart = -1;
      }
      // Camera-style HUD (decorativo): capa estática + parte dinámica.
      tvCtx.drawImage(hudLayer, 0, 0);
      tvCtx.save();
      const pulse = 0.7 + 0.3 * Math.sin(now * 0.005);
      const elapsed = Number.isFinite(video.currentTime) ? Math.floor(video.currentTime) : 0;
      const timer = `${padTime(Math.floor(elapsed / 3600))}:${padTime(Math.floor(elapsed / 60) % 60)}:${padTime(elapsed % 60)}`;
      tvCtx.beginPath();
      tvCtx.arc(70, 55, 12, 0, Math.PI * 2);
      tvCtx.fillStyle = `rgba(255, 62, 80, ${pulse})`;
      tvCtx.fill();
      tvCtx.textBaseline = "middle";
      tvCtx.textAlign = "left";
      tvCtx.fillStyle = "#ffffff";
      tvCtx.font = "bold 32px monospace";
      tvCtx.fillText(timer, 205, 56);
      tvCtx.restore();
      try {
        tvCtx.getImageData(0, 0, 1, 1);
      } catch (error) {
        unsafeTvVideos.add(video);
        tvCanvas.width = 1280;
        tvCanvas.height = 720;
        tvCtx.fillStyle = "#05080d";
        tvCtx.fillRect(0, 0, 1280, 720);
        transitionStart = -1;
        console.warn("[CinematicTour] Unsafe TV canvas reset:", error);
      }
      tvTexture.needsUpdate = true;
    };
    const updateTv = (p: number, now: number) => {
      const mode: TvMode = p >= TV_STAGE_AT ? "stage" : "videocall";
      if (screenMode !== mode) {
        if (previousCtx) {
          try {
            // The active TV canvas is verified as origin-clean above.
            previousCtx.drawImage(tvCanvas, 0, 0);
            previousCtx.getImageData(0, 0, 1, 1);
          } catch {
            previousFrame.width = 1280;
            previousFrame.height = 720;
          }
        }
        transitionStart = now;
        screenMode = mode;
        lastTvDraw = -Infinity; // redibujo inmediato al cambiar de vídeo
        onModeChangeRef.current?.(mode);
      }
      // Keep every TV clip playing, even when a different screen mode is visible.
      for (const video of Object.values(tvVideos)) {
        if (video.paused) playTv(video);
      }
      const activeVideo = tvVideos[screenMode];
      if (screenMode !== lastVideoMode) {
        lastVideoMode = screenMode;
        lastFrameTime = activeVideo.currentTime;
        lastAdvanceAt = now;
        streamRetryCount = 0;
      }
      if (screensOn && !document.hidden && activeVideo.readyState >= 2) {
        const advanced = Math.abs(activeVideo.currentTime - lastFrameTime) >= 0.06;
        if (advanced) {
          lastFrameTime = activeVideo.currentTime;
          lastAdvanceAt = now;
          streamRetryCount = 0;
        } else if (!activeVideo.paused && activeVideo.currentTime > 0 && now - lastAdvanceAt > 3500 && streamRetryCount < 2) {
          // Recover a stalled MP4 stream; never restart continuously.
          streamRetryCount += 1;
          lastAdvanceAt = now;
          activeVideo.pause();
          blockedTvPlayback.delete(activeVideo);
          playTv(activeVideo, true);
        }
      }
      // La TV solo se repinta cuando puede verse, y a ~30 fps.
      if (screensOn && now - lastTvDraw >= TUNING.tvDrawMs) {
        lastTvDraw = now;
        drawTv(now);
      }
    };
    abort.signal.addEventListener("abort", () => {
      for (const video of Object.values(tvVideos)) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
      tvTexture.dispose();
    }, { once: true });

    // La TV reproduce contenido visual; los clics corresponden al panel derecho.
    const tvFill = new THREE.PointLight("#003db6", 2.8, 4);
    tvFill.position.set(-3.9, 1.9, -2); scene.add(tvFill);
    // Luz de relleno del lateral izquierdo, dirigida a la TV sin blanquear las paredes.
    const leftRoomFill = new THREE.PointLight("#75dfff", 4.3, 7.5);
    leftRoomFill.position.set(-3.3, 2.6, 0.25); scene.add(leftRoomFill);
    const leftRoomBounce = new THREE.PointLight("#246aca", 2.6, 6.0);
    leftRoomBounce.position.set(-3.7, 1.45, -3.5); scene.add(leftRoomBounce);
    const leftFill = new THREE.PointLight("#33d9ff", 5.5, 8);
    leftFill.position.set(-7.2, 2.15, -1.4);
    scene.add(leftFill);
    const leftRim = new THREE.SpotLight("#1dcfff", 2.2, 11, Math.PI / 5, 0.45, 1.15);
    leftRim.position.set(-8.1, 3.0, -0.5);
    leftRim.target.position.set(-4.6, 1.7, -2.0);
    scene.add(leftRim);
    scene.add(leftRim.target);

    // Cuadro detrás de la cama: corona completa, centrada y con margen negro.
    // Composición vertical 2:3; no estirar ni recortar la imagen original.
    const crownTexture = canvas((ctx) => {
      ctx.fillStyle = "#02040a";
      ctx.fillRect(0, 0, 640, 960);
    }, 640, 960);
    const crownPoster = new THREE.MeshBasicMaterial({
      map: crownTexture, side: THREE.DoubleSide, toneMapped: false,
    });
    const crownImage = new Image();
    crownImage.crossOrigin = "anonymous";
    crownImage.onload = () => {
      if (abort.signal.aborted || !crownImage.naturalWidth || !crownImage.naturalHeight) return;
      const board = crownTexture.image as HTMLCanvasElement;
      const ctx = board.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#02040a";
      ctx.fillRect(0, 0, board.width, board.height);
      const maxWidth = board.width * 0.78;
      const maxHeight = board.height * 0.70;
      const scale = Math.min(maxWidth / crownImage.naturalWidth, maxHeight / crownImage.naturalHeight);
      const w = crownImage.naturalWidth * scale;
      const h = crownImage.naturalHeight * scale;
      ctx.drawImage(crownImage, (board.width - w) / 2, (board.height - h) / 2, w, h);
      crownTexture.needsUpdate = true;
      wakeRender.current?.();
    };
    crownImage.src = "/assets/my-room/crownCyan.png";
    pic(4.87, 2.65, -3.22, -Math.PI / 2, crownPoster, 1.6, 2.4);
    const neonPink = new THREE.PointLight("#2b66a8", 7, 3.9);
    neonPink.position.set(4.14, 2.85, -3.2); scene.add(neonPink);
    const neonBlue = new THREE.PointLight("#003db6", 5, 3.9);
    neonBlue.position.set(4.23, 2.24, -3.4); scene.add(neonBlue);

    for (const [x, z] of [[1.12, -2.48], [4.51, -2.45]]) {
      box(0.48, 0.58, 0.54, x, 0.33, z, mat("#1f1921", 0.45));
      if (x === 1.12 || isMobileViewport) continue; // Mobile-only: remove the white desk orb.
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 20, 14),
        new THREE.MeshStandardMaterial({ color: "#fff1da", emissive: "#aa0a0a", emissiveIntensity: 2.2 })
      );
      globe.position.set(x, 0.76, z); scene.add(globe);
      const light = new THREE.PointLight("#186370", 6, 3.5);
      light.position.copy(globe.position); scene.add(light);
    }
    const redAccent = new THREE.PointLight("#003db6", 7, 5);
    redAccent.position.set(3.85, 1.68, -2.6); scene.add(redAccent);
    const coolAccent = new THREE.PointLight("#356bdb", 5, 5);
    coolAccent.position.set(-2.9, 2.2, -4.15); scene.add(coolAccent);
    const sofaFill = new THREE.PointLight("#f3dae7", 12, 5.2);
    sofaFill.position.set(-1.0, 2.5, -4.65); scene.add(sofaFill);

    // Modelos GLB de alta calidad (opcionales): añade el nombre a enabledModelSlots para activarlos.
    const modelLoader = new GLTFLoader();
    const modelSlots = [
      { name: "bed", file: "/assets/my-room/bed.glb", pos: [2.73, 0, -4.87], size: [3.9, 2.55, 3.6] },
      { name: "sofa", file: "/assets/my-room/sofa.glb", pos: [4.20, 0, -1.20], size: [1.8, 1.65, 2.4] },
      { name: "mirror", file: "/assets/my-room/mirror.glb", pos: [-4.53, 0, -3.35], size: [1.3, 3, 0.4] },
    ] as const;
    const loadHighDetailModel = (
      file: string, position: readonly number[], bounds: readonly number[]
    ) => {
      fetch(file, { method: "HEAD", signal: abort.signal })
        .then((response) => {
          if (!response.ok || abort.signal.aborted) return;
          modelLoader.load(
            file,
            (gltf) => {
              if (abort.signal.aborted) return;
              const object = gltf.scene;
              object.updateMatrixWorld(true);
              const cube = new THREE.Box3().setFromObject(object);
              const cur = new THREE.Vector3();
              cube.getSize(cur);
              if (cur.x <= 0 || cur.y <= 0 || cur.z <= 0) return;
              const factor = Math.min(bounds[0] / cur.x, bounds[1] / cur.y, bounds[2] / cur.z);
              object.scale.multiplyScalar(factor);
              object.updateMatrixWorld(true);
              const aligned = new THREE.Box3().setFromObject(object);
              const center = new THREE.Vector3();
              aligned.getCenter(center);
              object.position.set(
                position[0] - center.x,
                position[1] - aligned.min.y,
                position[2] - center.z
              );
              scene.add(object);
              wakeRender.current?.();
            },
            undefined,
            () => {}
          );
        })
        .catch(() => {});
    };
    const enabledModelSlots: readonly string[] = [];
    for (const slot of modelSlots) {
      if (enabledModelSlots.includes(slot.name)) loadHighDetailModel(slot.file, slot.pos, slot.size);
    }

    // ── Estado de cámara ──
    let firstFrameRendered = false;
    const position = frames[0].p.clone();
    const look = frames[0].l.clone();
    const lookSmooth = frames[0].l.clone();
    const camFwd = new THREE.Vector3();
    const camRight = new THREE.Vector3();
    const camUp = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);

    const resize = () => {
      const w = el.clientWidth || window.innerWidth;
      const h = el.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      cssRenderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      wakeRender.current?.();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(el);
    window.addEventListener("resize", resize);

    // Arranque coherente: si el componente monta con progreso ≠ 0 (deep-link,
    // restauración de scroll), la cámara nace YA en su pose en lugar de viajar
    // desde el pasillo hasta la habitación.
    current.current = clamp(target.current);
    const u0 = timeToU(current.current);
    samplePath(u0, 0, position, look);
    lookSmooth.copy(look);
    fovSmooth.current = fovAt(u0);
    uPrev.current = u0;
    camera.position.copy(position);
    camera.lookAt(lookSmooth);
    camera.fov = fovSmooth.current;
    camera.updateProjectionMatrix();
    screensOn = current.current >= SCREENS_ON_FROM;
    interactionsOn = screensOn;

    // ── Loop de render bajo demanda ──
    // El loop queda vivo mientras: hay scroll en curso, la mirada aún se está
    // asentando, hay vídeo EN PANTALLA (solo si las pantallas pueden verse) o la
    // respiración del stop es visible (life > 0). Fuera de eso, se apaga.
    // Si lo único que lo mantiene vivo es el vídeo, se limita a ~30 fps.
    let lastHitAt = -Infinity;     // última vez que el cursor estuvo sobre la pantalla
    let wantZoom = false;          // objetivo del zoom (con histéresis)
    let zoomRig = tvRig;           // pantalla sobre la que se hace zoom
    let cssWasVisible = false;
    let raf = 0;
    let last = performance.now();
    let lastRenderAt = 0;
    let idleVideoOnly = false;
    const tick = (now: number) => {
      raf = 0;
      if (idleVideoOnly && now - lastRenderAt < TUNING.idleFrameMs) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = THREE.MathUtils.clamp((now - last) / 1000, 1e-4, 0.05);
      last = now;
      clock.current += dt;
      // Logo del pasillo: flotación y giro lento (solo mientras el pasillo está cerca).
      if (wallLogo && !reducedMotion) {
        const T = clock.current;
        wallLogo.rotation.y = -Math.PI / 2 + Math.sin(T * 0.55) * 0.09;
        wallLogo.position.y = LOGO_Y + Math.sin(T * 0.9) * 0.01;
      }

      // 1) PROGRESO — muelle con memoria de velocidad + aceleración adaptativa.
      //    Salto pequeño → llegada elegante; salto grande → alcanza antes
      //    sin perder el ease-out de llegada.
      const gap = target.current - current.current;
      const dist = Math.abs(gap);
      const smoothTime = reducedMotion ? TUNING.smoothTimeReduced : TUNING.smoothTime;
      const maxSpeed = reducedMotion ? 5 : Math.min(TUNING.maxSpeed, TUNING.baseSpeed + dist * TUNING.catchUp);
      const before = current.current;
      let next = smoothDamp(before, target.current, progressVel.current, smoothTime, maxSpeed, dt);
      // Red de seguridad coherente: si llegara a actuar, también ajusta la velocidad
      // acumulada para no dejar al muelle con una inercia que ya no se cumple.
      const capStep = Math.max(TUNING.speedCap, maxSpeed) * dt;
      const step = THREE.MathUtils.clamp(next - before, -capStep, capStep);
      if (step !== next - before) progressVel.current.v = step / dt;
      next = before + step;
      current.current = next;
      const scrollSettled = dist < 0.0004 && Math.abs(progressVel.current.v) < 0.003;
      if (scrollSettled) {
        current.current = target.current;
        progressVel.current.v = 0;
      }

      // Visibilidad de pantallas / interacción según dónde está la cámara.
      screensOn = current.current >= SCREENS_ON_FROM;
      interactionsOn = screensOn;
      if (!interactionsOn && renderer.domElement.style.cursor) renderer.domElement.style.cursor = "";

      // Pantalla activa = la que tiene interfaz HTML montada (RoomIntro la monta solo
      // en los pasos de bloqueo).
      const activeRig = laptopRig.host.childElementCount > 0 ? laptopRig
        : tvRig.host.childElementCount > 0 ? tvRig : null;
      screenUiActive = activeRig !== null && screensOn;
      if (activeRig) zoomRig = activeRig;
      // Scrolling away or switching to TV releases focus automatically.
      if (!scrollSettled || activeRig !== laptopRig || lockLife.current < 0.4) {
        laptopFocusRef.current = false;
      }
      if (focusExitRef.current) focusExitRef.current.hidden = !laptopFocusRef.current;

      // 2) RUTA — anticipación de la mirada proporcional a la velocidad.
      const u = timeToU(current.current);
      const rawUSpeed = (u - uPrev.current) / dt;
      uPrev.current = u;
      uSpeed.current = damp(uSpeed.current, scrollSettled ? 0 : rawUSpeed, 7, dt);
      const lead = THREE.MathUtils.clamp(
        uSpeed.current * TUNING.lookAhead,
        -TUNING.lookAheadMax,
        TUNING.lookAheadMax
      );
      let fov = fovAt(u) + Math.min(TUNING.fovKickMax, Math.abs(uSpeed.current) * TUNING.fovKick);
      samplePath(u, lead, position, look);

      // 2b) ZOOM A LA PANTALLA (estilo henryheffernan.com)
      //     Cursor sobre la pantalla → la cámara se acerca y se FIJA. Al salir (con un
      //     pequeño retardo para que no parpadee) vuelve a su sitio. En táctil no hay
      //     hover: en los pasos de bloqueo se acerca sola.
      let hit = false;
      if (activeRig && screenUiActive && lockLife.current > 0.55) {
        if (coarsePointer) {
          hit = true;
        } else if (pointerInside) {
          pickRay.setFromCamera(pickPointer, camera);
          hit = pickRay.intersectObject(activeRig.mesh, false).length > 0;
        }
      }
      if (hit || laptopFocusRef.current) {
        lastHitAt = now;
        wantZoom = true;
      } else if (wantZoom && (!activeRig || lockLife.current <= 0.55 || now - lastHitAt > TUNING.zoomLeaveDelayMs)) {
        wantZoom = false;
      }
      const zoomTarget = wantZoom ? 1 : 0;
      zoom.current = smoothDamp(
        zoom.current, zoomTarget, zoomVel.current,
        reducedMotion ? 0.05 : wantZoom ? TUNING.zoomInTime : TUNING.zoomOutTime, 10, dt
      );
      if (Math.abs(zoom.current - zoomTarget) < 0.0005 && Math.abs(zoomVel.current.v) < 0.003) {
        zoom.current = zoomTarget;
        zoomVel.current.v = 0;
      }
      if (zoom.current > 0.0005) {
        // Acerca la cámara a la pantalla a lo largo de su eje de visión. En vertical
        // (retrato) la pantalla ya llena el ancho: no se acerca más.
        const kEff = camera.aspect < 1 ? 1 : zoomRig.k;
        position.sub(look).multiplyScalar(1 - zoom.current * (1 - kEff)).add(look);
      }

      // 3) VIDA EN LOS STOPS — respiración + parallax del puntero.
      //    Solo cuando el scroll está parado sobre un stop (stopEnvelope ≈ 1)
      //    y se desvanece a cero en cuanto se vuelve a mover.
      const lifeTarget = reducedMotion ? 0 : scrollSettled ? stopEnvelope(current.current) : 0;
      life.current = damp(life.current, lifeTarget, TUNING.fadeIn, dt);
      pointer.current.x = damp(pointer.current.x, pointerTarget.current.x, 4, dt);
      pointer.current.y = damp(pointer.current.y, pointerTarget.current.y, 4, dt);
      // Tambaleo (solo pasos de bloqueo): la cámara RODEA la pantalla siguiendo al
      // cursor, con inercia (posición lenta, mirada algo más ágil). Una vez fijada en
      // la pantalla (zoom=1) solo queda una fracción (wobbleFixed).
      const lockRaw = scrollSettled ? lockEnvelope(current.current) : 0;
      lockLife.current = damp(lockLife.current, lockRaw, TUNING.fadeIn, dt);
      wobPos.current.x = damp(wobPos.current.x, pointerTarget.current.x, TUNING.wobblePosLambda, dt);
      wobPos.current.y = damp(wobPos.current.y, pointerTarget.current.y, TUNING.wobblePosLambda, dt);
      wobLook.current.x = damp(wobLook.current.x, pointerTarget.current.x, TUNING.wobbleLookLambda, dt);
      wobLook.current.y = damp(wobLook.current.y, pointerTarget.current.y, TUNING.wobbleLookLambda, dt);
      const wobbleEnv = reducedMotion ? 0 : lockLife.current * (1 - (1 - TUNING.wobbleFixed) * zoom.current);
      const wobbling = wobbleEnv > 0.0015;
      const alive = life.current > 0.0015;
      if (alive || wobbling) {
        camFwd.subVectors(look, position).normalize();
        camRight.crossVectors(camFwd, worldUp).normalize();
        camUp.crossVectors(camRight, camFwd);
      }
      if (alive) {
        const T = clock.current;
        const b = life.current;
        // En los pasos de bloqueo manda el tambaleo: el parallax suave se apaga.
        const par = 1 - Math.min(1, lockLife.current);
        position
          .addScaledVector(camRight, Math.sin(T * 0.9) * TUNING.breathSide * b)
          .addScaledVector(camUp, Math.sin(T * 1.7 + 1.3) * TUNING.breathUp * b);
        look
          .addScaledVector(camRight, (Math.sin(T * 0.63 + 0.6) * TUNING.lookSway + pointer.current.x * TUNING.parallax * par) * b)
          .addScaledVector(camUp, (Math.sin(T * 0.81) * TUNING.lookSway * 0.6 - pointer.current.y * TUNING.parallax * 0.6 * par) * b);
      }
      if (wobbling) {
        position
          .addScaledVector(camRight, wobPos.current.x * TUNING.wobblePosX * wobbleEnv)
          .addScaledVector(camUp, -wobPos.current.y * TUNING.wobblePosY * wobbleEnv);
        look
          .addScaledVector(camRight, wobLook.current.x * TUNING.wobbleLookX * wobbleEnv)
          .addScaledVector(camUp, -wobLook.current.y * TUNING.wobbleLookY * wobbleEnv);
      }
      lookSmooth.lerp(look, 1 - Math.exp(-12 * dt));
      camera.position.copy(position);
      camera.lookAt(lookSmooth);
      if (alive) {
        // Micro-roll sincronizado con la respiración (~0.15°): da vida sin marear.
        camera.rotateZ((Math.sin(clock.current * 0.47) * TUNING.roll + pointer.current.x * 0.004) * life.current);
      }

      // Mobile: fit both screens and their bezels, with breathing room.
      let mobileFit = 0;
      if (isMobileViewport && camera.aspect < 1 && activeRig && screenUiActive) {
        camera.updateMatrixWorld(true);
        let tangent = 0;
        const halfW = activeRig === laptopRig ? 0.53 : 1.43;
        const halfH = activeRig === laptopRig ? 0.37 : 0.84;
        for (const x of [-halfW, halfW]) for (const y of [-halfH, halfH]) {
          const corner = camera.worldToLocal(activeRig.mesh.localToWorld(new THREE.Vector3(x, y, 0)));
          const depth = Math.max(0.08, -corner.z);
          tangent = Math.max(tangent, Math.abs(corner.x) / (depth * camera.aspect * 0.82), Math.abs(corner.y) / (depth * 0.82));
        }
        mobileFit = THREE.MathUtils.radToDeg(2 * Math.atan(tangent));
        fov = Math.max(fov, mobileFit);
      }
      // 4) FOV — suavizado (sin saltos al mezclar ángulos ni al frenar).
      fovSmooth.current = Math.max(mobileFit, damp(fovSmooth.current, fov, 9, dt));
      if (Math.abs(camera.fov - fovSmooth.current) > 0.004) {
        camera.fov = fovSmooth.current;
        camera.updateProjectionMatrix();
      }

      // 5) PANTALLAS
      const wantLaptop: LaptopMode = current.current >= LAPTOP_MULTIMEDIA_AT ? "multimedia" : "gallery";
      if (wantLaptop !== laptopMode) laptopMode = wantLaptop;
      if (screensOn) updateLaptopVideo();
      updateTv(current.current, now);

      renderer.render(scene, camera);
      if (!firstFrameRendered && !abort.signal.aborted) {
        firstFrameRendered = true;
        onSceneReadyRef.current?.();
      }

      // 6) INTERFAZ CSS3D — misma cámara, en unidades de píxel (×CSS_K).
      //    Solo se dibuja mientras hay contenido montado en alguna pantalla.
      for (const rig of rigs) rig.object.visible = screensOn && rig.host.childElementCount > 0;
      const cssVisible = rigs.some((rig) => rig.object.visible);
      if (cssVisible || cssWasVisible) {
        cssCamera.position.copy(camera.position).multiplyScalar(CSS_K);
        cssCamera.quaternion.copy(camera.quaternion);
        cssCamera.fov = camera.fov;
        cssCamera.aspect = camera.aspect;
        cssCamera.updateProjectionMatrix();
        cssRenderer.render(cssScene, cssCamera);
      }
      cssWasVisible = cssVisible;
      lastRenderAt = now;

      const lookSettled = lookSmooth.distanceToSquared(look) < 1e-6;
      const videoPlaying =
        screensOn && (
          Object.values(tvVideos).some((video) => !video.paused) ||
          Object.values(laptopVideos).some((video) => !video.paused)
        );
      const zoomSettled = Math.abs(zoom.current - zoomTarget) < 0.0008 && Math.abs(zoomVel.current.v) < 0.004;
      const wobbleSettled = !wobbling || (
        Math.abs(wobPos.current.x - pointerTarget.current.x) + Math.abs(wobPos.current.y - pointerTarget.current.y) +
        Math.abs(wobLook.current.x - pointerTarget.current.x) + Math.abs(wobLook.current.y - pointerTarget.current.y)
      ) < 0.004;
      const needsLive = !scrollSettled || !lookSettled || life.current > 0.002 ||
        !zoomSettled || !wobbleSettled || (wantZoom && !hit);
      const logoAnimating = !!wallLogo && !reducedMotion && current.current < SCREENS_ON_FROM;
      idleVideoOnly = !needsLive && !logoAnimating && (videoPlaying || transitionStart >= 0);
      if (needsLive || videoPlaying || transitionStart >= 0 || logoAnimating) {
        raf = requestAnimationFrame(tick);
      }
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    wakeRender.current = wake;
    wake();
    // Expone los contenedores a React para montar la interfaz con portales.
    setHosts({ laptop: laptopRig.host, tv: tvRig.host });

    return () => {
      abort.abort();
      wakeRender.current = null;
      if (raf) cancelAnimationFrame(raf);
      mql?.removeEventListener?.("change", onReducedMotionChange);
      window.removeEventListener("resize", resize);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("click", onInteractiveClick);
      window.removeEventListener("pointermove", onWindowMove);
      document.documentElement.removeEventListener("mouseleave", onDocLeave);
      laptopFocusRef.current = false;
      hostObserver.disconnect();
      if (cssRenderer.domElement.parentNode === el) el.removeChild(cssRenderer.domElement);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      const textureKeys = ["map", "normalMap", "emissiveMap", "roughnessMap", "metalnessMap"] as const;
      scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        node.geometry.dispose();
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        for (const material of materials) {
          for (const key of textureKeys) {
            const tex = (material as THREE.MeshStandardMaterial)[key];
            if (tex) tex.dispose();
          }
          material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div ref={host} className="cinematic-tour" role="img" aria-label="Recorrido 3D por la habitación de USER FX">
      <div className="fx-welcome-restored" aria-hidden={progress >= 0.18} style={{ ...({ position: "absolute", inset: 0, zIndex: 12, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "clamp(10px, 2vh, 22px)", padding: "clamp(20px, 5vw, 72px)", boxSizing: "border-box", textAlign: "center", pointerEvents: "none", opacity: 1, visibility: progress >= 0.18 ? "hidden" : "visible", transition: "opacity 0.35s ease", }), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "clamp(2px, 0.6vh, 8px)", padding: "clamp(12px, 2vh, 24px) clamp(16px, 4vw, 60px)", paddingTop: "clamp(96px, 14vh, 140px)", width: "100%", maxWidth: "100%", overflow: "hidden", textAlign: "center", boxSizing: "border-box", opacity: 1 }} >
        <div style={{ ...({ opacity: fxStagedFade(progress, 0.49, 0.72), fontFamily: '"Orbitron", system-ui, sans-serif', letterSpacing: ".32em", fontSize: "clamp(14px, 2vw, 24px)", fontWeight: 700, color: "#e8f4ff", textShadow: "0 2px 15px #000" }), fontSize: "clamp(14px, 1.7vw, 24px)", fontWeight: 700, letterSpacing: "0.28em", lineHeight: 1, marginBottom: "-0.1em", transform: `translate(${COVER_POSITION.USER_FX.x}px, ${COVER_POSITION.USER_FX.y}px)`, whiteSpace: "nowrap", opacity: fxCoverStep(progress, 0.62, 0.79), transition: "none" }}>
          USER FX
        </div>
        <h1 className="ct-cover-title" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", alignItems: "center", justifyItems: "center", width: "100%", maxWidth: "100%", margin: 0, fontSize: "clamp(36px, min(6.8vw, 11vh), 104px)", lineHeight: 1, letterSpacing: "-0.035em", textAlign: "center", transform: "none" }}>
          {progress < 0.18 * 0.44 ? (
            <span className="ct-chrome" style={{ gridArea: "1 / 1", display: "block", width: "auto", maxWidth: "100%", lineHeight: 1, whiteSpace: "nowrap", opacity: fxCoverStep(progress, 0.24, 0.44), transform: `translate(${COVER_POSITION.WELCOME.x}px, ${COVER_POSITION.WELCOME.y}px)`, transition: "none" }}>
              WELCOME
            </span>
          ) : (
            <span className="ct-blue" style={{ gridArea: "1 / 1", display: "block", width: "auto", maxWidth: "100%", fontSize: "clamp(16px, min(3.3vw, 4.5vh), 50px)", lineHeight: 1, whiteSpace: "nowrap", opacity: fxCoverReveal(progress, 0.44, 0.57) * fxCoverStep(progress, 0.82, 1.00), transform: `translate(${COVER_POSITION.PRIVATE_WORLD.x}px, ${COVER_POSITION.PRIVATE_WORLD.y}px)`, transition: "none" }}>
              PRIVATE WORLD
            </span>
          )}
        </h1>
        {/* Corona en 3D (.glb). Su tamaño depende del ancho Y del alto de la ventana para que todo el bloque quepa. */}
        <FxGlbIcon
          src="/assets/logos.glb/iconCorona.glb"
          className="fx-welcome-rose-icon"
          interactive
          paused={progress >= 0.18}
          style={{
            display: "block",
            width: "clamp(230px, 30vw, 350px)",
            maxWidth: "72vw",
            alignSelf: "center",
            opacity: fxCoverStep(progress, 0.75, 0.97),
            marginTop: "0", transform: `translate(${COVER_POSITION.CROWN.x}px, ${COVER_POSITION.CROWN.y}px)`,
            scale: 1 - 0.08 * fxCoverReveal(progress, 0.73, 0.96),
            filter: `drop-shadow(0 5px 14px rgba(0, 0, 0, 0.4)) blur(${(1.8 * fxCoverReveal(progress, 0.73, 0.96)).toFixed(2)}px)`,
            pointerEvents: "auto",
          }}
        />
        <div className="fx-cover-scroll-hint" style={{ ...({ opacity: 0.5 * fxStagedFade(progress, 0.00, 0.20), fontFamily: '"Orbitron", system-ui, sans-serif', fontSize: "clamp(11px, 1.2vw, 16px)", letterSpacing: ".2em", fontWeight: 700, color: "#c6e6f7", textShadow: "0 2px 12px #000", marginTop: "clamp(18px, 4vh, 44px)" }), marginTop: "clamp(4px, 1vh, 12px)", fontSize: "15px", lineHeight: 1.4, whiteSpace: "nowrap", letterSpacing: "0.16em", opacity: fxCoverStep(progress, 0.00, 0.24), transform: `translate(${COVER_POSITION.SCROLL.x}px, ${COVER_POSITION.SCROLL.y}px)`, transition: "none" }}>
          <span className="fx-cover-scroll-pulse">
SCROLL DOWN TO ENTER
</span>
          <span className="fx-cover-mobile-swipe" aria-hidden="true">
            <i className="fx-swipe-contact" />
            <svg viewBox="0 0 34 46" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 22V8a3 3 0 0 1 6 0v16l2-3a3 3 0 0 1 5 3l-2 10c-1 5-5 8-11 8h-3c-4 0-7-2-9-5l-5-8a3 3 0 0 1 5-3l6 5V17a3 3 0 0 1 6 0" />
              <path d="M13 7l4-4 4 4" opacity=".8" />
            </svg>
          </span>
        </div>
      </div>

      {/* La interfaz de cada pantalla vive dentro del 3D (CSS3D); React la monta con portales. */}
      {hosts.laptop && laptopScreen ? createPortal(laptopScreen, hosts.laptop) : null}
      {hosts.tv && tvScreen ? createPortal(tvScreen, hosts.tv) : null}
      <button ref={focusExitRef} type="button" className="ct-focus-exit" hidden onClick={() => { laptopFocusRef.current = false; wakeRender.current?.(); }} aria-label="Exit laptop screen focus">
        BACK TO ROOM · ESC
      </button>
    </div>
  );
}