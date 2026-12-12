
"use client";
import {useEffect,useRef} from "react";
import "./AccessHubVideo.css";

export default function AccessHubBackground(){
  const ref=useRef<HTMLDivElement>(null);

  useEffect(()=>{
    const v=ref.current;
    const host=v?.closest<HTMLElement>("[data-fx-video-zone]");
    const card=host?.querySelector<HTMLElement>("[data-fx-video-card]");
    if(!v || !host || !card) return;

    const resize=()=>{
      const h=host.getBoundingClientRect();
      const c=card.getBoundingClientRect();
      v.style.height=Math.max(0,c.bottom-h.top)+"px";
      v.style.width=Math.min(h.width,c.right-h.left+Math.max(0,c.left-h.left))+"px";
    };
    const observer=new ResizeObserver(resize);
    observer.observe(host);
    observer.observe(card);
    resize();
    return ()=>observer.disconnect();
  },[]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="fx-access-image-bg"
      style={{
        position: "absolute",
        inset: "0 auto auto 0",
        width: "100%",
        height: "100%",
        backgroundImage: "url('/assets/my-room/crownCyan.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        opacity: 0.32,
        borderRadius: "inherit",
        pointerEvents: "none",
        zIndex: -1,
      }}
    />
  );
}
