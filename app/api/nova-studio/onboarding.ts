export const NOVA_ONBOARDING = `
<style>
  #onboarding .ob-card {
    padding: 56px clamp(16px, 4vw, 40px) 18px;
    max-height: calc(100dvh - 24px);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  #onboarding .ob-steps { margin-bottom: 12px; flex: none; }
  #onboarding .ob-step.active { min-height: 0; overflow: auto; padding-inline-end: 4px; }
  #onboarding .ob-step h2 { font-size: clamp(29px, 5.2vw, 52px); margin: 5px 0 12px; }
  #onboarding .ob-step p { font-size: 13px; line-height: 1.5; }
  #onboarding .ob-nav { margin-top: 14px; flex: none; }
  #onboarding .ob-nav button { min-height: 44px; padding-block: 10px; }
  #onboarding .ob-feature-list.ob-two-columns {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr));
    align-items: start;
  }
  #onboarding .ob-feature > span { min-width: 0; }
  #onboarding .ob-feature .ob-allow { text-align: left; padding: 7px 9px; }
  #onboarding .ob-feature .ob-state { padding: 0; margin: 5px 0 0; font-size: 11px; }
  #onboarding .ob-permission-icons {
    display: flex;
    gap: 12px;
    margin: 14px 0 8px;
  }
  #onboarding .ob-permission-icons .ob-permission-icon {
    display: grid;
    place-items: center;
    width: 52px;
    height: 52px;
    margin: 0;
    padding: 0;
    border: 1px solid rgba(var(--accent-rgb), .55);
    background: transparent;
    color: var(--accent);
    box-shadow: none;
    transition: border-color .18s ease, box-shadow .18s ease, transform .18s ease;
  }
  #onboarding .ob-permission-icon .ico { width: 24px; height: 24px; }
  #onboarding .ob-permission-icons .ob-permission-icon:hover,
  #onboarding .ob-permission-icons .ob-permission-icon[data-permission="granted"] {
    border-color: var(--accent);
    box-shadow: 0 0 10px rgba(var(--accent-rgb), .36);
  }
  #onboarding .ob-permission-icons .ob-permission-icon[data-permission="denied"] { border-style: dashed; }
  #onboarding .ob-permission-icons .ob-permission-icon:active { transform: scale(.9); }
  #onboarding .ob-permission-icons .ob-permission-icon:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 3px;
  }
  #onboarding .ob-permission-status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: reduce) {
    #onboarding .ob-permission-icons .ob-permission-icon { transition: none; }
    #onboarding .ob-permission-icons .ob-permission-icon:active { transform: none; }
  }
  #onboarding .ob-alert-heading { color: var(--muted); font-weight: 650; }
  #onboarding .ob-profile-name { display: grid; gap: 3px; }
  #onboarding .ob-profile-name small { color: var(--muted); }
  #onboarding summary.ob-allow { width: fit-content; padding: 7px 10px; cursor: pointer; }
  #onboarding .obFeatureStatus { margin: 5px 0 0; }

  #onboarding .ob-feature-list { display:grid; gap:8px; margin:12px 0; }
  #onboarding .ob-feature { display:flex; align-items:center; gap:10px; padding:9px 12px;
    border:1px solid rgba(var(--accent-rgb),.25); border-radius:8px; background:rgba(var(--accent-rgb),.06); }
  #onboarding .ob-feature .ico { width:21px; height:21px; flex:none; color:var(--accent); }
  #onboarding .ob-feature button { min-width:0; margin:0; }
  #onboarding .ob-feature .ob-state:empty { display:none; }
  #onboarding details p { margin:8px 0; }
  #onboarding .ob-profile-photo { width:56px; height:56px; border-radius:50%; object-fit:cover; }
</style>
<script>
(function () {
  const root = document.getElementById('onboarding');
  const old = Array.from(root.querySelectorAll('.ob-step'));
  if (old.length !== 5) return;
  const steps = [old[1], old[3], old[2], old[4]];
  const camera = root.querySelector('#obAllowCam');
  const mic = root.querySelector('#obAllowMic');
  const push = root.querySelector('#obAllowPush');
  const states = ['obCamState', 'obMicState', 'obPushState'].map(id => document.getElementById(id));
  states.forEach(state => state.setAttribute('role', 'status'));
  const icon = name => '<svg class="ico" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const row = (name, text) => '<div class="ob-feature">' + icon(name) + '<span>' + text + '</span></div>';
  const list = (content, twoColumns = false) => '<div class="ob-feature-list' + (twoColumns ? ' ob-two-columns' : '') + '">' + content + '</div>';
  const titles = [
    ['Permisos de<br><span>cámara</span>', 'Camera<br><span>permissions</span>'],
    ['Avisos<br><span>push</span>', 'Push<br><span>notifications</span>'],
    ['Privacidad y<br><span>seguridad</span>', 'Privacy and<br><span>security</span>'],
    ['Tu<br><span>perfil</span>', 'Your<br><span>profile</span>'],
  ];
  old[0].remove();
  const nav = root.querySelector('.ob-nav');
  steps.forEach((step, index) => {
    step.dataset.ob = String(index);
    step.innerHTML = '<span class="ob-kicker"></span><h2></h2><div data-ob-body></div>';
    nav.before(step);
  });

  function syncPermissionIcons() {
    const perms = permsStore();
    camera.dataset.permission = perms.camera || '';
    mic.dataset.permission = perms.mic || '';
  }

  for (const [control, status, symbol] of [[camera, states[0], 'camera'], [mic, states[1], 'mic']]) {
    control.classList.replace('ob-allow', 'ob-permission-icon');
    control.innerHTML = icon(symbol);
    control.setAttribute('aria-describedby', status.id);
    status.classList.add('ob-permission-status');
    new MutationObserver(syncPermissionIcons).observe(status, { childList: true, subtree: true, characterData: true });
  }

  function drawCopy() {
    const en = fxLang === 'en';
    const t = (es, english) => en ? english : es;
    const labels = [
      t('Cámara', 'Camera'), t('Notificaciones', 'Notifications'),
      t('Privacidad', 'Privacy'), t('Perfil', 'Profile'),
    ];
    steps.forEach((step, i) => {
      step.querySelector('.ob-kicker').textContent = t('PASO ', 'STEP ') + (i + 1) + ' / 4 · ' + labels[i].toUpperCase();
      step.querySelector('h2').innerHTML = titles[i][Number(en)];
    });
    const bodies = steps.map(step => step.querySelector('[data-ob-body]'));
    const video = bodies[0];
    video.innerHTML = '<p>' +
      t('La cámara te permite ver tu encuadre. En Ajustes de cámara → Video y efectos puedes elegir la resolución y usar HD 1080p o Flash cuando estén disponibles. Puedes continuar sin cámara ni micrófono.',
        'Use your camera to preview your framing. In Camera Settings → Video and effects, pick a resolution and use HD 1080p or Flash when available. You can continue without a camera or microphone.') +
      '</p><div class="ob-permission-icons"></div>';
    camera.setAttribute('aria-label', t('Permitir cámara', 'Allow camera'));
    mic.setAttribute('aria-label', t('Permitir micrófono', 'Allow microphone'));
    video.querySelector('.ob-permission-icons').append(camera, mic, states[0], states[1]);
    syncPermissionIcons();

    const alerts = bodies[1];
    const profileAlertsOpen = alerts.querySelector('details')?.open;
    alerts.innerHTML = '<p>' + t('Activa avisos del navegador para enterarte de llamadas y solicitudes mientras usas NOVA.',
      'Enable browser alerts for calls and requests while using NOVA.') + '</p>' +
      '<p class="ob-alert-heading">' + t('Salas y llamadas', 'Rooms and calls') + '</p>' +
      list(row('camera', t('Llamadas entrantes', 'Incoming calls')) + row('users', t('Sala de espera', 'Waiting room')) +
        row('plus', t('Participantes de tu directo', 'Livestream participants')), true) +
      '<details><summary class="ob-allow">' + t('Avisos de perfil en preparación', 'Profile alerts in development') + '</summary>' +
      list(row('users', t('Solicitudes de amistad', 'Friend requests')) + row('sparkle', t('Foto aprobada', 'Photo approved')) +
        row('screen', t('Solicitudes de álbum', 'Album requests')), true) + '</details>';
    alerts.querySelector('details').open = Boolean(profileAlertsOpen);
    push.textContent = t('Activar notificaciones', 'Enable notifications');
    alerts.append(push, states[2]);

    bodies[2].innerHTML = list(row('screen', t('Capturas y grabaciones', 'Screenshots and recordings')) +
      row('sparkle', t('Aviso de captura en dispositivos compatibles', 'Capture alerts on supported devices')) +
      row('lock', t('Acceso privado y moderación', 'Private access and moderation'))) +
      '<p>' + t('El navegador no puede confirmar capturas de pantalla. Los avisos verificados dependen de que un dispositivo compatible reporte el evento.',
        'The browser cannot confirm screenshots. Verified alerts require a supported device to report the event.') + '</p>';

    const user = currentUser();
    const profile = bodies[3];
    profile.innerHTML = row('users', '<span class="ob-profile-name"><strong data-name></strong><small data-handle></small></span>');
    profile.querySelector('[data-name]').textContent = user?.name || t('Invitado', 'Guest');
    profile.querySelector('[data-handle]').textContent = user?.handle ? '@' + user.handle :
      t('Inicia sesión desde Cuenta para ver tu perfil.', 'Sign in from Account to view your profile.');
    profile.insertAdjacentHTML('beforeend', '<p class="obFeatureStatus">' +
      t('Desde Meeting puedes revisar tu sala de espera y decidir quién entra.',
        'In Meeting, you can check your waiting room and choose who joins.') + '</p>');
    const photo = user?.profile_photo || user?.photo;
    if (typeof photo === 'string' && ['https://', 'data:image/jpeg;base64,', 'data:image/png;base64,', 'data:image/webp;base64,'].some(prefix => photo.startsWith(prefix))) {
      const img = document.createElement('img');
      img.className = 'ob-profile-photo';
      img.alt = t('Foto de perfil', 'Profile photo');
      img.src = photo;
      profile.querySelector('.ico').replaceWith(img);
    }

    document.getElementById('fxLangSwitch').setAttribute('aria-checked', String(!en));
    document.getElementById('fxLang').hidden = obIndex !== 0;
    document.getElementById('obBack').textContent = t('ATRÁS', 'BACK');
    document.getElementById('obNext').textContent = obIndex === 3
      ? t('EMPEZAR ↗', 'START ↗') : t('SIGUIENTE ↗', 'NEXT ↗');
  }

  fxApplyObLang = drawCopy;
  const renderBase = renderOnboarding;
  renderOnboarding = function () {
    renderBase();
    document.getElementById('obDots').lastElementChild?.remove();
  };
  obNext = function () {
    if (obIndex >= 3) { finishOnboarding(); return; }
    obIndex++;
    renderOnboarding();
    steps[obIndex].scrollTop = 0;
  };
  const back = obPrev;
  obPrev = function () {
    back();
    steps[obIndex].scrollTop = 0;
  };
  obIndex = Math.min(obIndex, 3);
  renderOnboarding();
})();
</script>
`;
