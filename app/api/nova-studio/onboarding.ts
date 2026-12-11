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
  #onboarding .ob-profile-photo { width:52px; height:52px; border-radius:50%; object-fit:cover; }
  #onboarding .ob-profile-form { display:flex; gap:12px; margin-top:12px; align-items:start; }
  #onboarding .ob-profile-fields { display:grid; gap:8px; flex:1; min-width:0; }
  #onboarding .ob-profile-fields label { display:grid; gap:4px; font-size:12px; }
  #onboarding .ob-profile-fields input {
    width:100%; min-width:0; padding:7px 9px; min-height:36px;
    border:1px solid rgba(var(--accent-rgb),.4); border-radius:5px;
    color:var(--ink); background:#101217;
  }
  #onboarding .ob-profile-picker { margin:0; flex:none; }
  #onboarding .ob-profile-picker button { overflow:hidden; }
  #onboarding .ob-permission-icons .ob-permission-icon[role="img"] { cursor:default; }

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
  const badge = (symbol, label) => '<span class="ob-permission-icon" role="img" aria-label="' + label +
    '" title="' + label + '">' + icon(symbol) + '</span>';
  const guestKey = 'nova_guest_profile_v1';
  let draft;
  let photoBusy = false;
  const originalMyName = myName;
  function guestProfile() {
    try { return JSON.parse(localStorage.getItem(guestKey) || '{}') || {}; }
    catch { return {}; }
  }
  myName = function () {
    return currentUser() || guestSession?.name
      ? originalMyName() : guestProfile().name || originalMyName();
  };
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
    push.dataset.permission = perms.notifications || '';
  }

  for (const [control, status, symbol] of [[camera, states[0], 'camera'], [mic, states[1], 'mic'], [push, states[2], 'chat']]) {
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
    alerts.innerHTML = '<p>' + t('Activa los avisos para llamadas, sala de espera y directos. Los avisos de amistad, fotos y álbumes siguen en preparación.',
      'Enable alerts for calls, the waiting room and livestreams. Friend, photo and album alerts are in development.') +
      '</p><div class="ob-permission-icons"></div>';
    push.setAttribute('aria-label', t('Activar notificaciones', 'Enable notifications'));
    push.title = push.getAttribute('aria-label');
    alerts.querySelector('.ob-permission-icons').append(push, states[2]);

    bodies[2].innerHTML = '<p>' + t('NOVA incluye acceso privado y moderación. Los avisos de captura dependen de dispositivos compatibles. El navegador no puede confirmar una captura ni una grabación.',
      'NOVA includes private access and moderation. Capture alerts depend on supported devices. Browsers cannot verify a screenshot or recording.') +
      '</p><div class="ob-permission-icons">' + badge('screen', t('Capturas y grabaciones', 'Screenshots and recordings')) +
      badge('sparkle', t('Avisos de captura', 'Capture alerts')) + badge('lock', t('Acceso privado y moderación', 'Private access and moderation')) + '</div>';

    const user = currentUser();
    const owner = user?.id || null;
    const saved = user || guestProfile();
    if (!draft || draft.owner !== owner) {
      draft = { owner, name: saved.name || '', handle: saved.handle || '', photo: saved.profile_photo || '' };
    }
    const profile = bodies[3];
    profile.innerHTML = '<p>' + t('Añade tus datos básicos. La foto es opcional y se guarda en este navegador.',
      'Add your basic details. The photo is optional and is stored in this browser.') + '</p>' +
      '<form class="ob-profile-form"><div class="ob-permission-icons ob-profile-picker">' +
      '<button type="button" class="ob-permission-icon" data-photo></button>' +
      '<input hidden type="file" accept="image/jpeg,image/png,image/webp"></div>' +
      '<div class="ob-profile-fields"><label>' + t('Nombre', 'Name') +
      '<input name="name" maxlength="40" autocomplete="nickname"></label><label>' +
      t('Usuario', 'Username') + '<input name="handle" maxlength="25" autocomplete="username"' +
      (user ? ' readonly' : '') + '></label><p role="status"></p></div></form>';
    const form = profile.querySelector('form');
    const photo = form.querySelector('[data-photo]');
    const fileInput = form.querySelector('[type="file"]');
    const profileStatus = form.querySelector('[role="status"]');
    const photoLabel = t('Elegir foto de perfil', 'Choose profile photo');
    photo.setAttribute('aria-label', photoLabel);
    photo.title = photoLabel;
    form.elements.name.value = draft.name;
    form.elements.handle.value = draft.handle;
    form.elements.name.oninput = event => { draft.name = event.target.value; };
    form.elements.handle.oninput = event => { draft.handle = event.target.value; };
    form.onsubmit = event => { event.preventDefault(); obNext(); };
    function paintPhoto() {
      photo.innerHTML = icon('camera');
      if (!['data:image/jpeg;base64,', 'data:image/png;base64,', 'data:image/webp;base64,']
        .some(prefix => draft.photo.startsWith(prefix))) return;
      const image = document.createElement('img');
      image.className = 'ob-profile-photo';
      image.alt = '';
      image.src = draft.photo;
      photo.replaceChildren(image);
    }
    paintPhoto();
    photo.onclick = () => fileInput.click();
    fileInput.onchange = async () => {
      const file = fileInput.files[0];
      if (!file || photoBusy) return;
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8000000) {
        profileStatus.textContent = t('Usa una imagen JPG, PNG o WebP de hasta 8 MB.', 'Choose a JPG, PNG or WebP up to 8 MB.');
        return;
      }
      const target = draft;
      photoBusy = true;
      try {
        const bitmap = await createImageBitmap(file);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 192;
          const side = Math.min(bitmap.width, bitmap.height);
          canvas.getContext('2d').drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 192, 192);
          target.photo = canvas.toDataURL('image/webp', .85);
          if (target === draft) paintPhoto();
          profileStatus.textContent = '';
        } finally { bitmap.close(); }
      } catch {
        profileStatus.textContent = t('No se pudo abrir la foto.', 'Could not open the photo.');
      } finally {
        photoBusy = false;
        fileInput.value = '';
      }
    };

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
    if (obIndex >= 3) {
      const status = steps[3].querySelector('[role="status"]');
      const en = fxLang === 'en';
      if (photoBusy) {
        status.textContent = en ? 'Preparing your photo…' : 'Preparando tu foto…';
        return;
      }
      const name = draft.name.trim();
      const handle = draft.handle.trim().replace(/^@/, '');
      if (!draft.owner && handle && !/^[a-z0-9_]{1,25}$/i.test(handle)) {
        status.textContent = en ? 'Use letters, numbers or underscores for your username.' : 'Usa letras, números o guion bajo en tu usuario.';
        return;
      }
      try {
        if (draft.owner) {
          if (currentUser()?.id !== draft.owner) throw Error();
          const db = dbLoad();
          const user = db.users.find(item => item.id === draft.owner);
          if (!user) throw Error();
          if (name) user.name = name;
          if (draft.photo) user.profile_photo = draft.photo;
          dbSave(db);
          const verified = currentUser();
          if ((name && verified?.name !== name) || (draft.photo && verified?.profile_photo !== draft.photo)) throw Error();
          updateAccountChip();
        } else {
          localStorage.setItem(guestKey, JSON.stringify({ name, handle, profile_photo: draft.photo }));
        }
      } catch {
        status.textContent = en ? 'Your browser could not save the profile.' : 'Tu navegador no pudo guardar el perfil.';
        return;
      }
      finishOnboarding();
      return;
    }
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
