"use client";
import {useEffect, useId, useRef, useState} from "react";
import "./VideoAccess.css";

let pending: Promise<boolean> | undefined;
function session(fresh = false) {
  if (pending && !fresh) return pending;
  const request = fetch("/api/access-session", {
    credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(8000),
  }).then(async response => response.ok && (await response.json()).authenticated === true)
    .finally(() => { if (pending === request) pending = undefined; });
  pending = request;
  return request;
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
  const version = useRef(0);
  const checking = useRef(false);
  const cancel = () => window.clearTimeout(delay.current);
  useEffect(()=>{
    let mounted=true;
    function sync(){
      if (document.hidden || busy || checking.current) return;
      const ticket = ++version.current;
      session().then(ok=>{
        if (!mounted || version.current !== ticket) return;
        setActive(ok);
        if (!ok) setOpen(false);
      }).catch(()=>{ /* Keep the last confirmed state while offline. */ });
    }
    function onStorage(event: StorageEvent) {
      if (event.key !== "fx-signed-out") { sync(); return; }
      pending = undefined;
      ++version.current;
      checking.current = false;
      setActive(false);
      setOpen(false);
      setError(false);
    }
    sync();
    const timer=window.setInterval(sync,60000);
    window.addEventListener("focus",sync);
    window.addEventListener("pageshow",sync);
    window.addEventListener("storage",onStorage);
    document.addEventListener("visibilitychange",sync);
    return ()=>{
      mounted=false;
      ++version.current;
      checking.current = false;
      window.clearInterval(timer);
      window.removeEventListener("focus",sync);
      window.removeEventListener("pageshow",sync);
      window.removeEventListener("storage",onStorage);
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
  function showPlans() {
    setOpen(false);
    setActive(false);
    if (onEnter) onEnter();
    else window.location.assign("/access#plans");
  }
  async function handleClick(pointer: boolean) {
    if (busy || checking.current) return;
    cancel();
    if (!active) { showPlans(); return; }
    // A tab restored from history may still display the previous session.
    const ticket = ++version.current;
    checking.current = true;
    try {
      const verified = await session(true);
      if (ticket !== version.current) return;
      if (!verified) { showPlans(); return; }
      if (pointer && window.matchMedia("(hover:hover)").matches) setOpen(true);
      else setOpen(value => !value);
    } catch {
      if (ticket === version.current) showPlans();
    } finally {
      if (ticket === version.current) checking.current = false;
    }
  }
  async function signOut(){
    if(busy)return;
    ++version.current;
    pending = undefined;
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
      if (window.location.pathname === "/access" && onEnter) {
        window.history.replaceState(window.history.state, "", "/access#plans");
        setBusy(false);
        onEnter();
      } else {
        window.location.replace("/access#plans");
      }
    } catch {setBusy(false);setError(true);setOpen(true);}
  }
  return <span className="fx-video-access" ref={root}
    onPointerEnter={e=>{cancel();if(active && e.pointerType==="mouse")setOpen(true)}}
    onPointerLeave={e=>{if(e.pointerType==="mouse"&&!busy&&!root.current?.matches(":focus-within"))delay.current=window.setTimeout(()=>setOpen(false),240)}}>
    <button ref={trigger} type="button" className="fx-video-trigger" aria-label={active ? "Direct call and session options" : "FX-Call · View access plans"} title={active ? "FX-Call" : "FX-Call · BASIC / PRO / VIP"} aria-expanded={active ? open : undefined} aria-controls={open ? id : undefined} onClick={event => void handleClick(event.detail > 0)}>
      <svg viewBox="0 0 48 40" aria-hidden="true" fill={active ? "#82ffdc" : "#effaff"}>
        <rect x="3" y="8" width="26" height="24" rx="5" />
        <path d="M32 16 42 10Q45 8 45 12V28Q45 32 42 30L32 24Z" />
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
