export const PANEL = `<style>
#screen-studio .nova-preview::after,#screen-studio .nova-panel::before{content:"";position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(#abc9eb0d 1px,transparent 1px),linear-gradient(90deg,#abc9eb0d 1px,transparent 1px);background-size:12px 12px}
#screen-studio .nova-panel{position:relative}
#screen-studio .nova-preview:has(video.on)::after{display:none}
#app #screen-studio #fxPanelFold{display:grid;place-items:center;position:absolute;z-index:8;right:0;top:45%;width:32px;height:52px;color:#53cdff;border:1px solid #48bbef66;background:#061423bc;border-radius:12px 0 0 12px;padding:0;cursor:pointer}
#fxPanelFold svg{width:22px;fill:none;stroke:currentColor;stroke-width:1.8}
#fxPanelFold[aria-expanded=false] svg{transform:rotate(180deg)}
#app#app #screen-studio.active.fx-expanded{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)!important}
#app#app #screen-studio.fx-expanded .nova-panel{display:none!important}
#app#app #screen-studio.fx-expanded .camera-view{grid-area:1/1!important;height:100%!important}
@media(max-width:700px) and (orientation:portrait){
#app #screen-studio #fxPanelFold{top:auto;bottom:70px;right:6px;width:44px;height:35px;border-radius:10px}
#fxPanelFold svg{transform:rotate(90deg)}
#fxPanelFold[aria-expanded=false] svg{transform:rotate(-90deg)}
}
</style>
<script>
(()=>{
const studio=document.getElementById('screen-studio'), panel=studio?.querySelector('.nova-panel'), camera=studio?.querySelector('.camera-view');
if(!camera||!panel||document.getElementById('fxPanelFold'))return;
const fold=document.createElement('button');
fold.id='fxPanelFold';fold.type='button';panel.id=panel.id||'fxStudioOptions';
fold.setAttribute('aria-controls',panel.id);
fold.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 7 8-7 8m8-16 7 8-7 8"/></svg>';
function expandCamera(full){
 studio.classList.toggle('fx-expanded',full);
 fold.setAttribute('aria-expanded',String(!full));
 fold.title=full?'Mostrar panel':'Ocultar panel';
 fold.setAttribute('aria-label',fold.title);
}
fold.onclick=()=>expandCamera(!studio.classList.contains('fx-expanded'));
camera.append(fold);expandCamera(false);
})();
</script>
`;
