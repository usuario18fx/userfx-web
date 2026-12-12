export const NOVA_ROOM_CONTROLS = `
<style>
  #screen-studio.active {
    display:grid;
    grid-template-columns:minmax(0,1fr) clamp(216px,20vw,310px);
    gap:12px;
    padding:12px;
  }
  #screen-studio .camera-view {
    position:relative;
    inset:auto;
    min-width:0;
    min-height:0;
    border-radius:20px;
  }
  #screen-studio .camera-top { padding:16px; }
  #screen-studio .focus-corners { inset:68px 5% 78px; }
  #screen-studio :is(.mode-hint,.side-label,.network-meta,.recent-orbit,#accountBtn) { display:none!important; }
  #screen-studio .control-rail {
    top:auto; bottom:12px; left:50%; right:auto;
    flex-direction:row; gap:4px; padding:5px;
    transform:translateX(-50%);
  }
  #screen-studio .rail-btn { width:42px; height:42px; }
  #screen-studio .camera-bottom-caption { bottom:76px; left:20px; }
  #screen-studio .nova-panel {
    display:flex; flex-direction:column; gap:10px;
    min-height:0; overflow:auto; padding:clamp(10px,1.2vw,20px);
    border:1px solid rgba(var(--accent-rgb),.32);
    border-radius:18px;
    background:linear-gradient(145deg,rgba(var(--accent-rgb),.08),transparent 52%),#15161b;
    scrollbar-width:thin;
  }
  .nova-panel .micro { color:var(--accent); margin:4px 0; }
  #app #screen-studio .nova-panel .mode-dial {
    position:static; transform:none; flex:none; width:100%; height:auto;
    grid-template-columns:minmax(0,1fr); gap:6px; padding:0;
    border:none!important; background:none!important; box-shadow:none!important;
  }
  #screen-studio .mode-dial .mode-node {
    width:100%; min-height:clamp(44px,8vh,66px); padding:6px 12px; text-align:left;
  }
  #screen-studio .mode-dial .core-launch {
    width:100%; height:auto; min-height:46px; flex-direction:row; gap:6px; margin:5px 0;
  }
  #screen-studio .core-title { max-width:none; }
  #screen-studio .core-arrow { margin:0; }
  .nova-panel .nova-tools { display:grid; gap:7px; margin-top:auto; }
  #app #screen-studio .nova-tools button {
    display:flex; justify-content:space-between; align-items:center;
    width:100%; min-height:42px; padding:8px 12px; color:#eee;
    background:#ffffff06; border:1px solid #ffffff20; border-radius:9px!important;
    font:600 13px system-ui; letter-spacing:normal; text-transform:none;
  }
  #screen-studio .nova-tools button::after { content:'↗'; color:var(--accent); }
  #app #screen-studio .nova-tools button:hover { border-color:var(--accent); }
  #screen-studio button:focus-visible { outline:2px solid var(--accent); outline-offset:-3px; }
  @media(max-width:700px) and (orientation:portrait) {
    #screen-studio.active { grid-template-columns:100%; grid-template-rows:minmax(0,1fr) auto; padding:7px; gap:7px; }
    #screen-studio .nova-panel { padding:9px; gap:6px; max-height:45dvh; }
    #screen-studio .nova-panel .micro { display:none; }
    #app #screen-studio .nova-panel .mode-dial,.nova-panel .nova-tools { grid-template-columns:repeat(3,minmax(0,1fr)); }
    #screen-studio .mode-dial .mode-node { justify-content:center; padding:4px; text-align:center; min-height:46px; }
    #screen-studio .mode-index,.nova-tools button::after { display:none; }
    #screen-studio .mode-dial .core-launch { grid-column:1/-1; margin:0; min-height:44px; }
    #app #screen-studio .nova-tools button { justify-content:center; padding:4px; font-size:12px; }
  }
  @media(max-height:540px) and (orientation:landscape) {
    #screen-studio.active { padding:5px; gap:6px; grid-template-columns:minmax(0,1fr) 188px; }
    #screen-studio .nova-panel { padding:7px; gap:6px; }
    #screen-studio .nova-panel .micro,#screen-studio .focus-corners { display:none; }
    #screen-studio .mode-dial .mode-node { min-height:36px; padding:3px 8px; }
    #screen-studio .mode-dial .core-launch { min-height:38px; margin:0; }
    #screen-studio .nova-tools { grid-template-columns:1fr 1fr; gap:4px; }
    #app #screen-studio .nova-tools button { min-height:36px; padding:4px; font-size:11px; justify-content:center; }
    #screen-studio .nova-tools button::after { display:none; }
    #screen-studio .nova-tools button:last-child { grid-column:1/-1; }
  }
</style>
<script>
(() => {
  const studio = document.getElementById('screen-studio');
  const dial = studio.querySelector('.mode-dial');
  const panel = document.createElement('aside');
  panel.className = 'nova-panel';
  panel.setAttribute('aria-label','Controles de sala');
  panel.innerHTML = '<h2 class="micro">Modo de sala</h2><div class="nova-tools"></div>';
  const tools = panel.lastElementChild;
  dial.append(document.getElementById('coreLaunch'));
  tools.before(dial);
  for (const [selector,label] of [
    ['#fxJoinOpen','Unirse'],
    ['.camera-top [onclick="openHost()"]','Mis salas'],
    ['.camera-top [data-action="settings"]','Ajustes']
  ]) {
    const button = studio.querySelector(selector);
    button.textContent = label;
    tools.append(button);
  }
  studio.querySelector('.control-rail [data-action="settings"]').remove();
  studio.append(panel);
})();
</script>
`;
