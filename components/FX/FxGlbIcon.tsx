"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent, KeyboardEvent as ReactKeyboardEvent } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

type Props = {
  /** Ruta del .glb dentro de /public, por ejemplo "/assets/rosaIcon.glb" */
  src: string;
  className?: string;
  /** Se aplica al contenedor (width, opacity, margin, filter, etc.). */
  style?: CSSProperties;
  /** Proporción del lienzo. Un <img> con height:auto la toma de la imagen; aquí hay que indicarla. */
  aspectRatio?: string;
  /** Balanceo suave en Y. Se desactiva solo si el sistema pide menos movimiento. */
  sway?: boolean;
  /** Amplitud del balanceo en radianes. */
  swayAmount?: number;
  /** Si es true no se renderiza (útil cuando el icono ya está invisible por opacity/visibility). */
  paused?: boolean;
  /** Allow visitors to rotate the real 3D model using mouse, touch or keyboard. */
  interactive?: boolean;
  /** Normalized scroll through the welcome scene only. */
  coverProgress?: number;
};

// Péndulo de la portada. Los ángulos y sus velocidades se expresan en radianes y rad/s.
function stepPendant(angle: number, speed: number, goal: number, dt: number) {
  // Solución amortiguada para que el balanceo tenga el mismo ritmo a 30, 60 y 120 Hz.
  const decay = 2.25;
  const frequency = 3.6;
  const offset = angle - goal;
  const attenuation = Math.exp(-decay * dt);
  const cos = Math.cos(frequency * dt);
  const sin = Math.sin(frequency * dt) / frequency;
  return {
    angle: goal + attenuation * (offset * cos + (speed + decay * offset) * sin),
    speed: attenuation * (speed * cos - (decay * speed + (frequency ** 2 + decay ** 2) * offset) * sin),
  };
}

export default function FxGlbIcon({
  src: requestedSrc,
  className,
  style,
  aspectRatio = "1 / 1",
  sway = true,
  swayAmount = 0.45,
  paused = false,
  interactive = false,
  coverProgress,
}: Props) {
  const coverMotion = coverProgress !== undefined;
  const progressRef = useRef(0);
  progressRef.current = coverProgress ?? 0;
  const isCrown = requestedSrc === "/assets/logos.glb/fx-midnight.glb";
  const src = requestedSrc;
  const mountRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const spinRef = useRef({
    pointerId: null as number | null,
    lastX: 0,
    lastY: 0,
    yaw: 0,
    pitch: 0,
    velocityYaw: 0,
    velocityPitch: 0,
  });

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive || (event.pointerType === "mouse" && event.button !== 0)) return;
    const spin = spinRef.current;
    if (spin.pointerId !== null) return;
    spin.pointerId = event.pointerId;
    spin.lastX = event.clientX;
    spin.lastY = event.clientY;
    spin.velocityYaw = 0;
    spin.velocityPitch = 0;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
    event.stopPropagation();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const spin = spinRef.current;
    if (!interactive || spin.pointerId !== event.pointerId) return;
    const dx = event.clientX - spin.lastX;
    const dy = event.clientY - spin.lastY;
    spin.lastX = event.clientX;
    spin.lastY = event.clientY;
    spin.yaw += dx * 0.014;
    spin.pitch = THREE.MathUtils.clamp(spin.pitch + dy * 0.008, -0.72, 0.72);
    spin.velocityYaw = dx * 0.010;
    spin.velocityPitch = dy * 0.004;
    event.preventDefault();
    event.stopPropagation();
  };

  const finishPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const spin = spinRef.current;
    if (spin.pointerId !== event.pointerId) return;
    spin.pointerId = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    event.stopPropagation();
  };

  const handleKeyboard = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const spin = spinRef.current;
    switch (event.key) {
      case "ArrowLeft": spin.yaw -= 0.25; break;
      case "ArrowRight": spin.yaw += 0.25; break;
      case "ArrowUp": spin.pitch = THREE.MathUtils.clamp(spin.pitch - 0.20, -0.72, 0.72); break;
      case "ArrowDown": spin.pitch = THREE.MathUtils.clamp(spin.pitch + 0.20, -0.72, 0.72); break;
      case "Home": spin.yaw = 0; spin.pitch = 0; break;
      default: return;
    }
    spin.velocityYaw = 0;
    spin.velocityPitch = 0;
    event.preventDefault();
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let raf = 0;
    let visible = true;
    let model: THREE.Group | null = null;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    mount.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight("#ffffff", 2.2));
    const key = new THREE.DirectionalLight("#ffffff", 3);
    key.position.set(3, 5, 6);
    scene.add(key);
    const fill = new THREE.DirectionalLight("#9ac8ff", 1.2);
    fill.position.set(-4, 2, 3);
    scene.add(fill);
    if (isCrown) {
      const rim = new THREE.DirectionalLight("#90cfff", 5);
      rim.position.set(-2, 3, -3);
      const accent = new THREE.PointLight("#635aff", 2.15);
      accent.position.set(0.08, -0.25, 1.55);
      scene.add(rim, accent);
    }

    // Extiende el área dibujable sin cambiar la escala aparente ni la caja del encabezado.
    const overscan = coverMotion ? 1.34 : 1;
    if (coverMotion) canvas.style.transform = `scale(${overscan})`;
    const FOV = 35;
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
    // El modelo se normaliza a ~2 unidades; la cámara lo encuadra con un pequeño margen.
    camera.position.set(0, 0, (1 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))) * 1.25);
    camera.lookAt(0, 0, 0);

    const resize = () => {
      const w = mount.clientWidth || 200;
      const h = mount.clientHeight || 200;
      renderer.setSize(Math.round(w * overscan), Math.round(h * overscan), false);
      camera.zoom = 1 / overscan;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);

    // Pausa el render cuando el icono no está en pantalla.
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0 },
    );
    intersectionObserver.observe(mount);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const target = new THREE.Vector2();
    let pitch = { angle: 0, speed: 0 };
    let roll = { angle: 0, speed: 0 };
    const ray = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const ndc = new THREE.Vector2();
    let overCanvas = false;
    let held = false;
    let nextPick = 0;
    let phase = 0;
    let loose = 0;
    const leave = () => { overCanvas = held = false; };
    const reset = () => { leave(); target.set(0, 0); };
    const follow = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !visible || pausedRef.current) {
        reset();
        return;
      }
      overCanvas = event.composedPath().includes(mount);
      mouse.set(event.clientX, event.clientY);
      nextPick = 0;
      if (!overCanvas) held = false;
      target.set(1 - 2 * event.clientX / window.innerWidth, 1 - 2 * event.clientY / window.innerHeight);
    };
    // Test the rendered mesh, including the gaps between its tips. Recheck a
    // stationary pointer at a lower rate while the crown floats underneath.
    const pickCrown = (now: number) => {
      if (!model || !overCanvas || now < nextPick) return;
      const rect = canvas.getBoundingClientRect();
      ndc.set(2 * (mouse.x - rect.left) / rect.width - 1, 1 - 2 * (mouse.y - rect.top) / rect.height);
      ray.setFromCamera(ndc, camera);
      held = ray.intersectObject(model, true).length > 0;
      nextPick = now + (held ? 160 : 65);
    };
    if (coverMotion && !reduceMotion) {
      window.addEventListener("pointermove", follow, { passive: true, capture: true });
      mount.addEventListener("pointerenter", follow);
      mount.addEventListener("pointerleave", leave);
      document.addEventListener("pointerleave", reset);
      window.addEventListener("blur", reset);
    }

    new GLTFLoader().load(
      src,
      (gltf) => {
        if (disposed) return;
        const object = gltf.scene;
        if (isCrown) {
          // Align the diamond and level the base of the exported Midnight model.
          if (coverMotion) object.rotation.set(0.40683, 0.21431, 0.18923, "ZXY");
          else object.rotation.set(0.19, -0.77, 0.805, "ZXY");
          object.traverse(node => {
            if (!(node instanceof THREE.Mesh)) return;
            const materials = Array.isArray(node.material) ? node.material : [node.material];
            for (const mat of materials) {
              if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
              mat.color.set("#444767");
              mat.metalness = 0.44;
              mat.roughness = 0.39;
            }
          });
        }
        const bounds = new THREE.Box3().setFromObject(object);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        object.position.sub(center);
        const pivot = new THREE.Group();
        pivot.add(object);
        pivot.scale.setScalar((coverMotion ? 2.08 : isCrown ? 2.48 : 2) / Math.max(size.x, size.y, size.z, 0.001));
        scene.add(pivot);
        model = pivot;
        pivot.updateMatrixWorld(true);
        camera.updateMatrixWorld();
      },
      undefined,
      (err) => console.warn(`[FxGlbIcon] No se pudo cargar ${src}`, err),
    );

    const start = performance.now();
    let lastFrame = start;
    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.06, Math.max(0, (now - lastFrame) / 1000));
      lastFrame = now;
      if (model && visible && !pausedRef.current) {
        const elapsed = (now - start) / 1000;
        if (interactive) {
          const spin = spinRef.current;
          if (coverMotion) pickCrown(now);
          if (spin.pointerId === null && !held) {
            // Preserve drag interaction, then smoothly return the crown to its frontal pose.
            spin.yaw = THREE.MathUtils.damp(Math.atan2(Math.sin(spin.yaw + spin.velocityYaw), Math.cos(spin.yaw + spin.velocityYaw)), 0, 3.2, dt);
            spin.pitch = THREE.MathUtils.damp(THREE.MathUtils.clamp(spin.pitch + spin.velocityPitch, -0.72, 0.72), 0, 3.2, dt);
            spin.velocityYaw *= Math.exp(-10 * dt);
            spin.velocityPitch *= Math.exp(-10 * dt);
          }
          // Keep the GLB intact; rotate its pivot, not an overlaid image.
          const gentleSway = sway && !reduceMotion ? Math.sin(elapsed * 0.9) * Math.min(swayAmount, 0.14) : 0;
          if (coverMotion) {
            // Freeze the entire floating pose on hover, including the clock.
            // Intentional drag and keyboard rotation still work while held.
            if (!held && spin.pointerId === null && !reduceMotion) {
              const release = THREE.MathUtils.smoothstep(progressRef.current, 0, 0.68);
              loose = THREE.MathUtils.damp(loose, release, 4.5, dt);
              phase += dt * (1.45 + loose * 0.45);
              // Ratón arriba → se aleja. Ratón abajo → se acerca. Derecha → izquierda.
              const idle = sway ? Math.sin(phase) * (0.105 + loose * 0.065) : 0;
              const depthGoal = idle + target.y * 0.19;
              const sideGoal = target.x * 0.095 + (sway ? loose * Math.sin(phase * 0.72) * 0.032 : 0);
              pitch = stepPendant(pitch.angle, pitch.speed, depthGoal, dt);
              roll = stepPendant(roll.angle, roll.speed, sideGoal, dt);
            }
            // El centro describe un arco de radio constante bajo un anclaje invisible.
            const radius = 1.22;
            const tilt = THREE.MathUtils.clamp(pitch.angle, -0.39, 0.39);
            const bank = THREE.MathUtils.clamp(roll.angle, -0.14, 0.14);
            const reach = radius * Math.cos(tilt);
            model.position.set(
              reach * Math.sin(bank),
              radius - reach * Math.cos(bank),
              -radius * Math.sin(tilt),
            );
            model.rotation.set(spin.pitch + tilt, spin.yaw + bank * 1.85, bank, "ZXY");
          } else {
            model.rotation.y = spin.yaw + gentleSway;
            model.rotation.x = spin.pitch;
          }
        } else if (sway && !reduceMotion) {
          model.rotation.y = Math.sin(elapsed * 0.9) * swayAmount;
        }
        renderer.render(scene, camera);
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.removeEventListener("pointermove", follow, true);
      mount.removeEventListener("pointerenter", follow);
      mount.removeEventListener("pointerleave", leave);
      document.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
      window.cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) material.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [src, isCrown, sway, swayAmount, interactive, coverMotion]);

  return (
    <div
      ref={mountRef}
      className={className}
      style={{
        aspectRatio,
        ...style,
        ...(interactive ? { pointerEvents: "auto" as const, touchAction: "none" as const, cursor: "grab" } : {}),
      }}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-hidden={interactive ? undefined : true}
      aria-label={interactive ? "Rotate the USER FX crown by dragging or using arrow keys" : undefined}
      onPointerDown={interactive ? handlePointerDown : undefined}
      onPointerMove={interactive ? handlePointerMove : undefined}
      onPointerUp={interactive ? finishPointer : undefined}
      onPointerCancel={interactive ? finishPointer : undefined}
      onLostPointerCapture={interactive ? finishPointer : undefined}
      onKeyDown={interactive ? handleKeyboard : undefined}
    />
  );
}
