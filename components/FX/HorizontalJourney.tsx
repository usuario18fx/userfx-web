"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motionValue } from "framer-motion";
import { JourneySceneContext } from "./JourneyContext";
import "./HorizontalJourney.css";

type Scene = { id: string; content: ReactNode; photo?: boolean; hold?: number };
type Segment = { id: string; x: number; start: number; holdEnd: number; end: number; nextX: number };
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

// Native vertical scroll is the sole input. The complete track moves, not individual titles.
export default function HorizontalJourney({ scenes }: { scenes: Scene[] }) {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const panelsRef = useRef<(HTMLDivElement | null)[]>([]);
  const markersRef = useRef<(HTMLSpanElement | null)[]>([]);
  const values = useMemo(() => new Map(scenes.map(s => [s.id, motionValue(0)])), [scenes.map(s => s.id).join("|")]);
  const [visible, setVisible] = useState<string[]>(["landing"]);
  const visibleKey = useRef("landing");
  const sceneKey = scenes.map(s => s.id).join("|");

  useEffect(() => {
    const root = rootRef.current, stage = stageRef.current, track = trackRef.current;
    if (!root || !stage || !track) return;
    let segments: Segment[] = [], width = 1, height = 1, headerHeight = 0, total = 0;
    let frame = 0, lastActive = "", disposed = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 767px)");
    const header = document.querySelector<HTMLElement>("header.fixed");
    function update() {
      if (!root || !stage || !track || !segments.length || disposed) return;
      const top = root.getBoundingClientRect().top;
      const t = clamp(headerHeight - top, 0, total);
      const segment = segments.find(s => t < s.end) || segments[segments.length - 1];
      const index = segments.indexOf(segment);
      const f = clamp((t - segment.holdEnd) / Math.max(1, segment.end - segment.holdEnd), 0, 1);
      // FX_PHOTOS_SINGLE_V15: photo stops must never stay between two slides.
      const next = segments[index + 1];
      const active = f >= .5 && next ? next.id : segment.id;
      const photoBoundary = scenes.some(s => s.photo && (s.id === segment.id || s.id === next?.id));
      let x = segment.x + (segment.nextX - segment.x) * f;
      if (photoBoundary || reduced.matches) x = f >= .5 ? segment.nextX : segment.x;
      track.style.transform = `translate3d(${-x}px,0,0)`;
      if (active !== lastActive) {
        const activeIndex = segments.findIndex(s => s.id === active);
        const previousIndex = segments.findIndex(s => s.id === lastActive);
        root.dataset.fxPhotoDirection = previousIndex < 0 || activeIndex >= previousIndex ? "left" : "right";
        panelsRef.current.forEach((p, i) => {
          if (p && scenes[i].photo) p.dataset.fxPhotoActive = String(scenes[i].id === active);
        });
      }
      const shown: string[] = [];
      const onStage = top <= headerHeight + height && root.getBoundingClientRect().bottom > headerHeight;
      panelsRef.current.forEach((panel, i) => {
        if (!panel) return;
        const seen = onStage && panel.offsetLeft + panel.offsetWidth > x + 1 && panel.offsetLeft < x + width - 1;
        if (scenes[i].photo && scenes[i].id !== active) { panel.inert = true; return; }
        panel.inert = !seen;
        if (seen) shown.push(scenes[i].id);
      });
      const key = shown.join("|");
      if (key !== visibleKey.current) { visibleKey.current = key; setVisible(shown); }
      for (const s of segments) values.get(s.id)?.set(clamp((t - s.start) / Math.max(1, s.holdEnd - s.start), 0, 1));
      root.dataset.fxJourneyActive = active;
      if (active !== lastActive) {
        lastActive = active;
        window.dispatchEvent(new Event("fx:journey-change"));
      }
    }
    function queue() { if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); }); }
    function measure() {
      if (!root || !stage || !track || disposed) return;
      headerHeight = Math.round(document.querySelector<HTMLElement>("header.fixed")?.getBoundingClientRect().height || 64);
      root.dataset.headerHeight = String(headerHeight);
      root.style.setProperty("--fx-journey-header", `${headerHeight}px`);
      width = Math.max(1, stage.clientWidth);
      height = Math.max(1, stage.clientHeight);
      // Exact viewport dimensions, independent of old percentage sizing.
      root.style.setProperty("--fx-photo-stage-width", `${width}px`);
      root.style.setProperty("--fx-photo-stage-height", `${height}px`);
      const last = panelsRef.current[scenes.length - 1];
      const maxX = last?.offsetLeft || 0;
      const stops = scenes.map((scene, i) => ({ scene, panel: panelsRef.current[i] }))
        .filter(({ panel }) => Boolean(panel));
      let y = 0;
      segments = stops.map(({scene, panel}, i) => {
        const x = Math.min(maxX, panel!.offsetLeft);
        const nextX = Math.min(maxX, stops[i+1]?.panel?.offsetLeft ?? x);
        const start = y;
        const holdEnd = start + (scene.hold ?? .14) * height;
        y = holdEnd + (nextX - x) / width * height;
        return { id: scene.id, x, start, holdEnd, end: y, nextX };
      });
      total = y;
      root.style.height = `${Math.ceil(height + total)}px`;
      scenes.forEach((scene, i) => {
        const alias = scene.id;
        const stop = segments.find(s => s.id === alias);
        const marker = markersRef.current[i];
        if (marker && stop) marker.style.top = `${stop.start + 1}px`;
      });
      root.dataset.ready = "true";
      update();
      window.dispatchEvent(new Event("fx:journey-change"));
    }
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    if (header) observer.observe(header);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", queue, { passive: true });
    phone.addEventListener("change", measure);
    reduced.addEventListener("change", queue);
    measure();
    return () => {
      disposed = true;
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", queue);
      phone.removeEventListener("change", measure);
      reduced.removeEventListener("change", queue);
      delete root.dataset.ready;
    };
  }, [sceneKey, values]);

  return <section ref={rootRef} className="fx-journey" data-fx-journey="" aria-label="USER FX horizontal journey">
    {scenes.map((s, i) => <span key={s.id} ref={el => { markersRef.current[i] = el; }} data-fx-journey-anchor={s.id} className="fx-journey-anchor" aria-hidden="true" />)}
    <div ref={stageRef} className="fx-journey-stage">
      <div ref={trackRef} className="fx-journey-track">
        {scenes.map((s, i) => <div key={s.id} ref={el => { panelsRef.current[i] = el; }} className={`fx-journey-panel fx-journey-panel--${s.id}${s.photo ? " fx-journey-photo" : ""}`}>
          <JourneySceneContext.Provider value={{ progress: values.get(s.id)!, visible: visible.includes(s.id) }}>
            {s.content}
          </JourneySceneContext.Provider>
        </div>)}
      </div>
    </div>
  </section>;
}
