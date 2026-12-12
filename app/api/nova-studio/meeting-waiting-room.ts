export const MEETING_WAITING_ROOM = `
<style>
  #screen-meeting .meeting-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(240px, 305px);
    align-items: start;
    gap: 16px;
    width: 100%;
    max-width: 1120px;
    margin: 0 auto;
  }
  #screen-meeting .meeting-directory { min-width: 0; }
  #screen-meeting .meeting-directory .fx-meet-grid { height: auto; }
  #screen-meeting .meeting-layout .meeting-waiting { margin: 0; }
  #screen-meeting .meeting-waiting [data-queue] {
    max-height: min(42vh, 320px);
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  #screen-meeting .meeting-waiting {
    width: 100%;
    max-width: 1320px;
    margin: 0 auto 12px;
    padding: 10px 12px;
    border: 1px solid rgba(var(--accent-rgb), .3);
    border-radius: 12px;
    background: linear-gradient(120deg, rgba(var(--accent-rgb), .08), transparent 58%), #191a1e;
    color: var(--ink);
  }
  .meeting-waiting header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto 38px;
    grid-template-areas: "title count count" "room room settings";
    align-items: center;
    gap: 8px 10px;
  }
  .meeting-waiting h2 {
    grid-area: title;
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 15px;
    line-height: 1.2;
  }
  .meeting-waiting h2 .ico { width: 16px; height: 16px; color: var(--accent); }
  .meeting-waiting [data-count] { grid-area: count; justify-self: end; white-space: nowrap; }
  .meeting-waiting [data-room-field] { grid-area: room; min-width: 0; }
  #screen-meeting .meeting-waiting select { width: 100%; min-width: 0; min-height: 36px; margin: 0; padding: 5px 8px; font-size: 13px; }
  .meeting-waiting [data-settings] {
    grid-area: settings;
    display: grid;
    place-items: center;
    width: 38px;
    height: 36px;
    border: 1px solid rgba(var(--accent-rgb), .35);
    border-radius: 8px;
    color: var(--accent);
    background: rgba(var(--accent-rgb), .06);
  }
  .meeting-waiting [data-settings] .ico { width: 16px; height: 16px; }
  .meeting-waiting [data-settings][aria-expanded="true"] { background: rgba(var(--accent-rgb), .17); }
  .meeting-waiting button:focus-visible, .meeting-waiting select:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .meeting-waiting [data-options], .meeting-waiting [data-queue]:not(:empty) { margin-top: 8px; }
  .meeting-waiting [data-options] { padding: 8px; border-radius: 8px; background: #12141899; }
  .meeting-waiting form, .meeting-waiting .waiting-item { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; }
  .meeting-waiting form label { font-size: 13px; }
  .meeting-waiting form + p { margin-top: 5px; }
  .meeting-waiting p, .meeting-waiting small { font-size: 12px; color: var(--muted); }
  .meeting-waiting input { accent-color: var(--accent); }
  .meeting-waiting [data-empty]:not(:empty), .meeting-waiting [role="status"]:not(:empty) { margin-top: 7px; }
  .meeting-waiting [data-login] { margin-top: 6px; }
  .meeting-waiting .waiting-item > div:first-child { min-width: 0; overflow-wrap: anywhere; }
  .meeting-waiting [hidden], .meeting-waiting [role="status"]:empty { display: none !important; }
  .meeting-waiting header:has([data-room-field][hidden]) { grid-template-areas: "title count count"; }
  @media (max-width: 720px) {
    #screen-meeting .meeting-layout { grid-template-columns: minmax(0, 1fr); gap: 12px; }
    #screen-meeting .meeting-directory { grid-row: 2; }
    #screen-meeting .meeting-waiting { grid-row: 1; }
  }
</style>
<script>
  (function () {
    const meeting = document.getElementById('screen-meeting');
    const panel = document.createElement('section');
    panel.className = 'meeting-waiting';
    panel.setAttribute('aria-labelledby', 'meeting-waiting-title');
    panel.innerHTML =
      '<header><h2 id="meeting-waiting-title"><svg class="ico" aria-hidden="true"><use href="#i-users"/></svg>Sala de espera</h2>' +
      '<div data-room-field hidden><select class="sec-input" data-room aria-label="Sala"></select></div>' +
      '<button type="button" data-settings hidden aria-expanded="false" aria-controls="meeting-waiting-options" aria-label="Ajustes de sala de espera" title="Ajustes de sala de espera"><svg class="ico" aria-hidden="true"><use href="#i-gear"/></svg></button>' +
      '<span class="badge brand" data-count aria-live="polite" hidden></span></header>' +
      '<p data-empty></p><button type="button" class="btn-sm" data-login hidden>Iniciar sesión</button>' +
      '<div id="meeting-waiting-options" data-options hidden><form><label class="check-line"><input type="checkbox"> Pedir aprobación para entrar</label>' +
      '<button class="btn-sm primary" type="submit" disabled>Guardar</button></form><p data-rule></p></div>' +
      '<div data-queue></div><p role="status"></p>';
    const layout = document.createElement('div');
    layout.className = 'meeting-layout';
    const directory = document.createElement('div');
    directory.className = 'meeting-directory';
    meeting.querySelector('.fx-meet-header').after(layout);
    directory.append(...meeting.querySelectorAll('#fxPresenceBar, #fxMeetingGrid, .fx-meet-note'));
    layout.append(directory, panel);

    const select = panel.querySelector('[data-room]');
    const empty = panel.querySelector('[data-empty]');
    const login = panel.querySelector('[data-login]');
    const count = panel.querySelector('[data-count]');
    const field = panel.querySelector('[data-room-field]');
    const settings = panel.querySelector('[data-settings]');
    const optionsPanel = panel.querySelector('[data-options]');
    const form = panel.querySelector('form');
    const approval = form.querySelector('input');
    const save = form.querySelector('button');
    const rule = panel.querySelector('[data-rule]');
    const queue = panel.querySelector('[data-queue]');
    const status = panel.querySelector('[role="status"]');

    let previousOptions = '';
    let previousQueue = '';
    let previousSetting = '';
    let selectedRoom = '';
    let timer;

    function manageable(room) {
      return isRoomHost(room) && room.status !== 'ended' && !roomExpired(room);
    }

    function render() {
      if (!meeting.classList.contains('active')) return;
      const user = currentUser();
      const rooms = user ? dbLoad().rooms.filter(manageable).map(normalizeRoom) : [];
      const room = rooms.find(item => item.id === selectedRoom) ||
        rooms.find(item => pendingOf(item).length) || rooms[0];
      selectedRoom = room?.id || '';
      const total = rooms.reduce((sum, item) => sum + pendingOf(item).length, 0);
      const countLabel = total + (total === 1 ? ' pendiente' : ' pendientes');
      if (count.textContent !== countLabel) count.textContent = countLabel;
      count.hidden = !room;
      login.hidden = Boolean(user);
      field.hidden = !room;
      empty.hidden = Boolean(room);
      empty.textContent = user ? 'Las salas activas que organizas aparecerán aquí.' : 'Inicia sesión para administrar las salas que organizas.';

      const options = rooms.map(item => [item.id, (item.title || 'Sala') + ' · ' + pendingOf(item).length + ' en espera']);
      const optionsKey = JSON.stringify(options);
      if (optionsKey !== previousOptions) {
        select.replaceChildren(...options.map(([id, label]) => new Option(label, id)));
        previousOptions = optionsKey;
      }
      select.value = selectedRoom;

      form.hidden = !room || room.type === 'general';
      settings.hidden = !room;
      if (!room) { optionsPanel.hidden = true; settings.setAttribute('aria-expanded', 'false'); }
      if (room) rule.textContent = room.type === 'general'
        ? 'La Sala General permite entrada directa.'
        : 'Este ajuste se aplica al enlace de la sala. Las invitaciones personales usan su propio ajuste.';
      const setting = room ? room.id + ':' + Boolean(room.waitingRoom) : '';
      if (setting !== previousSetting) {
        approval.checked = Boolean(room?.waitingRoom);
        save.disabled = true;
        previousSetting = setting;
      }

      const pending = room ? pendingOf(room) : [];
      const queueKey = JSON.stringify([selectedRoom, room?.locked, pending.map(p => [p.id, p.name, p.identity])]);
      if (queueKey === previousQueue) return;
      previousQueue = queueKey;
      queue.innerHTML = !room ? '' : !pending.length ? '<p>Sin solicitudes en esta sala.</p>' :
        pending.map(p => '<div class="waiting-item"><div><strong>' + escapeHtml(p.name) +
          '</strong><small>' + escapeHtml(identityLabel(p)) + '</small></div><div class="acts">' +
          '<button type="button" class="admit" data-action="approve" data-pid="' + escapeHtml(p.id) + '"' +
          (room.locked ? ' disabled' : '') + '>Admitir</button>' +
          '<button type="button" class="deny" data-action="reject" data-pid="' + escapeHtml(p.id) + '">Denegar</button></div></div>').join('');
      if (room?.locked && pending.length) queue.insertAdjacentHTML('afterbegin', '<p>Desbloquea la sala para admitir participantes.</p>');
    }

    settings.onclick = () => {
      optionsPanel.hidden = !optionsPanel.hidden;
      settings.setAttribute('aria-expanded', String(!optionsPanel.hidden));
    };
    login.onclick = () => openAuth();
    select.onchange = () => { selectedRoom = select.value; status.textContent = ''; render(); };
    approval.onchange = () => { save.disabled = approval.checked === Boolean(getRoom(selectedRoom)?.waitingRoom); };
    form.onsubmit = event => {
      event.preventDefault();
      const value = approval.checked;
      const saved = mutateRoom(selectedRoom, room => {
        if (!manageable(room) || room.type === 'general') return false;
        room.waitingRoom = value;
        auditRoom(room, currentUser().name, 'Ajuste de sala de espera', null, { enabled: value });
        return true;
      });
      status.textContent = saved && getRoom(selectedRoom)?.waitingRoom === value
        ? 'Ajuste guardado.' : 'No se pudo guardar el ajuste.';
      render();
    };

    queue.onclick = event => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      const room = getRoom(selectedRoom);
      if (!manageable(room) || !pendingOf(room).some(p => p.id === button.dataset.pid)) {
        status.textContent = 'La solicitud ya no está disponible.';
        render();
        return;
      }
      const action = button.dataset.action;
      const result = moderateParticipant(room.id, button.dataset.pid, action);
      status.textContent = result.ok
        ? (action === 'approve' ? 'Solicitud admitida.' : 'Solicitud denegada.')
        : result.error;
      render();
      if (!button.isConnected) select.focus();
    };

    function updateVisibility() {
      clearInterval(timer);
      if (!meeting.classList.contains('active')) return;
      render();
      timer = setInterval(render, 2000);
    }
    new MutationObserver(updateVisibility).observe(meeting, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('storage', event => {
      if (event.key === NOVA_DB || event.key === NOVA_SESSION) render();
    });
    updateVisibility();
  })();
</script>
`;
