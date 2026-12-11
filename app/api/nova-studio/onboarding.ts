export const NOVA_ONBOARDING = `
<style>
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
  const icon = name => '<svg class="ico" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const row = (name, text) => '<div class="ob-feature">' + icon(name) + '<span>' + text + '</span></div>';
  const list = content => '<div class="ob-feature-list">' + content + '</div>';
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
    const infoOpen = video.querySelector('details')?.open;
    video.innerHTML = list(row('camera', '<span data-camera></span>') + row('mic', '<span data-microphone></span>')) +
      '<details><summary class="ob-allow">' + t('Sobre la cámara', 'About the camera') + '</summary><p>' +
      t('El permiso permite ver tu encuadre y usar video cuando lo actives. En Ajustes de cámara → Video y efectos puedes elegir la resolución y usar HD 1080p o Flash cuando estén disponibles.',
        'Camera permission enables your preview and lets you use video. In Camera Settings → Video and effects, pick a resolution and use HD 1080p or Flash when available.') + '</p></details>';
    video.querySelector('details').open = Boolean(infoOpen);
    camera.textContent = t('Permitir cámara', 'Allow camera');
    mic.textContent = t('Permitir micrófono', 'Allow microphone');
    video.querySelector('[data-camera]').append(camera, states[0]);
    video.querySelector('[data-microphone]').append(mic, states[1]);

    const alerts = bodies[1];
    alerts.innerHTML = '<p>' + t('Activa los avisos del navegador para llamadas y solicitudes. Puedes cambiarlos en Ajustes → Notificaciones.',
      'Enable browser alerts for calls and requests. Change them in Settings → Notifications.') + '</p>' +
      list(row('camera', t('Llamadas entrantes', 'Incoming calls')) + row('users', t('Solicitudes en sala de espera', 'Waiting-room requests')) +
        row('plus', t('Nuevos participantes en tu directo', 'New participants in your livestream')));
    push.textContent = t('Activar notificaciones', 'Enable notifications');
    alerts.append(push, states[2]);

    bodies[2].innerHTML = list(row('screen', t('Capturas y grabaciones', 'Screenshots and recordings')) +
      row('sparkle', t('Aviso de captura en dispositivos compatibles', 'Capture alerts on supported devices')) +
      row('lock', t('Acceso privado y moderación', 'Private access and moderation'))) +
      '<p>' + t('El navegador no puede confirmar capturas de pantalla. Los avisos verificados dependen de que un dispositivo compatible reporte el evento.',
        'The browser cannot confirm screenshots. Verified alerts require a supported device to report the event.') + '</p>';

    const user = currentUser();
    const profile = bodies[3];
    profile.innerHTML = row('users', '<strong data-name></strong><br><small data-handle></small>');
    profile.querySelector('[data-name]').textContent = user?.name || t('Invitado', 'Guest');
    profile.querySelector('[data-handle]').textContent = user?.handle ? '@' + user.handle :
      t('Inicia sesión desde Cuenta para ver tu perfil.', 'Sign in from Account to view your profile.');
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
    if (obIndex >= 3) finishOnboarding();
    else { obIndex++; renderOnboarding(); }
  };
  obIndex = Math.min(obIndex, 3);
  renderOnboarding();
})();
</script>
`;
