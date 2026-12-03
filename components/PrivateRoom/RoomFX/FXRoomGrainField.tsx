"use client";

import { useEffect, useRef } from "react";
import { createFxGrainSprite } from "../../FX/FXGrainMaterial";

type Grain = { x:number; y:number; z:number; r:number; dx:number; dy:number; phase:number; };

/** A lightweight depth-projected particle cloud, mounted only on idle room artwork. */
export default function FXRoomGrainField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;
    const sprite = createFxGrainSprite();
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 1, height = 1, raf = 0, visible = true, last = 0;
    const pointer = { x:-9999, y:-9999 };
    const grains: Grain[] = [];
    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width); height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width*dpr); canvas.height = Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const count = width < 680 ? 650 : 1450;
      if (grains.length !== count) {
        grains.length = 0;
        for (let i=0;i<count;i++) {
          const angle = Math.random()*Math.PI*2, z = Math.random()*2-1;
          const ring = Math.sqrt(Math.max(0,1-z*z)), r = Math.cbrt(Math.random());
          grains.push({ x:Math.cos(angle)*ring*r,y:Math.sin(angle)*ring*r,z:z*r,r:.8+Math.random()*2.1,dx:0,dy:0,phase:Math.random()*Math.PI*2 });
        }
        grains.sort((a,b)=>a.z-b.z);
      }
      if (media.matches) draw(0);
    };
    const draw = (time:number) => {
      ctx.clearRect(0,0,width,height);
      const unit = Math.min(width*.26,height*.47);
      for (const grain of grains) {
        const phase = grain.phase + time*.00035;
        const depth = 1/(1-grain.z*.28);
        const cx = width*.75 + grain.x*unit*depth*1.18;
        const cy = height*.53 + grain.y*unit*depth + Math.sin(phase)*unit*.025;
        if (!media.matches) {
          const dx = cx+grain.dx-pointer.x, dy = cy+grain.dy-pointer.y;
          const distance = Math.hypot(dx,dy);
          const radius = Math.min(120,unit*.8);
          if (distance < radius && distance > .1) {
            const push = (1-distance/radius)*6.5;
            grain.dx += dx/distance*push;
            grain.dy += dy/distance*push;
          }
          grain.dx *= .93; grain.dy *= .93;
        }
        const size = grain.r*depth*2;
        ctx.globalAlpha = .19 + (grain.z+1)*.26;
        ctx.drawImage(sprite,cx+grain.dx-size/2,cy+grain.dy-size/2,size,size);
      }
      ctx.globalAlpha = 1;
    };
    const tick = (time:number) => {
      raf = 0;
      if (!visible || document.hidden || media.matches) return;
      if (time-last >= 33) { last=time; draw(time); }
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (visible && !document.hidden) {
        draw(media.matches ? 0 : performance.now());
        if (!media.matches) raf = requestAnimationFrame(tick);
      }
    };
    const move = (event:PointerEvent) => {
      if (event.pointerType === "touch" || media.matches) return;
      const rect = host.getBoundingClientRect();
      pointer.x = event.clientX-rect.left; pointer.y = event.clientY-rect.top;
    };
    const leave = () => { pointer.x=pointer.y=-9999; };
    const ro = new ResizeObserver(resize);
    const io = new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; sync(); });
    ro.observe(host); io.observe(host);
    host.addEventListener("pointermove",move,{passive:true});
    host.addEventListener("pointerleave",leave);
    document.addEventListener("visibilitychange",sync);
    media.addEventListener("change",sync);
    resize(); sync();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      host.removeEventListener("pointermove",move); host.removeEventListener("pointerleave",leave);
      document.removeEventListener("visibilitychange",sync); media.removeEventListener("change",sync);
    };
  },[]);
  return <canvas ref={ref} className="ufx-grain-field" aria-hidden="true" />;
}
