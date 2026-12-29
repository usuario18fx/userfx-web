"use client";
import {useEffect, useId, useRef, useState} from "react";
import "./VideoAccess.css";

let pending: Promise<boolean> | undefined;
function session() {
  if (!pending) pending = fetch("/api/access-session", {
    credentials:"same-origin", cache:"no-store", signal: AbortSignal.timeout(8000)
  }).then(async r => r.ok && (await r.json()).authenticated === true)
    .finally(() => { pending = undefined; });
  return pending;
}

export default function VideoAccess({onEnter}:{onEnter?:()=>void}) {
  const [active,setActive] = useState(false);
  const [open,setOpen] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const delay = useRef<number | undefined>(undefined);
  const id = useId();
  const fill = "video"+id.replace(/[^a-z0-9_-]/gi,"");
  const cancel = () => window.clearTimeout(delay.current);
  useEffect(()=>{
    let mounted=true;
    function sync(){
      if (document.hidden || busy) return;
      session().then(ok=>{
        if (!mounted) return;
        setActive(ok);
        if (!ok) setOpen(false);
      }).catch(()=>{ /* Keep the last confirmed state while offline. */ });
    }
    sync();
    const timer=window.setInterval(sync,60000);
    window.addEventListener("focus",sync);
    window.addEventListener("pageshow",sync);
    window.addEventListener("storage",sync);
    document.addEventListener("visibilitychange",sync);
    return ()=>{
      mounted=false;
      window.clearInterval(timer);
      window.removeEventListener("focus",sync);
      window.removeEventListener("pageshow",sync);
      window.removeEventListener("storage",sync);
      document.removeEventListener("visibilitychange",sync);
      cancel();
    };
  },[busy]);
  useEffect(()=>{
    if(!open) return;
    const outside=(ev:Event)=>{if(!root.current?.contains(ev.target as Node))setOpen(false)};
    const escape=(ev:KeyboardEvent)=>{
      if(ev.key!=="Escape")return;
      ev.stopPropagation();setOpen(false);trigger.current?.focus();
    };
    document.addEventListener("pointerdown",outside,true);
    document.addEventListener("focusin",outside,true);
    document.addEventListener("keydown",escape,true);
    return ()=>{
      document.removeEventListener("pointerdown",outside,true);
      document.removeEventListener("focusin",outside,true);
      document.removeEventListener("keydown",escape,true);
    };
  },[open]);
  async function signOut(){
    if(busy)return;
    cancel();setBusy(true);setError(false);
    try {
      for(const [path,key] of [["identity","verified"],["access-session","authenticated"]]){
        const r=await fetch("/api/"+path,{method:"DELETE",credentials:"same-origin",cache:"no-store",signal:AbortSignal.timeout(9000)});
        if(!r.ok || (await r.json())[key]!==false) throw Error();
      }
      try {
        const tab=sessionStorage.getItem("nova_tab_session_v1");
        if(!tab || tab===localStorage.getItem("nova_session_v1"))localStorage.removeItem("nova_session_v1");
        for(const k of ["nova_tab_session_v1","userfx_access_code","vault_plan","vault_unlocked"])sessionStorage.removeItem(k);
        localStorage.removeItem("vault_saved_code");
        localStorage.removeItem("userfx_telegram_username");
        localStorage.setItem("fx-signed-out",String(Date.now()));
      } catch {}
      setActive(false);setOpen(false);
      window.location.replace("/");
    } catch {setBusy(false);setError(true);setOpen(true);}
  }
  return <span className="fx-video-access" ref={root}
    onPointerEnter={e=>{cancel();if(active && e.pointerType==="mouse")setOpen(true)}}
    onPointerLeave={e=>{if(e.pointerType==="mouse"&&!busy&&!root.current?.matches(":focus-within"))delay.current=window.setTimeout(()=>setOpen(false),240)}}>
    <button ref={trigger} type="button" className="fx-video-trigger" aria-label={active?"Direct call and session options":"Private video access"}
      aria-expanded={active?open:undefined} aria-controls={open?id:undefined}
      onClick={e=>{
        if(!active){if(onEnter)onEnter();else window.location.assign("/access");return;}
        cancel();
        if(e.detail && window.matchMedia("(hover:hover)").matches)setOpen(true);
        else setOpen(v=>!v);
      }}>
      <svg viewBox="0 0 48 40" aria-hidden="true">
        <defs><linearGradient id={fill} x2="0" y2="1"><stop stopColor="#1c689b"/><stop offset=".5" stopColor="#092349"/><stop offset="1" stopColor="#03132b"/></linearGradient></defs>
        <g fill={active?"#0b343e":"url(#"+fill+")"} stroke={active?"#56ffd0":"#9cdfff"} strokeWidth={active?2.2:1.8}>
          <rect x="3" y="8" width="28" height="24" rx="6"/><path d="M31 16L42 10Q45 9 45 12V28Q45 31 42 30L31 24Z"/>
        </g>
        {active?<path d="M10 14q-1 2 2 7t9 6q2 0 3-4l-5-2-2 2q-3-2-4-5l2-1-2-5z" fill="#82ffdc"/>:
          <><path d="M13 19v-2.5a4 4 0 0 1 8 0V19" fill="none" stroke="#73ffda" strokeWidth="2.5"/><rect x="10" y="18" width="14" height="10" rx="2.7" fill="#4df2bd"/><path d="M17 22v2" stroke="#063444" strokeWidth="2.7" strokeLinecap="round"/></>}
      </svg>
    </button>
    {active&&open&&<span id={id} className="fx-video-options" role="group" aria-label="Session options">
      <button type="button" disabled={busy} onClick={signOut}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M1 13q11-11 22 0v3q0 1-1 1l-5-2v-3q-5-2-10 0v3l-5 2q-1 0-1-1z"/></svg>
        {busy?"Signing out…":"Sign out"}
      </button>
      {error&&<span role="alert">Sign out failed. Try again.</span>}
      {!busy&&<a href="/#/private-room" onClick={()=>setOpen(false)}>Enter room ↗</a>}
    </span>}
  </span>;
}
