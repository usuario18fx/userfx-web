export const COMMAND_CENTER_LAYOUT = `
<style>
  #app #screen-command .command-head {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) minmax(12rem, 24rem) auto;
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

  #app #screen-command .command-quick-links {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
    gap: 8px;
  }

  #app #screen-command .command-quick-link {
    display: grid;
    grid-template-columns: 22px minmax(0, 1fr);
    align-items: center;
    gap: 10px;
    max-width: none;
    min-height: 62px;
    padding: 9px 11px;
    color: var(--ink);
    border-color: rgba(var(--accent-rgb), .35);
    text-align: left;
  }

  #app #screen-command .command-quick-link:hover {
    border-color: var(--accent);
    background: rgba(var(--accent-rgb), .12);
  }

  #app #screen-command .command-quick-link .ico {
    width: 19px;
    height: 19px;
    color: var(--accent);
  }

  #app #screen-command .command-quick-link strong,
  #app #screen-command .command-quick-link small {
    display: block;
    white-space: normal;
  }

  #app #screen-command .command-quick-link small {
    margin-top: 4px;
    color: var(--muted);
    font-size: 11px;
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
</style>
<script>
  (function () {
    const dock = document.querySelector('.prem-dock');
    if (!dock) return;
    dock.dataset.commandCamera = '';

    const grid = document.getElementById('paramGrid');
    const search = document.getElementById('commandSearch');
    const sectionTitle = document.getElementById('catTitle');
    sectionTitle.tabIndex = -1;

    const quickLinks = document.createElement('section');
    quickLinks.className = 'fxz-group';
    quickLinks.setAttribute('aria-labelledby', 'command-quick-heading');
    quickLinks.innerHTML = '<h4 id="command-quick-heading">Accesos rápidos</h4>';
    const links = document.createElement('div');
    links.className = 'command-quick-links';

    for (const [category, icon, title, description] of [
      ['fxz-video', 'camera', 'Cámara', 'Prueba de video, resolución y Flash'],
      ['fxz-audio', 'mic', 'Audio', 'Micrófono, altavoz y prueba de sonido'],
      ['notifications', 'chat', 'Avisos', 'Preferencias de notificaciones y sonido'],
      ['fxz-security', 'lock', 'Privacidad', 'Permisos, sesiones y FX Shield'],
    ]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'command-quick-link';
      button.dataset.fxzGo = category;
      button.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#i-' + icon +
        '"></use></svg><span><strong>' + title + '</strong><small>' + description + '</small></span>';
      links.append(button);
    }
    quickLinks.append(links);

    grid.addEventListener('click', function (event) {
      if (event.target.closest('.command-quick-link')) sectionTitle.focus();
    });

    const originalRenderMain = renderMain;
    renderMain = function () {
      const result = originalRenderMain.apply(this, arguments);
      const panel = grid.querySelector('.fxz-panel');
      if (currentCategory === 'fxz-general' && !search.value.trim() && panel) {
        panel.prepend(quickLinks);
      }
      const cameraPreview = panel?.querySelector('.fxz-video');
      if (cameraPreview) cameraPreview.before(dock);
      return result;
    };

    if (document.getElementById('screen-command').classList.contains('active')) {
      renderMain();
    }
  })();
</script>
`;
