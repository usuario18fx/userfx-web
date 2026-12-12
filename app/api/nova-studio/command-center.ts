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
      document.getElementById('catKicker').textContent = parent[currentCategory] ? titles[owner()] : 'NOVA STUDIO';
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
    if (screen.classList.contains('active')) renderCommand();
  })();
</script>
`;
