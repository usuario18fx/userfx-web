
"use client";
import {useEffect,useRef} from "react";
import "./AccessHubVideo.css";

export default function AccessHubVideo(){
  const ref=useRef<HTMLVideoElement>(null);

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

  return <video ref={ref} className="fx-access-video-bg"
    src="/assets/my-room/videoGif.mp4"
    autoPlay muted loop playsInline aria-hidden="true"/>;
}
