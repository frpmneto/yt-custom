// YT Custom — roda no contexto da página do YouTube (world: MAIN).
// Sem innerHTML: o YouTube exige Trusted Types, então tudo é montado com createElement.
(() => {
  'use strict';
  if (window.__ytcLoaded) return;
  window.__ytcLoaded = true;

  const LS_SLOTS = 'ytc.slots';   // [{id, title}, ...]: quantos botões o usuário quiser
  const LS_SPEED = 'ytc.speed';
  const LS_SIDEBAR = 'ytc.sidebar'; // [{id, title}, ...]: playlists com atalho no menu lateral
  const LS_STEP = 'ytc.step'; // passo da roda (botão de velocidade e Ctrl + roda)
  const STEP_OPTIONS = [0.5, 1];
  const LS_QUALITY = 'ytc.quality'; // 'auto' ou a qualidade máxima escolhida
  const QUALITY_OPTIONS = [['auto', 'Auto'], ['hd1080', '1080p'], ['hd1440', '1440p'], ['hd2160', '4K']];
  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4];
  const ORIGIN = 'https://www.youtube.com';

  // ---------------- utilidades ----------------
  const $ = (s, r = document) => r.querySelector(s);
  const loadSlots = () => load(LS_SLOTS, []).filter(s => s?.id);
  // versão anterior guardava uma playlist só ({id, title}): vira lista
  const loadSidebar = () => { const v = load(LS_SIDEBAR, []); return (Array.isArray(v) ? v : [v]).filter(s => s?.id); };
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const videoId = () => location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : null;

  const ICON_OUTLINE = 'M18 4v15.06l-5.42-3.87-.58-.42-.58.42L6 19.06V4h12m1-1H5v18l7-5 7 5V3z';
  const ICON_FILLED = 'M19 3H5v18l7-5 7 5V3z';
  const ICON_GEAR = 'M19.14 12.94a7.1 7.1 0 000-1.88l2.03-1.58-1.92-3.32-2.39.96a7 7 0 00-1.62-.94L14.88 3.6h-3.84l-.36 2.54c-.58.24-1.12.56-1.62.94l-2.39-.96-1.92 3.32 2.03 1.58a7.1 7.1 0 000 1.88l-2.03 1.58 1.92 3.32 2.39-.96c.5.38 1.04.7 1.62.94l.36 2.54h3.84l.36-2.54c.58-.24 1.12-.56 1.62-.94l2.39.96 1.92-3.32-2.03-1.58zM12.96 15.6a3.6 3.6 0 110-7.2 3.6 3.6 0 010 7.2z';
  const ICON_CHECK = 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z';
  const ICON_BOX = 'M19 5v14H5V5h14m0-2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2z';
  const ICON_BOX_ON = 'M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zm-9 14l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z';
  const ICON_RELOAD = 'M17.65 6.35A7.96 7.96 0 0012 4a8 8 0 108 8h-2a6 6 0 11-1.76-4.24L13 11h7V4l-2.35 2.35z';
  const ICON_PLUS = 'M20 12.5h-7.5V20h-1v-7.5H4v-1h7.5V4h1v7.5H20z';
  const ICON_LIST = 'M22 7H2v1h20V7zm-9 5H2v-1h11v1zm0 4H2v-1h11v1zm2 3v-8l7 4-7 4z';

  function svg(d) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    s.appendChild(p);
    return s;
  }
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  let toastTimer;
  function toast(msg) {
    let t = $('#ytc-toast');
    if (!t) { t = el('div'); t.id = 'ytc-toast'; }
    (document.fullscreenElement || document.body).appendChild(t);
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ---------------- API interna do YouTube ----------------
  async function sha1(s) {
    const b = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  async function api(path, body) {
    const cfg = window.ytcfg;
    const sap = document.cookie.match(/(?:^|; )(?:SAPISID|__Secure-3PAPISID)=([^;]+)/)?.[1];
    if (!sap) throw new Error('Você não está logado no YouTube');
    const ts = Math.floor(Date.now() / 1000);
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `SAPISIDHASH ${ts}_${await sha1(`${ts} ${sap} ${ORIGIN}`)}`,
      'X-Origin': ORIGIN,
      'X-Goog-AuthUser': String(cfg.get('SESSION_INDEX') ?? 0),
    };
    const pageId = cfg.get('DELEGATED_SESSION_ID');
    if (pageId) headers['X-Goog-PageId'] = pageId;
    const res = await fetch(`${path}?prettyPrint=false`, {
      method: 'POST', credentials: 'include', headers,
      body: JSON.stringify({ context: cfg.get('INNERTUBE_CONTEXT'), ...body }),
    });
    if (!res.ok) throw new Error(`YouTube respondeu ${res.status}`);
    return res.json();
  }

  // Lista as playlists da conta + se o vídeo atual está em cada uma.
  let playlists = [];      // [{id, title, on, add, remove}]
  let playlistsFor = null; // videoId a que a lista se refere
  async function fetchPlaylists(vid) {
    const j = await api('/youtubei/v1/playlist/get_add_to_playlist', { videoIds: [vid], excludeWatchLater: false });
    const out = [];
    (function walk(o) {
      if (!o || typeof o !== 'object') return;
      const p = o.playlistAddToOptionRenderer;
      if (p) {
        out.push({
          id: p.playlistId,
          title: p.title?.simpleText ?? (p.title?.runs || []).map(r => r.text).join(''),
          on: p.containsSelectedVideos === 'ALL',
          add: p.addToPlaylistServiceEndpoint,
          remove: p.removeFromPlaylistServiceEndpoint,
        });
        return;
      }
      for (const k in o) walk(o[k]);
    })(j);
    if (videoId() === vid) { playlists = out; playlistsFor = vid; }
    return out;
  }

  async function toggle(pl) {
    const vid = videoId();
    const ep = pl.on ? pl.remove : pl.add;
    const edit = ep?.playlistEditEndpoint || {
      playlistId: pl.id,
      actions: [pl.on
        ? { action: 'ACTION_REMOVE_VIDEO_BY_VIDEO_ID', removedVideoId: vid }
        : { action: 'ACTION_ADD_VIDEO', addedVideoId: vid }],
    };
    const url = ep?.commandMetadata?.webCommandMetadata?.apiUrl || '/youtubei/v1/browse/edit_playlist';
    const wasOn = pl.on;
    const res = await api(url, { playlistId: edit.playlistId, actions: edit.actions, params: edit.params });
    if (res.status && res.status !== 'STATUS_SUCCEEDED') throw new Error(res.status);
    toast(wasOn ? `Removido de "${pl.title}"` : `Salvo em "${pl.title}"`);
    pl.on = !wasOn; // a API demora uns segundos pra refletir; atualiza na hora aqui
    renderBar();
  }

  // ---------------- menus ----------------
  let openMenu = null;
  function closeMenu() { openMenu?.remove(); openMenu = null; }
  document.addEventListener('mousedown', e => { if (openMenu && !openMenu.contains(e.target)) closeMenu(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); }, true);

  function showMenu(anchor, menu, above = false) {
    closeMenu();
    // a barra pode ter sido redesenhada (ex.: depois de reordenar): usa o botão novo, com o mesmo id
    if (!anchor.isConnected && anchor.id) anchor = document.getElementById(anchor.id) || anchor;
    (document.fullscreenElement || document.body).appendChild(menu);
    const r = anchor.getBoundingClientRect();
    const m = menu.getBoundingClientRect();
    let left = Math.min(r.left, window.innerWidth - m.width - 8);
    let top = above ? r.top - m.height - 8 : r.bottom + 6;
    if (!above && top + m.height > window.innerHeight - 8) top = Math.max(8, r.top - m.height - 6);
    menu.style.left = `${Math.max(8, left)}px`;
    menu.style.top = `${Math.max(8, top)}px`;
    openMenu = menu;
  }

  // Menu com todas as playlists. mode: 'toggle' (salvar/tirar) ou 'pick' (escolher pro botão N).
  async function playlistMenu(anchor, mode, slotIndex) {
    const vid = videoId();
    if (!vid) return;
    try { if (playlistsFor !== vid) await fetchPlaylists(vid); }
    catch (e) { toast(`Erro: ${e.message}`); return; }
    const slots = loadSlots();
    const menu = el('div', 'ytc-menu');
    menu.appendChild(el('div', 'ytc-menu-title',
      mode === 'pick' ? (slotIndex >= slots.length ? 'Adicionar botão' : `Trocar "${slots[slotIndex].title}" por…`)
        : mode === 'sidebar' ? 'Playlists no menu lateral' : 'Salvar em…'));
    const side = loadSidebar();
    for (const pl of playlists) {
      if (mode === 'sidebar') {
        // caixas de marcar: o menu fica aberto para marcar várias
        const item = el('div', 'ytc-item');
        const draw = () => {
          const on = side.some(x => x.id === pl.id);
          item.classList.toggle('ytc-on', on);
          item.replaceChildren(svg(on ? ICON_BOX_ON : ICON_BOX), el('span', null, pl.title));
        };
        draw();
        item.addEventListener('click', () => {
          const i = side.findIndex(x => x.id === pl.id);
          if (i >= 0) side.splice(i, 1); else side.push({ id: pl.id, title: pl.title });
          save(LS_SIDEBAR, side);
          draw();
          ensureSidebarEntry();
        });
        menu.appendChild(item);
        continue;
      }
      const item = el('div', 'ytc-item' + (mode === 'toggle' && pl.on ? ' ytc-on' : ''));
      item.appendChild(mode === 'toggle' ? svg(pl.on ? ICON_FILLED : ICON_OUTLINE) : svg(ICON_LIST));
      item.appendChild(el('span', null, pl.title));
      const si = slots.findIndex(s => s?.id === pl.id);
      if (si >= 0) item.appendChild(el('span', 'ytc-tag', 'tem botão'));
      item.addEventListener('click', async () => {
        closeMenu();
        if (mode === 'pick') {
          const isNew = slotIndex >= slots.length;
          slots[slotIndex] = { id: pl.id, title: pl.title };
          save(LS_SLOTS, slots);
          toast(isNew ? `Botão "${pl.title}" adicionado` : `Botão trocado para "${pl.title}"`);
          renderBar();
        } else {
          try { await toggle(pl); } catch (e) { toast(`Erro: ${e.message}`); }
        }
      });
      menu.appendChild(item);
    }
    showMenu(anchor, menu);
  }

  // ---------------- barra de botões ----------------
  // Copia o ícone de bandeirinha do botão Salvar do próprio YouTube (mesmo tamanho e traço).
  function nativeBookmark() {
    const btn = $('ytd-watch-metadata button[aria-label="Save to playlist"], ytd-watch-metadata button[aria-label="Salvar na playlist"], ytd-watch-metadata button[aria-label="Save"], ytd-watch-metadata button[aria-label="Salvar"]');
    const icon = btn?.querySelector('svg');
    if (!icon) return null;
    const c = icon.cloneNode(true);
    // o ícone do YouTube vem com width/height 100% embutidos: fixa em 24px
    c.removeAttribute('style');
    c.setAttribute('width', '24');
    c.setAttribute('height', '24');
    if (!c.getAttribute('viewBox')) c.setAttribute('viewBox', '0 0 24 24');
    return c;
  }
  function pill(label, on, extraCls = '') {
    const b = el('button', 'ytc-pill' + (on ? ' ytc-on' : '') + extraCls);
    const native = nativeBookmark();
    if (!native) $('#ytc-bar')?.setAttribute('data-fallback', '1');
    b.appendChild(native || svg(on ? ICON_FILLED : ICON_OUTLINE));
    b.appendChild(el('span', null, label));
    return b;
  }

  function renderBar() {
    const host = $('ytd-watch-metadata #actions ytd-menu-renderer');
    if (!host || !videoId()) return;
    let bar = $('#ytc-bar');
    if (!bar || bar.parentElement !== host) {
      bar?.remove();
      bar = el('div');
      bar.id = 'ytc-bar';
      host.appendChild(bar);
    }
    bar.replaceChildren();
    bar.removeAttribute('data-fallback');
    const fresh = playlistsFor === videoId();

    // O "Salvar" normal é o do próprio YouTube (fica logo antes desta barra).
    // Playlists fixas
    for (const s of loadSlots()) {
      const pl = fresh ? playlists.find(p => p.id === s.id) : null;
      const b = pill(pl?.title || s.title, !!pl?.on);
      b.title = (pl?.on ? `Tirar de "${s.title}"` : `Salvar em "${s.title}"`);
      b.addEventListener('click', async () => {
        b.classList.add('ytc-busy');
        try {
          const vid = videoId();
          if (playlistsFor !== vid) await fetchPlaylists(vid);
          const target = playlists.find(p => p.id === s.id);
          if (!target) throw new Error(`playlist "${s.title}" não encontrada`);
          await toggle(target);
        } catch (e) { toast(`Erro: ${e.message}`); renderBar(); }
      });
      bar.appendChild(b);
    }

    // Velocidade
    bar.appendChild(speedPill());

    // Configurações (por último)
    const gear = el('button', 'ytc-pill ytc-icon-only');
    gear.id = 'ytc-gear';
    gear.title = 'Configurações do YT Custom';
    gear.appendChild(svg(ICON_GEAR));
    gear.addEventListener('click', () => (openMenu ? closeMenu() : settingsMenu(gear)));
    bar.appendChild(gear);
  }

  function settingsMenu(anchor) {
    const slots = loadSlots();
    const menu = el('div', 'ytc-menu');
    menu.appendChild(el('div', 'ytc-menu-title', 'Botões de playlist'));
    slots.forEach((s, i) => {
      const item = el('div', 'ytc-item');
      item.title = 'Clique para trocar a playlist deste botão';
      item.appendChild(svg(ICON_LIST));
      item.appendChild(el('span', 'ytc-name', s.title));
      const del = el('button', 'ytc-del');
      del.title = `Apagar o botão "${s.title}"`;
      del.appendChild(svg(ICON_TRASH));
      del.addEventListener('click', e => {
        e.stopPropagation();
        slots.splice(i, 1);
        save(LS_SLOTS, slots);
        renderBar();
        settingsMenu(anchor);
      });
      item.appendChild(del);
      item.addEventListener('click', () => { closeMenu(); playlistMenu(anchor, 'pick', i); });
      // arrastar e soltar para mudar a ordem
      item.draggable = true;
      item.classList.add('ytc-slot');
      item.addEventListener('dragstart', e => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(i));
        item.classList.add('ytc-dragging');
      });
      item.addEventListener('dragend', () => {
        item.classList.remove('ytc-dragging');
        menu.querySelectorAll('.ytc-slot').forEach(x => x.classList.remove('ytc-drop-before', 'ytc-drop-after'));
      });
      item.addEventListener('dragover', e => {
        e.preventDefault();
        const r = item.getBoundingClientRect();
        const after = e.clientY > r.top + r.height / 2;
        menu.querySelectorAll('.ytc-slot').forEach(x => x.classList.remove('ytc-drop-before', 'ytc-drop-after'));
        item.classList.add(after ? 'ytc-drop-after' : 'ytc-drop-before');
      });
      item.addEventListener('drop', e => {
        e.preventDefault();
        const from = +e.dataTransfer.getData('text/plain');
        const r = item.getBoundingClientRect();
        let to = i + (e.clientY > r.top + r.height / 2 ? 1 : 0);
        if (Number.isNaN(from)) return;
        if (from < to) to--;
        if (from === to) { settingsMenu(anchor); return; }
        const [moved] = slots.splice(from, 1);
        slots.splice(to, 0, moved);
        save(LS_SLOTS, slots);
        renderBar();
        settingsMenu(anchor);
      });
      menu.appendChild(item);
    });
    const add = el('div', 'ytc-item ytc-add');
    add.appendChild(svg(ICON_PLUS));
    add.appendChild(el('span', null, 'Adicionar botão'));
    add.addEventListener('click', () => { closeMenu(); playlistMenu(anchor, 'pick', slots.length); });
    menu.appendChild(add);
    menu.appendChild(el('div', 'ytc-sep'));
    const side = el('div', 'ytc-item');
    side.appendChild(svg(ICON_LIST));
    side.appendChild(el('span', null, 'Menu lateral'));
    const sl = loadSidebar();
    side.appendChild(el('span', 'ytc-tag', sl.length === 0 ? 'nenhuma' : sl.length === 1 ? sl[0].title : `${sl.length} playlists`));
    side.addEventListener('click', () => { closeMenu(); playlistMenu(anchor, 'sidebar'); });
    menu.appendChild(side);
    // Passo da roda: uma linha só, com as opções clicáveis
    menu.appendChild(el('div', 'ytc-sep'));
    const row = el('div', 'ytc-row');
    row.appendChild(el('span', null, 'Roda do mouse'));
    const cur = load(LS_STEP, 1);
    for (const v of STEP_OPTIONS) {
      const chip = el('button', 'ytc-chip' + (v === cur ? ' ytc-on' : ''), `${v}x`);
      chip.addEventListener('click', () => { save(LS_STEP, v); settingsMenu(anchor); });
      row.appendChild(chip);
    }
    menu.appendChild(row);

    // Qualidade: Auto (padrão) ou uma qualidade fixa
    const qrow = el('div', 'ytc-row');
    qrow.appendChild(el('span', null, 'Qualidade'));
    const curQ = load(LS_QUALITY, 'auto');
    for (const [q, label] of QUALITY_OPTIONS) {
      const chip = el('button', 'ytc-chip' + (q === curQ ? ' ytc-on' : ''), label);
      chip.addEventListener('click', () => {
        save(LS_QUALITY, q);
        qualityDoneFor = null;
        applyQuality();
        settingsMenu(anchor);
      });
      qrow.appendChild(chip);
    }
    menu.appendChild(qrow);

    // Atualizar: o bridge.js (que tem acesso à API do Chrome) recebe o pedido e recarrega a extensão
    menu.appendChild(el('div', 'ytc-sep'));
    const upd = el('div', 'ytc-item');
    upd.appendChild(svg(ICON_RELOAD));
    upd.appendChild(el('span', null, 'Atualizar extensão'));
    upd.addEventListener('click', () => {
      closeMenu();
      toast('Atualizando…');
      window.dispatchEvent(new CustomEvent('ytc-reload'));
    });
    menu.appendChild(upd);
    showMenu(anchor, menu);
  }

  // ---------------- velocidade ----------------
  let speed = load(LS_SPEED, 1);
  const video = () => $('#movie_player video.html5-main-video');
  const inAd = () => $('#movie_player')?.classList.contains('ad-showing');
  const fmt = v => `${+v.toFixed(2)}x`;

  const ICON_GAUGE = 'M20.38 8.57l-1.23 1.85a8 8 0 01-.22 7.58H5.07A8 8 0 0115.58 6.85l1.85-1.23A10 10 0 003.35 19a2 2 0 001.72 1h13.85a2 2 0 001.74-1 10 10 0 00-.27-10.44zm-9.79 6.84a2 2 0 002.83 0l5.66-8.49-8.49 5.66a2 2 0 000 2.83z';

  function updateSpeedLabels() {
    for (const b of document.querySelectorAll('.ytc-speed')) b.textContent = fmt(speed);
    for (const s of document.querySelectorAll('.ytc-speed-pill span')) s.textContent = fmt(speed);
  }
  function applySpeed() {
    updateSpeedLabels();
    const v = video();
    if (!v || inAd()) return;
    if (Math.abs(v.playbackRate - speed) > 0.001) v.playbackRate = speed;
  }
  function setSpeed(v) {
    speed = Math.min(16, Math.max(0.25, Math.round(v * 100) / 100));
    save(LS_SPEED, speed);
    applySpeed();
    toast(`Velocidade ${fmt(speed)}`);
  }
  // Roda do mouse: passos de 1x, nunca abaixo de 1x (abaixo disso só pelo menu).
  // Passo de 1x: não desce abaixo de 1x pela roda (abaixo disso, só pelo menu).
  // Sobe/desce a velocidade no passo escolhido na engrenagem (roda, Ctrl+roda e Shift + > / <).
  function stepSpeed(up) {
    const step = load(LS_STEP, 1);
    const next = speed + (up ? step : -step);
    setSpeed(Math.max(step >= 1 ? 1 : 0.25, next));
  }
  function wheelSpeed(e) {
    e.preventDefault(); e.stopPropagation();
    stepSpeed(e.deltaY < 0);
  }

  // Atalho do YouTube Shift + > / Shift + < : usa o passo da extensão no lugar do 0.25 do YouTube.
  // Escuta no window (captura), que vem antes do atalho do próprio YouTube.
  window.addEventListener('keydown', e => {
    if (!e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
    const up = e.key === '>' || e.code === 'Period';
    const down = e.key === '<' || e.code === 'Comma';
    if (!up && !down) return;
    const t = e.target;
    if (t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName)) return; // digitando
    if (!video()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    stepSpeed(up);
  }, true);

  function speedMenu(anchor, above) {
    const menu = el('div', 'ytc-menu ytc-speed-menu');
    for (const s of SPEEDS) {
      const item = el('div', 'ytc-item' + (s === speed ? ' ytc-on' : ''), fmt(s));
      item.addEventListener('click', () => { closeMenu(); setSpeed(s); });
      menu.appendChild(item);
    }
    showMenu(anchor, menu, above);
  }
  function wireSpeed(b, above) {
    b.title = 'Velocidade: clique para escolher, roda do mouse muda (passo na engrenagem)';
    b.addEventListener('click', e => { e.stopPropagation(); openMenu ? closeMenu() : speedMenu(b, above); });
    b.addEventListener('wheel', wheelSpeed, { passive: false });
  }

  // Botão dentro do player (funciona em tela cheia)
  function ensureSpeedButton() {
    const ctrls = $('#movie_player .ytp-right-controls');
    if (!ctrls || $('.ytc-speed', ctrls)) return;
    const b = el('button', 'ytp-button ytc-speed', fmt(speed));
    wireSpeed(b, true);
    ctrls.prepend(b);
  }
  // Botão na barra embaixo do vídeo (como no Enhancer)
  function speedPill() {
    const b = el('button', 'ytc-pill ytc-speed-pill');
    b.appendChild(svg(ICON_GAUGE));
    b.appendChild(el('span', null, fmt(speed)));
    wireSpeed(b, false);
    return b;
  }

  // Se mudar a velocidade pelo próprio YouTube (Shift+> / <), guarda também.
  document.addEventListener('ratechange', e => {
    const v = e.target;
    if (v !== video() || inAd()) return;
    if (Math.abs(v.playbackRate - speed) > 0.001 && v.playbackRate > 0) {
      speed = v.playbackRate; save(LS_SPEED, speed);
      updateSpeedLabels();
    }
  }, true);
  for (const ev of ['loadeddata', 'playing']) document.addEventListener(ev, applySpeed, true);

  // Ctrl + roda do mouse em cima do vídeo muda a velocidade (e não dá zoom na página).
  document.addEventListener('wheel', e => {
    if (!e.ctrlKey || !e.target.closest?.('#movie_player')) return;
    wheelSpeed(e);
  }, { capture: true, passive: false });

  // ---------------- Ctrl+R / F5 volta pro mesmo ponto do vídeo ----------------
  // Guarda a posição de cada vídeo nesta aba (sessionStorage) e, ao recarregar, pula pra ela.
  const POS_KEY = 'ytc.pos';
  const loadPos = () => { try { return JSON.parse(sessionStorage.getItem(POS_KEY)) || {}; } catch { return {}; } };
  let lastPosSave = 0;
  function savePos(force) {
    const v = video(), vid = videoId();
    if (!v || !vid || inAd() || !v.duration) return;
    // durante a troca de vídeo a URL muda antes do player: não mistura os tempos
    if ($('#movie_player')?.getVideoData?.()?.video_id !== vid) return;
    if (restoredFor !== vid) return; // ainda não restaurou: não sobrescreve com o 0:00 do começo
    const now = Date.now();
    if (!force && now - lastPosSave < 2000) return;
    lastPosSave = now;
    const pos = loadPos();
    if (v.currentTime > 5 && v.duration - v.currentTime > 15) pos[vid] = Math.floor(v.currentTime);
    else delete pos[vid];
    sessionStorage.setItem(POS_KEY, JSON.stringify(pos));
  }
  document.addEventListener('timeupdate', e => { if (e.target === video()) savePos(false); }, true);
  window.addEventListener('pagehide', () => savePos(true));

  let restoredFor = null;
  let restoreTries = 0;
  // Ctrl+R / F5: o vídeo que estava aberto ignora o &t= do link (ex.: links do Watch later trazem &t=4s).
  const reloadVid = performance.getEntriesByType?.('navigation')?.[0]?.type === 'reload' ? videoId() : null;
  function restorePos() {
    const vid = videoId(), v = video(), p = $('#movie_player');
    if (!vid || !v || restoredFor === vid || inAd()) return;
    if (p?.getVideoData?.()?.video_id !== vid) return;
    const saved = loadPos()[vid];
    // link com tempo (&t=) ou nada salvo: não mexe
    const linkHasTime = new URLSearchParams(location.search).has('t') && vid !== reloadVid;
    if (!saved || linkHasTime) { restoredFor = vid; restoreTries = 0; return; }
    if (Math.abs(v.currentTime - saved) <= 3) { restoredFor = vid; restoreTries = 0; return; } // já está lá
    // o YouTube às vezes volta pro começo logo depois de carregar: tenta de novo algumas vezes
    if (restoreTries++ > 5) { restoredFor = vid; restoreTries = 0; return; }
    p?.seekTo ? p.seekTo(saved, true) : (v.currentTime = saved);
    setTimeout(restorePos, 700);
  }
  for (const ev of ['loadedmetadata', 'playing']) document.addEventListener(ev, e => { if (e.target === video()) restorePos(); }, true);

  // ---------------- abas em segundo plano não dão play sozinhas ----------------
  // Enquanto a aba nunca foi vista (aberta com botão do meio / "abrir em nova aba"), o vídeo fica pausado.
  // Quando você entra na aba pela primeira vez, ele começa a tocar.
  let neverSeen = document.visibilityState === 'hidden';
  let heldByUs = false;
  function holdIfBackground() {
    if (!neverSeen || document.visibilityState !== 'hidden') return;
    const v = video();
    if (v && !v.paused) {
      $('#movie_player')?.pauseVideo?.();
      v.pause();
      heldByUs = true;
    }
  }
  if (neverSeen) {
    for (const ev of ['play', 'playing', 'timeupdate']) {
      document.addEventListener(ev, e => { if (e.target === video()) holdIfBackground(); }, true);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !neverSeen) return;
      neverSeen = false;
      if (heldByUs) {
        heldByUs = false;
        const p = $('#movie_player');
        p?.playVideo ? p.playVideo() : video()?.play();
      }
    });
  }

  // ---------------- qualidade (escolhida na engrenagem; padrão Auto) ----------------
  // Com uma qualidade escolhida, usa ela ou a maior abaixo dela que o vídeo tiver.
  // Aplica uma vez por vídeo; se você mudar na mão, fica até o próximo vídeo.
  const QUALITY_ORDER = ['hd2160', 'hd1440', 'hd1080', 'hd720', 'large', 'medium', 'small', 'tiny'];
  let qualityDoneFor = null;
  function applyQuality(tries = 0) {
    const p = $('#movie_player');
    const vid = videoId() || p?.getVideoData?.()?.video_id;
    if (!p?.getAvailableQualityLevels || !vid || qualityDoneFor === vid) return;
    const want = load(LS_QUALITY, 'auto');
    if (want === 'auto') {
      // só volta pro Auto se a extensão tinha fixado algo neste vídeo
      if (p.__ytcForced) { p.setPlaybackQualityRange?.('auto', 'auto'); p.__ytcForced = false; }
      qualityDoneFor = vid;
      return;
    }
    if (inAd()) { setTimeout(() => applyQuality(tries), 1000); return; }
    const levels = p.getAvailableQualityLevels();
    if (!levels.length) { if (tries < 20) setTimeout(() => applyQuality(tries + 1), 500); return; }
    const best = QUALITY_ORDER.slice(QUALITY_ORDER.indexOf(want)).find(q => levels.includes(q)) || levels[0];
    p.setPlaybackQualityRange?.(best, best);
    p.setPlaybackQuality?.(best);
    p.__ytcForced = true;
    qualityDoneFor = vid;
  }
  for (const ev of ['loadeddata', 'playing']) document.addEventListener(ev, () => applyQuality(), true);

  // ---------------- limpeza única da qualidade salva ----------------
  // A versão 1.1 forçava 4K (travava). Uma vez só, apaga a qualidade que ficou salva por causa disso.
  if (!localStorage.getItem('ytc.qualityReset')) {
    try {
      if (/2160|1440/.test(localStorage.getItem('yt-player-quality') || '')) localStorage.removeItem('yt-player-quality');
    } catch { /* ok */ }
    localStorage.setItem('ytc.qualityReset', '1');
  }

  // ---------------- volume na roda do mouse (em cima do botão de volume) ----------------
  function ensureVolumeWheel() {
    const area = $('#movie_player .ytp-volume-area');
    if (!area || area.dataset.ytcWheel) return;
    area.dataset.ytcWheel = '1';
    area.addEventListener('wheel', e => {
      const p = $('#movie_player');
      if (!p?.getVolume) return;
      e.preventDefault(); e.stopPropagation();
      const step = 5;
      let vol = p.isMuted() ? 0 : p.getVolume();
      vol = Math.min(100, Math.max(0, Math.round((vol + (e.deltaY < 0 ? step : -step)) / step) * step));
      if (vol > 0 && p.isMuted()) p.unMute();
      p.setVolume(vol);
      if (vol === 0) p.mute();
      toast(`Volume ${vol}%`);
    }, { passive: false });
  }

  // ---------------- lixeira para tirar vídeo da playlist ----------------
  // Usa o próprio menu "⋮" do YouTube (aberto invisível) e clica em "Remove from …".
  const ICON_TRASH = 'M11 17H9V8h2v9zm4-9h-2v9h2V8zm4-4v1h-1v16H6V5H5V4h4V3h6v1h4zm-2 1H7v15h10V5z';
  const REMOVE_RE = /^\s*(remove from|remover d[aeo]s?|remover)\b/i;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function findRemoveItem() {
    const visible = e => e.offsetParent !== null || e.getClientRects().length > 0;
    const old = [...document.querySelectorAll('ytd-menu-popup-renderer ytd-menu-service-item-renderer')]
      .find(i => visible(i) && (i.data?.icon?.iconType === 'DELETE' || REMOVE_RE.test(i.textContent)));
    if (old) return old;
    return [...document.querySelectorAll('tp-yt-iron-dropdown yt-list-item-view-model, yt-sheet-view-model yt-list-item-view-model')]
      .find(i => visible(i) && REMOVE_RE.test(i.textContent));
  }

  let removing = false;
  async function removeViaMenu(menuBtn, row) {
    if (removing || !menuBtn) return;
    removing = true;
    document.documentElement.classList.add('ytc-quiet');
    try {
      menuBtn.click();
      let item = null;
      for (let t = 0; t < 30 && !item; t++) { await sleep(50); item = findRemoveItem(); }
      if (!item) {
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
        toast('Não dá pra remover desse vídeo (playlist não é sua?)');
        return;
      }
      (item.querySelector('tp-yt-paper-item, [role="menuitem"], button') || item).click();
      row.style.opacity = '.35';
      toast('Removido da playlist');
    } finally {
      await sleep(250);
      document.documentElement.classList.remove('ytc-quiet');
      removing = false;
    }
  }

  function trashButton(onClick) {
    const b = el('button', 'ytc-trash');
    b.title = 'Remover da playlist';
    b.appendChild(svg(ICON_TRASH));
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); onClick(); }, true);
    return b;
  }

  function ensureTrashButtons() {
    // Painel da playlist na página do vídeo + lista da página da playlist (playlists suas)
    for (const row of document.querySelectorAll('ytd-playlist-panel-video-renderer:not([data-ytc-trash]), ytd-playlist-video-renderer:not([data-ytc-trash])')) {
      row.dataset.ytcTrash = '1';
      row.appendChild(trashButton(() =>
        removeViaMenu(row.querySelector('#menu yt-icon-button button, #menu button'), row)));
      // Só mostra a lixeira quando o vídeo pode ser removido (playlist sua).
      row.addEventListener('mouseenter', () => {
        const items = row.data?.menu?.menuRenderer?.items || [];
        const can = items.some(i => i.menuServiceItemRenderer?.icon?.iconType === 'DELETE');
        row.classList.toggle('ytc-can-remove', can);
      });
    }
    // Página da playlist (youtube.com/playlist?list=…)
    if (location.pathname === '/playlist') {
      for (const lockup of document.querySelectorAll('ytd-browse yt-lockup-view-model:not([data-ytc-trash])')) {
        const menuDiv = lockup.querySelector('.ytLockupMetadataViewModelMenuButton');
        if (!menuDiv) continue;
        lockup.dataset.ytcTrash = '1';
        menuDiv.before(trashButton(() => removeViaMenu(menuDiv.querySelector('button'), lockup)));
      }
    }
  }

  // ---------------- menu lateral: atalhos pras playlists marcadas na ⚙️ ----------------
  // Ficam logo depois de "Watch later" na seção You, na ordem em que foram marcadas.
  function sidebarEntry(pl) {
    const entry = el('div', 'ytc-guide-entry');
    entry.dataset.list = pl.id;
    const a = el('a');
    a.href = `/playlist?list=${pl.id}`;
    a.title = pl.title;
    // mesmo ícone da entrada "Playlists" do YouTube
    const icon = $('ytd-guide-entry-renderer a#endpoint[href="/feed/playlists"] svg')?.cloneNode(true) || svg(ICON_LIST);
    icon.removeAttribute('style');
    icon.setAttribute('width', '24');
    icon.setAttribute('height', '24');
    a.appendChild(icon);
    a.appendChild(el('span', null, pl.title));
    entry.appendChild(a);
    return entry;
  }
  function ensureSidebarEntry() {
    const list = loadSidebar();
    const current = [...document.querySelectorAll('.ytc-guide-entry')];
    const wl = [...document.querySelectorAll('ytd-guide-collapsible-section-entry-renderer ytd-guide-entry-renderer')]
      .find(e => e.querySelector('a#endpoint[href="/playlist?list=WL"]'));
    if (!wl) { if (!list.length) current.forEach(e => e.remove()); return; }
    // já está certo? (mesmas playlists, na mesma ordem, logo depois do Watch later)
    let node = wl.nextElementSibling;
    const ok = current.length === list.length && list.every(pl => {
      const hit = node?.classList.contains('ytc-guide-entry') && node.dataset.list === pl.id;
      node = node?.nextElementSibling;
      return hit;
    });
    if (!ok) {
      current.forEach(e => e.remove());
      let prev = wl;
      for (const pl of list) { const e = sidebarEntry(pl); prev.after(e); prev = e; }
    }
    const open = new URLSearchParams(location.search).get('list');
    document.querySelectorAll('.ytc-guide-entry').forEach(e => e.classList.toggle('ytc-active', e.dataset.list === open));
  }

  // ---------------- ciclo de vida ----------------
  async function onPage() {
    ensureSpeedButton();
    applySpeed();
    ensureVolumeWheel();
    const vid = videoId();
    if (!vid) return;
    renderBar();
    try { await fetchPlaylists(vid); renderBar(); } catch { /* sem login: fica só o menu */ }
  }

  document.addEventListener('yt-navigate-finish', () => setTimeout(onPage, 300));

  // O YouTube redesenha partes da página; recoloca nossos botões quando somem.
  let pending = false;
  new MutationObserver(() => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      ensureSpeedButton();
      ensureVolumeWheel();
      ensureTrashButtons();
      ensureSidebarEntry();
      if (videoId() && $('ytd-watch-metadata #actions ytd-menu-renderer') && !$('ytd-watch-metadata #actions ytd-menu-renderer > #ytc-bar')) renderBar();
      // O ícone do YouTube ainda não existia quando a barra foi feita: refaz com ele.
      else if ($('#ytc-bar[data-fallback]') && nativeBookmark()) renderBar();
    });
  }).observe(document.documentElement, { childList: true, subtree: true });

  onPage();
})();
