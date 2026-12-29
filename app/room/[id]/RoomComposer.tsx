"use client";
import {useEffect,useRef,useState} from "react";

type Recognition = {
 processLocally:boolean; lang:string; continuous:boolean; interimResults:boolean;
 onresult:(e:{results:ArrayLike<{0:{transcript:string}}>})=>void;
 onerror:(e:{error:string})=>void; onend:()=>void;
 start():void; stop():void; abort():void;
};
type Engine = {new():Recognition; available?:(o:{langs:string[],processLocally:boolean})=>Promise<string>};
type Props={text:string;change:(value:string)=>void;send:()=>Promise<void>;show:boolean;toggle:()=>void};
export function sensitive(message:string){
 const body=message.slice(message.indexOf(" · ")+3).trim();
 return /^(?:\+18|18\+|\[18\+\]|\[\+18\]|🔞|#nsfw)/i.test(body);
}
export default function RoomComposer({text,change,send,show,toggle}:Props){
 const [lang,setLang]=useState("auto"),[notice,note]=useState(""),[busy,setBusy]=useState(false);
 const [enabled,enable]=useState(false),[listening,listen]=useState(false);
 const mic=useRef<Recognition|null>(null);
 function cancel(){
   const old=mic.current;mic.current=null;old?.abort();
 }
 useEffect(()=>()=>{cancel()},[]);
 async function dictate(){
   if(mic.current){mic.current.stop();return}
   const api=window as Window & {SpeechRecognition?:Engine;webkitSpeechRecognition?:Engine};
   const Speech=api.SpeechRecognition||api.webkitSpeechRecognition;
   note("");
   if(!Speech||!Speech.available){note("Dictado local no disponible. Puedes usar el micrófono del teclado.");return}
   try{
     const r=new Speech();
     if(!("processLocally" in r)){note("Este navegador no admite dictado local.");return}
     mic.current=r;listen(true);
     r.lang=lang==="auto"?navigator.language:lang;
     r.processLocally=true;r.continuous=true;r.interimResults=true;
     r.onend=()=>{if(mic.current===r){mic.current=null;listen(false)}};
     r.onerror=({error})=>{if(mic.current===r){note(error==="not-allowed"?"Revisa el permiso del micrófono.":"No se pudo transcribir. Inténtalo de nuevo.");r.onend()}};
     r.onresult=e=>{
       if(mic.current!==r)return;
       const words=Array.from(e.results,v=>v[0].transcript.trim()).join(" ");
       change([text.trim(),words].filter(Boolean).join(" ").slice(0,350));
     };
     const status=await Speech.available({langs:[r.lang],processLocally:true});
     if(mic.current!==r)return;
     if(status!=="available"){note("Falta el idioma local. Instálalo en el navegador o usa el teclado.");r.onend();return}
     r.start();
   }catch{cancel();listen(false);note("No se pudo iniciar el dictado local.")}
 }
 return <div className="fx-compose">
 <style>{`
 .fx-compose{display:grid;gap:8px;flex:none;min-width:0}
 .fx-compose details{max-height:32dvh;overflow:auto;color:#bcd4ea;font-size:13px}
 .fx-compose summary{cursor:pointer;padding:7px 0}
 .fx-compose label{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 0}
 .fx-compose input[role=switch]{appearance:none;flex:none;width:36px;height:21px;min-height:0;padding:0;border:0;border-radius:12px;background:radial-gradient(circle at 10px 50%,white 7px,transparent 8px),#38485a}
 .fx-compose input[role=switch]:checked{background:radial-gradient(circle at 26px 50%,white 7px,transparent 8px),#167abd}
 .fx-compose form{display:flex;flex-wrap:wrap;gap:5px}
 .fx-compose form input{width:100%;min-width:0;flex:1 1 100%;font-size:16px}
 .fx-compose form button{padding:6px 12px;min-height:36px;border-radius:10px}
 .fx-compose form button[type=submit]{margin-left:auto;color:#78ebb0;border:1px solid #38ae74;background:#0d2a23}
 .fx-compose button:disabled{opacity:.55}
 `}</style>
 <details><summary>Transcripción y contenido</summary>
 <label>Mostrar contenido +18<input type="checkbox" role="switch" checked={show} onChange={toggle}/></label>
 <small>Aplica a mensajes marcados +18, 18+, 🔞 o #NSFW.</small>
 <label>Texto en vivo al dictar<input type="checkbox" role="switch" checked={enabled} onChange={()=>{cancel();listen(false);enable(!enabled);note("")}}/></label>
 <label>Idioma<select value={lang} disabled={listening} onChange={e=>setLang(e.target.value)}>
 <option value="auto">Del dispositivo</option><option value="es-MX">Español</option><option value="en-US">English</option><option value="fr-CA">Français</option><option value="ru-RU">Русский</option><option value="uk-UA">Українська</option></select></label>
 </details>
 {notice&&<div role="status">{notice}</div>}
 <form onSubmit={async e=>{e.preventDefault();if(!text.trim()||busy||listening)return;setBusy(true);try{await send()}finally{setBusy(false)}}}>
 <input aria-label="Mensaje" placeholder="Mensaje" maxLength={350} readOnly={listening} value={text} onChange={e=>change(e.target.value)}/>
 {enabled&&<button type="button" disabled={busy} aria-pressed={listening} onClick={()=>{if(listening){cancel();listen(false)}else void dictate()}}>{listening?"Detener":"Dictar"}</button>}
 <button type="submit" aria-label="Enviar" disabled={busy||listening||!text.trim()}>Send</button>
 </form></div>
}
