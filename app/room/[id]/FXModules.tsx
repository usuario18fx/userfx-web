"use client";
import {useEffect,useRef,useState} from "react";
import {Room,RoomEvent} from "livekit-client";
type Entry={speaker:string;text:string;lang:string;time:number};
type Recognition={lang:string;continuous:boolean;interimResults:boolean;onresult:((e:any)=>void)|null;onerror:((e:any)=>void)|null;onend:(()=>void)|null;start:()=>void;stop:()=>void;abort:()=>void};
export default function FXModules({room,mic,openSecurity,initialCC}:{initialCC:boolean;room:Room;mic:boolean;openSecurity:()=>void}){
 const [panel,setPanel]=useState(initialCC?"FX TRANSCRIPT":"");const [entries,setEntries]=useState<Entry[]>([]);const [active,setActive]=useState(false);const [lang,setLang]=useState("es");const [target,setTarget]=useState("en");const [translated,setTranslated]=useState("");const [status,setStatus]=useState("");const [voice,setVoice]=useState(false);const rec=useRef<Recognition|null>(null);const [search,setSearch]=useState("");
 const stop=()=>{const r=rec.current;rec.current=null;if(r){r.onend=null;r.onresult=null;r.abort()}setActive(false)};
 useEffect(()=>{if(!mic)stop()},[mic]);
 useEffect(()=>{setEntries([]);const receive=(payload:Uint8Array,p?:{name?:string;identity:string},_kind?:unknown,topic?:string)=>{if(topic!=="fx-transcript"||!p||payload.length>4096)return;try{const d=JSON.parse(new TextDecoder().decode(payload));if(typeof d.text!=="string"||typeof d.lang!=="string")return;setEntries(a=>[...a.slice(-499),{speaker:p.name||p.identity,text:d.text.slice(0,1000),lang:d.lang.slice(0,12),time:Date.now()}])}catch{}};room.on(RoomEvent.DataReceived,receive);return()=>{room.off(RoomEvent.DataReceived,receive);rec.current?.abort();rec.current=null;window.speechSynthesis?.cancel()}},[room]);
 function start(){if(!mic){setStatus("Activa tu micrófono primero.");return}const w=window as any;const C=w.SpeechRecognition||w.webkitSpeechRecognition;if(!C){setStatus("Reconocimiento no disponible en este navegador.");return}if(!confirm("¿Autorizas transcribir tu micrófono y compartir el texto con esta sala? El navegador puede procesar audio mediante su proveedor de voz."))return;const r:Recognition=new C();rec.current=r;r.lang=lang;r.continuous=true;r.interimResults=false;r.onresult=e=>{if(rec.current!==r)return;for(let i=e.resultIndex;i<e.results.length;i++){if(!e.results[i].isFinal)continue;const text=String(e.results[i][0].transcript).trim().slice(0,1000);if(!text)continue;setEntries(a=>[...a.slice(-499),{speaker:room.localParticipant.name||"Yo",text,lang,time:Date.now()}]);void room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({text,lang})),{reliable:true,topic:"fx-transcript"}).catch(()=>setStatus("No se pudo compartir el texto."))}};r.onerror=e=>{setStatus(String(e.error));stop()};r.onend=()=>{if(rec.current===r){rec.current=null;setActive(false)}};try{r.start();setActive(true);setStatus("")}catch{stop();setStatus("No se pudo iniciar el reconocimiento.")}}
 useEffect(()=>{if(panel!=="FX TRANSLATOR"||!entries.length)return;let cancelled=false;let engine:any;const last=entries[entries.length-1];async function run(){try{const T=(window as any).Translator;if(last.lang===target){if(!cancelled)setTranslated(last.text);return}if(!T)throw Error("Traducción integrada no disponible en este navegador.");engine=await T.create({sourceLanguage:last.lang,targetLanguage:target});if(cancelled){engine.destroy?.();return}const value=await engine.translate(last.text);if(cancelled)return;setTranslated(value);setStatus("");if(voice&&window.speechSynthesis){window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(value);u.lang=target;window.speechSynthesis.speak(u)}}catch(e){if(!cancelled)setStatus(String(e))}finally{engine?.destroy?.()}}void run();return()=>{cancelled=true;window.speechSynthesis?.cancel()}},[entries,target,voice,panel]);
 function download(){const blob=new Blob([entries.map(e=>`${new Date(e.time).toLocaleTimeString()} ${e.speaker}: ${e.text}`).join("\n")],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="FX-TRANSCRIPT.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 return <>
 <button aria-label="Transcripción" title="Transcripción" aria-pressed={panel==="FX TRANSCRIPT"} onClick={()=>setPanel(panel==="FX TRANSCRIPT"?"":"FX TRANSCRIPT")}>
 CC{active?" •":""}
 </button>
 <button title="FX TRANSLATOR" aria-pressed={panel==="FX TRANSLATOR"} onClick={()=>setPanel(panel==="FX TRANSLATOR"?"":"FX TRANSLATOR")}>
 A/文
 </button>
 <button title="FX SECURITY" onClick={()=>setPanel(panel==="FX SECURITY"?"":"FX SECURITY")}>
 Shield
 </button>
 {panel&&<section aria-label={panel} style={{position:"fixed",right:12,bottom:90,width:"min(360px,calc(100vw - 24px))",maxHeight:"65dvh",overflowY:"auto",zIndex:100,background:"#101820",color:"white",border:"1px solid #536478",borderRadius:16,padding:16,display:"grid",gap:10,textAlign:"left"}}>
 <strong>
 {panel==="FX TRANSCRIPT"?"Transcripción":panel}
 </strong>
<button onClick={()=>setPanel("")}>Cerrar</button>
 {panel==="FX SECURITY"?<>
<p>Moderación y permisos de la sala.</p>
<button onClick={()=>{setPanel("");openSecurity()}}>Participantes y moderación</button>
<p>Las capturas externas no se pueden bloquear de forma fiable.</p>
</>:<>
 <label>Idioma hablado <select disabled={active} value={lang} onChange={e=>setLang(e.target.value)}>{["es","en","fr","pt","de","it"].map(l=>
<option key={l}>{l}</option>)}</select>
</label>
 <button onClick={active?stop:start}>{active?"Detener transcripción":"Autorizar mi transcripción"}</button>
 {panel==="FX TRANSCRIPT"?<>
<input placeholder="Buscar" value={search} onChange={e=>setSearch(e.target.value)}/>
<button onClick={download}>Exportar TXT</button>
<button onClick={()=>setEntries([])}>Limpiar historial local</button>
<div aria-live="polite">{entries.filter(e=>(e.speaker+e.text).toLowerCase().includes(search.toLowerCase())).map((e,i)=>
<p key={i}>
<b>{e.speaker}</b> · {e.text}</p>)}</div>
</>:<>
<label>Traducir a <select value={target} onChange={e=>setTarget(e.target.value)}>{["es","en","fr","pt","de","it"].map(l=>
<option key={l}>{l}</option>)}</select>
</label>
<label>
<input type="checkbox" checked={voice} onChange={e=>setVoice(e.target.checked)}/> Voz traducida</label>
<p aria-live="polite">{translated||"Esperando texto…"}</p>
</>}
 <small role="status">{status}</small>
</>}
 </section>}
 </>;
}
