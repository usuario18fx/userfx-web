export const MEETING_WAITING_ROOM = `
<style>
  #screen-meeting .meeting-waiting {
    display: grid;
    gap: 12px;
    margin-bottom: 16px;
    padding: clamp(12px, 2vw, 20px);
    border: 1px solid rgba(var(--accent-rgb), .42);
    border-radius: 8px;
    background: linear-gradient(135deg, rgba(var(--accent-rgb), .09), transparent), #191a1e;
    color: var(--ink);
  }

  .meeting-waiting header, .meeting-waiting form, .meeting-waiting .waiting-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
  }

  .meeting-waiting h2 { font-size: 18px; }
  .meeting-waiting h2 .ico { width: 18px; height: 18px; color: var(--accent); }
  .meeting-waiting p, .meeting-waiting small { font-size: 12px; color: var(--muted); }
  .meeting-waiting select { width: 100%; max-width: 360px; min-width: 0; }
  .meeting-waiting select, .meeting-waiting button { min-height: 36px; }
  .meeting-waiting input { accent-color: var(--accent); }
  .meeting-waiting .waiting-item > div:first-child { min-width: 0; overflow-wrap: anywhere; }
  .meeting-waiting [hidden] { display: none !important; }
</style>
<script>
  (function () {
    const meeting = document.getElementById('screen-meeting');
    const panel = document.createElement('section');
    panel.className = 'meeting-waiting';
    panel.setAttribute('aria-labelledby', 'meeting-waiting-title');
    panel.innerHTML =
      '<header><h2 id="meeting-waiting-title"><svg class="ico" aria-hidden="true"><use href="#i-users"/></svg> Sala de espera</h2>' +
      '<span class="badge brand" data-count hidden></span></header>' +
      '<p data-empty></p><button type="button" class="btn-sm" data-login hidden>Iniciar sesión</button>' +
      '<label data-room-field hidden>Sala<select class="sec-input" data-room></select></label>' +
      '<form hidden><label class="check-line"><input type="checkbox"> Pedir aprobación para entrar</label>' +
      '<button class="btn-sm primary" type="submit" disabled>Guardar ajuste</button></form>' +
      '<p data-rule hidden></p><div data-queue></div><p role="status"></p>';
    meeting.querySelector('.fx-meet-header').after(panel);

    const select = panel.querySelector('[data-room]');
    const empty = panel.querySelector('[data-empty]');
    const login = panel.querySelector('[data-login]');
    const count = panel.querySelector('[data-count]');
    const field = panel.querySelector('[data-room-field]');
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
      count.textContent = total + (total === 1 ? ' pendiente' : ' pendientes');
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
      rule.hidden = !room;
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
      queue.innerHTML = !room ? '' : !pending.length ? '<p>No hay solicitudes para esta sala.</p>' :
        pending.map(p => '<div class="waiting-item"><div><strong>' + escapeHtml(p.name) +
          '</strong><small>' + escapeHtml(identityLabel(p)) + '</small></div><div class="acts">' +
          '<button type="button" class="admit" data-action="approve" data-pid="' + escapeHtml(p.id) + '"' +
          (room.locked ? ' disabled' : '') + '>Admitir</button>' +
          '<button type="button" class="deny" data-action="reject" data-pid="' + escapeHtml(p.id) + '">Denegar</button></div></div>').join('');
      if (room?.locked && pending.length) queue.insertAdjacentHTML('afterbegin', '<p>Desbloquea la sala para admitir participantes.</p>');
    }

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
