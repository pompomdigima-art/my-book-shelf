widgets_code = '''(() => {
  'use strict';

  const { DinoTrackController } = window.DinoTrackSurprise || {};
  const { state, audioState, escapeHtml, showToast, dbSaveMusicTrack, dbGetAllMusicTracks, dbDeleteMusicTrack } = window.VaultCore;

  function updateHeaderWidgetsVisibility() {
    const wrap = document.getElementById('headerWidgetsWrap');
    const dinoWrap = document.getElementById('dinoLaneWrap');
    const miniPlayer = document.getElementById('miniMusicPlayer');
    if (dinoWrap) dinoWrap.style.display = state.enableDinoTrack ? 'flex' : 'none';
    if (miniPlayer) miniPlayer.style.display = state.enableMiniMusic ? 'flex' : 'none';
    if (wrap) wrap.style.display = (state.enableDinoTrack || state.enableMiniMusic) ? 'flex' : 'none';
  }

  function initDinoTrack() {
    const canvas = document.getElementById('dinoCanvas');
    const laneWrap = document.getElementById('dinoLaneWrap');
    if (!canvas) return;
    if (!state.enableDinoTrack) {
      if (laneWrap) laneWrap.style.display = 'none';
      runtimeDinoDestroy();
      updateHeaderWidgetsVisibility();
      return;
    }
    if (laneWrap) {
      laneWrap.style.display = 'flex';
      const sharePct = (Number(state.dinoGridShare || 6) / 10) * 100;
      laneWrap.style.flex = `0 1 ${sharePct}%`;
      laneWrap.style.maxWidth = `${sharePct}%`;
    }
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(180, Math.round((rect.width || 280) * dpr));
    canvas.height = Math.max(44, Math.round((rect.height || 52) * dpr));
    runtimeDinoDestroy();

    let comp = state.dinoCompanion;
    if (comp === 'random') {
      const pool = ['none', 'cat', 'dog', 'dino2'];
      comp = pool[Math.floor(Math.random() * pool.length)];
    }
    const normalizedStyle = state.dinoStyle === 'handdrawn' ? 'retro' : state.dinoStyle;
    if (typeof DinoTrackController === 'function') {
      window.VaultCore.runtime.dinoTrackController = new DinoTrackController(canvas, {
        style: normalizedStyle, companion: comp, treeCount: 3,
        weather: { weatherType: 'clear', temperatureC: null, now: new Date() }
      });
      window.VaultCore.runtime.dinoTrackController.start();
    }
  }

  function runtimeDinoDestroy() {
    const ctrl = window.VaultCore.runtime.dinoTrackController;
    if (ctrl) { ctrl.destroy(); window.VaultCore.runtime.dinoTrackController = null; }
  }

  async function fetchWeatherByLocation(forceToast = false) {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day&timezone=auto`);
        const data = await res.json();
        const temp = typeof data?.current?.temperature_2m === 'number' ? Math.round(data.current.temperature_2m) : null;
        window.VaultCore.runtime.dinoTrackController?.setWeather?.({ weatherType: 'clear', temperatureC: temp, now: new Date() });
        if (forceToast) showToast(`已更新天氣跑道：${temp ?? '--'}°`);
      } catch {}
    }, () => {}, { timeout: 6000, maximumAge: 600_000 });
  }

  async function refreshMusicTracksList() {
    audioState.tracks = await dbGetAllMusicTracks();
    renderMusicModalUI();
  }

  function playTrackAtIndex(index) {
    if (index < 0 || index >= audioState.playlist.length) return;
    audioState.currentIndex = index;
    const track = audioState.playlist[index];
    if (!track?.file) return;
    audioState.audioElement.src = URL.createObjectURL(track.file);
    audioState.audioElement.play().then(() => { audioState.isPlaying = true; updateMiniPlayerUI(); renderMusicModalUI(); }).catch(() => {});
  }

  function updateMiniPlayerUI() {
    const titleEl = document.getElementById('playerTrackTitle');
    const playBtn = document.getElementById('playerPlayBtn');
    if (audioState.currentIndex >= 0 && audioState.playlist[audioState.currentIndex]) {
      if (titleEl) titleEl.textContent = `🎵 ${audioState.playlist[audioState.currentIndex].title}`;
    }
    if (playBtn) playBtn.textContent = audioState.isPlaying ? '❚❚' : '▶';
  }

  function playNextTrack() {
    if (audioState.playlist.length === 0) return;
    const nextIdx = audioState.playMode === 'single' ? Math.max(0, audioState.currentIndex)
      : audioState.playMode === 'shuffle' ? Math.floor(Math.random() * audioState.playlist.length)
      : (audioState.currentIndex + 1) % audioState.playlist.length;
    playTrackAtIndex(nextIdx);
  }

  function renderMusicModalUI() {
    const listWrap = document.getElementById('musicTrackList');
    if (!listWrap) return;
    const filtered = audioState.currentCategory === '全部' ? audioState.tracks : audioState.tracks.filter((t) => t.category === audioState.currentCategory);
    listWrap.innerHTML = filtered.length === 0
      ? '<div style="text-align:center;padding:20px;color:var(--sub);">該分類暫無音檔</div>'
      : filtered.map((t) => `<div class="track-row"><div style="flex:1;">${escapeHtml(t.title)}</div><button type="button" class="mini-action-btn primary" data-playid="${escapeHtml(t.id)}">▶</button><button type="button" class="mini-action-btn danger" data-delid="${escapeHtml(t.id)}">🗑️</button></div>`).join('');
    listWrap.querySelectorAll('[data-playid]').forEach((btn) => btn.addEventListener('click', () => {
      audioState.playlist = [...filtered];
      const idx = audioState.playlist.findIndex((x) => x.id === btn.dataset.playid);
      if (idx >= 0) playTrackAtIndex(idx);
    }));
    listWrap.querySelectorAll('[data-delid]').forEach((btn) => btn.addEventListener('click', async () => {
      await dbDeleteMusicTrack(btn.dataset.delid);
      await refreshMusicTracksList();
    }));
  }

  function bindMusicPlayerEvents() {
    audioState.audioElement.addEventListener('ended', () => playNextTrack());
    document.getElementById('playerPlayBtn')?.addEventListener('click', () => {
      if (audioState.playlist.length === 0) {
        if (audioState.tracks.length > 0) { audioState.playlist = [...audioState.tracks]; playTrackAtIndex(0); }
        else window.VaultModals.openModal('musicModal');
        return;
      }
      if (audioState.isPlaying) { audioState.audioElement.pause(); audioState.isPlaying = false; }
      else { audioState.audioElement.play(); audioState.isPlaying = true; }
      updateMiniPlayerUI();
    });
    document.getElementById('playerNextBtn')?.addEventListener('click', () => playNextTrack());
    document.getElementById('openMusicModalBtn')?.addEventListener('click', () => window.VaultModals.openModal('musicModal'));
    document.getElementById('closeMusicBtn')?.addEventListener('click', () => window.VaultModals.closeModal('musicModal'));
    const fileInput = document.getElementById('musicFilesInput');
    document.getElementById('pickMusicFilesBtn')?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      const cat = document.getElementById('musicCategorySelect')?.value || '沉浸閱讀';
      for (const file of files) {
        await dbSaveMusicTrack({ id: `track_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, title: file.name.replace(/\\.[^/.]+$/, ''), category: cat, file, createdAt: Date.now() });
      }
      await refreshMusicTracksList();
      fileInput.value = '';
    });
  }

  window.VaultWidgets = { updateHeaderWidgetsVisibility, initDinoTrack, fetchWeatherByLocation, refreshMusicTracksList, bindMusicPlayerEvents };
})();
'''
