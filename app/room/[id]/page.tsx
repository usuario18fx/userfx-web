"use client";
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
  const [room, setRoom] = useState<Room>();
  const [people, setPeople] = useState<Participant[]>([]);
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [messages, setMessages] = useState<string[]>([]);
  const [chat, setChat] = useState(false);
  const [publish, setPublish] = useState(false);
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const [lockedAudio, setLockedAudio] = useState(false);
  const [pin, setPin] = useState("");
  const current = useRef<Room | null>(null);
  const [tab,setTab]=useState("Video");
  const [panel, setPanel] = useState("");
  const [devices,setDevices]=useState<MediaDeviceInfo[]>([]);
  const [camera,setCamera]=useState("");
  const [microphone,setMicrophone]=useState("");
  const [quality,setQuality]=useState(720);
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
  const resolution={width:Math.round(quality*16/9),height:quality,frameRate:30};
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
        stream=await navigator.mediaDevices.getUserMedia({video:{deviceId:camera||undefined,width:{ideal:resolution.width},height:{ideal:quality}}});
        if(!active||!view.current)return stop();
        view.current.srcObject=stream;
        setDevices(await navigator.mediaDevices.enumerateDevices());
      }catch(e){if(active){setPreview(false);setCam(false);report(e)}}
    }
    void start();
    return ()=>{active=false;stop()};
  },[preview,room,camera,quality]);
  function toggle(section:string){
    setPanel(old=>old===section?"":section);
  }
  async function configure(kind:"audio"|"video",value:string,height=quality,suppress=noise,cancel=echo){
    setError("");
    try{
      const participant=room?.localParticipant;
      if(kind==="video"){
        const track=participant?.getTrackPublication(Track.Source.Camera)?.track;
        if(track instanceof LocalVideoTrack && participant?.isCameraEnabled)
          await track.restartTrack({deviceId:value||undefined,resolution:{width:Math.round(height*16/9),height,frameRate:30}});
        setCamera(value);
        setQuality(height);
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
  const generation = useRef(0);
  async function api(action: string, target?: string) {
    const res = await fetch("/api/nova-studio/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, target, name }),
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json();
    if (!res.ok) throw Error(data.error || "Error de conexión");
    return data;
  }
  function report(e: unknown) {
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
    setPeople([]);
    setMessages([]);
    setRequests([]);
    setWaiting(false);
    setBusy(false);
    setPin("");
  }
  useEffect(() => {
    let active = true;
    setInfo(undefined);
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
    if (!room || !info?.isHost || !info.waiting) return;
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
  async function join() {
    if (busy || room) return;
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
      const call = new Room({ adaptiveStream: true, dynacast: true });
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
          setError("Se cerró la conexión.");
        }
      });
      call.on(RoomEvent.DataReceived, (payload, p, kind, topic) => {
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
      setRoom(call);
      setPublish(auth.publish);
      setChat(auth.chat);
      if (auth.publish && mic) void call.localParticipant.setMicrophoneEnabled(true,audioOptions).catch(report);
      if (auth.publish && cam) void call.localParticipant.setCameraEnabled(true,videoOptions).catch(report);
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
  async function send(value: string, clear = false) {
    if (!value.trim() || !local || room?.state !== ConnectionState.Connected)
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
  );
  const pinned = tiles.find((p) => p.identity === pin);
  const mode=info?.mode;
  const canPublish=room?publish:!!info&&(mode!=="live"||info.isHost);
  const onAir=room && mode==="live" && tiles.length>0 && !reconnecting;
  const seconds=new Date(elapsed*1000).toISOString().slice(11,19);
  const total=Math.ceil(tiles.length/4);
  const index=Math.min(page,Math.max(0,total-1));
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
  return (
<main className={styles.page} data-onair={!!onAir} data-mirror={mirror} data-crop={crop} onKeyDown={e=>{if(e.key==="Escape")setPanel("")}}>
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
{info && (
<button title="Copiar invitación" aria-label="Copiar invitación" onClick={()=>control("copy")}>
<Icon name="link" />
</button>
)}
{info?.isHost && (
<button className={styles.end} title="Cerrar sala para todos" onClick={()=>control("close")}>
{room?"Finalizar":"Cerrar sala"}
</button>
)}
</header>
<div className={styles.workspace}>
<section className={styles.stage}>
{!info && (
<button onClick={()=>location.reload()} disabled={!error}>
{error?"Reintentar":"Preparando sala…"}
</button>
)}
{info && !room && (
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
{!info.isHost && <input aria-label="Tu nombre" placeholder="Tu nombre" maxLength={32} disabled={waiting||busy} value={name} onChange={e=>setName(e.target.value)} />}
<button className={styles.primary} disabled={busy||waiting} onClick={join}>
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
<button className={styles.tag} title={pinned?"Ver mosaico":"Fijar video"} onClick={()=>setPin(pinned?"":p.identity)}>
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
{panel && (
<aside>
<header>
<h2>
{panel}
</h2>
<button aria-label="Cerrar panel" onClick={()=>setPanel("")}>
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
{[360,540,720,1080].map(h=>(
<option key={h} value={h}>
{h}p · 30 fps
</option>
))}
</select>
</label>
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
{s}
</p>
))}
</div>
<div>
{["👏","❤️","🔥"].map(icon=>(
<button key={icon} onClick={()=>send(icon)}>
{icon}
</button>
))}
</div>
<form onSubmit={e=>{e.preventDefault();void send(text,true)}}>
<input aria-label="Mensaje" placeholder="Mensaje" maxLength={350} value={text} onChange={e=>setText(e.target.value)} />
<button aria-label="Enviar">
<Icon name="send" />
</button>
</form>
</>
)}
</aside>
)}
</div>
<nav aria-label="Controles de sala">
{lockedAudio&&room&&(
<button onClick={()=>room.startAudio().catch(report)}>
Escuchar
</button>
)}
{canPublish&&(
<>
<button disabled={busy||waiting} aria-label={micLabel} title={micLabel} aria-pressed={audioOn} onClick={()=>changeMedia(false)}>
<Icon name="mic" off={!audioOn} />
</button>
<button disabled={busy||waiting} aria-label={camLabel} title={camLabel} aria-pressed={videoOn} onClick={()=>changeMedia(true)}>
<Icon name="cam" off={!videoOn} />
</button>
{local&&typeof navigator.mediaDevices?.getDisplayMedia==="function"&&(
<button title={shareLabel} aria-label={shareLabel} aria-pressed={local.isScreenShareEnabled} onClick={()=>{setError("");void local.setScreenShareEnabled(!local.isScreenShareEnabled).catch(report)}}>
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
<button className={styles.full} title="Pantalla completa" aria-label="Pantalla completa" onClick={()=>{void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(report)}}>
<Icon name="full" />
</button>
)}
{room&&(
<button className={styles.end} title="Salir" aria-label="Salir" onClick={leave}>
<Icon name="exit" />
</button>
)}
</nav>
{(error||copied)&&(
<button className={styles.notice} role="alert" onClick={()=>{setError("");setCopied(false)}}>
{error||"Enlace copiado"} ×
</button>
)}
</main>
  );
}
