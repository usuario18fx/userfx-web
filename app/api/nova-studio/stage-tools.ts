export const STAGE_TOOLS = `
<style>
#app #screen-studio .camera-view{--bar:0px}
#app #screen-studio .nova-preview{inset:0;border:0}
#app#app #screen-studio .camera-view .control-rail{
 bottom:12px;z-index:12;background:rgba(6,12,22,.82);backdrop-filter:blur(14px);
 opacity:0;pointer-events:none;transition:opacity .2s;overflow:visible
}
#app#app #screen-studio .camera-view:is(.fx-awake,:has(.control-rail :focus-visible),:has(.fx-quick-menu:not([hidden]))) .control-rail{
 opacity:1;pointer-events:auto
}
#app #screen-studio .fx-quick-menu{max-height:65dvh;overflow:auto}
#app #screen-studio .fx-start{margin-top:auto;display:flex;gap:6px;flex-wrap:wrap}
#app #screen-studio .fx-start button{
 flex:1;display:flex;align-items:center;justify-content:center;gap:6px;
 min-height:42px;padding:6px;border-radius:9px;color:white;background:#101b29;
 border:1px solid rgba(var(--accent-rgb),.7);font:600 12px system-ui;cursor:pointer
}
#app #screen-studio .fx-start svg{width:19px;stroke:currentColor;fill:none;stroke-width:1.6}
#app#app #screen-studio :is(.fx-start button,.fx-cc)[aria-pressed="true"]{background:var(--accent)!important;color:white!important}
#app #screen-studio .fx-start output{flex-basis:100%;font:12px/1.35 system-ui;color:#bed0e5}
#app #screen-studio .fx-start output:empty{display:none}
#app#app #screen-studio .control-rail .fx-cc{color:white;font:700 14px system-ui}
@media(max-width:700px){
 #app#app #screen-studio .camera-view .control-rail{gap:2px;bottom:8px}
 #app#app #screen-studio .camera-view .control-rail .rail-btn{width:38px}
 #app #screen-studio .fx-quick-menu{max-width:70vw;max-height:36dvh}
 #app #screen-studio .fx-start button{min-height:35px}
}
</style>
<script>
(()=>{
 const studio=document.querySelector('#screen-studio'),camera=studio?.querySelector('.camera-view');
 const rail=camera?.querySelector('.control-rail'),panel=studio?.querySelector('.nova-panel');
 if(!rail||!panel)return;
 let timer;
 function wake(){
   camera.classList.add('fx-awake');
   clearTimeout(timer);
   timer=setTimeout(()=>camera.classList.remove('fx-awake'),2800);
 }
 camera.addEventListener('pointermove',wake);
 camera.addEventListener('pointerdown',wake);
 camera.addEventListener('focusin',wake);
 new MutationObserver(()=>{if(studio.classList.contains('active'))wake()}).observe(studio,{attributes:true,attributeFilter:['class']});
 wake();
 const tools=document.createElement('section');
 tools.className='fx-start';
 tools.setAttribute('aria-label','Abrir al entrar a la llamada');
 const note=document.createElement('output');
 const buttons=new Map();
 function add(parent,key,label,path){
   const button=document.createElement('button');
   button.type='button';button.title='Abrir '+label+' al entrar a la llamada';
   button.setAttribute('aria-label',button.title);
   button.setAttribute('aria-pressed','false');
   if(path)button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+label;
   else{button.textContent='CC';button.className='rail-btn fx-cc'}
   buttons.set(key,button);
   button.onclick=()=>{
     const selected=button.getAttribute('aria-pressed')==='true'?'':key;
     for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(id===selected));
     studio.dataset.startTool=selected;
     note.textContent=selected==='cc'?'Al entrar se abrirá CC. Tú decides si activas el micrófono y la transcripción.':
       selected==='video'?'Al entrar podrás elegir hasta 3 videos de 8 min cada uno.':
       selected==='image'?'Al entrar podrás elegir hasta 5 imágenes.':'';
   };
   parent.append(button);
 }
 add(rail,'cc','Transcripción');
 add(tools,'video','Videos','M3 5h18v14H3z M10 9l5 3-5 3z');
 add(tools,'image','Fotos','M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M15 8h2v2h-2z');
 tools.append(note);panel.append(tools);
})();
</script>
`;
