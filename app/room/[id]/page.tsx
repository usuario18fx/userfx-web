"use client";
import RoomComposer, { sensitive } from "./RoomComposer";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  Room,
  RoomEvent,
  Participant,
  Track,
  ConnectionState,
} from "livekit-client";
import Icon from "./Icon";
import MediaTray from "./MediaTray";
import FXModules from "./FXModules";
import {LocalVideoTrack, LocalAudioTrack} from "livekit-client";
import styles from "./room.module.css";

type Info = {
  title: string;
  description?: string;
  mode: "private" | "general" | "live";
  cover?: string;
  host?: string;
  capacity: number;
  isHost: boolean;
  waiting: boolean;
  expires: number;
};
type RequestRow = { name: string; target: string };
function Media({ track, local }: { track: Track; local: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (local && track.kind === Track.Kind.Audio) return;
    const element = track.attach();
    if (local) element.muted = true;
    ref.current?.append(element);
    return () => {
      track.detach(element);
      element.remove();
    };
  }, [track, local]);
  return <div className={styles.media} ref={ref} data-local={local && track.source === Track.Source.Camera} />;
}
function Signal({participant}:{participant:Participant}){
  const [level,setLevel]=useState(0);
  useEffect(()=>{
    const timer=setInterval(()=>setLevel(Math.min(1,participant.audioLevel*3)),120);
    return ()=>clearInterval(timer);
  },[participant]);
  return (
<span className={styles.signal} aria-label="Nivel del micrófono">
{Array.from({length:12},(_,i)=>(
<i key={i} style={{opacity:level>i/12?1:.18}} />
))}
</span>
  );
}
export default function RoomPage() {
  const id = useParams<{ id: string }>()?.id ?? "";
  const [info, setInfo] = useState<Info>();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  // FX_LANGUAGE_GUIDE_V1
  const [lang,setLang]=useState<"en"|"es"|"fr">("en");
  const [languageGuide,setLanguageGuide]=useState(false);
  const [sessionEnded,setSessionEnded]=useState(false);
  const words={en:["WAITING ROOM","Connecting…","PRIVATE CALL","Waiting for the host to admit you…","Request access","Cancel","Session ended or unavailable","Return to USERFX","Language"],es:["SALA DE ESPERA","Conectando…","LLAMADA PRIVADA","Esperando aprobación del anfitrión…","Solicitar acceso","Cancelar","Sesión finalizada o no disponible","Volver a USERFX","Idioma"],fr:["SALLE D’ATTENTE","Connexion…","APPEL PRIVÉ","En attente de l’hôte…","Demander l’accès","Annuler","Session terminée ou indisponible","Retour à USERFX","Langue"]}[lang];
  useEffect(()=>{
    let show=true;
    const browser=navigator.language.slice(0,2);
    let saved:string|null=null;
    try{saved=localStorage.getItem("fx-room-language");show=!localStorage.getItem("fx-room-language-guide");}catch{}
    const chosen=saved||browser;
    setLang(chosen==="es"||chosen==="fr"?chosen:"en");
    setLanguageGuide(show);
    try{localStorage.setItem("fx-room-language-guide","1")}catch{}
    const timer=setTimeout(()=>setLanguageGuide(false),8000);
    return ()=>clearTimeout(timer);
  },[]);
  function chooseLanguage(value:"en"|"es"|"fr"){
    setLang(value);setLanguageGuide(false);
    try{localStorage.setItem("fx-room-language",value)}catch{}
  }
  const [mic, setMic] = useState(false);
  const [cam, setCam] = useState(false);
  useEffect(() => {
    try {
      const key = "fx-join:" + id;
      const raw = sessionStorage.getItem(key);
      if (!raw) return;
      sessionStorage.removeItem(key);
      const prefs = JSON.parse(raw);
      if (!(prefs.expires > Date.now())) return;
      if (typeof prefs.name === "string") setName(prefs.name.slice(0, 32));
      setMic(prefs.mic === true);
      setCam(prefs.cam === true);
    } catch {}
  }, [id]);
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);
  // FX_INSTANT_CALL_V1
  const guestAuto = useRef("");
  const [guestGuide, setGuestGuide] = useState("");
  const directGuest = !!info && !info.isHost && info.mode === "private" && info.capacity === 2 && info.waiting;
  const [room, setRoom] = useState<Room>();
  // FX_SECURITY_MAX_V1
  const [securityEvents,setSecurityEvents]=useState<string[]>([]);
  useEffect(()=>{
    const root=document.querySelector<HTMLElement>('[data-fx-security]');
    if(!root)return;
    let captureUntil=0, timer:ReturnType<typeof setTimeout>|undefined;
    const recent=new Map<string,number>();
    const sync=()=>{root.dataset.fxHidden=String(document.hidden||!document.hasFocus()||Date.now()<captureUntil)};
    const reportEvent=(event:string)=>{
      if(!room||room.state!==ConnectionState.Connected)return;
      const now=Date.now();if(now-(recent.get(event)||0)<2000)return;recent.set(event,now);
      void room.localParticipant.publishData(new TextEncoder().encode(event),{reliable:true,topic:'fx-security-v1',destinationIdentities:['host']}).catch(()=>{});
    };
    const visibility=()=>{sync();if(document.hidden)reportEvent('Tab hidden')};
    const blur=()=>{sync();reportEvent('Window lost focus')};
    const leave=(e:MouseEvent)=>{if(!e.relatedTarget)reportEvent('Cursor left window')};
    const key=(e:KeyboardEvent)=>{
      if(e.key==='PrintScreen'||e.code==='PrintScreen'||(e.metaKey&&e.shiftKey&&['Digit3','Digit4','Digit5','KeyS'].includes(e.code))){
        e.preventDefault();e.stopPropagation();captureUntil=Date.now()+1800;sync();reportEvent('Capture shortcut observed');clearTimeout(timer);timer=setTimeout(sync,1850);
      }
    };
    const block=(e:Event)=>{if(e.target instanceof Element&&e.target.closest('video,canvas,[data-fx-watermark]'))e.preventDefault()};
    const receive=(payload:Uint8Array,participant?:Participant,_kind?:unknown,topic?:string)=>{
      if(!info?.isHost||topic!=='fx-security-v1'||!participant||payload.length>100)return;
      const senderKey="receive:"+participant.identity;const now=Date.now();
      if(now-(recent.get(senderKey)||0)<1000)return;recent.set(senderKey,now);
      const event=new TextDecoder().decode(payload);if(!['Tab hidden','Window lost focus','Cursor left window','Capture shortcut observed'].includes(event))return;
      setSecurityEvents(old=>[new Date().toLocaleTimeString()+' · '+(participant.name||participant.identity)+' · '+event,...old].slice(0,50));
    };
    sync();document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',blur);window.addEventListener('focus',sync);document.addEventListener('mouseout',leave);window.addEventListener('keydown',key,true);window.addEventListener('keyup',key,true);root.addEventListener('contextmenu',block);root.addEventListener('dragstart',block);room?.on(RoomEvent.DataReceived,receive);
    return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',blur);window.removeEventListener('focus',sync);document.removeEventListener('mouseout',leave);window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',key,true);root.removeEventListener('contextmenu',block);root.removeEventListener('dragstart',block);room?.off(RoomEvent.DataReceived,receive);delete root.dataset.fxHidden};
  },[room,info?.isHost]);
  const [people, setPeople] = useState<Participant[]>([]);
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [showSensitive,setShowSensitive]=useState(false);
  const [messages, setMessages] = useState<string[]>([]);
  const [reactions,setReactions]=useState<{id:number;icon:string;name:string}[]>([]);
  const reactionId=useRef(0);
  function showReaction(icon:string,name:string){
    const id=++reactionId.current;
    setReactions(old=>[...old.slice(-7),{id,icon,name}]);
    window.setTimeout(()=>setReactions(old=>old.filter(r=>r.id!==id)),3500);
  }
  const [chat, setChat] = useState(false);
  const [publish, setPublish] = useState(false);
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const [lockedAudio, setLockedAudio] = useState(false);
  const [pin, setPin] = useState("");
  // FX_VIEW_ALERT_V1
  const [viewAlerts,setViewAlerts]=useState<{id:number;text:string}[]>([]);
  const viewSequence=useRef(0);
  const viewRecent=useRef(new Map<string,number>());
  useEffect(()=>{
    setViewAlerts([]);viewRecent.current.clear();
    if(!room)return;
    const recent=new Map<string,number>();
    const receive=(payload:Uint8Array,sender?:Participant,_kind?:unknown,topic?:string)=>{
      if(topic!=="fx-view-alert-v1"||!sender||payload.length>32)return;
      const action=new TextDecoder().decode(payload);
      if(!["pin","unpin","fullscreen"].includes(action))return;
      const key=sender.identity+":"+action;const now=Date.now();
      if(now-(recent.get(key)||0)<3000)return;recent.set(key,now);
      const label=action==="pin"?"Pinned your video":action==="unpin"?"Unpinned your video":"Opened your video in fullscreen";
      const entry={id:++viewSequence.current,text:(sender.name||sender.identity)+" · "+label};
      setViewAlerts(old=>[entry,...old].slice(0,5));
    };
    room.on(RoomEvent.DataReceived,receive);
    return()=>{room.off(RoomEvent.DataReceived,receive)};
  },[room]);
  function sendViewAlert(target:string,action:"pin"|"unpin"|"fullscreen"){
    if(!room||room.state!==ConnectionState.Connected||!target||target===room.localParticipant.identity||!room.remoteParticipants.has(target))return;
    const key=target+":"+action;const now=Date.now();
    if(now-(viewRecent.current.get(key)||0)<3000)return;
    viewRecent.current.set(key,now);
    void room.localParticipant.publishData(new TextEncoder().encode(action),{reliable:true,topic:"fx-view-alert-v1",destinationIdentities:[target]}).catch(()=>{});
  }

  const current = useRef<Room | null>(null);
  const [tab,setTab]=useState("Video");
  const [panel, setPanel] = useState("");
  const [startTool,setStartTool]=useState("");
  const [sharing,setSharing]=useState(false);
  const [awake,setAwake]=useState(true);
  const hideTimer=useRef<number | undefined>(undefined);
  function wake(){
    setAwake(true);
    clearTimeout(hideTimer.current);
    hideTimer.current=window.setTimeout(()=>setAwake(false),2800);
  }
  useEffect(()=>{
    if(room)wake();
    return ()=>clearTimeout(hideTimer.current);
  },[room]);
  // FX_SPLIT_V2
  const [quick, setQuick] = useState("");
  const [filterOpen,setFilterOpen]=useState(false);
  const [look,setLook]=useState("Original");
  const [advancedVideo,setAdvancedVideo]=useState(false);
  const looks:Record<string,string>={"Original": "none", "Vivid": "saturate(1.65) contrast(1.12)", "Cool": "sepia(.15) hue-rotate(155deg) saturate(.85)", "Warm": "sepia(.3) saturate(1.3)", "B&W": "grayscale(1)", "Vintage": "sepia(.65) contrast(.85)"};
  const previewGrid=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(!filterOpen||quick!=="video")return;const timer=setInterval(()=>{const grid=previewGrid.current;const source=document.querySelector<HTMLVideoElement>('video[data-local="true"], [data-local="true"] video');if(!grid)return;grid.querySelectorAll("video").forEach(v=>{const stream=source?.srcObject??null;if(v.srcObject!==stream)v.srcObject=stream;if(stream)v.play().catch(()=>{})});},250);return()=>clearInterval(timer)},[filterOpen,quick]);
  useEffect(()=>{const close=(e:PointerEvent)=>{if(!(e.target instanceof Element)||!e.target.closest("[data-fx-quick]"))setQuick("")};const key=(e:KeyboardEvent)=>{if(e.key==="Escape")setQuick("")};document.addEventListener("pointerdown",close);document.addEventListener("keydown",key);return()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",key)}},[]);
  const [devices,setDevices]=useState<MediaDeviceInfo[]>([]);
  const [camera,setCamera]=useState("");
  const [microphone,setMicrophone]=useState("");
  const [quality,setQuality]=useState(720);
  const [fps,setFps]=useState(30);
  const [prefsReady,setPrefsReady]=useState(false);
  const [noise,setNoise]=useState(true);
  const [echo,setEcho]=useState(true);
  const [mirror,setMirror]=useState(true);
  const [crop,setCrop]=useState(false);
  const [elapsed,setElapsed]=useState(0);
  const [preview,setPreview]=useState(false);
  const [page,setPage]=useState(0);
  const [unread,setUnread]=useState(0);
  const [reconnecting,setReconnecting]=useState(false);
  const view=useRef<HTMLVideoElement>(null);
  const feed=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    try {
      const p=JSON.parse(localStorage.getItem("fx-studio-preferences-v1")||"{}");
      if([360,540,720,1080,1440,2160].includes(p.quality))setQuality(p.quality);
      if([15,24,30,60].includes(p.fps))setFps(p.fps);
      for(const [key,set] of [["noise",setNoise],["echo",setEcho],["mirror",setMirror],["crop",setCrop]] as const){
        if(typeof p[key]==="boolean")set(p[key]);
      }
    }catch{}finally{setPrefsReady(true)}
  },[]);
  useEffect(()=>{
    if(!prefsReady)return;
    try{localStorage.setItem("fx-studio-preferences-v1",JSON.stringify({quality,fps,noise,echo,mirror,crop}))}catch{}
  },[prefsReady,quality,fps,noise,echo,mirror,crop]);
  const resolution={width:Math.round(quality*16/9),height:quality,frameRate:fps};
  const videoOptions={resolution,deviceId:camera||undefined};
  const audioOptions={deviceId:microphone||undefined,noiseSuppression:noise,echoCancellation:echo};
  useEffect(()=>{
    if(!room)return;
    const start=Date.now();
    const timer=setInterval(()=>setElapsed(Math.floor((Date.now()-start)/1000)),1000);
    return ()=>clearInterval(timer);
  },[room]);
  useEffect(()=>{
    if(panel==="Chat" && feed.current){
      feed.current.scrollTop=feed.current.scrollHeight;
      setUnread(0);
    }
  },[messages,panel]);
  useEffect(()=>{
    const media=navigator.mediaDevices;
    if(!media?.enumerateDevices)return;
    const load=()=>void media.enumerateDevices().then(setDevices).catch(()=>{});
    load();
    media.addEventListener("devicechange",load);
    return ()=>media.removeEventListener("devicechange",load);
  },[panel,room,preview]);
  useEffect(()=>{
    if(!preview||room)return;
    let active=true;
    let stream:MediaStream|undefined;
    const stop=()=>stream?.getTracks().forEach(track=>track.stop());
    async function start(){
      try{
        stream=await navigator.mediaDevices.getUserMedia({video:{deviceId:camera||undefined,width:{ideal:resolution.width},height:{ideal:quality},frameRate:{ideal:fps}}});
        if(!active||!view.current)return stop();
        view.current.srcObject=stream;
        setDevices(await navigator.mediaDevices.enumerateDevices());
      }catch(e){if(active){setPreview(false);setCam(false);report(e)}}
    }
    void start();
    return ()=>{active=false;stop()};
  },[preview,room,camera,quality,fps]);
  function toggle(section:string){
    setPanel(old=>old===section?"":section);
  }
  async function configure(kind:"audio"|"video",value:string,height=quality,suppress=noise,cancel=echo,rate=fps){
    setError("");
    try{
      const participant=room?.localParticipant;
      if(kind==="video"){
        const track=participant?.getTrackPublication(Track.Source.Camera)?.track;
        if(track instanceof LocalVideoTrack && participant?.isCameraEnabled)
          await track.restartTrack({deviceId:value||undefined,resolution:{width:Math.round(height*16/9),height,frameRate:rate}});
        setCamera(value);
        setQuality(height);
        setFps(rate);
      }else{
        const track=participant?.getTrackPublication(Track.Source.Microphone)?.track;
        if(track instanceof LocalAudioTrack && participant?.isMicrophoneEnabled)
          await track.restartTrack({deviceId:value||undefined,noiseSuppression:suppress,echoCancellation:cancel});
        setMicrophone(value);
        setNoise(suppress);
        setEcho(cancel);
      }
    }catch(e){report(e)}
  }
  // FX_CONNECTION_LOG_V1
  const [connectionLog,setConnectionLog]=useState<{identity:string;name:string;ip:string|null;at:string}[]>([]);
  const [blockedIPs,setBlockedIPs]=useState<string[]>([]);
  async function refreshConnections(){try{const data=await api("connection-log");setConnectionLog(data.entries);setBlockedIPs(data.blocked)}catch(e){report(e)}}
  async function changeIP(ip:string,blocked:boolean){try{await api(blocked?"unblock-ip":"block-ip",ip);await refreshConnections()}catch(e){report(e)}}
  const generation = useRef(0);
  async function api(action: string, target?: string) {
    const res = await fetch("/api/nova-studio/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, target, name }),
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json();
    if (!res.ok) throw Object.assign(Error(data.error || "Error de conexión"),{status:res.status});
    return data;
  }
  function report(e: unknown) {
    if(e instanceof Error && "status" in e && e.status===404 && !info?.isHost){leave();setSessionEnded(true);return;}
    const msg=e instanceof Error?e.message:"No se pudo completar la acción.";
    setError(e instanceof Error && (e.name==="NotAllowedError"||/permission denied/i.test(msg))?"Permiso denegado. Revisa los permisos del sitio en la barra de direcciones y vuelve a intentarlo.":msg);
  }
  function leave() {
    generation.current++;
    const active = current.current;
    current.current = null;
    void active?.disconnect();
    setMic(false);setCam(false);setPanel("");setPreview(false);setElapsed(0);setPage(0);setUnread(0);setReconnecting(false);
    setRoom(undefined);
    setSharing(false);setStartTool("");setQuick("");
    setPeople([]);
    setMessages([]);setShowSensitive(false);setText("");
    setReactions([]);
    setRequests([]);
    setWaiting(false);
    setBusy(false);
    setPin("");
  }
  useEffect(() => {
    let active = true;
    setInfo(undefined);
    setSessionEnded(false);
    api("preview")
      .then((data) => {
        if (active) setInfo(data);
      })
      .catch((e) => {
        if (active) report(e);
      });
    const close = () => leave();
    window.addEventListener("pagehide", close);
    return () => {
      active = false;
      window.removeEventListener("pagehide", close);
      if(current.current)leave();
    };
  }, [id]);
  useEffect(() => {
    if (!room || !info?.isHost) return;
    let active = true;
    const check = () =>
      api("queue")
        .then((data) => {
          if (active) setRequests(data.requests);
        })
        .catch((e) => {
          if (active) report(e);
        });
    void check();
    const t = setInterval(check, 4500);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [room, info]);
  useEffect(() => {
    if (!waiting || busy) return;
    const t = setTimeout(() => void join(), 4000);
    return () => clearTimeout(t);
  }, [waiting, busy]);
  function message(s: string) {
    setUnread(n=>n+1);
    setMessages((m) => [...m.slice(-79), s]);
  }
  useEffect(() => {
    if (!prefsReady || !info?.isHost || busy || room) return;
    try {
      const key = "fx-host-entry:" + id;
      const expires = Number(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      if (expires > Date.now()) void join();
    } catch {}
  }, [prefsReady, info, id, busy, room]);
  useEffect(() => {
    if (!directGuest || !prefsReady || busy || room || waiting || guestAuto.current === id) return;
    guestAuto.current = id;
    setMic(false); setCam(false);
    void join();
  }, [directGuest, prefsReady, busy, room, waiting, id]);
  useEffect(() => {
    if (!directGuest || !room) { setGuestGuide(""); return; }
    setGuestGuide("Use the camera and microphone buttons when you're ready.");
    const timeout = setTimeout(() => setGuestGuide(""), 6500);
    return () => clearTimeout(timeout);
  }, [directGuest, room]);
  async function join() {
    if (busy || room || sessionEnded) return;
    const g = ++generation.current;
    setBusy(true);setPreview(false);setPanel("");
    setError("");
    try {
      const auth = await api("join");
      if (g !== generation.current) return;
      if (auth.pending) {
        setWaiting(true);
        return;
      }
      setWaiting(false);
      const call = new Room({
  adaptiveStream: true,
  dynacast: true,
  publishDefaults: {
    videoCodec: "vp9",
    backupCodec: true,
    simulcast: true,
    videoEncoding: {
      maxBitrate: quality >= 2160 ? 20000000 :
                  quality >= 1440 ? 12000000 :
                  quality >= 1080 ? 8000000 :
                  quality >= 720 ? 4000000 : 1500000,
      maxFramerate: fps,
    },
  },
});
      current.current = call;
      const refresh = () => {
        if (current.current !== call) return;
        setPeople([
          call.localParticipant,
          ...Array.from(call.remoteParticipants.values()),
        ]);
        setLockedAudio(!call.canPlaybackAudio);
      };
      for (const event of [
        RoomEvent.ParticipantConnected,
        RoomEvent.ParticipantDisconnected,
        RoomEvent.TrackSubscribed,
        RoomEvent.TrackUnsubscribed,
        RoomEvent.LocalTrackPublished,
        RoomEvent.LocalTrackUnpublished,
        RoomEvent.TrackMuted,
        RoomEvent.TrackUnmuted,
        RoomEvent.AudioPlaybackStatusChanged,
      ] as const)
        call.on(event, refresh);
      call.on(RoomEvent.Reconnecting,()=>setReconnecting(true));
      call.on(RoomEvent.Reconnected,()=>{setReconnecting(false);refresh()});
      call.on(RoomEvent.Disconnected, () => {
        if (current.current === call) {
          leave();
          if (!auth.isHost) void api("guest-control").then(data => {
            if (data.waiting) { setError(""); setWaiting(true); }
            else setError(data.blocked ? "Access denied." : "Se cerró la conexión.");
          }).catch(report);
          else setError("Se cerró la conexión.");
        }
      });
      call.on(RoomEvent.DataReceived, (payload, p, kind, topic) => {
        if (auth.chat && topic === "fx-reaction" && p && payload.length<=32){
          const icon=new TextDecoder().decode(payload);
          if (["👏","❤️","🔥"].includes(icon)) showReaction(icon,p.name||p.identity);
          return;
        }
        if (auth.chat && topic === "nova" && p && payload.length <= 1600)
          message(
            (p.identity === "host" ? "★ " : "") +
              p.name +
              " · " +
              new TextDecoder().decode(payload).slice(0, 350),
          );
      });
      await call.connect(auth.url, auth.token);
      if (g !== generation.current) {
        await call.disconnect();
        return;
      }
      try{
        const key="fx-start:"+id;
        const pref=JSON.parse(sessionStorage.getItem(key)||"null");
        sessionStorage.removeItem(key);
        if(pref?.expires>Date.now()){
          setStartTool(pref.tool);
          if(auth.publish && ["video","image"].includes(pref.tool))setPanel("Multimedia");
        }
      }catch{}
      setRoom(call);
      setPublish(auth.publish);
      setChat(auth.chat);
      if (auth.publish && mic && !directGuest) void call.localParticipant.setMicrophoneEnabled(true,audioOptions).catch(report);
      if (auth.publish && cam && !directGuest) void call.localParticipant.setCameraEnabled(true,videoOptions).catch(report);
      refresh();
    } catch (e) {
      if (g === generation.current) {
        leave();
        report(e);
      }
    } finally {
      if (g === generation.current) setBusy(false);
    }
  }
  // FX_HOST_CONTROL_V1
  useEffect(() => {
    if (!room || info?.isHost) return;
    let active = true, checking = false;
    const check = async () => {
      if (checking) return;
      checking = true;
      try {
        const data = await api("guest-control");
        if (!active || current.current !== room) return;
        if (data.waiting || data.blocked) {
          leave(); setWaiting(!!data.waiting); return;
        }
        if (data.request === "request-camera" && confirm("Host requests your camera. Turn it on?"))
          await room.localParticipant.setCameraEnabled(true, videoOptions);
        if (data.request === "request-mic" && confirm("Host requests your microphone. Unmute?"))
          await room.localParticipant.setMicrophoneEnabled(true, audioOptions);
      } catch (e) { if (active) report(e); }
      finally { checking = false; }
    };
    const timer = setInterval(() => void check(), 3000);
    return () => { active = false; clearInterval(timer); };
  }, [room, info?.isHost, camera, microphone, quality, fps, noise, echo]);
  async function control(action: string, target?: string) {
    setError("");
    try {
      if (action === "copy") {
        await navigator.clipboard.writeText(location.origin + "/room/" + id);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
        return;
      }
      if (action === "close" && !confirm("¿Cerrar la sala para todos?")) return;
      await api(action, target);
      if (action === "close") {
        leave();
        location.replace("/");
        return;
      }
      if (target) setRequests((old) => old.filter((r) => r.target !== target));
    } catch (e) {
      report(e);
    }
  }
  const local = room?.localParticipant;
  async function react(icon:string){
    if(!chat||!local||room?.state!==ConnectionState.Connected)return;
    try{
      await local.publishData(new TextEncoder().encode(icon),{reliable:true,topic:"fx-reaction"});
      showReaction(icon,"Yo");
    }catch(e){report(e)}
  }
  async function send(value: string, clear = false) {
    if (!chat || !value.trim() || !local || room?.state !== ConnectionState.Connected)
      return;
    try {
      await local.publishData(new TextEncoder().encode(value), {
        reliable: true,
        topic: "nova",
      });
      message("Yo · " + value);
      if (clear) setText((old) => (old === value ? "" : old));
    } catch (e) {
      report(e);
    }
  }
  const tiles = people.filter(
    (p) => info?.mode !== "live" || p.identity === "host",
  ).sort((a,b)=>Number(b.isScreenShareEnabled)-Number(a.isScreenShareEnabled));
  const pinned = tiles.find((p) => p.identity === pin);
  const mode=info?.mode;
  const canPublish=room?publish:!!info&&(mode!=="live"||info.isHost);
  const onAir=room?.state===ConnectionState.Connected && mode==="live" && tiles.some(p=>[...p.trackPublications.values()].some(pub=>!!pub.track&&!pub.isMuted)) && !reconnecting;
  const seconds=new Date(elapsed*1000).toISOString().slice(11,19);
  const total=Math.ceil(tiles.length/4);
  const index=Math.min(page,Math.max(0,total-1));
  const presenters=tiles.filter(p=>p.isScreenShareEnabled).map(p=>p.identity).join(",");
  useEffect(()=>{
    if(presenters)setPage(0);
  },[presenters]);
  const visible=pinned?[pinned]:tiles.slice(index*4,index*4+4);
  const videoOn=local?local.isCameraEnabled:cam;
  const audioOn=local?local.isMicrophoneEnabled:mic;
  const changeMedia=(video:boolean)=>{
    setError("");
    if(!local){
      if(video){setCam(!cam);setPreview(!cam)}
      else setMic(!mic);
      return;
    }
    if(video)void local.setCameraEnabled(!videoOn,videoOptions).catch(report);
    else void local.setMicrophoneEnabled(!audioOn,audioOptions).catch(report);
  };
  const micLabel=audioOn?"Silenciar micrófono":"Activar micrófono";
  const camLabel=videoOn?"Apagar cámara":"Activar cámara";
  const section=canPublish?tab:"Vista";
  const status=reconnecting?"Reconectando":onAir?"En vivo":room?mode==="live"?"En espera":"En sala":waiting?"En espera":"Antesala";
  const shareLabel=local?.isScreenShareEnabled?"Dejar de compartir":"Compartir pantalla";
  if(sessionEnded) return (
<main className={styles.page} style={{display:"grid",placeItems:"center",minHeight:"100dvh"}}>
<section style={{display:"grid",gap:18,textAlign:"center",padding:24}}>
<strong>
FX-ROOMCALL
</strong>
<h1>
{words[6]}
</h1>
<a className={styles.primary} href="https://www.user18fx.com/">
{words[7]}
</a>
</section>
</main>
  );
  return (
<main data-connected={!!room} data-awake={awake||!!quick||lockedAudio} data-fx-security="true" style={{"--fx-local-look":looks[look]} as React.CSSProperties} className={styles.page} data-onair={!!onAir} data-mirror={mirror} data-crop={crop} onKeyDown={e=>{if(e.key==="Escape"){setPanel("");setAdvancedVideo(false)}}}>
<style>{`[data-fx-security][data-fx-hidden="true"] video,[data-fx-security][data-fx-hidden="true"] canvas{visibility:hidden!important}[data-fx-security][data-fx-hidden="true"] [data-fx-watermark]{visibility:hidden!important}`}</style>
{room && (
<details style={{position:"absolute",top:8,right:8,zIndex:40,maxWidth:"min(320px,80vw)",background:"#181b20",borderRadius:5,padding:6,fontSize:11}}>
<summary aria-label="Security and privacy information">
Privacy & security
</summary>
Focus and capture-shortcut alerts may be sent to the host. Browser recording protection is limited. Pinning and fullscreen of a pinned video notify that participant.
</details>
)}
{guestGuide && room && (
<div role="status" onClick={()=>setGuestGuide("")} style={{position:"fixed",bottom:90,left:"50%",transform:"translateX(-50%)",zIndex:80,maxWidth:"85vw",background:"#20262d",color:"white",padding:"10px 14px",borderRadius:8,fontSize:13}}>
{guestGuide}
</div>
)}
{room&&viewAlerts.length>0&&<section aria-label="FX VIEW ALERT" aria-live="polite" style={{position:"fixed",left:12,top:70,zIndex:90,width:"min(320px,calc(100vw - 24px))",background:"#171717",color:"white",border:"1px solid #b99a65",padding:12,borderRadius:6}}>
<strong>
FX VIEW ALERT
</strong>
{viewAlerts.map(entry=><div key={entry.id} style={{display:"flex",alignItems:"center",gap:8,fontSize:12,paddingTop:8}}>
<span style={{flex:1}}>
{entry.text}
</span>
<button type="button" aria-label="Dismiss alert" onClick={()=>setViewAlerts(old=>old.filter(item=>item.id!==entry.id))}>
×
</button>
</div>)}
</section>}
{room&&<div data-fx-watermark="true" aria-hidden="true" style={{position:"fixed",inset:0,zIndex:30,pointerEvents:"none",display:"grid",gridTemplateColumns:"repeat(3,1fr)",alignItems:"center",textAlign:"center",opacity:.22,color:"white",fontSize:13}}>
{Array.from({length:9},(_,i)=><span key={i} style={{transform:"rotate(-25deg)"}}>
{room.localParticipant.identity} · FX ROOM
</span>)}
</div>}
{info?.isHost&&securityEvents.length>0&&<details open style={{position:"fixed",right:12,top:70,zIndex:80,background:"#171717",color:"white",padding:10,maxWidth:340,maxHeight:180,overflow:"auto"}}>
<summary>
FX SECURITY · {securityEvents.length} events
</summary>
<div role="log">
{securityEvents.map((event,i)=><div key={i} style={{fontSize:12}}>
{event}
</div>)}
</div>
</details>}
<header>
<b>
<Icon name="wave" />
FX-ROOMCALL
</b>
<span className={styles.badge}>
{status}
</span>
{room && (
<time>
{seconds}
</time>
)}
<div className={styles.spacer} />
{!info?.isHost && (
<div style={{position:"relative",zIndex:45,flexShrink:0}}>
<style>{`@keyframes fxLanguageArrow{0%,100%{transform:translate(-5px,7px) rotate(-4deg)}50%{transform:translate(2px,-3px) rotate(2deg)}}.fx-language-arrow{animation:fxLanguageArrow 1.5s ease-in-out infinite;filter:drop-shadow(0 3px 4px #0009)}@media(prefers-reduced-motion:reduce){.fx-language-arrow{animation:none}}`}</style>
<select aria-label={words[8]} value={lang} onPointerDown={()=>setLanguageGuide(false)} onChange={e=>chooseLanguage(e.target.value as "en"|"es"|"fr")} style={{background:"linear-gradient(#385775,#14283b)",color:"#e8f1ff",border:"1px solid #779bbd",borderRadius:6,padding:8}}>
<option value="en">EN · English</option>
<option value="es">ES · Español</option>
<option value="fr">FR · Français</option>
</select>
{languageGuide && !room && (
<svg aria-hidden="true" className="fx-language-arrow" viewBox="0 0 132 94" width="112" height="80" style={{position:"absolute",right:12,top:"100%",pointerEvents:"none"}}>
<defs>
<linearGradient id="fxLanguageMetal" x1="0" y1="0" x2=".7" y2="1">
<stop offset="0" stopColor="#e3f3ff" />
<stop offset=".24" stopColor="#91c6ef" />
<stop offset=".43" stopColor="#315f91" />
<stop offset=".57" stopColor="#729dc8" />
<stop offset=".8" stopColor="#173b63" />
<stop offset="1" stopColor="#467fb2" />
</linearGradient>
</defs>
<path d="M7 79 C62 90 109 66 97 28 L79 37 L91 4 L120 25 L106 27 C121 77 66 100 7 79Z" fill="url(#fxLanguageMetal)" stroke="#a2c7e8" strokeWidth="1.1" />
</svg>
)}
</div>
)}
{info && (
<button title="Copiar invitación" aria-label="Copiar invitación" onClick={()=>control("copy")}>
<Icon name="link" />
</button>
)}
{info?.isHost && info.mode === "private" && info.capacity === 2 && (
<a href={"https://t.me/share/url?url="+encodeURIComponent(location.origin+"/room/"+id)+"&text="+encodeURIComponent("FX · PRIVATE VIDEO CALL — Join my 1-on-1 call.")} target="_blank" rel="noopener noreferrer">
SEND TO TELEGRAM
</a>
)}
{info?.isHost && (
<button className={styles.end} title="Cerrar sala para todos" onClick={()=>control("close")}>
{room?"Finalizar":"Cerrar sala"}
</button>
)}
</header>
<div className={styles.workspace}>
<section className={styles.stage} onPointerMove={wake} onPointerDown={wake}>
<div className={styles.reactions} aria-live="polite">
{reactions.map(r=>(
<span key={r.id}>
{r.icon} <small>{r.name}</small>
</span>
))}
</div>
{!info && (
<button onClick={()=>location.reload()} disabled={!error}>
{error?"Reintentar":"Preparando sala…"}
</button>
)}
{directGuest && !room && (
<div className={styles.lobby}>
<div className={styles.intro}>
<h1>
{waiting ? words[0] : busy || guestAuto.current !== id ? words[1] : words[2]}
</h1>
{waiting && <p>{words[3]}</p>}
{!waiting && !busy && guestAuto.current === id && (
<button className={styles.primary} onClick={join}>
{words[4]}
</button>
)}
{waiting && (
<button onClick={leave}>
{words[5]}
</button>
)}
<details style={{fontSize:11}}>
<summary>Privacy & security</summary>
Connection IP and access time may be logged and reviewed by the host for up to 24 hours. Camera and microphone start off. Focus and capture-shortcut alerts may be sent to the host during the call. Browser recording protection is limited. Pinning and fullscreen of a pinned video notify that participant.
</details>
</div>
</div>
)}
{info && !room && !directGuest && (
<div className={styles.lobby}>
<div className={styles.art}>
{preview?(
<video ref={view} muted playsInline autoPlay data-local="true" />
):info.cover?(
<img src={info.cover} alt="Portada del evento" />
):(
<Icon name="wave" />
)}
<small>
{preview?"Vista previa local":mode==="live"?"FX / LIVE":mode==="private"?"FX / PRIVATE":"FX / GENERAL"}
</small>
</div>
<div className={styles.intro}>
<small>
{info.host||"Por invitación"} · {info.capacity} plazas
</small>
<h1 title={info.title}>
{info.title}
</h1>
{info.description && (
<p title={info.description}>
{info.description}
</p>
)}
<small>
For room security, connection IP and access time may be logged and reviewed by the host for up to 24 hours.
</small>
{!info.isHost && <input aria-label="Tu nombre" placeholder="Tu nombre" maxLength={32} disabled={waiting||busy} value={name} onChange={e=>setName(e.target.value)} />}
<button className={styles.primary} disabled={!prefsReady||busy||waiting} onClick={join}>
{waiting?"Esperando aprobación…":busy?"Conectando…":info.isHost?mode==="live"?"Iniciar directo":"Abrir sala":info.waiting?"Solicitar acceso":mode==="live"?"Ver directo":"Unirme"}
</button>
{waiting && (
<button onClick={leave}>
Dejar de esperar
</button>
)}
<small>
{canPublish?(audioOn?"Micro activo":"Micro apagado")+" · "+(videoOn?"Cámara activa":"Cámara apagada"):"Solo espectador"}
</small>
</div>
</div>
)}
{room && local && (
<div className={styles.grid} data-count={visible.length}>
{!visible.length && (
<strong>
Esperando al anfitrión…
</strong>
)}
{visible.map(p=>{
 const tracks=Array.from(p.videoTrackPublications.values()).map(pub=>pub.track).filter(t=>!!t&&!t.isMuted);
 const screen=tracks.find(t=>t?.source===Track.Source.ScreenShare);
 return (
<article key={p.identity}>
{!tracks.length && (
<div className={styles.standby}>
{mode==="live"&&info?.cover?(
<img src={info.cover} alt="Portada del directo" />
):(
<div className={styles.avatar}>
{p.name?.slice(0,1).toUpperCase()||"FX"}
</div>
)}
{mode==="live"&&(
<strong>
{info?.title}
</strong>
)}
</div>
)}
{tracks.map(t=>t&&(
<div className={screen&&t!==screen?styles.pip:styles.frame} key={t.sid} data-screen={t===screen}>
<Media track={t} local={p===local} />
</div>
))}
<button className={styles.tag} title={pinned?"Ver mosaico":"Fijar video"} aria-pressed={pin===p.identity} onClick={()=>{sendViewAlert(p.identity,pinned?"unpin":"pin");setPin(pinned?"":p.identity)}}>
<Icon name="mic" off={!p.isMicrophoneEnabled} />
{p.identity==="host"?"★ ":""}{p.name}
{p.isMicrophoneEnabled&&<Signal participant={p} />}
</button>
</article>
 );
})}
{!pinned&&total>1&&(
<button className={styles.next} onClick={()=>setPage((index+1)%total)}>
{index+1} / {total} →
</button>
)}
</div>
)}
{room && (
<div className={styles.audio}>
{people.flatMap(p=>p===local?[]:Array.from(p.audioTrackPublications.values()).map(pub=>pub.track?<Media key={pub.trackSid} track={pub.track} local={false} />:null))}
</div>
)}
</section>
{room&&canPublish&&(
<MediaTray room={room} open={panel==="Multimedia"} initial={startTool==="image"?"image":"video"} toggle={()=>toggle("Multimedia")} sharing={sharing} setSharing={setSharing} />
)}
{panel && panel!=="Multimedia" && (
<aside data-fx-advanced={advancedVideo&&panel==="Ajustes"}>
<header>
<h2>
{panel}
</h2>
<button aria-label="Cerrar panel" onClick={()=>{setPanel("");setAdvancedVideo(false)}}>
<Icon name="close" />
</button>
</header>
{panel==="Ajustes"&&(
<>
{canPublish&&(
<div className={styles.tabs}>
{["Video","Audio","Vista"].map(item=>(
<button type="button" key={item} title={item} aria-label={item} aria-pressed={tab===item} onClick={()=>setTab(item)}>
<span aria-hidden="true" style={{fontSize:20,lineHeight:1}}>
{item==="Video"?"🎥":item==="Audio"?"🎙️":"👁️"}
</span>
</button>
))}
</div>
)}
<div className={styles.options}>
{section==="Video"&&(
<>
<label>
Cámara
<select value={camera} onChange={e=>configure("video",e.target.value)}>
<option value="">
Predeterminada
</option>
{devices.filter(d=>d.kind==="videoinput"&&d.deviceId).map((d,i)=>(
<option key={d.deviceId} value={d.deviceId}>
{d.label||"Cámara "+(i+1)}
</option>
))}
</select>
</label>
<label>
Resolución preferida
<select value={quality} onChange={e=>configure("video",camera,Number(e.target.value))}>
{[360,540,720,1080,1440,2160].map(h=>(
<option key={h} value={h}>
{h}p
</option>
))}
</select>
</label>
<label>
Fotogramas por segundo
<select value={fps} onChange={e=>configure("video",camera,quality,noise,echo,Number(e.target.value))}>
{[15,24,30,60].map(rate=>(
<option key={rate} value={rate}>
{rate} FPS
</option>
))}
</select>
</label>
<small>
La calidad efectiva depende de la cámara y de la conexión.
</small>
<label>
Espejo local
<input type="checkbox" checked={mirror} onChange={e=>setMirror(e.target.checked)} />
</label>
</>
)}
{section==="Audio"&&(
<>
<label>
Micrófono
<select value={microphone} onChange={e=>configure("audio",e.target.value)}>
<option value="">
Predeterminado
</option>
{devices.filter(d=>d.kind==="audioinput"&&d.deviceId).map((d,i)=>(
<option key={d.deviceId} value={d.deviceId}>
{d.label||"Micrófono "+(i+1)}
</option>
))}
</select>
</label>
<label>
Reducir ruido
<input type="checkbox" checked={noise} onChange={e=>configure("audio",microphone,quality,e.target.checked)} />
</label>
<label>
Cancelar eco
<input type="checkbox" checked={echo} onChange={e=>configure("audio",microphone,quality,noise,e.target.checked)} />
</label>
</>
)}
{section==="Vista"&&(
<>
<label>
Llenar encuadre
<input type="checkbox" checked={crop} onChange={e=>setCrop(e.target.checked)} />
</label>
{room&&(
<p>
Conexión · {({excellent:"Excelente",good:"Buena",poor:"Débil",lost:"Perdida",unknown:"Midiendo"})[String(local?.connectionQuality) as "excellent"|"good"|"poor"|"lost"|"unknown"]||"Midiendo"}
</p>
)}
{info&&(
<p>
Invitación válida hasta {new Date(info.expires).toLocaleString("es")}
</p>
)}
</>
)}
</div>
</>
)}
{panel==="Audiencia"&&(
<div className={styles.options}>
{info?.isHost&&room&&(
<details>
<summary>
FX SECURITY · CONNECTION LOG
</summary>
<button onClick={()=>void refreshConnections()}>
Refresh
</button>
<small>
IP blocks apply to new access requests only. Shared networks may be affected.
</small>
{connectionLog.map((entry,i)=>(
<div key={entry.identity+entry.at+i}>
{entry.name} · {entry.ip||"IP unavailable"} · {new Date(entry.at).toLocaleString()}
{entry.ip&&entry.identity!=="host"&&(
<button onClick={()=>{if(confirm("Change access for this IP?"))void changeIP(entry.ip!,blockedIPs.includes(entry.ip!))}}>
{blockedIPs.includes(entry.ip)?"Unblock IP":"Block IP"}
</button>
)}
</div>
))}
</details>
)}
{requests.map(q=>(
<div key={q.target}>
{q.name}
<button onClick={()=>control("approve",q.target)}>
Aceptar
</button>
<button onClick={()=>control("deny",q.target)}>
Rechazar
</button>
</div>
))}
<small>
Participantes · {people.length}
</small>
{people.map(p=>(
<div key={p.identity}>
{p.identity==="host"?"★ ":""}{p.name}
{info?.isHost&&p!==local&&(
<>
{p.isMicrophoneEnabled&&(
<button aria-label="Silenciar" onClick={()=>control("mute",p.identity)}>
<Icon name="mic" off />
</button>
)}
{mode!=="live"&&(
<>
<button onClick={()=>control(p.isCameraEnabled?"stop-camera":"request-camera",p.identity)}>
{p.isCameraEnabled?"Stop camera":"Request camera on"}
</button>
{!p.isMicrophoneEnabled&&(
<button onClick={()=>control("request-mic",p.identity)}>
Request unmute
</button>
)}
</>
)}
<button onClick={()=>control("stop-share",p.identity)}>
Stop sharing
</button>
<button onClick={()=>control("wait",p.identity)}>
Move to waiting room
</button>
<button title="Expulsar" aria-label="Expulsar" onClick={()=>{if(confirm("¿Expulsar a "+p.name+"?"))void control("remove",p.identity)}}>
<Icon name="exit" />
</button>
</>
)}
</div>
))}
</div>
)}
{panel==="Chat"&&chat&&(
<>
<div className={styles.options} ref={feed} aria-live="polite">
{messages.length===0?"Aún no hay mensajes":messages.map((s,i)=>(
<p key={i}>
{!showSensitive && sensitive(s) ? "Contenido +18 oculto" : s}
</p>
))}
</div>
<div>
{["👏","❤️","🔥"].map(icon=>(
<button key={icon} onClick={()=>void react(icon)}>
{icon}
</button>
))}
</div>
<RoomComposer text={text} change={setText} show={showSensitive} toggle={()=>setShowSensitive(v=>!v)} send={()=>send(text,true)} />
</>
)}
</aside>
)}
</div>
{(!directGuest || !!room) && (
<nav aria-label="Controles de sala" onPointerMove={wake} onPointerDown={wake} onFocus={wake}>
{room&&<FXModules initialCC={startTool==="cc"} room={room} mic={!!audioOn} openSecurity={()=>setPanel("Audiencia")} />}
{lockedAudio&&room&&(
<button onClick={()=>room.startAudio().catch(report)}>
Escuchar
</button>
)}
{canPublish&&(
<>
<div data-fx-quick style={{position:"relative",display:"flex",alignItems:"center",gap:2}}>
<button disabled={busy||waiting} aria-label={micLabel} title={micLabel} aria-pressed={audioOn} onClick={()=>changeMedia(false)}>
<Icon name="mic" off={!audioOn} />
</button>
<button type="button" aria-label="Ajustes de Audio" aria-expanded={quick==="audio"} onClick={()=>setQuick(v=>v==="audio"?"":"audio")} style={{minWidth:24,width:24,padding:0}}>
⌃
</button>
{quick==="audio"&&(<div style={{position:"absolute",bottom:"calc(100% + 12px)",left:0,zIndex:1000,width:240,maxWidth:"80vw",background:"#202327",border:"1px solid #ffffff26",borderRadius:9,padding:12,display:"grid",gap:10,color:"white"}}>
<label>Micrófono<select value={microphone} onChange={e=>void configure("audio",e.target.value)}><option value="">Predeterminado</option>{devices.filter(d=>d.kind==="audioinput"&&d.deviceId).map((d,i)=><option key={d.deviceId} value={d.deviceId}>{d.label||"Micrófono "+(i+1)}</option>)}</select></label><label>Reducir ruido<input type="checkbox" checked={noise} onChange={e=>void configure("audio",microphone,quality,e.target.checked)} /></label><label>Cancelar eco<input type="checkbox" checked={echo} onChange={e=>void configure("audio",microphone,quality,noise,e.target.checked)} /></label>
<button type="button" onClick={()=>{setQuick("");setTab("Audio");setPanel("Ajustes")}}>
Audio settings
</button>
</div>)}
</div>
<div data-fx-quick style={{position:"relative",display:"flex",alignItems:"center",gap:2}}>
<button disabled={busy||waiting} aria-label={camLabel} title={camLabel} aria-pressed={videoOn} onClick={()=>changeMedia(true)}>
<Icon name="cam" off={!videoOn} />
</button>
<button type="button" aria-label="Ajustes de Video" aria-expanded={quick==="video"} onClick={()=>setQuick(v=>v==="video"?"":"video")} style={{minWidth:24,width:24,padding:0}}>
⌃
</button>
{quick==="video"&&(<div style={{position:"absolute",bottom:"calc(100% + 12px)",left:0,zIndex:1000,width:240,maxWidth:"80vw",background:"#202327",border:"1px solid #ffffff26",borderRadius:9,padding:12,display:"grid",gap:10,color:"white"}}>
<label>Cámara<select value={camera} onChange={e=>void configure("video",e.target.value)}><option value="">Predeterminada</option>{devices.filter(d=>d.kind==="videoinput"&&d.deviceId).map((d,i)=><option key={d.deviceId} value={d.deviceId}>{d.label||"Cámara "+(i+1)}</option>)}</select></label><label>Resolución<select value={quality} onChange={e=>void configure("video",camera,Number(e.target.value))}>{[360,540,720,1080,1440,2160].map(h=><option key={h} value={h}>{h}p</option>)}</select></label><label>Espejo<input type="checkbox" checked={mirror} onChange={e=>setMirror(e.target.checked)} /></label>
<label>FPS<select value={fps} onChange={e=>void configure("video",camera,quality,noise,echo,Number(e.target.value))}>{[15,24,30,60].map(rate=><option key={rate} value={rate}>{rate} FPS</option>)}</select></label>
<button type="button" aria-expanded={filterOpen} onClick={()=>setFilterOpen(v=>!v)}>
Efectos y filtros {filterOpen?"⌃":"⌄"}
</button>
<div className={styles.filterSlide} data-open={filterOpen}>
<div ref={previewGrid}>
{filterOpen&&<>
<div className={styles.filterGrid}>
{Object.entries(looks).map(([name,filter])=>(
<button key={name} type="button" aria-pressed={look===name} onClick={()=>setLook(name)}>
<video muted autoPlay playsInline style={{filter}} />
<span>
{name}
</span>
</button>
))}
</div>
<small>
Solo vista local · no modifica el video transmitido.
</small>
</>}
</div>
</div>
<button type="button" onClick={()=>{setQuick("");setTab("Video");setPanel("Ajustes");setAdvancedVideo(true)}}>
Ajustes avanzados de video ↗
</button>
</div>)}
</div>
{local&&typeof navigator.mediaDevices?.getDisplayMedia==="function"&&(
<button disabled={sharing} title={sharing?"Detén la multimedia primero":shareLabel} aria-label={sharing?"Compartir pantalla":shareLabel} aria-pressed={local.isScreenShareEnabled} onClick={()=>{setError("");void local.setScreenShareEnabled(!local.isScreenShareEnabled).catch(report)}}>
<Icon name="share" />
</button>
)}
</>
)}
{room&&(
<button title="Audiencia" aria-label="Audiencia" aria-pressed={panel==="Audiencia"} onClick={()=>toggle("Audiencia")}>
<Icon name="people" />
{people.length}
{requests.length>0&&(
<sup>
{requests.length}
</sup>
)}
</button>
)}
{room&&chat&&presenters&&(
<section className={styles.quickReactions} aria-label="Reacciones en vivo">
{["👏","❤️","🔥"].map(icon=>(
<button type="button" key={icon} aria-label={"Reaccionar "+icon} onClick={()=>void react(icon)}>
{icon}
</button>
))}
</section>
)}
{room&&chat&&(
<button title="Chat" aria-label="Chat" aria-pressed={panel==="Chat"} onClick={()=>toggle("Chat")}>
<Icon name="chat" />
{unread>0&&(
<sup>
{unread}
</sup>
)}
</button>
)}
<button title="Ajustes" aria-label="Ajustes" aria-pressed={panel==="Ajustes"} onClick={()=>toggle("Ajustes")}>
<Icon name="settings" />
</button>
{info&&document.fullscreenEnabled&&(
<button className={styles.full} title="Pantalla completa" aria-label="Pantalla completa" onClick={()=>{if(document.fullscreenElement){void document.exitFullscreen().catch(report)}else{void document.documentElement.requestFullscreen().then(()=>{if(pinned)sendViewAlert(pinned.identity,"fullscreen")}).catch(report)}}}>
<Icon name="full" />
</button>
)}
{room&&(
<button className={styles.end} title="Salir" aria-label="Salir" onClick={leave}>
<Icon name="exit" />
</button>
)}
</nav>
)}
{(error||copied)&&(
<button className={styles.notice} role="alert" onClick={()=>{setError("");setCopied(false)}}>
{error||"Enlace copiado"} ×
</button>
)}
</main>
  );
}
