export const ONLINE_ROOMS = `
<style>
#nova-online {margin:auto;box-sizing:border-box;width:min(92vw,420px);max-height:92dvh;overflow:auto;border:1px solid rgba(var(--accent-rgb),.45);border-radius:18px;padding:20px;background:#14161c;color:#f8f9fb;font:14px/1.45 system-ui;color-scheme:dark}
#nova-online::backdrop{background:#040609cc;backdrop-filter:blur(6px)}
#nova-online h2{font:700 23px system-ui;letter-spacing:-.02em;margin:0 42px 18px 0}
#nova-online label,#nova-online p{display:block;margin:12px 0;color:#c4c6cd}
#nova-online :is(button,input:not([type=checkbox]),select,textarea){box-sizing:border-box;display:block;margin:6px 0;width:100%;border:1px solid #ffffff25;border-radius:9px;padding:10px;background:#21232b;color:white;font:14px system-ui;min-height:43px}
#nova-online button:hover{border-color:var(--accent)}
#nova-online button[type=submit]{font-weight:800;color:#101115;background:var(--accent)}
#nova-online button.nova-close{position:absolute;top:14px;right:14px;display:grid;place-items:center;width:36px;height:36px;min-height:36px;margin:0;padding:0;background:transparent;border:1px solid transparent;font:22px/1 system-ui;color:#cbd5e1}
#nova-online button.nova-close:hover{background:#ffffff10;color:white}
#nova-online :focus-visible{outline:2px solid #84caff;outline-offset:2px}
#nova-online [role=alert]:empty{display:none}
#nova-online form{margin:0}
#nova-online form button[type=submit]{margin:14px 0 0}
#nova-online input[aria-invalid=true]{border-color:#ff9588}
#nova-online .legacy button{background:transparent;border:0;font-size:12px;color:#a9bfd6;min-height:36px;margin:6px 0 0}
#nova-online [role=alert]{color:#ffb7ab}
#nova-online .nova-entry{display:grid;grid-template-columns:minmax(0,1fr) 78px;gap:6px}
#nova-online .nova-entry button{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#nova-online input[type=checkbox]{accent-color:var(--accent)}
#nova-online [hidden]{display:none!important}
#nova-online img{width:100%;max-height:145px;object-fit:cover;border-radius:10px}
#nova-online:has(.fx-join){padding:26px 26px 20px;background:#191b21;border-radius:16px}
#nova-online:has(.fx-join) h2{font-size:21px;text-align:center;margin:0 18px 25px}
#nova-online .fx-join input:not([type=checkbox]){background:#101218;font-size:16px;padding:10px 12px;margin:8px 0 15px}
#nova-online .fx-join .actions{display:flex;align-items:center;gap:10px;margin-top:18px}
#nova-online .fx-join .actions button{display:grid;place-items:center;width:46px;height:46px;margin:0;padding:0;border-radius:14px;color:#ced6e2;cursor:pointer}
#nova-online .fx-join .actions svg{width:23px;height:23px;pointer-events:none}
#nova-online .fx-join .actions button[aria-pressed=true]{background:#18395b;color:#8ecaff;border-color:#408cd8}
#nova-online .fx-join .actions [aria-pressed=true] .slash{display:none}
#nova-online .fx-join .actions button[type=submit]{margin-left:auto;width:66px;background:#1866db!important;color:white!important}
#nova-online .fx-join .actions button:disabled{opacity:.42;cursor:not-allowed}
#nova-online .fx-join .actions button:enabled:hover{filter:brightness(1.22);border-color:#81baff}
@media(max-width:420px){#nova-online:has(.fx-join){padding:22px 16px}}
#nova-online #inviteLink{cursor:copy;text-overflow:ellipsis}
#nova-online #inviteLink:hover{border-color:#84caff}
#nova-online #copyStatus{color:#94cfff;font-size:13px}
</style>
<script>
(()=>{
const studio=document.getElementById('screen-studio');
const panel=studio.querySelector('.nova-panel');
const modal=document.createElement('dialog');
modal.id='nova-online';
modal.setAttribute('aria-labelledby','nova-online-title');
studio.append(modal);
const $=s=>modal.querySelector(s);
const modes={live:'En vivo',private:'Privado',general:'General'};
const path=id=>'/room/'+id;
const visit=id=>window.top.location.assign(path(id));
let revision=0;
modal.onclose=()=>{revision++};
function show(title,body){
 revision++;
 modal.innerHTML='<button type="button" class="nova-close" aria-label="Cerrar">×</button><h2 id="nova-online-title"></h2>'+body+'<p id="room-error" role="alert"></p><div class="legacy"></div>';
 $('h2').textContent=title;
 $('.nova-close').onclick=()=>modal.close();
 if(!modal.open)modal.showModal();
}
function error(e){$('[role=alert]').textContent=e.message||'No se pudo conectar.'}
function legacy(label,fn){
 const button=document.createElement('button');
 button.textContent=label;
 button.onclick=()=>{modal.close();fn()};
 $('.legacy').append(button);
}
async function request(action,data={}){
 const response=await fetch('/api/nova-studio/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})});
 const result=await response.json();
 if(!response.ok)throw Error(result.error||'Servicio no disponible');
 return result;
}
function ownerName(){return studio.querySelector('.nova-profile strong').textContent.trim()||'Anfitrión'}
function preferences(mode){
 return 'nova:room:'+ (currentUser()?.id||'guest')+':'+mode;
}
const launch=document.getElementById('coreLaunch');
const localLaunch=launch.onclick;
launch.onclick=()=>{
 const mode=studio.querySelector('.mode-node.selected').dataset.mode;
 const priv=mode==='private',live=mode==='live';
 show(modes[mode],'<form><label>Nombre de la sala<input name="title" required maxlength="70"></label>'+
 (priv?'<label>Tipo de llamada<select name="capacity"><option value="2">C2C · 1 a 1</option><option value="5">Grupo · hasta 5 personas</option></select></label><p>Enlace privado con aprobación. El límite incluye al anfitrión.</p>':
 '<label>Descripción<textarea maxlength="180" name="description" rows="2"></textarea></label><label>Portada pública<input type="file" accept="image/jpeg,image/png,image/webp"></label><img hidden alt="Vista previa de portada">'+
 (live?'<p>Solo tú transmites. Los demás entran como espectadores.</p>':'<label>Capacidad<select name="capacity"><option>5</option><option selected>10</option><option>25</option><option>50</option></select></label><p>Quien tenga el enlace puede ver la portada sin entrar.</p>')+
 '<label><input type="checkbox" name="waiting"> Aprobar cada solicitud</label>')+
 '<label><input type="checkbox" name="chat"> Chat y reacciones según el plan</label><p>El enlace dura 24 horas. La cámara y el micro empiezan apagados.</p><button type="submit">Crear sala y ver enlace</button></form>');
 const form=$('form'),fields=form.elements,save=$('[type=submit]'),key=preferences(mode),version=revision;
 let cover='',prefs={};
 try{prefs=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 fields.namedItem('title').value=prefs.title||modes[mode]+' · '+ownerName();
 if(fields.capacity&&prefs.capacity)fields.capacity.value=String(prefs.capacity);
 if(fields.waiting)fields.waiting.checked=!!prefs.waiting;
 fields.chat.checked=prefs.chat!==false;
 if(fields.description)fields.description.value=prefs.description||'';
 const picker=$('[type=file]');
 if(picker)picker.onchange=async()=>{
 const file=picker.files[0];cover='';$('img').hidden=true;if(!file)return;
 save.disabled=true;picker.disabled=true;
 try{
 if(file.size>8000000)throw Error('Usa una imagen menor de 8 MB.');
 const image=await createImageBitmap(file);
 const canvas=document.createElement('canvas');
 const ratio=Math.min(1,680/image.width,480/image.height);
 canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image.close();
 if(version!==revision)return;
 const jpeg=canvas.toDataURL('image/jpeg',.72);
 if(jpeg.length>200000)throw Error('Prueba una portada más pequeña.');
 cover=jpeg;$('img').src=jpeg;$('img').hidden=false;
 }catch(e){if(version===revision){picker.value='';error(e)}}finally{save.disabled=false;picker.disabled=false}
 };
 form.onsubmit=async e=>{
 e.preventDefault();if(save.disabled)return;
 const data={title:fields.namedItem('title').value.trim(),description:fields.description?.value||'',capacity:Number(fields.capacity?.value||0),waiting:!!fields.waiting?.checked,chat:fields.chat.checked};
 try{localStorage.setItem(key,JSON.stringify(data))}catch{}
 save.disabled=true;
 try{
 const {id,meetingId}=await request('create',{...data,name:ownerName(),mode,cover});
 if(revision!==version)return;
 show('Sala creada','<p>ID de reunión · <strong id="meetingNumber"></strong></p><label for="inviteLink">Enlace de invitación <span id="copyStatus" role="status"></span></label><input id="inviteLink" readonly title="Toca para copiar" aria-description="Pulsa Enter o toca para copiar"><button type="submit">Entrar como anfitrión</button>');
 $('#meetingNumber').textContent=meetingId;
 const link=$('#inviteLink'),status=$('#copyStatus');
 link.value=location.origin+path(id);
 let timer;
 async function copyInvite(){
   clearTimeout(timer);
   link.select();
   try{
     await navigator.clipboard.writeText(link.value);
     status.textContent='✓ Copiado';
     timer=setTimeout(()=>{status.textContent=''},1800);
   }catch{
     status.textContent='Seleccionado · Copia manualmente';
   }
 }
 link.onclick=copyInvite;
 link.onkeydown=event=>{
   if(event.key==='Enter'||event.key===' '){
     event.preventDefault();
     copyInvite();
   }
 };
 $('[type=submit]').onclick=()=>visit(id);
 }catch(e){if(version===revision)error(e)}finally{save.disabled=false}
 };
 legacy('Abrir configuración local anterior',()=>localLaunch.call(launch));
};
const join=document.getElementById('fxJoinOpen');
join.onclick=()=>{
 show('Unirse a una reunión','<form class="fx-join">'+
 '<input aria-label="ID de reunión o enlace" autofocus required autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="ID de reunión o enlace" aria-describedby="room-error">'+
 '<input aria-label="Tu nombre" required maxlength="32" autocomplete="name" placeholder="Tu nombre">'+
 '<div class="actions">'+
 '<button type="button" aria-label="Micrófono" aria-pressed="false">'+icon('<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/>',true)+'</button>'+
 '<button type="button" aria-label="Cámara" aria-pressed="false">'+icon('<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4Z"/>',true)+'</button>'+
 '<button type="submit" aria-label="Unirse" title="Unirse" disabled>'+icon('<path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5M3 12h13m-5-5 5 5-5 5"/>')+'</button></div></form>');
 function icon(shape,slash=false){
   return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+shape+(slash?'<g class="slash"><path stroke="#21232b" stroke-width="5" d="M2 2l20 20"/><path d="M2 2l20 20"/></g>':'')+'</svg>';
 }
 const form=$('form'),[input,name,mic,cam,submit]=form.elements,version=revision;
 name.value=ownerName().slice(0,32);
 const enabled=button=>button.getAttribute('aria-pressed')==='true';
 for(const button of [mic,cam]){
   const sync=()=>{button.title=(enabled(button)?'Apagar ':'Activar ')+button.getAttribute('aria-label').toLowerCase()};
   button.onclick=()=>{button.setAttribute('aria-pressed',String(!enabled(button)));sync()};
   sync();
 }
 input.focus();
 let busy=false;
 function update(){
   submit.disabled=busy||!input.value.trim()||!name.value.trim();
 }
 form.oninput=()=>{input.removeAttribute('aria-invalid');$('[role=alert]').textContent='';update()};
 form.onsubmit=async e=>{
   e.preventDefault();
   if(submit.disabled)return;
   busy=true;update();input.readOnly=true;
   try{
     const value=input.value.trim(),number=value.replace(/[ -]/g,'');
     let id;
     if(/^[0-9]{11}$/.test(number)){
       ({id}=await request('resolve',{meetingId:number}));
     }else{
       const url=new URL(value,location.origin);
       const parts=url.pathname.split('/');
       if(url.origin!==location.origin||url.username||url.password||parts[1]!=='room'||parts.length>4||(parts.length===4&&parts[3]!==''))throw Error('Usa un ID de 11 dígitos o un enlace de '+location.host+'.');
       id=parts[2];
     }
     if(version!==revision||!modal.open)return;
     if(!/^[a-f0-9]{40}$/.test(id))throw Error('Revisa el enlace de la reunión.');
     sessionStorage.setItem('fx-join:'+id,JSON.stringify({expires:Date.now()+60000,name:name.value.trim(),mic:enabled(mic),cam:enabled(cam)}));
     visit(id);
   }catch(e){
     if(version!==revision||!modal.open)return;
     input.setAttribute('aria-invalid','true');error(e);input.focus();
   }finally{busy=false;input.readOnly=false;update()}
 };
};
panel.querySelector('[onclick="openHost()"]').onclick=async()=>{
 show('Mis salas','<div id="nova-list">Consultando salas…</div>');
 const version=revision;
 legacy('Salas locales anteriores',()=>openHost());
 const list=$('#nova-list');
 try{
 const {rooms}=await request('list');
 if(version!==revision)return;
 list.textContent=rooms.length?'':'Sin salas activas.';
 for(const r of rooms){
 const row=document.createElement('div');row.className='nova-entry';
 const open=document.createElement('button');open.textContent=(r.meetingId?r.meetingId+' · ':'')+r.title;open.title=open.textContent;open.onclick=()=>visit(r.id);
 const copy=document.createElement('button');copy.textContent='Copiar';
 copy.onclick=()=>navigator.clipboard.writeText(location.origin+path(r.id)).then(()=>copy.textContent='Copiado').catch(error);
 row.append(open,copy);list.append(row);
 }
 }catch(e){if(version===revision){list.textContent='';error(e)}}
};
const summary=panel.querySelector('.nova-summary');
const refresh=()=>{if(panel.querySelector('[data-mode="private"].selected'))summary.textContent='C2C · 1 a 1 o grupo de hasta 5 personas.'};
new MutationObserver(refresh).observe(panel.querySelector('[data-mode="private"]'),{attributes:true,attributeFilter:['class']});
refresh();
})();
</script>
`;
