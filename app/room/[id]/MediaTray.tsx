"use client";
import {useEffect, useRef, useState} from "react";
import type {Room} from "livekit-client";
import {inspectFile, limits, present, type Item} from "./presentation";
import Icon from "./Icon";
import styles from "./room.module.css";

type Props = {
 room: Room; open: boolean; initial: Item["kind"]; toggle: () => void;
 sharing: boolean; setSharing: (value: boolean) => void;
};

export default function MediaTray({room,open,initial,toggle,sharing,setSharing}:Props){
 const [kind,setKind]=useState(initial);
 const [items,setItems]=useState<Item[]>([]);
 const [active,setActive]=useState<Item>();
 const [paused,setPaused]=useState(false);
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(false);
 const [message,note]=useState("");
 const current=useRef<ReturnType<typeof present> | null>(null);
 const files=useRef<Item[]>([]);
 const lifetime=useRef(0);
 const tray=useRef<HTMLElement>(null);
 const input=useRef<HTMLInputElement>(null);
 const group=items.filter(x=>x.kind===kind);
 useEffect(()=>{
   return ()=>{
     lifetime.current++;
     current.current?.stop();
     current.current=null;
     files.current.forEach(x=>URL.revokeObjectURL(x.url));
     files.current=[];
   };
 },[room]);
 async function add(list:File[]){
   const generation=lifetime.current;
   setBusy(true);
   note("");
   const errors=[];
   for(const file of list){
     if(files.current.filter(x=>x.kind===kind).length>=limits[kind]){
       errors.push(kind==="video"?"Máximo 3 videos.":"Máximo 5 fotos.");
       break;
     }
     try{
       const item=await inspectFile(file,kind);
       if(generation!==lifetime.current){URL.revokeObjectURL(item.url);return}
       files.current=[...files.current,item];
       setItems(files.current);
     }catch(error){
       if(generation!==lifetime.current)return;
       errors.push(file.name+" · "+(error instanceof Error?error.message:"Archivo no válido."));
     }
   }
   note(errors.join(" "));
   setBusy(false);
 }
 function remove(item:Item){
   files.current=files.current.filter(x=>x!==item);
   setItems(files.current);
   URL.revokeObjectURL(item.url);
   note("");
 }
 function finish(message=""){
   current.current?.stop();
   current.current=null;
   setActive(undefined);
   setPaused(false);
   setLoading(false);
   setSharing(false);
   note(message);
 }
 function share(item:Item){
   if(current.current)return;
   try{
     note("");
     const session=present(room.localParticipant,item,finish);
     current.current=session;
     setSharing(true);
     setLoading(true);
     setActive(item);
     tray.current?.scrollTo(0,0);
     void session.ready.then(()=>{if(current.current===session)setLoading(false)});
   }catch(error){
     finish(error instanceof Error?error.message:"No se pudo iniciar.");
   }
 }
 async function playPause(){
   const video=current.current?.video;
   if(!video)return;
   try{
     if(video.paused)await video.play();
     else video.pause();
     setPaused(video.paused);
   }catch{finish("No se pudo reanudar el video.")}
 }
 return (
 <>
 <section className={styles.launch}>
 {sharing&&(
 <button className={styles.end} onClick={()=>finish()}>
 Detener
 </button>
 )}
 <button type="button" title="Multimedia" aria-label="Multimedia" aria-pressed={open} onClick={toggle}>
 <Icon name="gallery" />
 </button>
 </section>
 <aside ref={tray} className={styles.tray} hidden={!open} aria-label="Multimedia">
 <header>
 <h2>
 Multimedia
 </h2>
 <button aria-label="Cerrar multimedia" onClick={toggle}>
 <Icon name="close" />
 </button>
 </header>
 {active&&(
 <section className={styles.liveItem}>
 <strong>
 {loading?"Conectando…":paused?"En pausa":"Compartiendo"} · {active.name}
 </strong>
 {active.kind==="video"&&(
 <button disabled={loading} onClick={playPause}>
 {paused?"Reanudar":"Pausar"}
 </button>
 )}
 <button className={styles.end} onClick={()=>finish()}>
 Dejar de compartir
 </button>
 </section>
 )}
 <section className={styles.tabs}>
 {(["video","image"] as const).map(k=>(
 <button key={k} aria-pressed={kind===k} onClick={()=>{setKind(k);note("")}} disabled={busy}>
 {k==="video"?"Videos":"Fotos"} {items.filter(x=>x.kind===k).length}/{limits[k]}
 </button>
 ))}
 </section>
 <input ref={input} hidden type="file" multiple accept={kind==="video"?"video/*":"image/*"} onChange={e=>{
   const selected=Array.from(e.target.files||[]);
   e.target.value="";
   void add(selected);
 }} />
 <button className={styles.primary} disabled={busy||group.length>=limits[kind]} onClick={()=>input.current?.click()}>
 {busy?"Revisando…":kind==="video"?"+ Agregar videos":"+ Agregar fotos"}
 </button>
 <p>
 {kind==="video"?"Hasta 8 min por video. ":""}Solo tú ves la lista. Pulsa Compartir para mostrar un archivo a la sala.
 </p>
 <output role="status">
 {message}
 </output>
 <section className={styles.options}>
 {group.map(item=>(
 <section key={item.url} className={styles.fileRow}>
 {item.kind==="image"?(
 <img src={item.url} alt="" />
 ):(
 <video src={item.url} muted playsInline preload="metadata" />
 )}
 <strong title={item.name}>
 {item.name}
 </strong>
 <button aria-label={"Quitar "+item.name} disabled={item===active} onClick={()=>remove(item)}>
 <Icon name="close" />
 </button>
 <button disabled={sharing} onClick={()=>share(item)}>
 {item===active?"En pantalla":"Compartir"}
 </button>
 </section>
 ))}
 </section>
 </aside>
 </>
 );
}
