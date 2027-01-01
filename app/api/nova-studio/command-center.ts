export const COMMAND_CENTER_LAYOUT = `
<style>
  #app #screen-command .command-head {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) minmax(12rem, 24rem);
    align-items: center;
    padding: 12px 20px !important;
  }

  #app #screen-command .command-head .search-box {
    min-width: 0;
    width: 100%;
    max-width: none;
    justify-self: end;
  }

  #app #screen-command .command-body {
    grid-template-columns: clamp(11rem, 17vw, 14rem) minmax(0, 1fr) !important;
    padding-top: 10px;
  }

  #app #screen-command .command-main-head {
    align-items: center;
    padding: 0 0 8px;
    margin-bottom: 4px !important;
  }

  #app #screen-command .command-rail {
    flex-direction: column;
    overflow: hidden auto;
  }

  #app #screen-command .command-rail .rail-cat {
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
    height: auto;
    flex-shrink: 0;
    line-height: 1.35 !important;
    white-space: normal;
  }

  #app #screen-command .command-rail .rail-cat:has(.num) {
    grid-template-columns: auto minmax(0, 1fr);
  }

  #app #screen-command .fxz-panel {
    max-width: none;
  }

  #app #screen-command .param-grid {
    padding-right: 5px;
  }

  .prem-dock[data-command-camera] {
    display: none;
  }

  #screen-command .prem-dock[data-command-camera]:not([hidden]) {
    display: flex;
    position: static;
    gap: 6px;
    flex-wrap: wrap;
    width: fit-content;
    max-width: 100%;
    margin: 0 0 6px;
  }

  #screen-command .fxz-panel .prem-dock button {
    max-width: 100%;
  }

  #screen-command .fxz-panel .prem-dock button.on {
    background: #fff;
    color: #0a0e12;
    border-color: #fff;
  }

  @media (min-width: 651px) and (max-width: 1000px) {
    #app #screen-command .command-head .search-box {
      grid-column: 2 / -1;
      grid-row: 2;
      max-width: 24rem;
    }
    #app #screen-command .command-head > .text-action {
      grid-column: 4;
      grid-row: 1;
    }
  }

  @media (max-width: 650px) {
    #app #screen-command .command-head {
      grid-template-columns: auto minmax(0, 1fr) auto;
      padding: 7px !important;
    }
    #app #screen-command .command-head .search-box {
      grid-row: 2;
      grid-column: 1 / -1;
    }
    #app #screen-command .command-head > .text-action {
      grid-row: 1;
      grid-column: 3;
    }
    #app #screen-command .command-rail {
      flex-direction: row;
      overflow: auto hidden;
    }
    #app #screen-command .command-rail .rail-cat {
      width: auto;
      white-space: nowrap;
    }
  }

  /* Keep Command Center in sync with the active room. */
  #app #screen-command :is(.fxz-rail-label, .fxz-group h4, .fxz-pending, .ico) {
    color: var(--accent);
  }

  #app #screen-command :is(.command-rail, .command-main) {
    scrollbar-color: rgba(var(--accent-rgb), .65) #15161a;
  }

  #app #screen-command :is(.fxz-group, .fxz-video, .fxz-search, .fxz-status, .fxz-legacy,
    .fxz-row select, .fxz-panel button, .fxz-search button) {
    border-color: rgba(var(--accent-rgb), .35);
  }

  #app #screen-command :is(.fxz-panel, .fxz-search) :is(button, select):hover {
    border-color: var(--accent);
  }

  #app #screen-command :is(button, select, input):focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  #app #screen-command .fxz-row input[type=checkbox] {
    accent-color: var(--accent);
  }
  #app #screen-command::before { width:64px; height:34px; top:14px; }
  @media(max-width:1100px) {
    #app #screen-command::before { display:none; }
  }
  #screen-command .nova-subpage {
    grid-column:1/-1; text-align:left; padding:12px; border-radius:8px;
    background:rgba(var(--accent-rgb),.07); color:var(--accent);
    border:1px solid rgba(var(--accent-rgb),.3);
  }
  #screen-command .fxz-rail-label { text-transform:uppercase; letter-spacing:.08em; }
  @media(max-width:650px) {
    #screen-command .fxz-rail-label { display:none; }
    #app #screen-command .command-rail .rail-cat { flex:none; }
  }
  #app #screen-studio .nova-panel.editing {padding:10px;overflow:hidden}
  #app #screen-studio .nova-panel.editing > :not(#screen-command) {display:none!important}
  #app #screen-studio #screen-command.active {
    position:static!important;display:flex!important;flex-direction:column;gap:8px;
    width:100%!important;height:100%!important;min-height:0;overflow:auto;
    background:transparent!important;padding:0!important;scrollbar-width:thin;
  }
  #app #screen-studio #screen-command .command-head {
    position:static;display:grid!important;grid-template-columns:auto 1fr!important;
    gap:8px;height:auto!important;padding:0!important;flex:none;
  }
  #app #screen-studio #screen-command :is(.command-rail,.micro,#catKicker){display:none!important}
  #app #screen-studio #screen-command .command-title {display:block!important}
  #app #screen-studio #screen-command .command-title h2 {font-size:17px}
  #app #screen-studio #screen-command .search-box {grid-column:1/-1;display:flex!important;height:36px}
  #app #screen-studio #screen-command :is(.command-body,.command-main) {
    display:block!important;position:static;flex:none;width:100%;height:auto!important;max-height:none;
    overflow:visible!important;padding:0!important;
  }
  #app #screen-studio #screen-command :is(.param-grid,.fxz-panel,.fxz-search,.fxz-group) {
    grid-template-columns:minmax(0,1fr)!important;gap:7px;min-width:0;
  }
  #app #screen-studio #screen-command :is(.param,.fxz-row,.command-main-head) {
    display:flex!important;flex-wrap:wrap;align-items:center;gap:7px;padding:8px!important;
    min-height:0;height:auto;overflow-wrap:anywhere;
  }
  #app #screen-studio #screen-command :is(.param,.fxz-row,.command-main-head) > * {min-width:0;max-width:100%;white-space:normal}
  #app #screen-studio #screen-command :is(select,video,input,button) {max-width:100%!important;min-width:0}
  #app #screen-studio #screen-command #catTitle {font-size:15px}
  @media(max-width:700px) and (orientation:portrait) {
    #app #screen-studio .nova-panel.editing {height:45dvh}
  }
  @media(max-height:540px) and (orientation:landscape) {
    #app #screen-studio .nova-panel.editing {padding:5px}
    #app #screen-studio #screen-command .command-head {gap:4px}
    #app #screen-studio #screen-command .command-title h2 {font-size:14px}
  }
  #app#app #screen-studio #screen-command {scrollbar-width:thin;scrollbar-color:#45464e transparent}
  #app#app #screen-studio #screen-command .command-head {
    display:flex!important;position:sticky!important;top:0;z-index:5;background:#18191e!important;
    border:0!important;box-shadow:none!important;gap:10px;padding:5px 0 9px!important
  }
  #app#app #screen-studio #screen-command .back-btn {
    width:34px!important;min-width:34px!important;height:34px!important;padding:0!important;
    display:grid!important;place-items:center;border:0!important;border-radius:11px!important;
    background:#ffffff0b!important;box-shadow:none!important;color:white!important
  }
  #app#app #screen-studio #screen-command .command-title h2 {
    font:650 17px/1.25 system-ui!important;text-transform:none!important;letter-spacing:0!important;color:#fafafa!important
  }
  #app#app #screen-studio #screen-command :is(.command-head .search-box,.nova-index),
  #app#app #screen-studio #screen-command.index-open .command-body {display:none!important}
  #app#app #screen-studio #screen-command.index-open .nova-index {display:block!important;padding:0 3px 12px}
  #app#app #screen-studio #screen-command .nova-index h3 {
    margin:16px 6px 5px;color:#a5a6b1;font:650 10px/1.4 system-ui;letter-spacing:1.4px;text-transform:uppercase
  }
  #app#app #screen-studio #screen-command .nova-index h3:first-child {margin-top:0}
  #app#app #screen-studio #screen-command .nova-index button {
    display:grid!important;grid-template-columns:19px 1fr 6px;gap:10px;align-items:center;
    width:100%;text-align:left;padding:10px 9px!important;min-height:42px;
    font:500 13px/1.35 system-ui!important;letter-spacing:0!important;text-transform:none!important;
    background:transparent!important;color:#f4f4f7!important;box-shadow:none!important;border:none!important;
    border-radius:9px!important;white-space:normal
  }
  #app#app #screen-studio #screen-command .nova-index button:is(:hover,:focus-visible){background:rgba(var(--accent-rgb),.12)!important}
  #app#app #screen-studio #screen-command .nova-index button:after {content:'';width:5px;height:5px;border:solid #858691;border-width:1.5px 1.5px 0 0;transform:rotate(45deg)}
  #app#app #screen-studio #screen-command .nova-index svg {color:var(--accent);width:18px;height:18px}
  #app#app #screen-studio #screen-command .nova-filter {background:#ffffff08!important;color:white!important;border:1px solid #ffffff16!important;border-radius:9px!important;width:100%;padding:9px 10px!important;font:13px system-ui!important;margin:0 0 12px}
  #app#app #screen-studio #screen-command .command-main-head h3 {font:600 15px/1.3 system-ui!important;text-transform:none!important;letter-spacing:0!important}
  #app#app #screen-studio #screen-command.active {border:none!important;box-shadow:none!important;outline:0!important;border-radius:10px!important}
  #app#app #screen-studio #screen-command .command-head {justify-content:flex-start!important;background:#191a20!important;padding:4px 6px!important;border-radius:8px}
  #app#app #screen-studio #screen-command .command-title {margin:0!important;text-align:left!important}
  #app#app #screen-studio #screen-command .back-btn:focus:not(:focus-visible) {outline:none!important}
  #app#app #screen-studio #screen-command::-webkit-scrollbar {width:4px!important}
  #app#app #screen-studio #screen-command::-webkit-scrollbar-thumb {background:#484951!important;border:none!important}
  #app#app #screen-studio #screen-command #paramGrid {gap:0!important;padding:0!important;display:flex!important;flex-direction:column!important}
  #app#app #screen-studio #screen-command #paramGrid :is(.param,.fxz-row) {
    display:flex!important;flex-flow:row nowrap!important;align-items:center!important;justify-content:space-between!important;
    gap:10px!important;width:100%!important;min-height:46px!important;height:auto!important;padding:10px 5px!important;
    border:0!important;border-bottom:1px solid #ffffff12!important;border-radius:0!important;clip-path:none!important;
    background:transparent!important;box-shadow:none!important;text-align:left!important;transform:none!important;
  }
  #app#app #screen-studio #screen-command #paramGrid .fxz-row {flex-wrap:wrap!important}
  #app#app #screen-studio #screen-command #paramGrid button.param:hover {background:#ffffff08!important}
  #app#app #screen-studio #screen-command #paramGrid :is(.param-code,.chev,.param-context),
  #app#app #screen-studio #screen-command #paramGrid .param::before,
  #app#app #screen-studio #screen-command #paramGrid .param::after {display:none!important}
  #app#app #screen-studio #screen-command #paramGrid .param-copy {display:block!important;flex:1 1 auto!important;text-align:left!important;padding:0!important}
  #app#app #screen-studio #screen-command #paramGrid :is(.param-copy,.fxz-row) strong {
    display:block!important;font:500 13px/1.4 system-ui!important;letter-spacing:0!important;text-transform:none!important;
    color:#f1f1f5!important;text-align:left!important;white-space:normal!important;
  }
  #app#app #screen-studio #screen-command #paramGrid .param-value {
    display:block!important;flex:0 1 auto!important;width:auto!important;max-width:46%!important;
    font:400 12px/1.4 system-ui!important;letter-spacing:0!important;text-align:right!important;
    color:#aeb0bd!important;white-space:normal!important;overflow-wrap:anywhere!important;
  }
  #app#app #screen-studio #screen-command #paramGrid .switch {flex-shrink:0!important}
  #app#app #screen-studio #screen-command .command-main {border:none!important;box-shadow:none!important;background:transparent!important}
  #app#app #screen-studio #screen-command .command-main-head {padding:0!important;margin:0!important;min-height:0!important;border:0!important}
  #app#app #screen-studio #screen-command .command-main-head #catTitle {display:none!important}
  #app#app #screen-studio #screen-command .nova-index button[data-full] {
    grid-template-columns:19px minmax(0,1fr) 16px;
  }
  #app#app #screen-studio #screen-command .nova-index button[data-full]::after {
    content:'↗';font:500 18px/1 system-ui;color:var(--accent);
    width:auto;height:auto;transform:none;border:none;
  }
  #app #screen-command .fxz-status:empty {display:none}
  #app#app #screen-command .nova-cam {display:grid!important;grid-template-columns:minmax(0,1fr) minmax(275px,1fr);gap:14px;align-items:start}
  #app#app #screen-command .nova-cam > * {min-width:0;grid-column:1/-1}
  #app#app #screen-command .nova-cam > .nova-settings-preview {grid-column:1;grid-row:1/3}
  #app#app #screen-command .nova-cam > .nova-devices {grid-column:2;grid-row:1}
  #app#app #screen-command .nova-cam > .nova-effects {grid-column:2;grid-row:2}
  #app#app #screen-command .nova-cam .fxz-video {aspect-ratio:16/10;width:100%;height:auto;max-height:45vh}
  #app#app #screen-command .nova-presets {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,94px),1fr));gap:9px;max-height:240px;overflow-y:auto;padding:4px;scrollbar-width:thin}
  #app#app #screen-command .nova-presets button {
    padding:4px!important;display:grid!important;gap:6px;align-content:start;border:1px solid #ffffff18!important;
    border-radius:10px!important;background:#15161b!important;color:#d8d9e2!important;font:500 12px/1.4 system-ui!important;
    white-space:normal!important;text-transform:none!important;letter-spacing:0!important;height:auto!important;min-width:0
  }
  #app#app #screen-command .nova-presets button[aria-pressed=true] {border-color:var(--accent)!important;color:var(--accent)!important;background:rgba(var(--accent-rgb),.09)!important}
  #app#app #screen-command .nova-presets button:hover {border-color:#aaa!important}
  #app#app #screen-command .nova-presets canvas {width:100%;aspect-ratio:16/10;border-radius:6px;background:radial-gradient(circle at 68% 35%,#fff5ce 0 10%,transparent 11%),linear-gradient(148deg,transparent 58%,#324363 59% 72%,#161e34 73%),linear-gradient(#618bc7,#fcaf87 63%,#c65978)}
  @media(max-width:980px){
    #app#app #screen-command .nova-cam {display:flex!important;flex-direction:column;align-items:stretch}
    #app#app #screen-command .nova-cam > * {width:100%}
    #app#app #screen-command .nova-presets {grid-template-columns:repeat(3,minmax(0,1fr))}
  }
  #app#app #screen-studio #screen-command .nova-cam {
    display:flex!important;flex-direction:column;align-items:stretch;gap:8px;width:100%;container-type:inline-size
  }
  #app#app #screen-studio #screen-command .nova-cam .fxz-group {
    width:100%;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important
  }
  #app#app #screen-studio #screen-command .nova-cam :is(.fxz-group[hidden],.fxz-group h4,select[hidden]) {display:none!important}
  #app#app #screen-studio #screen-command .nova-cam-tabs {display:flex;flex-wrap:wrap;gap:3px;padding:3px;background:#101115;border-radius:5px}
  #app#app #screen-studio #screen-command .nova-cam-tabs button {
    flex:1 0 auto;min-width:0;padding:8px 3px!important;font:550 12px system-ui!important;letter-spacing:0!important;
    text-transform:none!important;border:0!important;background:transparent!important;color:#c5c6cf!important;border-radius:4px!important
  }
  #app#app #screen-studio #screen-command .nova-cam-tabs button[aria-pressed=true] {color:var(--accent)!important;background:rgba(var(--accent-rgb),.15)!important}
  #app#app #screen-studio #screen-command .nova-presets {grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:6px;max-height:55dvh}
  #app#app #screen-studio #screen-command .nova-presets :is(canvas,button){border-radius:5px!important}
  #app#app #screen-studio #screen-command .nova-cam :is(.fxz-actions,.prem-dock) {flex-wrap:wrap}
  #app#app #screen-studio #screen-command .nova-cam :is(button,select) {white-space:normal!important;min-width:0!important;max-width:100%!important;overflow-wrap:anywhere}
  #app#app #screen-studio #screen-command .nova-cam .fxz-row select {width:100%}
  #app#app #screen-studio #screen-command .nova-cam .fxz-status {font:12px/1.4 system-ui;padding:6px}
  /* NOVA OUT */
  #app#app #screen-command .command-head .command-title {
    display:flex!important;align-items:center;gap:9px;flex-wrap:wrap;min-width:0
  }
  #app#app #screen-command .command-title > .micro {display:none!important}
  #app#app #authTabs {flex-wrap:wrap;align-items:center}
  #app#app #authTabs .nova-out {margin-left:auto}
  @media(max-width:540px){
    #app#app #authTabs {gap:4px}
    #app#app #authTabs .auth-tab {flex:1;min-width:0;font-size:10px!important;letter-spacing:0!important;padding:5px!important;white-space:normal}
    #app#app #authTabs .nova-out {padding:0 6px!important}
    #app#app #authTabs .nova-out svg {display:none}
  }
  #app#app #authTabs .nova-out,
  #app#app #screen-command .command-title .nova-out {
    display:inline-flex!important;align-items:center;justify-content:center;gap:5px;
    background:#29567f!important;color:#fff!important;border:1px solid #5483ac!important;
    border-radius:5px!important;font:700 12px system-ui!important;letter-spacing:.06em;
    padding:0 10px!important;height:36px!important;min-width:0;cursor:pointer
  }
  #app#app #screen-command .nova-out:hover {background:#366c9d!important}
  #app#app #screen-studio #screen-command .command-head .command-title {flex:1}
  #app#app #screen-studio #screen-command .nova-out {margin-left:auto}
  #app#app #screen-studio #screen-command:not(.index-open) .command-title .nova-out {display:none!important}
  #app#app #screen-studio .nova-tools [data-action="settings"] {align-self:end;grid-column:1/-1}
  #app#app #screen-studio .nova-tools .nova-signout {grid-column:1/-1;margin:0;gap:10px}
  #app#app #screen-studio .nova-tools .nova-signout::after {display:none}
  #app#app #authUserPane .fx-logout {display:none}
  /* END NOVA OUT */
</style>
<script>
  (function () {
    const screen = document.getElementById('screen-command');
    const rail = document.getElementById('categoryRail');
    const grid = document.getElementById('paramGrid');
    const search = document.getElementById('commandSearch');
    const dock = document.querySelector('.prem-dock');
    if (dock) dock.dataset.commandCamera = '';
    screen.querySelector('.command-head > .text-action')?.remove();
    screen.querySelector('.command-main-head .fx-general-settings')?.remove();
    screen.querySelector('.command-title h2').textContent = 'Ajustes';
    search.placeholder = 'Buscar ajustes…';

    // Keep the original keys: saved preferences and action handlers use item indices.
    // NOVA OUT
    const out = document.createElement('button');
    out.type = 'button';
    out.className = 'nova-out';
    out.title = 'Salir de FX-ROOMCALL y volver al inicio';
    out.setAttribute('aria-label','OUT · '+out.title);
    out.innerHTML = '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3H4v18h6M9 12h12m-5-5 5 5-5 5"/></svg>OUT';
    function leaveStudio(destination) {
      if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
      screen.querySelector('[data-fxz-action="stop"]')?.click();
      document.querySelector('[data-p="flash"].on')?.click();
      if(typeof stopMedia==='function') stopMedia();
      window.top.location.replace(destination);
    }
    out.onclick = () => leaveStudio('/#/');
    // The standalone OUT button only leaves the studio. Explicit sign-out
    // also revokes both same-origin cookies before showing the membership cards.
    const endStudioSession = window.logoutUser;
    let signingOut = false;
    window.logoutUser = async function signOutFromCall(all) {
      if (signingOut) return;
      signingOut = true;
      const exit = document.querySelector('.nova-signout');
      if (exit) exit.disabled = true;
      try {
        const results = await Promise.allSettled([
          ['identity', 'verified'], ['access-session', 'authenticated']
        ].map(async ([endpoint, field]) => {
          const response = await fetch('/api/' + endpoint, {
            method: 'DELETE', credentials: 'same-origin', cache: 'no-store',
            signal: AbortSignal.timeout(9000)
          });
          if (!response.ok || (await response.json())[field] !== false) throw Error();
        }));
        if (results.some(result => result.status !== 'fulfilled')) throw Error();
        endStudioSession(all === true);
        try {
          for (const key of ['userfx_access_code', 'vault_plan', 'vault_unlocked']) sessionStorage.removeItem(key);
          localStorage.removeItem('vault_saved_code');
          localStorage.removeItem('userfx_telegram_username');
          localStorage.setItem('fx-signed-out', String(Date.now()));
        } catch { /* Browser storage is optional. */ }
        leaveStudio('/access#plans');
      } catch {
        signingOut = false;
        if (exit) exit.disabled = false;
        toast('No se pudo confirmar el cierre de sesión. Inténtalo de nuevo.');
      }
    };
    function mountSignOut(){
      const settings = document.querySelector('#screen-studio .nova-tools [data-action="settings"]');
      if (!settings || document.querySelector('.nova-signout')) return;
      const exit = out.cloneNode(true);
      exit.className = 'nova-signout';
      exit.firstElementChild.classList.add('ico');
      exit.lastChild.textContent = 'Cerrar sesión';
      exit.title = 'Cerrar sesión de FX-ROOMCALL y ver los planes';
      exit.setAttribute('aria-label',exit.title);
      exit.onclick = () => window.logoutUser(false);
      settings.after(exit);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',mountSignOut,{once:true});
    else mountSignOut();
    const authOut = out.cloneNode(true);
    authOut.onclick = out.onclick;
    document.getElementById('authTabs')?.append(authOut);
    // END NOVA OUT
    const groups = [
      ['Personal', [['account','Perfil'],['appearance','Apariencia'],['accessibility','Accesibilidad'],['notifications','Notificaciones']]],
      ['Dispositivos', [['fxz-video','Cámara y efectos'],['fxz-audio','Audio']]],
      ['Salas', [['fxz-meet','Reuniones y salas'],['fxz-chat','Chat y moderación']]],
      ['Sistema', [['fxz-security','Privacidad y seguridad'],['fxz-stats','Red y diagnóstico']]]
    ];
    const parent = {camera:'fxz-video',audio:'fxz-audio',calls:'fxz-meet',live:'fxz-meet',
      privacy:'fxz-security',fxsec:'fxz-security',network:'fxz-stats',advanced:'fxz-stats'};
    const titles = Object.fromEntries(groups.flatMap(group => group[1]));
    const redundant = {
      account:[8,10], appearance:[5,6], accessibility:[8],
      camera:[0,1,2,4,8,25], audio:[0,1,2,3,4,5,6],
      live:[8], privacy:[7,8,9,10,14,15], fxsec:[0,1,2,10]
    };
    const owner = () => parent[currentCategory] || currentCategory;
    if (currentCategory === 'fxz-general') currentCategory = 'fxz-video';
    renderRail = function () {
      if (!titles[owner()]) currentCategory = 'account';
      const scroll = [rail.scrollLeft,rail.scrollTop];
      rail.replaceChildren();
      for (const [label,items] of groups) {
        const heading = document.createElement('div');
        heading.className = 'fxz-rail-label';
        heading.textContent = label;
        rail.append(heading);
        for (const [id,title] of items) {
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.cat = id;
          button.className = 'rail-cat';
          button.textContent = title;
          if (id === owner()) {
            button.classList.add('active');
            button.setAttribute('aria-current','page');
          }
          rail.append(button);
        }
      }
      rail.scrollTo(...scroll);
    };
    function link(panel,id,title) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.fxzGo = id;
      button.className = 'nova-subpage';
      button.textContent = title + '  ↗';
      panel.append(button);
    }
    function cameraLayout(panel,preview) {
      const camera = preview.closest('.fxz-group');
      const select = camera.querySelector('[data-fxz-pref="filter"]');
      if(!select) return;
      panel.classList.add('nova-cam');
      camera.classList.add('nova-settings-preview');
      camera.querySelector('h4').textContent='Cámara';
      function section(cls,title){
        const box=document.createElement('section');
        box.className='fxz-group '+cls;
        const heading=document.createElement('h4');
        heading.textContent=title;
        box.append(heading);
        return box;
      }
      const devices=section('nova-devices','Dispositivos');
      const effects=section('nova-effects','Efectos');
      camera.after(devices,effects);
      select.closest('.fxz-row').remove();
      select.hidden=true;
      effects.append(select);
      devices.append(...camera.querySelectorAll(':scope > .fxz-row'),camera.querySelector('[data-fxz-action="applyVideo"]').parentElement);
      const presets=document.createElement('div');
      presets.className='nova-presets';
      presets.setAttribute('role','group');
      presets.setAttribute('aria-label','Efectos de la vista previa local');
      effects.append(presets);
      const video=preview.querySelector('video');
      const buttons=[];
      function update(){
        buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===select.selectedIndex)));
        video.style.filter=select.value;
        const studioVideo=document.getElementById('cameraVideo');
        if(studioVideo)studioVideo.style.filter=select.value==='none'?'':select.value;
      }
      for (const option of select.options) {
        const button=document.createElement('button');
        button.type='button';
        const thumb=document.createElement('canvas');
        thumb.width=192;thumb.height=120;
        thumb.setAttribute('aria-hidden','true');
        thumb.style.filter=option.value;
        button.append(thumb,option.textContent.replace(' (visual)',''));
        button.onclick=()=>{
          select.value=option.value;
          select.dispatchEvent(new Event('change',{bubbles:true}));
          update();
        };
        presets.append(button);
        buttons.push(button);
      }
      update();
      function paint(){
        const source=video.videoWidth?video:document.getElementById('cameraVideo');
        if(!source?.videoWidth||!source.videoHeight)return;
        const w=source.videoWidth,h=source.videoHeight,scale=Math.max(192/w,120/h);
        for(const canvas of presets.querySelectorAll('canvas')){
          canvas.getContext('2d')?.drawImage(source,(192-w*scale)/2,(120-h*scale)/2,w*scale,h*scale);
        }
      }
      video.addEventListener('playing',paint);
      video.addEventListener('emptied',()=>presets.querySelectorAll('canvas').forEach(c=>c.getContext('2d')?.clearRect(0,0,192,120)));
      if(screen.closest('.nova-panel')){
        const tabs=document.createElement('div');
        tabs.className='nova-cam-tabs';
        tabs.setAttribute('role','group');
        tabs.setAttribute('aria-label','Controles de cámara');
        const parts=[camera,devices,effects];
        const hd=panel.querySelector('.prem-dock');
        if(hd)camera.prepend(hd);
        panel.querySelectorAll('.fxz-group').forEach(g=>{if(!parts.includes(g))g.hidden=true});
        function activate(i){
          parts.forEach((part,k)=>{
            part.hidden=k!==i;
            tabs.children[k].setAttribute('aria-pressed',String(k===i));
          });
          const more=panel.querySelector('[data-fxz-go="camera"]');
          if(more)more.hidden=i!==0;
        }
        for(const [i,part] of parts.entries()){
          const button=document.createElement('button');
          button.type='button';
          button.textContent=part.querySelector('h4').textContent;
          button.onclick=()=>{activate(i);if(i===2)paint()};
          tabs.append(button);
        }
        panel.prepend(tabs);
        activate(0);
      }
      if(video.readyState>=2)paint();
    }
    const renderOriginal = renderMain;
    renderMain = function () {
      if (currentCategory === 'fxz-general') currentCategory = 'account';
      const result = renderOriginal.apply(this, arguments);
      const query = search.value.trim();
      const panel = grid.querySelector('.fxz-panel');
      const preview = panel?.querySelector('.fxz-video');
      if (preview && dock) preview.before(dock);
      for (const control of grid.querySelectorAll('[data-key],[data-toggle]')) {
        const [id,index] = (control.dataset.key || control.dataset.toggle).split(':');
        if (redundant[id]?.includes(Number(index))) control.closest('.param')?.remove();
      }
      grid.querySelector('.fxz-legacy')?.remove();
      if (query) {
        grid.querySelector('[data-fxz-go="fxz-general"]')?.closest('.fxz-row')?.remove();
        const matches = grid.querySelector('.fxz-search') || document.createElement('div');
        matches.className = 'fxz-search';
        const normalize = value => value.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();
        const keywords = {
          'fxz-video':'cámara video resolución fps zoom filtros efectos espejo',
          'fxz-audio':'micrófono altavoz ruido eco ganancia audio',
          'fxz-security':'contraseña verificación dos pasos sesiones shield privacidad',
          'fxz-chat':'palabras bloqueadas usuarios bloqueados chat moderación',
          'fxz-meet':'reuniones salas sala general directos llamadas',
          'fxz-stats':'estadísticas diagnóstico red rendimiento'
        };
        for (const [id,terms] of Object.entries(keywords)) {
          if (normalize(terms).includes(normalize(query)) && !matches.querySelector('[data-fxz-go="'+id+'"]')) {
            link(matches,id,titles[id]);
          }
        }
        if (matches.children.length) grid.prepend(matches);
        if (matches && !matches.children.length) matches.remove();
        if (grid.querySelector('.param,.fxz-row,.fxz-search button')) grid.querySelector('.empty-state')?.remove();
        else if (!grid.querySelector('.empty-state')) grid.textContent = 'Sin resultados.';
        return result;
      }
      screen.querySelector('.command-main').scrollTop = 0;
      document.getElementById('catKicker').textContent = parent[currentCategory] ? titles[owner()] : 'FX-ROOMCALL';
      if (titles[currentCategory]) document.getElementById('catTitle').textContent = titles[currentCategory];
      if (parent[currentCategory]) {
        const back = document.createElement('button');
        back.type = 'button';
        back.className = 'nova-subpage';
        back.dataset.fxzGo = owner();
        back.textContent = '← ' + titles[owner()];
        grid.prepend(back);
      }
      if (!panel) return result;
      if (currentCategory === 'fxz-video' && preview) cameraLayout(panel,preview);
      if (currentCategory === 'fxz-video') link(panel,'camera','Más opciones de video');
      if (currentCategory === 'fxz-audio') link(panel,'audio','Volumen y llamadas');
      if (currentCategory === 'fxz-stats') {
        link(panel,'network','Red y rendimiento');
        const advanced = panel.querySelector('[data-fxz-go="advanced"]')?.closest('.fxz-row');
        if (advanced) advanced.querySelector('strong').textContent = 'Herramientas de diagnóstico';
      }
      if (currentCategory === 'fxz-meet') {
        panel.querySelector('[data-fxz-go="fxsec"]')?.closest('.fxz-group')?.remove();
        panel.querySelectorAll('.fxz-row small').forEach(n=>n.remove());
      }
      if (currentCategory === 'fxz-chat') panel.querySelector('[data-fxz-go="notifications"]')?.closest('.fxz-row')?.remove();
      if (currentCategory === 'fxz-security') panel.querySelector('[data-fxz-action="words"]')?.closest('.fxz-group')?.remove();
      return result;
    };
    // Reuse the same settings, listeners and device tests in the studio sidebar.
    const menu = document.createElement('nav');
    menu.className = 'nova-index';
    menu.setAttribute('aria-label','Categorías de ajustes');
    const filter = document.createElement('input');
    filter.type = 'search';
    filter.className = 'nova-filter';
    filter.placeholder = 'Buscar categoría';
    filter.setAttribute('aria-label',filter.placeholder);
    const list = document.createElement('div');
    menu.append(filter,list);
    const icons = {account:'users',appearance:'sparkle',accessibility:'screen',notifications:'volume',
      'fxz-video':'camera','fxz-audio':'mic','fxz-meet':'users','fxz-chat':'chat','fxz-security':'lock','fxz-stats':'gear'};
    const normalize = s => s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();
    let lastButton, scroll = 0;
    const headingText = screen.querySelector('.command-title h2');
    function showIndex() {
      headingText.textContent = 'Ajustes';
      screen.classList.add('index-open');
      back.setAttribute('aria-label','Volver al estudio');
      screen.scrollTop = scroll;
    }
    const detailed = new Set(['fxz-audio','fxz-meet','fxz-chat','fxz-security','fxz-stats']);
    function populate() {
      list.replaceChildren();
      for(const [label,items] of groups) {
        const matches = items.filter(([id,name])=>normalize(label+' '+name).includes(normalize(filter.value.trim())));
        if(!matches.length) continue;
        const heading = document.createElement('h3');
        heading.textContent = label;
        list.append(heading);
        for(const [id,name] of matches) {
          const row = document.createElement('button');
          row.type = 'button';
          row.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#i-'+icons[id]+'"></use></svg>';
          row.append(name);
          if (detailed.has(id)) {
            row.dataset.full = '';
            row.title = 'Abrir en Ajustes completos';
            row.setAttribute('aria-label',name+' · '+row.title);
          }
          row.onclick = ()=>{
            if (detailed.has(id)) {
              restorePanel();
              currentCategory = id;
              search.value = '';
              openCommand();
              rail.querySelector('[aria-current="page"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
              back.focus({preventScroll:true});
              return;
            }
            lastButton = row;
            scroll = screen.scrollTop;
            screen.classList.remove('index-open');
            back.setAttribute('aria-label','Volver a categorías');
            rail.querySelector('[data-cat="'+id+'"]').click();
            screen.scrollTop = 0;
            back.focus({preventScroll:true});
          };
          list.append(row);
        }
      }
      if(!list.childElementCount) list.textContent='Sin resultados';
    }
    filter.oninput = populate;
    const marker = document.createComment('settings');
    const back = screen.querySelector('.back-btn');
    const originalBack = back.textContent;
    function restorePanel() {
      if (!marker.parentNode) return;
      const panel = screen.parentElement;
      marker.replaceWith(screen);
      screen.classList.remove('active');
      headingText.textContent = 'Ajustes';
      menu.remove();
      screen.classList.remove('index-open');
      back.removeAttribute('aria-label');
      back.textContent = originalBack;
      panel.classList.remove('editing');
      if (panel.closest('.screen.active')) panel.querySelector('[data-action="settings"]').focus();
    }
    const originalClose = closeCommand;
    closeCommand = function () {
      if (marker.parentNode) {
        if(screen.classList.contains('index-open')) return restorePanel();
        renderMain();
        showIndex();
        lastButton?.focus({preventScroll:true});
        return;
      }
      return originalClose.apply(this,arguments);
    };
    document.addEventListener('click',event=>{
      const trigger = event.target.closest('#screen-studio .nova-tools [data-action="settings"]');
      if (!trigger) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const panel = trigger.closest('.nova-panel');
      previousScreen = 'screen-studio';
      screen.before(marker);
      panel.append(screen);
      panel.classList.add('editing');
      screen.querySelector('.command-head').after(menu);
      back.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#i-back"></use></svg>';
      filter.value = '';
      scroll = 0;
      populate();
      showIndex();
      search.value = '';
      screen.classList.add('active');
      renderCommand();
      screen.scrollTop = 0;
      back.focus({preventScroll:true});
    },true);
    new MutationObserver(()=>{
      if (!screen.classList.contains('active')) restorePanel();
    }).observe(screen,{attributes:true,attributeFilter:['class']});
    new MutationObserver(()=>{

      if (marker.parentNode && !screen.classList.contains('index-open')) {
        headingText.textContent = document.getElementById('catTitle').textContent || titles[owner()];
        screen.scrollTop = 0;
      }
    }).observe(rail,{childList:true});
    if (screen.classList.contains('active')) renderCommand();
  })();
</script>
`;
