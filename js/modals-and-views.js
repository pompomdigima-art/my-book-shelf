modals_code = '''(() => {
  'use strict';

  const { CATEGORY_CONFIG, MAX_IMPORT_ITEMS } = window.VaultTaxonomy;
  const {
    TAG_MAP, state, runtime, escapeHtml, isSafeImageSrc, sanitizeText, sanitizeNumber,
    normalizeSeriesText, normalizeCategory, normalizeCategories, getCategoryDisplayName, normalizeItemRecord,
    getLangDict, showToast, copyToClipboard, dbPut, dbDelete, refreshAllItems
  } = window.VaultCore;
  const {
    hasActiveFilterCriteria, itemMatchesCurrentFilters, getStatusLabel, getFormCategories,
    getSeriesMembers, getSeriesTrackInfo, getProgressSummaryText, getFilteredEntries
  } = window.VaultFilterEngine;
  const { applyAppearance, renderMediaBar, renderTabsBar, renderSubCategoryBar, renderShelf, renderCoverHtml, updateBackupReminderBox } = window.VaultShelfUI;

  function openModal(id) {
    const m = document.getElementById(id);
    if (m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); }
  }

  function closeModal(id) {
    if (id === 'scannerModal') window.VaultMediaIngest?.releaseScannerMediaOnly?.();
    const m = document.getElementById(id);
    if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); }
  }

  function ensureLightboxNavControls() {
    const lb = document.getElementById('imageLightbox');
    if (!lb || document.getElementById('lightboxPrevBtn')) return;
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button'; prevBtn.id = 'lightboxPrevBtn'; prevBtn.textContent = '‹ 上一張';
    prevBtn.style.cssText = 'position:fixed;left:14px;top:50%;transform:translateY(-50%);z-index:1005;padding:8px 12px;border-radius:999px;background:rgba(15,23,42,0.82);color:#fff;cursor:pointer;';
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button'; nextBtn.id = 'lightboxNextBtn'; nextBtn.textContent = '下一張 ›';
    nextBtn.style.cssText = 'position:fixed;right:14px;top:50%;transform:translateY(-50%);z-index:1005;padding:8px 12px;border-radius:999px;background:rgba(15,23,42,0.82);color:#fff;cursor:pointer;';
    const favBtn = document.createElement('button');
    favBtn.type = 'button'; favBtn.id = 'lightboxFavBtn'; favBtn.textContent = '♡ 我的最愛';
    favBtn.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:1005;padding:8px 16px;border-radius:999px;background:rgba(15,23,42,0.88);color:#fde047;cursor:pointer;font-weight:700;display:none;';
    lb.append(prevBtn, nextBtn, favBtn);
    prevBtn.addEventListener('click', (e) => { e.stopPropagation(); stepLightbox(-1); });
    nextBtn.addEventListener('click', (e) => { e.stopPropagation(); stepLightbox(1); });
    favBtn.addEventListener('click', async (e) => { e.stopPropagation(); await toggleCurrentLightboxFavorite(); });
  }

  function renderLightboxCurrent() {
    ensureLightboxNavControls();
    const lb = document.getElementById('imageLightbox');
    const img = document.getElementById('lightboxImg');
    const cap = document.getElementById('lightboxCap');
    const entry = (state.lightboxItems || [])[state.lightboxIndex];
    if (!lb || !img || !entry || !isSafeImageSrc(entry.src)) return;
    img.src = entry.src;
    if (cap) cap.textContent = `${state.lightboxItems.length > 1 ? `(${state.lightboxIndex + 1}/${state.lightboxItems.length}) ` : ''}${entry.caption || ''}`.trim();
    const favBtn = document.getElementById('lightboxFavBtn');
    if (favBtn) {
      if (entry.isPerk && entry.itemId && typeof entry.perkIndex === 'number') {
        favBtn.style.display = 'inline-block';
        favBtn.textContent = entry.favorite ? '★ 已設為最愛' : '♡ 設為最愛';
      } else favBtn.style.display = 'none';
    }
  }

  function stepLightbox(delta) {
    const list = state.lightboxItems || [];
    if (list.length <= 1) return;
    state.lightboxIndex = (state.lightboxIndex + delta + list.length) % list.length;
    renderLightboxCurrent();
  }

  async function toggleCurrentLightboxFavorite() {
    const entry = (state.lightboxItems || [])[state.lightboxIndex];
    if (!entry || !entry.isPerk) return;
    const item = runtime.allItems.find((x) => x.id === entry.itemId);
    if (!item?.perksList?.[entry.perkIndex]) return;
    const nextFav = !item.perksList[entry.perkIndex].favorite;
    item.perksList[entry.perkIndex].favorite = nextFav;
    entry.favorite = nextFav;
    await dbPut({ ...item, updatedAt: Date.now() });
    await refreshAllItems();
    renderLightboxCurrent();
    showToast(nextFav ? '已加入特典最愛' : '已取消特典最愛');
  }

  function openLightbox(src, caption = '', galleryList = null, startIndex = 0) {
    ensureLightboxNavControls();
    if (Array.isArray(galleryList) && galleryList.length > 0) {
      state.lightboxItems = galleryList.filter((x) => x && isSafeImageSrc(x.src));
      state.lightboxIndex = Math.max(0, Math.min(state.lightboxItems.length - 1, startIndex));
    } else {
      if (!isSafeImageSrc(src)) return;
      state.lightboxItems = [{ src, caption }];
      state.lightboxIndex = 0;
    }
    const lb = document.getElementById('imageLightbox');
    if (!lb) return;
    renderLightboxCurrent();
    lb.classList.add('open');
    lb.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    const lb = document.getElementById('imageLightbox');
    if (!lb) return;
    lb.classList.remove('open');
    lb.setAttribute('aria-hidden', 'true');
    state.lightboxItems = [];
    state.lightboxIndex = -1;
  }

  function openDetailModal(id) {
    const item = runtime.allItems.find((x) => x.id === id);
    if (!item) return;
    state.currentDetailId = id;
    const t = getLangDict();
    const backBtn = document.getElementById('backToSeriesBtn');
    if (backBtn) backBtn.style.display = (state.returnToSeriesAfterDetail && item.series) ? 'inline-block' : 'none';

    const body = document.getElementById('detailBody');
    body.innerHTML = `
      <div class="detail-hero">
        <div class="detail-cover" id="detailCoverBox">${renderCoverHtml(item.cover, item.title, item.rating)}</div>
        <div class="detail-info">
          <div class="detail-book-title">${escapeHtml(item.title)}</div>
          ${item.originalTitle ? `<div class="detail-orig-line"><span>原文：${escapeHtml(item.originalTitle)}</span><button type="button" class="copy-mini-btn" id="copyOrigTitleBtn">${escapeHtml(t.copyBtn)}</button></div>` : ''}
          ${item.author ? `<div class="detail-meta-line">${escapeHtml(item.author)}</div>` : ''}
          <div class="detail-stars">${'★'.repeat(item.rating || 0)}${'☆'.repeat(5 - (item.rating || 0))}</div>
          <span class="status-pill ${escapeHtml(item.status)}">${escapeHtml(getStatusLabel(item.status))}</span>
        </div>
      </div>
      <div class="detail-section">
        <div class="detail-section-label">📝 心得／筆記</div>
        <div class="detail-review-box ${item.review ? '' : 'detail-review-empty'}">${escapeHtml(item.review || t.noReview)}</div>
      </div>
    `;
    document.getElementById('detailCoverBox')?.addEventListener('click', () => { if (isSafeImageSrc(item.cover)) openLightbox(item.cover, item.title); });
    document.getElementById('copyOrigTitleBtn')?.addEventListener('click', () => copyToClipboard(item.originalTitle));
    openModal('detailModal');
  }

  function openSeriesModal(seriesName, mediaType) {
    state.activeSeriesContext = { seriesName, mediaType };
    const t = getLangDict();
    // 先取 members，避免 TDZ
    const members = getSeriesMembers(seriesName, mediaType);
    if (!members || members.length === 0) {
      closeModal('seriesModal');
      showToast('找不到該系列作品', 'warning');
      return;
    }

    const filteringActive = hasActiveFilterCriteria();
    const matchedIdSet = new Set(members.filter(itemMatchesCurrentFilters).map((m) => m.id));
    let onlyMatched = false;
    let isManageMode = false;

    const info = getSeriesTrackInfo(members);
    document.getElementById('seriesModalTitle').textContent = `📚 ${seriesName} (${members.length})`;
    const bodyEl = document.getElementById('seriesListBody');

    function renderSeriesBody() {
      const displayMembers = (filteringActive && onlyMatched) ? members.filter((m) => matchedIdSet.has(m.id)) : members;
      bodyEl.className = `series-list-body ${isManageMode ? 'manage-mode' : ''}`;

      const toggleMatchedBtn = (filteringActive && matchedIdSet.size > 0 && matchedIdSet.size < members.length)
        ? `<button type="button" class="mini-action-btn" id="toggleOnlyMatchedBtn">${onlyMatched ? `顯示全部 (${members.length})` : `只看符合條件 (${matchedIdSet.size})`}</button>`
        : '';

      const summaryBanner = `
        <div class="sub-panel" style="margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
            <div style="font-weight:700;">${escapeHtml(t.seriesSummary(info.owned, info.pending))}（共 ${members.length} 筆${filteringActive ? ` · 符合 ${matchedIdSet.size}/${members.length}` : ''}）</div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${toggleMatchedBtn}
              <button type="button" class="mini-action-btn" id="toggleSeriesManageBtn">${isManageMode ? '✓ 完成管理' : '⚙️ 管理／移除單集'}</button>
            </div>
          </div>
          ${info.seriesOriginalTitle ? `<div style="font-size:12px; color:var(--sub);">系列原文名：${escapeHtml(info.seriesOriginalTitle)}</div>` : ''}
        </div>
      `;

      const gridHtml = `
        <div class="series-grid" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(120px, 1fr)); gap:10px;">
          ${displayMembers.map((m) => {
            const isMatched = filteringActive && matchedIdSet.has(m.id);
            return `
              <div class="series-item-card ${isMatched ? 'is-matched' : ''}" data-open-id="${escapeHtml(m.id)}" style="cursor:pointer; position:relative; ${isMatched ? 'outline:2px solid var(--primary); border-radius:8px; padding:4px;' : ''}">
                ${isMatched ? `<span class="badge perk" style="position:absolute; top:6px; left:6px; z-index:2; font-size:10px;">符合</span>` : ''}
                <button type="button" class="series-item-remove-btn" data-delid="${escapeHtml(m.id)}" title="移除這一集">✕</button>
                <div class="cover-wrap" style="margin-bottom:4px;">${renderCoverHtml(m.cover, m.title, m.rating)}</div>
                <div style="font-size:12px; font-weight:700; line-height:1.3;">${escapeHtml(m.title)}</div>
                <div style="font-size:11px; color:var(--sub);">${escapeHtml([m.volume, getStatusLabel(m.status)].filter(Boolean).join(' · '))}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      bodyEl.innerHTML = summaryBanner + gridHtml;

      document.getElementById('toggleOnlyMatchedBtn')?.addEventListener('click', () => { onlyMatched = !onlyMatched; renderSeriesBody(); });
      document.getElementById('toggleSeriesManageBtn')?.addEventListener('click', () => { isManageMode = !isManageMode; renderSeriesBody(); });
      bodyEl.querySelectorAll('[data-open-id]').forEach((card) => {
        card.addEventListener('click', () => { state.returnToSeriesAfterDetail = true; closeModal('seriesModal'); openDetailModal(card.dataset.openId); });
      });
      bodyEl.querySelectorAll('[data-delid]').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const target = members.find((x) => x.id === btn.dataset.delid);
          if (!target || !confirm(`確定要從系列中移除《${target.title}》嗎？`)) return;
          await dbDelete(target.id);
          await refreshAllItems();
          renderTabsBar(); renderShelf();
          const updated = getSeriesMembers(seriesName, mediaType);
          if (updated.length === 0) { state.activeSeriesContext = null; closeModal('seriesModal'); }
          else openSeriesModal(seriesName, mediaType);
        });
      });
    }

    renderSeriesBody();
    openModal('seriesModal');
  }

  function setCoverPreview(dataUrl) {
    state.editCoverData = isSafeImageSrc(dataUrl) ? dataUrl : '';
    const img = document.getElementById('coverPreviewImg');
    const ph = document.getElementById('coverPlaceholder');
    if (state.editCoverData) { if (img) { img.src = state.editCoverData; img.style.display = 'block'; } if (ph) ph.style.display = 'none'; }
    else { if (img) { img.src = ''; img.style.display = 'none'; } if (ph) ph.style.display = 'block'; }
  }

  function renderStarPicker() {
    document.getElementById('starPicker')?.querySelectorAll('span').forEach((sp) => {
      sp.classList.toggle('active', Number(sp.dataset.v) <= state.editRating);
    });
  }

  function renderPerkEditList() {
    const listEl = document.getElementById('perkEditList');
    if (!listEl) return;
    if (state.editPerksList.length === 0) { listEl.innerHTML = `<div style="font-size:12px; color:var(--sub);">尚未新增特典。</div>`; return; }
    listEl.innerHTML = state.editPerksList.map((p, idx) => `
      <div class="perk-edit-row">
        <div class="perk-edit-thumb" data-perk-pick="${idx}">${isSafeImageSrc(p.photo) ? `<img src="${escapeHtml(p.photo)}" alt="特典圖" />` : '<span>📷</span>'}</div>
        <div class="perk-edit-fields">
          <input type="text" class="perk-name-input" data-idx="${idx}" value="${escapeHtml(p.name || '')}" placeholder="特典名稱" />
          <input type="text" class="perk-src-input" data-idx="${idx}" value="${escapeHtml(p.source || '')}" placeholder="通路／來源" />
        </div>
        <button type="button" class="perk-del-btn" data-perk-del="${idx}">✕</button>
      </div>
    `).join('');
    listEl.querySelectorAll('.perk-name-input').forEach((inp) => inp.addEventListener('input', () => { state.editPerksList[Number(inp.dataset.idx)].name = inp.value; }));
    listEl.querySelectorAll('.perk-src-input').forEach((inp) => inp.addEventListener('input', () => { state.editPerksList[Number(inp.dataset.idx)].source = inp.value; }));
    listEl.querySelectorAll('[data-perk-pick]').forEach((box) => box.addEventListener('click', () => {
      state.activePerkPhotoIndex = Number(box.dataset.perkPick);
      const fi = document.getElementById('perkSingleFileInput'); if (fi) { fi.value = ''; fi.click(); }
    }));
    listEl.querySelectorAll('[data-perk-del]').forEach((btn) => btn.addEventListener('click', () => { state.editPerksList.splice(Number(btn.dataset.perkDel), 1); renderPerkEditList(); }));
  }

  function renderFormTagSelector() {
    const wrap = document.getElementById('tagSelector');
    if (!wrap) return;
    const currentMediaType = document.getElementById('fMediaType')?.value || (state.mediaFilter !== 'all' ? state.mediaFilter : 'book');
    const cats = getFormCategories(currentMediaType);
    wrap.innerHTML = cats.map((c) => `<button type="button" class="tag-chip ${state.selectedFormCategories.includes(c) ? 'selected' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(getCategoryDisplayName(c, state.lang))}</button>`).join('');
    wrap.querySelectorAll('.tag-chip[data-cat]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const c = chip.dataset.cat;
        if (state.selectedFormCategories.includes(c)) state.selectedFormCategories = state.selectedFormCategories.filter((x) => x !== c);
        else state.selectedFormCategories.push(c);
        renderFormTagSelector();
      });
    });
  }

  function syncMediaFormPanels(mediaType) {
    const isBookLike = mediaType === 'novel' || mediaType === 'manga' || mediaType === 'book';
    const bookExtra = document.getElementById('bookExtraPanel');
    const movieExtra = document.getElementById('movieExtraPanel');
    if (bookExtra) bookExtra.style.display = isBookLike ? 'block' : 'none';
    if (movieExtra) movieExtra.style.display = mediaType === 'movie' ? 'block' : 'none';
    renderFormTagSelector();
  }

  function syncCompletionProgressPanels() {
    const statusVal = document.getElementById('fStatus')?.value || 'done';
    const mediaType = document.getElementById('fMediaType')?.value || 'book';
    const isBookLike = mediaType === 'novel' || mediaType === 'manga' || mediaType === 'book';
    const bookProg = document.getElementById('bookProgressPanel');
    const epProg = document.getElementById('episodeProgressPanel');
    if (bookProg) bookProg.style.display = (statusVal === 'reading' && isBookLike) ? 'block' : 'none';
    if (epProg) epProg.style.display = (statusVal === 'reading' && !isBookLike) ? 'block' : 'none';
  }

  function openEditModal(existingItem = null, options = {}) {
    const source = existingItem || options.cloneFrom || null;
    document.getElementById('modalTitle').textContent = existingItem ? '編輯收藏' : (options.cloneFrom ? '複製並建立下一筆' : '新增收藏');
    document.getElementById('editId').value = existingItem ? existingItem.id : '';
    const mediaSelect = document.getElementById('fMediaType');
    const mediaType = source?.mediaType || options.defaultMediaType || (state.mediaFilter !== 'all' ? state.mediaFilter : 'book');
    if (mediaSelect) mediaSelect.value = mediaType;
    syncMediaFormPanels(mediaType);
    syncCompletionProgressPanels();

    document.getElementById('fTitle').value = existingItem ? source.title : (options.draft?.title || '');
    document.getElementById('fOriginalTitle').value = source?.originalTitle || '';
    document.getElementById('fVolume').value = source?.volume || options.draft?.volume || '';
    document.getElementById('fAuthor').value = source?.author || '';
    document.getElementById('fPublisher').value = source?.publisher || '';
    document.getElementById('fSeries').value = normalizeSeriesText(source?.series || options.defaultSeries || '');
    document.getElementById('fStatus').value = source?.status || options.defaultStatus || 'done';
    document.getElementById('fDate').value = existingItem?.date || new Date().toISOString().slice(0, 10);
    document.getElementById('fIsbn').value = existingItem ? (source.isbn || '') : '';
    document.getElementById('fReview').value = existingItem ? (source.review || '') : '';
    setCoverPreview(existingItem ? (source.cover || '') : '');
    state.editPerksList = existingItem?.perksList ? existingItem.perksList.map((x) => ({ ...x })) : [];
    renderPerkEditList();
    state.selectedFormCategories = normalizeCategories(source?.categories, source?.category);
    renderFormTagSelector();
    state.editRating = existingItem ? (source.rating || 0) : 0;
    renderStarPicker();
    document.getElementById('deleteBtn').style.display = existingItem ? 'block' : 'none';
    openModal('editModal');
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    const title = sanitizeText(document.getElementById('fTitle').value, 240);
    if (!title) { showToast('請先填寫作品名稱', 'warning'); return; }
    const existingId = document.getElementById('editId').value;
    const record = normalizeItemRecord({
      id: existingId || `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      mediaType: document.getElementById('fMediaType').value,
      title,
      originalTitle: document.getElementById('fOriginalTitle').value,
      author: document.getElementById('fAuthor').value,
      publisher: document.getElementById('fPublisher').value,
      series: document.getElementById('fSeries').value,
      volume: document.getElementById('fVolume').value,
      status: document.getElementById('fStatus').value,
      date: document.getElementById('fDate').value,
      isbn: document.getElementById('fIsbn').value,
      perksList: state.editPerksList,
      categories: state.selectedFormCategories,
      rating: state.editRating,
      review: document.getElementById('fReview').value,
      cover: state.editCoverData,
      updatedAt: Date.now()
    });
    await dbPut(record);
    await refreshAllItems();
    renderTabsBar(); renderShelf();
    closeModal('editModal');
    showToast(getLangDict().savedToast);
    if (state.activeSeriesContext) openSeriesModal(state.activeSeriesContext.seriesName, state.activeSeriesContext.mediaType);
  }

  function openDashModal() {
    const body = document.getElementById('dashBody');
    const groups = [['reading', '進行中'], ['buy', '待搶購'], ['preorder', '待進貨'], ['wishlist', '待看清單']];
    body.innerHTML = groups.map(([st, label]) => {
      const list = runtime.allItems.filter((x) => x.status === st);
      return `<div class="dash-group"><div class="dash-group-title"><span>${escapeHtml(label)}</span><span>${list.length} 筆</span></div>${list.map((it) => `<div class="dash-item" data-dash-id="${escapeHtml(it.id)}">${escapeHtml(it.title)}</div>`).join('')}</div>`;
    }).join('');
    body.querySelectorAll('[data-dash-id]').forEach((el) => el.addEventListener('click', () => { closeModal('dashModal'); openDetailModal(el.dataset.dashId); }));
    openModal('dashModal');
  }

  function openPerksWallModal() {
    const body = document.getElementById('perksWallBody');
    const allPerks = [];
    runtime.allItems.forEach((it) => (it.perksList || []).forEach((p, idx) => allPerks.push({ item: it, perk: p, perkIndex: idx, favorite: Boolean(p.favorite) })));
    body.innerHTML = allPerks.length === 0 ? '<div class="empty-state">尚未紀錄特典</div>' : `<div class="perk-wall-grid">${allPerks.map((e) => `<div class="perk-wall-card"><div style="font-weight:700;">${escapeHtml(e.perk.name || '特典')}</div><div style="font-size:11px;color:var(--sub);">${escapeHtml(e.item.title)}</div></div>`).join('')}</div>`;
    openModal('perksWallModal');
  }

  function buildShoppingListText() {
    const targets = runtime.allItems.filter((it) => it.status === 'buy' || it.status === 'preorder');
    return targets.length === 0 ? '' : targets.map((x) => `• ${x.title}${x.volume ? ` (${x.volume})` : ''}`).join('\\n');
  }

  function openStatsModal() {
    const body = document.getElementById('statsBody');
    body.innerHTML = `<div class="stat-grid"><div class="stat-box"><div class="label">總收藏數</div><div class="num">${runtime.allItems.length}</div></div></div>`;
    openModal('statsModal');
  }

  function openShareModal() {
    document.getElementById('shareCardSub').textContent = `共 ${runtime.allItems.length} 筆收藏`;
    openModal('shareModal');
  }

  function renderSettingsTagTree() {
    const wrap = document.getElementById('settingsTagTreeWrap');
    if (!wrap) return;
    wrap.innerHTML = CATEGORY_CONFIG.bookMainCategories.map((c) => `<div class="tag-tree-node level-1">${escapeHtml(getCategoryDisplayName(c, state.lang))}</div>`).join('');
  }

  function exportBackupJson() {
    const blob = new Blob([JSON.stringify({ app: 'BookShelfVault', exportedAt: new Date().toISOString(), items: runtime.allItems }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
    localStorage.setItem('vault_last_backup_at', String(Date.now()));
    updateBackupReminderBox();
    showToast('已匯出 JSON 備份');
  }

  async function importBackupJsonFile(file) {
    const st = document.getElementById('backupStatus');
    if (!file || file.size > 40_000_000) return;
    try {
      const parsed = JSON.parse(await file.text());
      const rawArr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.items) ? parsed.items : null);
      if (!rawArr || rawArr.length > MAX_IMPORT_ITEMS) return;
      const validItems = rawArr.map((x, idx) => normalizeItemRecord(x, idx)).filter(Boolean);
      if (!window.confirm(`即將匯入 ${validItems.length} 筆收藏，是否繼續？`)) return;
      for (const item of validItems) await dbPut(item);
      await refreshAllItems(); renderTabsBar(); renderShelf();
      if (st) st.textContent = `成功匯入 ${validItems.length} 筆`;
    } catch { if (st) st.textContent = 'JSON 解析失敗'; }
  }

  window.VaultModals = {
    openModal, closeModal, openLightbox, closeLightbox, stepLightbox,
    openDetailModal, openSeriesModal, openEditModal, handleFormSubmit,
    setCoverPreview, renderStarPicker, renderPerkEditList, syncMediaFormPanels, syncCompletionProgressPanels,
    openDashModal, openPerksWallModal, buildShoppingListText, openStatsModal, openShareModal,
    renderSettingsTagTree, exportBackupJson, importBackupJsonFile
  };
})();
'''
