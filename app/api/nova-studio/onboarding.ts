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
    flex-wrap: wrap;
    gap: 8px;
    margin: 12px 0 8px;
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
  #onboarding .ob-permission-icon[aria-expanded="true"] {
    border-color: var(--accent);
    box-shadow: 0 0 10px rgba(var(--accent-rgb), .36);
  }
  #onboarding .ob-choice-detail { padding: 8px 10px; border-inline-start: 2px solid var(--accent); }
  #onboarding .ob-choice-detail strong { display: block; color: var(--ink); }

  #onboarding .ob-nav #obNext, #onboarding .ob-nav #obBack { flex: 0 0 58px; font-size: 24px; }
  #onboarding .ob-nav { justify-content: flex-end; align-items:center; }
  #onboarding .ob-nav [data-skip-profile] { margin-inline-end:auto; font-size:12px; }
  #onboarding .ob-profile-fields textarea { width:100%; min-height:52px; resize:vertical; color:inherit; background:#101217; border:1px solid rgba(var(--accent-rgb),.4); border-radius:5px; padding:7px; }
  #onboarding .ob-extra-fields { display:grid; grid-template-columns: minmax(65px, .35fr) minmax(0,1fr); gap:8px; }
  #onboarding .ob-album-items { display:grid; gap:4px; }
  #onboarding .ob-album-items > div { display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:12px; overflow-wrap:anywhere; }
  #onboarding .ob-album-items button { padding:4px 8px; flex:none; }
</style>
<script>
(function () {
  const root = document.getElementById('onboarding');
  const onboardingVersionKey = 'nova_onboard_v2';
  const finishBase = finishOnboarding;
  finishOnboarding = function () {
    try { localStorage.setItem(onboardingVersionKey, '1'); } catch {}
    return finishBase.apply(this, arguments);
  };
  const old = Array.from(root.querySelectorAll('.ob-step'));
  if (old.length !== 5) return;
  const steps = [old[1], old[3], old[2], old[4]];
  const camera = root.querySelector('#obAllowCam');
  const mic = root.querySelector('#obAllowMic');
  const push = root.querySelector('#obAllowPush');
  const states = ['obCamState', 'obMicState', 'obPushState'].map(id => document.getElementById(id));
  states.forEach(state => state.setAttribute('role', 'status'));
  const customIcons = {
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 6-2 7-2 8h16c0-1-2-2-2-8m-8 11a2 2 0 0 0 4 0"/>',
    friendship: '<path d="M14 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m17-12v6m-3-3h6"/><circle cx="8" cy="7" r="4"/>',
    album: '<path d="M3 17V6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  };
  const icon = name => customIcons[name]
    ? '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + customIcons[name] + '</svg>'
    : '<svg class="ico" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  function showChoices(body, choices, panelId) {
    const controls = body.querySelector('.ob-permission-icons');
    const details = document.createElement('p');
    details.id = panelId;
    details.className = 'ob-choice-detail';
    details.setAttribute('aria-live', 'polite');
    details.hidden = true;
    body.append(details);
    const buttons = choices.map(([symbol, label, description]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ob-permission-icon';
      button.title = label;
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-controls', panelId);
      button.setAttribute('aria-expanded', 'false');
      button.innerHTML = icon(symbol);
      button.onclick = () => {
        const open = button.getAttribute('aria-expanded') !== 'true';
        buttons.forEach(item => item.setAttribute('aria-expanded', 'false'));
        button.setAttribute('aria-expanded', String(open));
        details.hidden = !open;
        details.replaceChildren();
        if (open) {
          const title = document.createElement('strong');
          title.textContent = label;
          details.append(title, document.createTextNode(description));
        }
      };
      controls.append(button);
      return button;
    });
  }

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
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'ob-skip';
  skip.dataset.skipProfile = '';
  nav.prepend(skip);
  skip.onclick = () => {
    const invitation = Boolean(parseInviteHash() || parseRoomHash());
    if (editingProfile) { closeProfileModal(); return; }
    finishOnboarding();
    if (invitation) return;
    showScreen('screen-studio');
    selectMode('private');
    openLaunch('private');
  };
  let editingProfile = false;
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.className = 'btn-sm';
  document.querySelector('#screen-auth .auth-intro').after(edit);
  const review = document.createElement('button');
  review.type = 'button';
  review.className = 'btn-sm';
  edit.after(review);
  review.onclick = () => {
    editingProfile = false;
    draft = null;
    openOnboarding();
  };
  edit.onclick = () => {
    editingProfile = true;
    draft = null;
    obIndex = 3;
    renderOnboarding();
    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');
  };

  function closeProfileModal() {
    editingProfile = false;
    root.classList.remove('open');
    root.setAttribute('aria-hidden', 'true');
    edit.focus();
  }

  function extraProfile(owner, data) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('nova_profile_media', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('profiles');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction('profiles', data ? 'readwrite' : 'readonly');
        const store = tx.objectStore('profiles');
        const operation = data ? store.put(data, owner || 'guest') : store.get(owner || 'guest');
        tx.oncomplete = () => { db.close(); resolve(operation.result); };
        tx.onabort = () => { db.close(); reject(tx.error); };
      };
    });
  }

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

  for (const [control, status, symbol] of [[camera, states[0], 'camera'], [mic, states[1], 'mic'], [push, states[2], 'bell']]) {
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
    camera.title = t('Permite usar la cámara para tu vista previa y llamadas.', 'Allow video for your preview and calls.');
    mic.title = t('Permite usar el micrófono cuando actives tu audio.', 'Allow microphone access when you enable audio.');
    video.querySelector('.ob-permission-icons').append(camera, mic, states[0], states[1]);
    syncPermissionIcons();

    const alerts = bodies[1];
    alerts.innerHTML = '<p>' + t('El primer icono activa los avisos del navegador. Pulsa los demás para ver qué avisos puedes recibir.',
      'The first icon enables browser alerts. Select any other icon to see what alerts you can receive.') +
      '</p><div class="ob-permission-icons"></div>';
    push.setAttribute('aria-label', t('Activar notificaciones', 'Enable notifications'));
    push.title = push.getAttribute('aria-label');
    alerts.querySelector('.ob-permission-icons').append(push, states[2]);
    showChoices(alerts, [
      ['camera', t('Llamadas', 'Calls'), t('Avisos de llamadas entrantes mientras usas NOVA.', 'Incoming call alerts while you use NOVA.')],
      ['users', t('Sala de espera', 'Waiting room'), t('Consulta y gestiona las solicitudes desde Meeting.', 'View and manage requests in Meeting.')],
      ['plus', t('Directos', 'Livestreams'), t('Avisos cuando alguien se une a tu directo.', 'Alerts when someone joins your livestream.')],
      ['friendship', t('Amistad', 'Friend requests'), t('En preparación.', 'In development.')],
      ['sparkle', t('Foto aprobada', 'Photo approved'), t('En preparación.', 'In development.')],
      ['album', t('Álbumes', 'Album requests'), t('En preparación.', 'In development.')],
    ], 'ob-alert-detail');

    const privacy = bodies[2];
    privacy.innerHTML = '<p>' + t('Pulsa cada icono para ver cómo funcionan las capturas, los avisos de seguridad y los permisos de entrada.',
      'Select an icon to learn about screenshots, security alerts and entry permissions.') +
      '</p><div class="ob-permission-icons"></div>';
    showChoices(privacy, [
      ['screen', t('Capturas y grabaciones', 'Screenshots and recordings'),
        t('La versión web no puede detectar ni confirmar capturas o grabaciones del sistema.', 'The web version cannot detect or verify system screenshots or recordings.')],
      ['sparkle', t('Aviso de captura', 'Capture alerts'),
        t('Un aviso verificado requiere un reporte de un dispositivo compatible. Los avisos de salida del área de la llamada son independientes.', 'Verified alerts require a report from a compatible device. Leaving the call area is a separate alert.')],
      ['lock', t('Acceso privado', 'Private access'),
        t('En Meeting puedes gestionar las solicitudes y configurar si el enlace de una sala privada requiere tu aprobación.', 'In Meeting, manage requests and choose whether your private room link requires approval.')],
    ], 'ob-privacy-detail');

    const user = currentUser();
    const owner = user?.id || null;
    const saved = user || guestProfile();
    if (!draft || draft.owner !== owner) {
      draft = { owner, name: saved.name || '', handle: saved.handle || '', photo: saved.profile_photo || '',
        age: '', role: '', intro: '', files: [], extraError: false };
      const target = draft;
      draft.loadingExtra = extraProfile(owner).then(data => {
        if (data) Object.assign(target, { age: data.age, role: data.role, intro: data.intro, files: data.files });
      }).catch(() => { target.extraError = true; });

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
      (user ? ' readonly' : '') + '></label><div data-extra></div><p role="status"></p></div></form>';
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
    const target = draft;
    target.loadingExtra.then(() => {
      if (target !== draft || !form.isConnected) return;
      const extra = form.querySelector('[data-extra]');
      extra.innerHTML = '<div class="ob-extra-fields"><label>' + t('Edad', 'Age') +
        '<input name="age" type="number" min="1" max="120"></label><label>' + t('Rol', 'Role') +
        '<input name="role" maxlength="30"></label></div><label>Intro<textarea name="intro" maxlength="160" rows="2"></textarea></label>' +
        '<details><summary>' + t('Álbum privado', 'Private album') +
        ' · <span data-total></span></summary><p>' + t('Guardado solo en este navegador.', 'Saved in this browser only.') +
        '</p><input type="file" data-album multiple accept="image/*,video/*" aria-label="' + t('Añadir al álbum', 'Add to album') +
        '"><div class="ob-album-items" data-files></div></details>';
      for (const key of ['age', 'role', 'intro']) {
        form.elements[key].value = target[key];
        form.elements[key].oninput = event => { target[key] = event.target.value; };
      }
      const albumInput = extra.querySelector('[data-album]');
      function paintAlbum() {
        const photos = target.files.filter(item => item.type.startsWith('image/')).length;
        extra.querySelector('[data-total]').textContent = photos + '/10 ' + t('fotos', 'photos') + ' · ' +
          (target.files.length - photos) + '/3 ' + t('videos', 'videos');
        extra.querySelector('[data-files]').replaceChildren(...target.files.map((file, index) => {
          const item = document.createElement('div');
          const title = document.createElement('span');
          title.textContent = file.name;
          const remove = document.createElement('button');
          remove.type = 'button';
          remove.className = 'btn-sm';
          remove.textContent = t('Quitar', 'Remove');
          remove.setAttribute('aria-label', t('Quitar ', 'Remove ') + file.name);
          remove.onclick = () => { target.files.splice(index, 1); paintAlbum(); };
          item.append(title, remove);
          return item;
        }));
      }
      albumInput.onchange = () => {
        const added = Array.from(albumInput.files);
        albumInput.value = '';
        const combined = [...target.files, ...added];
        if (added.some(file => !file.type.startsWith('image/') && !file.type.startsWith('video/'))) {
          profileStatus.textContent = t('Selecciona solo fotos o videos.', 'Select photos or videos only.');
        } else if (combined.filter(file => file.type.startsWith('image/')).length > 10 ||
                   combined.filter(file => file.type.startsWith('video/')).length > 3) {
          profileStatus.textContent = t('El máximo es de 10 fotos y 3 videos.', 'Maximum: 10 photos and 3 videos.');
        } else {
          target.files = combined;
          profileStatus.textContent = '';
          paintAlbum();
        }
      };
      if (target.extraError) {
        albumInput.disabled = true;
        profileStatus.textContent = t('El álbum local no está disponible en este navegador.', 'Local album storage is unavailable in this browser.');
      }
      paintAlbum();
    });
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
    const prev = document.getElementById('obBack');
    prev.hidden = obIndex === 0 || editingProfile;
    prev.textContent = '«';
    prev.setAttribute('aria-label', t('Atrás', 'Back'));
    prev.title = prev.getAttribute('aria-label');
    const next = document.getElementById('obNext');
    next.textContent = obIndex === 3 ? '✓' : '»';
    next.setAttribute('aria-label', obIndex === 3 ? t('Guardar perfil', 'Save profile') : t('Siguiente', 'Next'));
    next.title = next.getAttribute('aria-label');
    skip.textContent = editingProfile ? t('Cancelar', 'Cancel') : t('Saltar a Room 1x1', 'Skip to Room 1x1');
    edit.textContent = t('Editar perfil', 'Edit profile');
    review.textContent = t('Ver guía inicial', 'View setup guide');
  }

  fxApplyObLang = drawCopy;
  const renderBase = renderOnboarding;
  renderOnboarding = function () {
    renderBase();
    document.getElementById('obDots').lastElementChild?.remove();
  };
  let savingProfile = false;
  obNext = async function () {
    if (obIndex >= 3) {
      const status = steps[3].querySelector('[role="status"]');
      const en = fxLang === 'en';
      if (savingProfile) return;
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
      if (draft.age && (!Number.isInteger(Number(draft.age)) || Number(draft.age) < 1 || Number(draft.age) > 120)) {
        status.textContent = en ? 'Enter an age from 1 to 120.' : 'Escribe una edad entre 1 y 120.';
        return;
      }
      savingProfile = true;
      skip.disabled = true;
      try {
        await draft.loadingExtra;
        if ((currentUser()?.id || null) !== draft.owner) throw Error();
        if (!draft.extraError) await extraProfile(draft.owner, {
          age: draft.age, role: draft.role.trim(), intro: draft.intro.trim(), files: draft.files,
        });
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
      } finally {
        savingProfile = false;
        skip.disabled = false;
      }
      if (editingProfile) closeProfileModal();
      else finishOnboarding();
      return;
    }
    obIndex++;
    renderOnboarding();
    steps[obIndex].scrollTop = 0;
  };
  const back = obPrev;
  obPrev = function () {
    if (savingProfile) return;
    back();
    steps[obIndex].scrollTop = 0;
  };
  obIndex = Math.min(obIndex, 3);
  renderOnboarding();
  try {
    const completedOldGuide = localStorage.getItem(NOVA_ONBOARD) === '1';
    const completedNewGuide = localStorage.getItem(onboardingVersionKey) === '1';
    if (completedOldGuide && !completedNewGuide && !location.hash &&
        document.getElementById('screen-studio').classList.contains('active')) {
      openOnboarding();
    }
  } catch {}

})();
</script>
`;
