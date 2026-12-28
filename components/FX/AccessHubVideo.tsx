"use client";
import { useLayoutEffect, useRef } from "react";
import "./AccessHubVideo.css";

export default function AccessHubBackground() {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const frame = ref.current;
    const host = frame?.closest<HTMLElement>("[data-fx-video-zone]");
    const card = host?.querySelector<HTMLElement>("[data-fx-video-card]");
    if (!frame || !host || !card) return;

    const resize = () => {
      const scale = host.getBoundingClientRect().height / host.offsetHeight || 1;
      const bottom = card.getBoundingClientRect().bottom;
      const top = frame.getBoundingClientRect().top;
      frame.style.height = Math.max(0, (bottom - top) / scale) + "px";
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    observer.observe(card);
    for (const child of Array.from(host.children)) {
      if (child !== frame) observer.observe(child);
    }
    resize();
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="fx-access-image-frame"
      style={{
        position: "absolute",
        inset: "0 0 auto",
        height: 0,
        overflow: "hidden",
        borderRadius: "inherit",
        pointerEvents: "none",
        zIndex: -1,
      }}
    >
      <div className="fx-access-layer fx-access-wall" />
      <div className="fx-access-layer fx-access-rose" />
      <div className="fx-access-layer fx-access-crown" />
      <div className="fx-access-layer fx-access-shade" />
    </div>
  );
}
