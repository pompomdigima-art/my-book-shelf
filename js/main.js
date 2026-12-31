main_code = '''(() => {
  'use strict';

  const { state, runtime, openDatabase, refreshAllItems, initMusicDatabase, showToast, copyToClipboard, getLangDict } = window.VaultCore;
  const { applyAppearance, renderShelf } = window.VaultShelfUI;
  const { openModal, closeModal, openDetailModal, openEditModal, handleFormSubmit, setCoverPreview, renderStarPicker, renderPerkEditList, syncMediaFormPanels, syncCompletionProgressPanels, openDashModal, openPerksWallModal, buildShoppingListText, openStatsModal, openShareModal, renderSettingsTagTree, exportBackupJson, importBackupJsonFile, stepLightbox, closeLightbox } = window.VaultModals;
  const { updateHeaderWidgetsVisibility, initDinoTrack, fetchWeatherByLocation, refreshMusicTracksList, bindMusicPlayerEvents } = window.VaultWidgets;

  function bindEvents() {
    document.getElementById('brandHomeBtn')?.addEventListener('click', () => {
      state.mediaFilter = 'all'; state.tabFilter = 'all'; state.selectedCategories.clear();
      state.searchQuery = ''; state.currentPage = 1;
      applyAppearance(); openDashModal();
    });

    const searchBar = document.getElementById('searchBar');
    const searchInput = document.getElementById('searchInput');
    document.getElementById('searchToggleBtn')?.addEventListener('click', () => { searchBar?.classList.toggle('open'); searchInput?.focus(); });
    document.getElementById('clearSearchBtn')?.addEventListener('click', () => { if (searchInput) searchInput.value = ''; state.searchQuery = ''; renderShelf(); });
    searchInput?.addEventListener('input', () => { state.searchQuery = searchInput.value; state.currentPage = 1; renderShelf(); });

    document.getElementById('addFab')?.addEventListener('click', () => { state.activeSeriesContext = null; openEditModal(null); });
    document.getElementById('scanFab')?.addEventListener('click', () => window.VaultMediaIngest?.startScannerModal?.());
    document.getElementById('batchPhotoFab')?.addEventListener('click', () => openModal('batchPhotoModal'));

    document.getElementById('settingsBtn')?.addEventListener('click', () => { renderSettingsTagTree(); openModal('settingsModal'); });
    document.getElementById('dashBtn')?.addEventListener('click', openDashModal);
    document.getElementById('perksWallBtn')?.addEventListener('click', openPerksWallModal);
    document.getElementById('statsBtn')?.addEventListener('click', openStatsModal);
    document.getElementById('refreshWeatherBtn')?.addEventListener('click', () => fetchWeatherByLocation(true));

    document.getElementById('closeDetailBtn')?.addEventListener('click', () => closeModal('detailModal'));
    document.getElementById('editFromDetailBtn')?.addEventListener('click', () => {
      const item = runtime.allItems.find((x) => x.id === state.currentDetailId);
      if (item) { closeModal('detailModal'); openEditModal(item); }
    });
    document.getElementById('closeModalBtn')?.addEventListener('click', () => closeModal('editModal'));
    document.getElementById('fMediaType')?.addEventListener('change', (e) => { syncMediaFormPanels(e.target.value); syncCompletionProgressPanels(); });
    document.getElementById('fStatus')?.addEventListener('change', syncCompletionProgressPanels);
    document.getElementById('bookForm')?.addEventListener('submit', handleFormSubmit);
    document.getElementById('addPerkRowBtn')?.addEventListener('click', () => { state.editPerksList.push({ name: '', source: '', photo: '', favorite: false }); renderPerkEditList(); });
    document.getElementById('starPicker')?.querySelectorAll('span').forEach((sp) => sp.addEventListener('click', () => {
      const v = Number(sp.dataset.v); state.editRating = state.editRating === v ? 0 : v; renderStarPicker();
    }));

    const coverFileInput = document.getElementById('coverFileInput');
    document.getElementById('coverPickerBox')?.addEventListener('click', () => { if (coverFileInput) { coverFileInput.value = ''; coverFileInput.click(); } });
    coverFileInput?.addEventListener('change', async () => {
      const f = coverFileInput.files?.[0];
      if (!f) return;
      const raw = await window.VaultMediaIngest.readFileAsDataUrl(f);
      setCoverPreview(await window.VaultMediaIngest.compressImageDataUrl(raw));
    });

    document.getElementById('closeSeriesBtn')?.addEventListener('click', () => { state.activeSeriesContext = null; closeModal('seriesModal'); });
    document.getElementById('closeDashBtn')?.addEventListener('click', () => closeModal('dashModal'));
    document.getElementById('closePerksWallBtn')?.addEventListener('click', () => closeModal('perksWallModal'));
    document.getElementById('closeStatsBtn')?.addEventListener('click', () => closeModal('statsModal'));
    document.getElementById('closeShareBtn')?.addEventListener('click', () => closeModal('shareModal'));
    document.getElementById('openShareCardBtn')?.addEventListener('click', () => { closeModal('statsModal'); openShareModal(); });
    document.getElementById('copyShoppingListBtn')?.addEventListener('click', () => {
      const txt = buildShoppingListText();
      if (!txt) { showToast(getLangDict().shoppingEmpty); return; }
      copyToClipboard(txt, getLangDict().shoppingCopied);
    });

    document.getElementById('closeSettingsBtn')?.addEventListener('click', () => closeModal('settingsModal'));
    document.getElementById('exportJsonBtn')?.addEventListener('click', exportBackupJson);
    const importFileInput = document.getElementById('importFileInput');
    document.getElementById('importJsonBtn')?.addEventListener('click', () => { if (importFileInput) { importFileInput.value = ''; importFileInput.click(); } });
    importFileInput?.addEventListener('change', () => { const f = importFileInput.files?.[0]; if (f) importBackupJsonFile(f); });

    document.getElementById('langSelect')?.addEventListener('change', (e) => { state.lang = e.target.value; localStorage.setItem('vault_lang', state.lang); applyAppearance(); });
    document.getElementById('themeSelect')?.addEventListener('change', (e) => { state.theme = e.target.value; localStorage.setItem('vault_theme', state.theme); applyAppearance(); });
    document.getElementById('fontSizeSelect')?.addEventListener('change', (e) => { state.fontSize = e.target.value; localStorage.setItem('vault_font_size', state.fontSize); applyAppearance(); });

    const lb = document.getElementById('imageLightbox');
    document.getElementById('closeLightboxBtn')?.addEventListener('click', closeLightbox);
    lb?.addEventListener('click', (e) => { if (e.target === lb) closeLightbox(); });
    document.addEventListener('keydown', (e) => {
      if (lb?.classList.contains('open')) {
        if (e.key === 'Escape') closeLightbox();
        else if (e.key === 'ArrowLeft') stepLightbox(-1);
        else if (e.key === 'ArrowRight') stepLightbox(1);
      } else if (e.key === 'Escape') {
        const openModals = Array.from(document.querySelectorAll('.modal.open'));
        if (openModals.length > 0) closeModal(openModals[openModals.length - 1].id);
      }
    });
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  async function init() {
    bindEvents();
    initDinoTrack();
    registerServiceWorker();
    try {
      runtime.db = await openDatabase();
      await refreshAllItems();
    } catch {
      runtime.allItems = [];
      showToast('本機資料庫初始化異常', 'warning');
    }
    updateHeaderWidgetsVisibility();
    applyAppearance();
    fetchWeatherByLocation(false);
    initMusicDatabase().then(() => refreshMusicTracksList()).catch(() => {});
    bindMusicPlayerEvents();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
'''
