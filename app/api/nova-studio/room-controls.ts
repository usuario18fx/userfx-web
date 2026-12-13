export const NOVA_ROOM_CONTROLS = `
<style>
  #screen-studio:not(:has(.nova-panel)) {visibility:hidden!important}
  #app:has(#screen-studio.active:not(:has(.nova-panel)))::before {content:"FX-ROOMCALL · Si la sala no abre, recarga la página.";position:fixed;inset:45% 0 auto;color:white;text-align:center;z-index:9999}
  #screen-studio.active {
    display:grid;
    grid-template-columns:minmax(0,1fr) clamp(240px,21vw,320px);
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

  #screen-studio :is(.mode-hint,.side-label,.network-meta,.recent-orbit,#accountBtn) { display:none!important; }
  #screen-studio .control-rail {
    top:auto; bottom:5px; left:50%; right:auto;
    flex-direction:row; gap:4px; padding:5px;
    transform:translateX(-50%);
  }
  #screen-studio .rail-btn { width:42px; height:42px; }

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
  #screen-studio .nova-tools button::after { content:''; width:7px; height:7px; border:solid var(--accent); border-width:2px 2px 0 0; transform:rotate(45deg); }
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
  #screen-studio .focus-corners { inset:70px 5% 94px; }
  #app#app #screen-studio .camera-view .focus-corners .corner {
    width:clamp(42px,6vw,90px); height:clamp(30px,5vh,60px);
    border-color:rgba(var(--accent-rgb),.85)!important;
    filter:drop-shadow(0 1px 2px #000);
  }
  #screen-studio .corner.tl { border-width:2px 0 0 2px; border-top-left-radius:10px; }
  #screen-studio .corner.tr { border-width:2px 2px 0 0; border-top-right-radius:10px; }
  #screen-studio .corner.bl { border-width:0 0 2px 2px; border-bottom-left-radius:10px; }
  #screen-studio .corner.br { border-width:0 2px 2px 0; border-bottom-right-radius:10px; }
  #screen-studio .control-rail { gap:8px; padding:4px; background:#101116e8; }
  #screen-studio .control-rail .rail-btn { width:54px; height:44px; background-color:#ffffff0b; }
  #screen-studio .control-rail .ico { width:26px; height:26px; }
  #screen-studio .nova-panel { gap:14px; }
  #screen-studio .nova-panel .micro { font-size:11px; }
  #app #screen-studio .nova-panel .mode-dial { grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; }
  #app #screen-studio .mode-dial .mode-node {
    display:flex; flex-direction:column; justify-content:center; gap:8px; text-align:center;
    min-height:76px; padding:5px 0; border-radius:10px!important; color:#ccc;
  }
  #screen-studio .mode-node .ico {width:21px;height:21px;}
  #screen-studio .mode-node.selected .ico {color:var(--accent);}
  #screen-studio .mode-node .mode-name { font:600 12px system-ui; letter-spacing:0; text-transform:none; }
  #screen-studio .mode-meta { display:none; }
  #screen-studio .nova-summary { grid-column:1/-1; color:#c8c8ce; font:13px/1.45 system-ui; margin:7px 0; }
  #screen-studio .mode-dial .core-launch {grid-column:1/-1; min-height:48px;}
  #screen-studio .nova-panel .nova-tools { gap:8px; margin-top:auto; }
  #app #screen-studio .nova-tools button {justify-content:flex-start;gap:10px;min-height:46px;}
  #screen-studio .nova-tools button::after {margin-left:auto;}
  #screen-studio .nova-tools .ico {width:18px;height:18px;color:var(--accent);}
  #screen-studio .nova-tools button:last-child { margin-top:4px; }
  #screen-studio .mode-dial .core-kicker, #screen-studio .mode-dial .core-title { font:700 13px system-ui; letter-spacing:.04em; }
  @media(max-width:960px) {
    #screen-studio .control-rail .rail-btn {width:44px;height:44px;}
    #screen-studio .focus-corners { bottom:110px; }
  }
  @media(max-width:700px) and (orientation:portrait), (max-height:540px) {
    #screen-studio .nova-panel { gap:6px; }
    #screen-studio .nova-tools .ico,#screen-studio .nova-summary { display:none; }
    #app #screen-studio .mode-dial .mode-node {min-height:52px;gap:3px;}
    #app #screen-studio .nova-tools button {justify-content:center;min-height:40px;margin:0;}
    #screen-studio .mode-dial .core-launch { min-height:42px; }
    #screen-studio .camera-top {padding:10px;gap:4px;}

    #screen-studio .mode-node .mode-name {font-size:11px;}
  }
  @media(max-height:540px) and (orientation:landscape) {
    #screen-studio .control-rail {bottom:5px;}
  }
  #screen-studio .camera-view { --bar:64px; background:#101115; }
  #screen-studio .nova-preview {
    position:absolute; inset:0 0 var(--bar); overflow:hidden;
    border-bottom:1px solid rgba(var(--accent-rgb),.55);
  }
  #screen-studio .focus-corners { bottom:calc(var(--bar) + 14px); }
  #screen-studio .nova-profile {
    max-width:95%; border:0; background:transparent; text-align:left;
    padding:0; color:white; cursor:pointer;
  }
  #screen-studio .nova-profile .brand-mark {
    position:relative; flex:none; width:42px; height:42px; border-radius:50%;
    overflow:hidden; font:700 18px system-ui;
  }
  #screen-studio .nova-profile img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
  #screen-studio .nova-profile span:last-child { min-width:0; }
  #screen-studio .nova-profile :is(strong,small) {
    display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
  }
  #app#app #screen-studio .camera-top button.nova-profile {
    background:transparent!important; box-shadow:none!important; border:none!important;
  }
  #app#app #screen-studio .camera-top .nova-profile .brand-mark { color:#101115!important; display:grid; place-items:center; }
  #screen-studio .nova-profile strong { color:white; font:700 15px system-ui; }
  #screen-studio .nova-profile small { font:12px system-ui; color:#ccc; }
  #screen-studio .nova-panel .nova-tools {margin-top:0; flex:1;}
  #app #screen-studio .nova-panel .nova-tools {grid-template-rows:auto auto minmax(46px,1fr);}
  #screen-studio .nova-tools button:last-child {align-self:end;}
  @media(max-width:700px) and (orientation:portrait), (max-height:540px) and (orientation:landscape) {
    #app #screen-studio .nova-panel .nova-tools {grid-template-rows:auto;flex:none;}
  }
  #screen-studio .camera-top { justify-content:flex-start; gap:14px; }
  #screen-studio .nova-profile { min-width:0; max-width:50%; }
  #screen-studio .camera-top .camera-bottom-caption {
    position:static; transform:none; display:flex; flex:none; color:#ededf1;
    font:500 12px/1.3 system-ui; padding:6px 10px;
    background:#090b10ad; border-radius:18px; border:1px solid #ffffff20;
  }
  @media(max-width:650px) {
    #screen-studio .camera-top {gap:6px;}
    #screen-studio .camera-top .camera-bottom-caption {font-size:10px;max-width:48%;padding:5px 7px;}
    #screen-studio .camera-bottom-caption .dot {flex:none;}
  }
  #app#app #screen-studio .camera-view :is(.control-rail,.control-rail .rail-btn),
  #app#app #screen-studio .camera-view :is(.control-rail,.control-rail .rail-btn)::before,
  #app#app #screen-studio .camera-view :is(.control-rail,.control-rail .rail-btn)::after {border-radius:5px!important}
  #app#app #screen-studio .camera-view .control-rail {max-width:calc(100% - 12px);gap:clamp(3px,1vw,8px);box-sizing:border-box}
  #app#app #screen-studio .camera-view .control-rail .rail-btn {min-width:0!important;flex-shrink:1;padding:0!important}
  #app#app #screen-studio #screen-command::before {content:none!important;display:none!important}
  #app#app #screen-studio .camera-view .control-rail [data-p="flash"] {
    background:transparent!important;border-color:transparent!important;box-shadow:none!important;color:white!important
  }
  #app#app #screen-studio .control-rail [data-p="flash"] svg path {stroke:white!important;fill:none!important}
  #app#app #screen-studio .control-rail [data-p="flash"].on svg path {fill:white!important}
  /* NOVA shell */
  #app#app#app #screen-live.active {
    --coral:#ec1c24;--fx22:#ec1c24!important;--fx22-rgb:236,28,36!important;--accent-ink:white!important;
  }
  #app#app :is(.auth-card,.ob-card,.launch-panel,#screen-command) {
    border-color:var(--accent)!important;
    box-shadow:inset 0 0 0 1px var(--accent),inset 0 0 0 4px #15161a,inset 0 0 0 5px rgba(var(--accent-rgb),.65),0 18px 65px #0008!important;
  }
  #app#app .auth-card input {border-color:#344859}
  #app#app .auth-card input:focus {border-color:#29567f;box-shadow:0 0 0 3px rgba(41,86,127,.4)}
  :root,body,#app#app,#app#app :is(.screen,.launch,#roomResult,#callWait,#chatDrawer,#fxBottomNav,#nova-online),#nova-online {
    --fx-room:#29567f!important;--fx-room-rgb:41,86,127!important;
    --fx22:#29567f!important;--fx22-rgb:41,86,127!important;
    --accent:#29567f!important;--accent-rgb:41,86,127!important;--accent-ink:#fff!important;
    --mt-a:#29567f;--mt-hi:#29567f;--mt-mid:#213c56;--mt-rim:#29567f;
  }
  #app#app #screen-live.active {--fx-room:#ec1c24!important;--fx-room-rgb:236,28,36!important}
  #app#app #screen-private.active {--fx-room:#2ed3b7!important;--fx-room-rgb:46,211,183!important}
  #app#app #screen-general.active {--fx-room:#ffb020!important;--fx-room-rgb:255,176,32!important}
  #app#app :is(#screen-live,#screen-private,#screen-general).active {
    --accent:var(--fx-room)!important;--accent-rgb:var(--fx-room-rgb)!important;--accent-ink:#101318!important;
    --mt-a:var(--accent);--mt-hi:var(--accent);--mt-mid:rgba(var(--accent-rgb),.45);--mt-rim:var(--accent);
  }
  #app#app #screen-studio #coreLaunch,#app#app #screen-studio #coreLaunch *,
  #app#app #screen-studio .camera-top .nova-profile .brand-mark,
  #app#app #authSubmit,#app#app #authSubmit *,#nova-online button[type=submit] {
    color:#fff!important
  }
  #app#app #screen-auth #authSubmit,#app#app #screen-studio .mode-node.selected,
  #app#app #fxBottomNav button:is(.active,[aria-current="page"]),#app#app #screen-auth .auth-tab.active {
    background:#29567f!important;color:white!important;border-color:#29567f!important
  }
  #app#app #screen-studio .mode-node.selected *,#app#app #fxBottomNav button[aria-current="page"] .ico {color:white!important}
  #app#app #screen-studio .nova-panel .micro,#app#app #screen-command .fxz-group h4,
  #app#app #screen-command .nova-cam-tabs button[aria-pressed=true],#app#app #screen-command .nova-presets button[aria-pressed=true] {color:#e0efff!important}
  /* End NOVA shell */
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
  const flash = document.querySelector('.prem-dock [data-p="flash"]');
  if (flash) {
    flash.classList.add('rail-btn');
    flash.setAttribute('aria-label','Flash');
    flash.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M14 2 4 14h7l-1 8 10-12h-7z"/></svg>';
    const syncFlash = () => {
      const active = flash.classList.contains('on');
      flash.setAttribute('aria-pressed',String(active));
      flash.title = active ? 'Apagar flash' : 'Encender flash';
    };
    syncFlash();
    new MutationObserver(syncFlash).observe(flash,{attributes:true,attributeFilter:['class']});
    studio.querySelector('.control-rail [data-action="fx"]').before(flash);
    function stopFlash(){
      if(flash.classList.contains('on')) flash.click();
    }
    studio.querySelectorAll('.control-rail [data-action="cam"],.control-rail [data-action="flip"]').forEach(b=>b.addEventListener('click',stopFlash,true));
    new MutationObserver(()=>{if(!studio.classList.contains('active'))stopFlash()}).observe(studio,{attributes:true,attributeFilter:['class']});
    window.addEventListener('pagehide',stopFlash);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFlash()});
  }
  const icon = name => '<svg aria-hidden="true" class="ico"><use href="#i-'+name+'"></use></svg>';
  studio.querySelector('.camera-state').remove();
  const view = studio.querySelector('.camera-view');
  const preview = document.createElement('div');
  preview.className = 'nova-preview';
  preview.append(...view.querySelectorAll('.camera-video,.cam-fallback,.camera-screen,.camera-off-overlay'));
  view.prepend(preview);

  const profile = document.createElement('button');
  profile.type = 'button';
  profile.className = 'studio-id nova-profile';
  profile.setAttribute('aria-label','Editar mi perfil');
  profile.innerHTML = '<span class="brand-mark"></span><span><strong></strong><small></small></span>';
  studio.querySelector('.studio-id').replaceWith(profile);
  const status = studio.querySelector('.camera-bottom-caption');
  profile.after(status);
  status.setAttribute('role','status');
  function syncProfile() {
    let guest = {};
    try { guest = JSON.parse(localStorage.getItem('nova_guest_profile_v1')) || {}; } catch {}
    const user = currentUser() || guest;
    const name = user.name || 'Invitado';
    profile.querySelector('strong').textContent = name;
    profile.querySelector('small').textContent = user.handle ? '@' + user.handle.replace(/^@/,'') : 'Mi perfil';
    const avatar = profile.querySelector('.brand-mark');
    avatar.textContent = name.trim().charAt(0).toUpperCase();
    if (user.profile_photo) {
      const image = new Image();
      image.alt = '';
      image.onerror = () => image.remove();
      image.src = user.profile_photo;
      avatar.append(image);
    }
  }
  const onboarding = document.getElementById('onboarding');
  let editing = false;
  profile.onclick = () => {
    const edit = document.querySelector('#screen-auth .auth-intro + button');
    if (!edit) return openAuth();
    editing = true;
    edit.click();
  };
  new MutationObserver(() => {
    if (!editing || onboarding.classList.contains('open')) return;
    editing = false;
    syncProfile();
    profile.focus();
  }).observe(onboarding,{attributes:true,attributeFilter:['class']});
  new MutationObserver(syncProfile).observe(document.getElementById('accountBtn'),{childList:true});
  new MutationObserver(syncProfile).observe(studio,{attributes:true,attributeFilter:['class']});
  syncProfile();
  const modes = {
    live:['camera','En vivo','Emisión pública para tu audiencia.'],
    private:['lock','Privado','Videollamada privada entre dos personas.'],
    general:['users','General','Sala abierta para conversar en grupo.']
  };
  const summary = document.createElement('p');
  summary.className = 'nova-summary';
  summary.setAttribute('aria-live','polite');
  const launch = dial.querySelector('#coreLaunch');
  launch.before(summary);
  const nodes = dial.querySelectorAll('.mode-node');
  function updateMode() {
    nodes.forEach(node => {
      const active = node.classList.contains('selected');
      node.setAttribute('aria-pressed',String(active));
      if (active) {
        const [,label,description] = modes[node.dataset.mode];
        summary.textContent = description;
        launch.setAttribute('aria-label','Abrir '+label);
      }
    });
  }
  const observer = new MutationObserver(updateMode);
  nodes.forEach(node => {
    const [glyph,label] = modes[node.dataset.mode];
    node.querySelector('.mode-index').outerHTML = icon(glyph);
    node.querySelector('.mode-name').textContent = label;
    observer.observe(node,{attributes:true,attributeFilter:['class']});
  });
  updateMode();
  [...tools.children].forEach((button,i) => button.insertAdjacentHTML('afterbegin',icon(['plus','screen','gear'][i])));
  studio.append(panel);

})();
</script>
`;
