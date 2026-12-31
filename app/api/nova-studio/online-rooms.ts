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
#nova-online .fx-cover{position:relative;display:grid;place-items:center;aspect-ratio:16/9;background:#090e17;border:1px dashed #527397;border-radius:14px;overflow:hidden;touch-action:none}
#nova-online .fx-cover canvas{width:100%;height:100%;display:block;touch-action:none;cursor:grab}
#nova-online .fx-cover .gridlines{position:absolute;inset:0;pointer-events:none;background:linear-gradient(to right,transparent 33%,#ffffff70 33%,#ffffff70 33.5%,transparent 33.5%,transparent 66%,#ffffff70 66%,#ffffff70 66.5%,transparent 66.5%),linear-gradient(to bottom,transparent 33%,#ffffff70 33%,#ffffff70 33.5%,transparent 33.5%,transparent 66%,#ffffff70 66%,#ffffff70 66.5%,transparent 66.5%)}
#nova-online .fx-cover button{position:absolute;width:48px;height:48px;font-size:30px;padding:0;right:10px;bottom:10px;background:#18395b}
#nova-online .fx-copy{display:grid;gap:4px;text-align:left;background:#0b111b;border-color:#334a65;padding:13px}
#nova-online .fx-copy small{color:#91a9c5;letter-spacing:.12em;font-size:10px}
#nova-online .fx-copy strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}
#nova-online button.fx-host{background:linear-gradient(120deg,#15365d,#236de0);color:white;border:1px solid #76b7ff;box-shadow:0 0 24px #246cde44;min-height:58px;letter-spacing:.04em;transition:transform .2s,filter .2s}
#nova-online button.fx-host:hover{transform:translateY(-2px);filter:brightness(1.2)}

#nova-online:has(.fx-create){width:min(94vw,850px);max-height:calc(100dvh - 24px);padding:24px;border-color:#49627e;box-shadow:0 24px 100px #000a}
@media(min-width:700px){#nova-online .fx-create:has(.fx-cover){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 24px;align-items:start}#nova-online .fx-create:has(.fx-cover)>*{grid-column:1;margin:0}#nova-online .fx-create:has(.fx-cover)>label:has(+input[type=file]){grid-column:2;grid-row:1}#nova-online .fx-create .fx-cover{grid-column:2;grid-row:2 / span 3}#nova-online .fx-create #fx-crop{grid-column:2}#nova-online .fx-create button[type=submit]{grid-column:1/-1;margin-top:8px}}
#nova-online .fx-create .fx-cover{max-height:220px}#nova-online .fx-create textarea{resize:vertical;min-height:64px}#nova-online .fx-copy{border-radius:12px}#nova-online .fx-host{min-height:48px!important}
#nova-online:has(.fx-create.fx-private){width:min( calc(100vw - 32px), 390px);padding:20px;border-radius:22px;background:linear-gradient(155deg,#1c2029,#101218 75%);border:1px solid #40536b;box-shadow:0 24px 80px #000b}
#nova-online:has(.fx-private) h2{font-size:20px;margin-bottom:16px}
#nova-online .fx-private label{font-size:12px;margin:9px 0}
#nova-online .fx-private p{font-size:11px;color:#aeb9c9;margin:8px 0}
#nova-online .fx-private :is(input:not([type=checkbox]),select){min-height:39px;background:#10141c;border-radius:11px}
#nova-online .fx-private button[type=submit]{background:linear-gradient(120deg,#17477d,#216bd1);color:white;border-color:#548cd0;border-radius:12px;cursor:pointer;position:relative;pointer-events:auto;min-height:44px}
#nova-online .fx-private button[type=submit]:disabled{opacity:.65;cursor:wait}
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
 const response=await fetch('/api/nova-studio/rooms',{signal:AbortSignal.timeout(20000),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})});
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
 show(modes[mode],'<form class="fx-create'+(priv?' fx-private':'')+'"><label>Nombre de la sala<input name="title" required maxlength="70"></label>'+
 (priv?'<label>Tipo de llamada<select name="capacity"><option value="2">C2C · 1 a 1</option><option value="5">Grupo · hasta 5 personas</option></select></label><p>Enlace privado con aprobación. El límite incluye al anfitrión.</p>':
 '<label>Descripción<textarea maxlength="180" name="description" rows="2"></textarea></label><label>Portada pública</label><input hidden type="file" accept="image/jpeg,image/png,image/webp"><div class="fx-cover"><canvas hidden width="640" height="360" aria-label="Recorte de portada"></canvas><div hidden class="gridlines"></div><button type="button" id="fx-pick" aria-label="Elegir portada">+</button></div><div id="fx-crop" hidden><label>Zoom<input type="range" min="1" max="3" step="0.01" value="1" id="fx-zoom"></label><label>Horizontal<input type="range" min="-1" max="1" step="0.01" value="0" id="fx-x"></label><label>Vertical<input type="range" min="-1" max="1" step="0.01" value="0" id="fx-y"></label><button type="button" id="fx-fix">Fijar portada</button></div>'+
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
 if(picker){
 const canvas=$('canvas'),ctx=canvas.getContext('2d'),grid=$('.gridlines'),tools=$('#fx-crop'),zoom=$('#fx-zoom'),x=$('#fx-x'),y=$('#fx-y');
 let image=null,drag=null;
 function draw(){if(!image)return;const scale=Math.max(640/image.width,360/image.height)*Number(zoom.value),w=image.width*scale,h=image.height*scale;ctx.drawImage(image,(640-w)*(1+Number(x.value))/2,(360-h)*(1+Number(y.value))/2,w,h)}
 function edit(){if(!image)return;cover='';save.disabled=true;tools.hidden=false;grid.hidden=false;draw()}
 $('#fx-pick').onclick=()=>picker.click();
 for(const slider of [zoom,x,y])slider.oninput=draw;
 canvas.onpointerdown=e=>{if(!image)return;edit();drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;const scale=Math.max(640/image.width,360/image.height)*Number(zoom.value);const dx=(image.width*scale-640)*canvas.clientWidth/640,dy=(image.height*scale-360)*canvas.clientHeight/360;if(dx>0)x.value=String(Math.max(-1,Math.min(1,Number(x.value)-2*(e.clientX-drag.x)/dx)));if(dy>0)y.value=String(Math.max(-1,Math.min(1,Number(y.value)-2*(e.clientY-drag.y)/dy)));drag={x:e.clientX,y:e.clientY};draw()};
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null};
 $('#fx-fix').onclick=()=>{if(!image)return;draw();let jpeg=canvas.toDataURL('image/jpeg',.72);if(jpeg.length>200000)jpeg=canvas.toDataURL('image/jpeg',.45);if(jpeg.length>200000){error(Error('Prueba otra imagen.'));return}cover=jpeg;grid.hidden=true;tools.hidden=true;save.disabled=false;$('[role=alert]').textContent=''};
 picker.onchange=async()=>{const file=picker.files[0];if(!file)return;save.disabled=true;picker.disabled=true;try{if(file.size>8000000)throw Error('Usa una imagen menor de 8 MB.');const next=await createImageBitmap(file);if(version!==revision){next.close();return}image?.close();image=next;zoom.value='1';x.value=y.value='0';canvas.hidden=false;edit();$('[role=alert]').textContent=''}catch(e){if(version===revision){error(e);save.disabled=!!image&&!cover}}finally{picker.disabled=false;picker.value=''}};
 modal.addEventListener('close',()=>image?.close(),{once:true});
 }
 save.onclick=e=>{e.preventDefault();e.stopPropagation();if(!save.disabled)form.requestSubmit()};
 form.onsubmit=async e=>{
 e.preventDefault();e.stopPropagation();if(save.disabled)return;
 const data={title:fields.namedItem('title').value.trim(),description:fields.description?.value||'',capacity:Number(fields.capacity?.value||0),waiting:!!fields.waiting?.checked,chat:fields.chat.checked};
 try{localStorage.setItem(key,JSON.stringify(data))}catch{}
 $('[role=alert]').textContent='';
 save.disabled=true;save.textContent='Creando enlace…';
 try{
 const {id,meetingId}=await request('create',{...data,name:ownerName(),mode,cover});
 if(revision!==version)return;
 show('Sala creada','<button type="button" class="fx-copy" id="meetingNumber"><small>ID DE REUNIÓN · COPIAR</small><strong></strong></button><button type="button" class="fx-copy" id="inviteLink"><small>ENLACE DE INVITACIÓN · COPIAR</small><strong></strong></button><p id="copyStatus" role="status"></p><button type="button" class="fx-host">Entrar como anfitrión →</button>');
 const link=location.origin+path(id),status=$('#copyStatus');
 for(const [button,value] of [[$('#meetingNumber'),String(meetingId)],[$('#inviteLink'),link]]){button.querySelector('strong').textContent=value;button.title=value;button.onclick=async()=>{try{await navigator.clipboard.writeText(value);status.textContent='✓ Copiado'}catch{status.textContent='No se pudo copiar. '+value}}}
 $('.fx-host').onclick=()=>{try{sessionStorage.setItem('fx-host-entry:'+id,String(Date.now()+60000))}catch{}visit(id)};
 }catch(e){if(version===revision)error(e)}finally{save.disabled=false;save.textContent='Crear sala y ver enlace'}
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
