"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

import RoseGLBParticles from "./RoseGLBParticles";
import { useJourneyScene } from "./JourneyContext";
import { useMotionValue } from "framer-motion";
import "./ProtocolVault.css";


export type VaultStep = {
  title: string;
  text: ReactNode;
  cta: string;
  href: string;
  external?: boolean;
};
type Props = {
  id?: string;
  eyebrowIndex?: string;
  eyebrow: string;
  title: ReactNode;
  intro: ReactNode;
  steps: VaultStep[];
  photos?: readonly string[];
  rooms?: readonly string[];
  roomTags?: readonly string[];
};

export const PHOTO_IMAGES = [
  "/assets/album/pic00.png",
  "/assets/album/pic01.png",
  "/assets/album/pic02.png",
  "/assets/album/pic03.png",
] as const;

const ROOM_VIDEOS = [
  "/assets/my-room/room1.mp4",
  "/assets/my-room/room2.mp4",
  "/assets/my-room/room3.mp4",
  "/assets/my-room/room4.mp4",
] as const;

const RIGHT_HIDDEN = "inset(0% 0% 0% 100%)";
const VISIBLE = "inset(0% 0% 0% 0%)";

const ROOM_CORNERS = [
  "inset(0% 100% 100% 0%)",
  "inset(0% 0% 100% 100%)",
  "inset(100% 100% 0% 0%)",
  "inset(100% 0% 0% 100%)",
] as const;

const STEP_ANGLE = 32;
const STEP_SCROLL = 60;
const PHOTO_SCROLL = 64;
const VIDEO_STEP = 70;

function timeline(steps: number) {
  const textEnd = Math.max(1, steps - 1) * STEP_SCROLL;
  const photoEnd = textEnd + PHOTO_SCROLL * 4;
  const outroEnd = photoEnd + 40;
  const videoStart = outroEnd + 100;
  const D = videoStart + 80 + VIDEO_STEP * 3 + 45 + 65;

  const segment = (a: number, b: number): [number, number] => [
    a / D,
    b / D,
  ];

  return {
    D,
    videoStart,
    stepEnd: textEnd / D,
    photosStart: textEnd / D,
    contentOut: segment(textEnd - 30, textEnd + 12),
    seam: segment(textEnd - 16, textEnd + 8),
    photos: [0, 1, 2, 3].map((i) => segment(
      textEnd + i * PHOTO_SCROLL,
      textEnd + (i + 1) * PHOTO_SCROLL
    )),
    descend: segment(textEnd + 95, textEnd + 125),
    outro: segment(photoEnd, outroEnd),
    rise: segment(outroEnd, videoStart + 40),
    breakStart: (videoStart + 80) / D,
    fade: segment(videoStart + 300, videoStart + 380),
    rooms: [0, 1, 2, 3].map((i) => segment(
      videoStart + 80 + i * VIDEO_STEP,
      videoStart + 80 + i * VIDEO_STEP + 45
    )),
  };
}

function ProtocolCard({
  step,
  number,
}: {
  step: VaultStep;
  number: number;
}) {
  return (
    <>
      <div className="pv-card-head">
        <span className="pv-card-num">
          {String(number).padStart(2, "0")}
        </span>
        <span className="pv-card-rule" aria-hidden="true" />
      </div>
      <h3 className="pv-card-title">
        {step.title}
      </h3>
      <p className="pv-card-text">
        {step.text}
      </p>
      <a className="pv-card-cta" href={step.href} target={step.external ? "_blank" : undefined} rel={step.external ? "noopener noreferrer" : undefined}>
        <span>
          {step.cta}
        </span>
        <span aria-hidden="true">
          ↗
        </span>
      </a>
    </>
  );
}

function DrumStep({
  step,
  index,
  active,
  selected,
  height,
  radius,
}: {
  step: VaultStep;
  index: number;
  active: MotionValue<number>;
  selected: boolean;
  height: number;
  radius: number;
}) {
  const opacity = useTransform(
    active,
    (value) => Math.max(0.07, 1 - Math.abs(value - index) * 0.62)
  );

  return (
    <div className="pv-slot" style={{ height, marginTop: -height / 2, transform: `rotateX(${-index * STEP_ANGLE}deg) translateZ(${radius}px)` }}>
      <motion.article className={`pv-card${selected ? " is-active" : ""}`} aria-hidden={!selected} inert={!selected} style={{ opacity }}>
        <ProtocolCard step={step} number={index + 1} />
      </motion.article>
    </div>
  );
}

function CombinationDial({
  active,
}: {
  active: MotionValue<number>;
}) {
  const rotate = useTransform(active, (value) => -value * 72);

  return (
    <div className="pv-dial" aria-hidden="true">
      <motion.svg viewBox="-200 -200 400 400" style={{ rotate }}>
        <circle r="190" className="pv-dial-ring" />
        <circle r="128" className="pv-dial-ring pv-dial-ring--inner" />
        {Array.from({ length: 60 }, (_, index) => (
          <line key={index} x1="0" x2="0" y1="-190" y2={index % 5 === 0 ? -170 : -180} transform={`rotate(${index * 6})`} className={index % 5 === 0 ? "pv-dial-tick pv-dial-tick--major" : "pv-dial-tick"} />
        ))}
        {Array.from({ length: 12 }, (_, index) => (
          <text key={index} x="0" y="-146" textAnchor="middle" transform={`rotate(${index * 30})`} className="pv-dial-num">
            {index}
          </text>
        ))}
      </motion.svg>
    </div>
  );
}

function PhotoPanel({
  src,
  index,
  progress,
  range,
  flat,
}: {
  src: string;
  index: number;
  progress: MotionValue<number>;
  range: [number, number];
  flat: boolean;
}) {
  const clipPath = useTransform(
    progress,
    range,
    [RIGHT_HIDDEN, VISIBLE]
  );

  const scale = useTransform(progress, range, [1.12, 1.02]);
  const imageX = useTransform(progress, range, ["4%", "0%"]);

  return (
    <motion.figure className="pv-pic" style={flat ? undefined : { clipPath }}>
      <motion.div className="pv-pic-zoom" style={flat ? undefined : { scale, x: imageX }}>
        <img src={src} alt={`USER FX photo ${index + 1}`} decoding="async" loading={index < 2 ? "eager" : "lazy"} draggable={false} />
      </motion.div>
    </motion.figure>
  );
}

/* FX_MOBILE_SINGLE_PHOTOS_V1 — one full-screen photograph per scroll segment on phones. */
function MobilePhotoPanel({
  src, index, progress, range,
}: { src: string; index: number; progress: MotionValue<number>; range: [number, number] }) {
  const clipPath = useTransform(progress, (value) => {
    const reveal = Math.max(0, Math.min(1, (value - range[0]) / Math.max(0.00001, range[1] - range[0])));
    return "inset(0 " + (100 - reveal * 100).toFixed(2) + "% 0 0)";
  });
  return (
    <motion.figure className="pv-mobile-pic" style={{ clipPath, zIndex: index + 1 }}>
      <img src={src} alt={"USER FX photo " + (index + 1)} decoding="async" loading={index < 2 ? "eager" : "lazy"} draggable={false} />
    </motion.figure>
  );
}
function VideoQuadrant({
  src,
  index,
  tag,
  progress,
  range,
  enabled,
  flat,
}: {
  src: string;
  index: number;
  tag: string;
  progress: MotionValue<number>;
  range: [number, number];
  enabled: boolean;
  flat: boolean;
}) {
  const clipPath = useTransform(
    progress,
    range,
    [ROOM_CORNERS[index], VISIBLE]
  );

  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    if (!enabled) {
      video.pause();
      return;
    }

    video.muted = true;
    void video.play().catch(() => {});

    return () => {
      video.pause();
    };
  }, [enabled]);

  return (
    <motion.figure className="pv-room" style={flat ? undefined : { clipPath }}>
      <div className="pv-room-media">
        <video ref={videoRef} src={src} className={`pv-room-video${ready ? " is-live" : ""}`} muted loop playsInline preload={enabled ? "metadata" : "none"} disablePictureInPicture onCanPlay={() => setReady(true)} aria-label={`Room ${index + 1}`} />
      </div>
      <div className="pv-room-shade" aria-hidden="true" />
      <figcaption className="pv-room-tag">
        <i>
          {String(index + 1).padStart(2, "0")}
        </i>
        <span>
          {tag}
        </span>
      </figcaption>
    </motion.figure>
  );
}

export default function ProtocolVault({
  id = "protocol",
  eyebrowIndex = "02",
  eyebrow,
  title,
  intro,
  steps,
  photos = PHOTO_IMAGES,
  rooms = ROOM_VIDEOS,
  roomTags = ["SPCL", "BSIC", "PRX0", "VIPX"],
}: Props) {
  const reduced = Boolean(useReducedMotion());
  const flat = reduced;
  const host = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const config = useMemo(() => timeline(steps.length), [steps.length]);

  const { scrollYProgress } = useScroll({
    target: host,
    offset: ["start start", "end end"],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    mass: 0.35,
  });

  const active = useTransform(
    smooth,
    [0, config.stepEnd],
    [0, steps.length - 1]
  );

  const drumRotation = useTransform(
    smooth,
    [0, config.stepEnd],
    [0, (steps.length - 1) * STEP_ANGLE]
  );

  const contentOpacity = useTransform(
    smooth,
    config.contentOut,
    [1, 0]
  );

  const seamOpacity = useTransform(
    smooth,
    config.seam,
    [0, 1]
  );

  const roseScale = useTransform(
    smooth,
    [0, 1],
    [1.05, 1.18]
  );

  const roseOpacity = useTransform(
    smooth,
    [0, config.photosStart, config.descend[0], config.rise[0], 1],
    [0, 0.04, 0.20, 0.40, 0.50]
  );

  const photoLift = useTransform(
    smooth,
    config.outro,
    ["0%", "-5%"]
  );

  // Normal vertical scroll advances the camera horizontally through four half-page panels.
  // No wheel/touch interception, so navigation and access controls keep native scrolling.
  const photoVisibility = useTransform(
    smooth,
    [config.photosStart, config.photos[0][1]],
    [0, 1]
  );
  const photoTrackX = useTransform(
    smooth,
    [config.photos[0][0], config.photos[1][1], config.photos[2][1], config.photos[3][1]],
    ["0%", "0%", "-25%", "-50%"]
  );
  const [selected, setSelected] = useState(0);
  const [revealed, setRevealed] = useState(0);
  const [inView, setInView] = useState(false);
  const [chapter, setChapter] = useState(1);
  const revealedRef = useRef(0);

  useMotionValueEvent(active, "change", (value) => {
    const next = Math.round(value);

    setSelected((last) => last === next ? last : next);
  });

  useMotionValueEvent(smooth, "change", (value) => {
    const nextChapter = value < config.photosStart
      ? 1
      : value < config.rise[0]
        ? 2
        : value < config.rooms[0][0]
          ? 3
          : 4;

    setChapter((previous) => {
      return previous === nextChapter ? previous : nextChapter;
    });

    let count = 0;

    for (const range of config.rooms) {
      if (value >= range[0]) count++;
    }

    if (count !== revealedRef.current) {
      revealedRef.current = count;
      setRevealed(count);
    }
  });

  useEffect(() => {
    const el = host.current;

    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "10% 0px" }
    );

    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    contentRef.current?.toggleAttribute(
      "inert",
      selected >= steps.length - 1 && smooth.get() > config.contentOut[1]
    );
  }, [selected, smooth, config, steps.length]);

  const height = 400;

  const radius = Math.round(
    height / 2 / Math.tan((STEP_ANGLE / 2) * (Math.PI / 180))
  );

  const head = (
    <div className="pv-left">
      <p className="pv-eyebrow">
        <b>
          {eyebrowIndex}
        </b>
        <i aria-hidden="true" />
        <span>
          {eyebrow}
        </span>
      </p>
      <h2 className="pv-title">
        {title}
      </h2>
      <p className="pv-intro">
        {intro}
      </p>
      <p className="pv-counter" aria-live="polite">
        <b>
          {String(selected + 1).padStart(2, "0")}
        </b>
        {" / " + String(steps.length).padStart(2, "0")}
      </p>
    </div>
  );

  return (
    <section id={id} ref={host} onDragStartCapture={(event) => { if (event.target instanceof HTMLImageElement) event.preventDefault(); }} className={`pv pv--reference${flat ? " pv--flat" : ""}`} style={flat ? undefined : { height: `calc(100svh + ${config.D}svh)` }}>
      <div id="spaces" className="pv-inside-anchor" style={{ top: `calc(100svh + ${config.D * config.photosStart}svh)` }} aria-hidden="true" />

      <div className="pv-bg" aria-hidden="true" style={flat ? undefined : { visibility: inView ? "visible" : "hidden" }}>
        <motion.div className="pv-rose pv-rose--particles" style={flat ? undefined : { scale: roseScale, opacity: roseOpacity }}>
          <RoseGLBParticles />
        </motion.div>

        <motion.span className="pv-seam" style={flat ? undefined : { opacity: seamOpacity }} />
        <span className="pv-vignette" />
      </div>

      <div className="pv-stage">
        <motion.div ref={contentRef} className="pv-content" style={flat ? undefined : { opacity: contentOpacity }}>
          {head}

          {flat ? (
            <div className="pv-flat-list">
              {steps.map((step, index) => (
                <article key={index} className="pv-card is-active">
                  <ProtocolCard step={step} number={index + 1} />
                </article>
              ))}
            </div>
          ) : (
            <div className="pv-right">
              <CombinationDial active={active} />
              <span className="pv-pointer" aria-hidden="true" />
              <div className="pv-viewport">
                <motion.div className="pv-drum" style={{ rotateX: drumRotation, z: -radius }}>
                  {steps.map((step, index) => (
                    <DrumStep key={index} step={step} index={index} active={active} selected={selected === index} height={height} radius={radius} />
                  ))}
                </motion.div>
              </div>
            </div>
          )}
        </motion.div>

        <motion.div className="pv-pics pv-editorial" style={flat ? undefined : { opacity: photoVisibility }} aria-label="USER FX editorial photo sequence">
          <motion.div className="pv-editorial-track" style={flat ? undefined : { x: photoTrackX }}>
            {photos.slice(0, 4).map((src, index) => (
              <PhotoPanel key={src + "-" + index} src={src} index={index} progress={smooth} range={config.photos[index]} flat={flat} />
            ))}
          </motion.div>
        </motion.div>

        <div className="pv-mobile-pics" aria-label="USER FX mobile photo sequence">
          {photos.slice(0, 4).map((src, index) => (
            <MobilePhotoPanel key={src + "-" + index} src={src} index={index} progress={smooth} range={config.photos[index]} />
          ))}
        </div>
        <div className="pv-chapter-hud" aria-label="Scroll chapter">
          <div className="pv-chapter-count">
            {String(chapter).padStart(2, "0")}
            <span>
              {" / 04"}
            </span>
          </div>
          <div className="pv-chapter-cue">
            <i aria-hidden="true" />
          </div>
        </div>
      </div>
      <section id="rooms" className="pv-rooms" style={flat ? undefined : { marginTop: `calc(${config.videoStart - 100}svh)` }} aria-label="USER FX private room previews">
        <div className="pv-rooms-inner">
          {rooms.slice(0, 4).map((src, index) => (
            <VideoQuadrant key={src} src={src} index={index} tag={roomTags[index] || ""} progress={smooth} range={config.rooms[index]} enabled={flat || (inView && revealed > index)} flat={flat} />
          ))}
          <span className="pv-rooms-cross" aria-hidden="true" />
        </div>
      </section>
    </section>
  );
}


// FX_HORIZONTAL_JOURNEY_V5: retain the original protocol cards and interactive dial.
export function JourneyProtocolIntro({ id = "protocol", eyebrowIndex = "02", eyebrow, title, intro, steps }: Props) {
  const scene = useJourneyScene();
  const fallback = useMotionValue(0);
  const progress = scene?.progress ?? fallback;
  const active = useTransform(progress, [0,1], [0, Math.max(0, steps.length - 1)]);
  const rotation = useTransform(active, n => n * STEP_ANGLE);
  const [selected, setSelected] = useState(0);
  const [height, setHeight] = useState(340);
  const area = useRef<HTMLDivElement>(null);
  useMotionValueEvent(active, "change", n => setSelected(Math.round(n)));
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const update = () => setHeight(Math.max(170, Math.min(400, Math.round(el.clientHeight * .72))));
    const observer = new ResizeObserver(update); observer.observe(el); update();
    return () => observer.disconnect();
  }, []);
  const radius = Math.round(height / 2 / Math.tan((STEP_ANGLE / 2) * Math.PI / 180));
  const go = (index: number) => {
    const next = Math.max(0, Math.min(steps.length - 1, index));
    // Manual controls are optional; use the same vertical timeline, not separate state.
    const marker = document.querySelector<HTMLElement>("[data-fx-journey-anchor='protocol']");
    const root = marker?.closest<HTMLElement>("[data-fx-journey]");
    const stage = root?.querySelector<HTMLElement>(".fx-journey-stage");
    if (marker && root && stage) {
      const base = marker.getBoundingClientRect().top + window.scrollY - Number(root.dataset.headerHeight || 0);
      window.scrollTo({top:base + (next / Math.max(1,steps.length-1)) * stage.clientHeight * 2.6, behavior:"instant"});
    }
  };
  return <section id={id} className="pv pv-journey-protocol" aria-label="Access protocol">
    <div className="pv-bg" aria-hidden="true"><div className="pv-rose pv-rose--particles">{scene?.visible && <RoseGLBParticles />}</div><span className="pv-seam"/><span className="pv-vignette"/></div>
    <div className="pv-content">
      <div className="pv-left">
        <p className="pv-eyebrow"><b>{eyebrowIndex}</b><i aria-hidden="true"/><span>{eyebrow}</span></p>
        <h2 className="pv-title">{title}</h2><p className="pv-intro">{intro}</p>
        <p className="pv-counter" aria-live="polite"><b>{String(selected+1).padStart(2,"0")}</b> / {String(steps.length).padStart(2,"0")}</p>
        <div className="fx-journey-protocol-controls" role="group" aria-label="Protocol steps">
          <button type="button" onClick={()=>go(selected-1)} disabled={selected===0} aria-label="Previous step">←</button>
          <button type="button" onClick={()=>go(selected+1)} disabled={selected>=steps.length-1} aria-label="Next step">→</button>
        </div>
      </div>
      <div className="pv-right" ref={area}><CombinationDial active={active}/><span className="pv-pointer" aria-hidden="true"/>
        <div className="pv-viewport"><motion.div className="pv-drum" style={{rotateX:rotation,z:-radius}}>
          {steps.map((step,index)=><DrumStep key={index} step={step} index={index} active={active} selected={index===selected} height={height} radius={radius}/>)}
        </motion.div></div>
      </div>
    </div>
  </section>;
}
export function JourneyRoomPreviews() {
  const scene = useJourneyScene();
  const fallback = useMotionValue(0);
  const progress = scene?.progress ?? fallback;
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  useMotionValueEvent(progress, "change", (value) => {
    setStep(value >= .72 ? 2 : value >= .38 ? 1 : 0);
  });
  useEffect(() => {
    const value = progress.get();
    setStep(value >= .72 ? 2 : value >= .38 ? 1 : 0);
  }, [progress, scene?.visible]);
  const tags = ["SPCL", "BSIC", "PRX0", "VIPX"];
  return <section id="rooms" className="pv pv-journey-rooms fx-room-layers-v12" aria-label="USER FX room previews">
    <div className="pv-rooms-inner" data-room-step={step}>
      {ROOM_VIDEOS.map((src, index) => {
        const shown = index < 2 || (index === 2 ? step >= 1 : step >= 2);
        const active = Boolean(scene?.visible) && shown && !(index === 0 && step >= 1);
        return <motion.div key={src} className={`fx-room-layer fx-room-layer-${index + 1}`}
          initial={false} animate={{ opacity: shown ? 1 : 0, y: shown || reduced ? 0 : -18 }}
          transition={{ duration: reduced ? 0 : .4 }} aria-hidden={!shown}>
          <VideoQuadrant src={src} index={index} tag={tags[index]} progress={progress}
            range={[0, 1]} enabled={active} flat={true} />
        </motion.div>;
      })}
    </div>
  </section>;
}
