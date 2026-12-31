shelf_ui_code = '''(() => {
  'use strict';

  const { CATEGORY_CONFIG, FONT_SIZE_LABELS } = window.VaultTaxonomy;
  const { state, runtime, escapeHtml, isSafeImageSrc, normalizeCategories, getCategoryDisplayName, getLangDict } = window.VaultCore;
  const {
    isMediaTypeVideo, resetBookHierarchyFilters, resetMediaHierarchyFilters,
    getMediaLabel, getStatusLabel, getProgressSummaryText, getFilteredEntries, buildShelfSummaryText
  } = window.VaultFilterEngine;

  function syncFontSizeOptionsLabels() {
    const fontSelect = document.getElementById('fontSizeSelect');
    if (!fontSelect) return;
    Array.from(fontSelect.options).forEach((opt) => {
      const map = FONT_SIZE_LABELS[opt.value];
      if (map) opt.textContent = map[state.lang] || map['zh-Hant'] || opt.value;
    });
    fontSelect.value = state.fontSize;
  }

  function updateSortOptionsLabels() {
    const t = getLangDict();
    const sel = document.getElementById('sortSelect');
    if (!sel) return;
    const map = { default: t.sortDefault, updatedAt: t.sortUpdated, date: t.sortDate, rating: t.sortRating, title: t.sortTitle };
    Array.from(sel.options).forEach((opt) => { if (map[opt.value]) opt.textContent = map[opt.value]; });
    sel.value = state.sortBy;
    const dirBtn = document.getElementById('sortDirBtn');
    if (dirBtn) {
      dirBtn.disabled = state.sortBy === 'default';
      dirBtn.textContent = state.sortDir === 'asc' ? '↑' : '↓';
    }
  }

  function getDaysSinceLastBackup() {
    const ts = Number(localStorage.getItem('vault_last_backup_at') || 0);
    return ts ? Math.max(0, Math.floor((Date.now() - ts) / 86_400_000)) : null;
  }

  function updateBackupReminderBox() {
    const box = document.getElementById('backupReminderBox');
    if (!box) return;
    const days = getDaysSinceLastBackup();
    const t = getLangDict();
    if (days === null || days >= 14) { box.style.display = 'block'; box.textContent = t.backupWarn(days); }
    else box.style.display = 'none';
  }

  function renderMediaBar() {
    const bar = document.getElementById('mediaBar');
    if (!bar) return;
    const t = getLangDict();
    const mediaOptions = [
      ['all', t.allMedia], ['book', t.mediaBook], ['movie', t.mediaMovie], ['anime', t.mediaAnime], ['series', t.mediaSeries]
    ];
    bar.innerHTML = mediaOptions.map(([key, label]) =>
      `<button type="button" class="media-pill ${state.mediaFilter === key ? 'active' : ''}" data-media="${escapeHtml(key)}">${escapeHtml(label)}</button>`
    ).join('');

    bar.querySelectorAll('.media-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMedia = btn.dataset.media || 'all';
        state.mediaFilter = nextMedia;
        state.tabFilter = 'all';
        state.selectedCategories.clear();
        if (isMediaTypeVideo(nextMedia)) resetBookHierarchyFilters();
        else if (nextMedia === 'book') resetMediaHierarchyFilters();
        else { resetBookHierarchyFilters(); resetMediaHierarchyFilters(); }
        state.currentPage = 1;
        renderMediaBar();
        renderTabsBar();
        renderShelf();
      });
    });
  }

  function renderTabsBar() {
    const bar = document.getElementById('tabsBar');
    if (!bar) return;
    const t = getLangDict();

    if (state.mediaFilter === 'book') {
      bar.innerHTML = [
        `<button type="button" class="tab ${state.bookMainCat === 'all' ? 'active' : ''}" data-bmain="all">${escapeHtml(t.allTab)}</button>`,
        ...CATEGORY_CONFIG.bookMainCategories.map((c) =>
          `<button type="button" class="tab ${state.bookMainCat === c ? 'active' : ''}" data-bmain="${escapeHtml(c)}">${escapeHtml(getCategoryDisplayName(c, state.lang))}</button>`
        )
      ].join('');

      bar.querySelectorAll('[data-bmain]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.dataset.bmain;
          state.bookMainCat = state.bookMainCat === val ? 'all' : val;
          if (state.bookMainCat !== '漫畫') {
            state.mangaSubCats.clear();
            state.mangaStatusFilter = 'all';
            state.mangaSubRating = 'all';
            state.blRegionFilter = 'all';
            state.blDetailCats.clear();
          }
          state.currentPage = 1;
          renderTabsBar();
          renderShelf();
        });
      });
    } else if (isMediaTypeVideo(state.mediaFilter)) {
      bar.innerHTML = [
        `<button type="button" class="tab ${state.mediaGenreFilter === 'all' ? 'active' : ''}" data-mgenre="all">${escapeHtml(t.allTab)}</button>`,
        ...CATEGORY_CONFIG.mediaCategories.map((c) =>
          `<button type="button" class="tab ${state.mediaGenreFilter === c ? 'active' : ''}" data-mgenre="${escapeHtml(c)}">${escapeHtml(getCategoryDisplayName(c, state.lang))}</button>`
        )
      ].join('');

      bar.querySelectorAll('[data-mgenre]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.mediaGenreFilter = btn.dataset.mgenre || 'all';
          state.currentPage = 1;
          renderTabsBar();
          renderShelf();
        });
      });
    } else {
      bar.innerHTML = `<button type="button" class="tab active" data-tab="all">${escapeHtml(t.allTab)}</button>`;
    }
    renderSubCategoryBar();
  }

  function renderSubCategoryBar() {
    let subBar = document.getElementById('subCategoryBar');
    if (!subBar) {
      subBar = document.createElement('div');
      subBar.id = 'subCategoryBar';
      subBar.className = 'sub-category-bar';
      const mainTabs = document.getElementById('tabsBar');
      mainTabs?.parentNode?.insertBefore(subBar, mainTabs.nextSibling);
    }

    if (isMediaTypeVideo(state.mediaFilter)) {
      subBar.style.display = 'flex';
      subBar.innerHTML = `
        <div class="sub-cat-row">
          <span class="sub-cat-label">改編來源：</span>
          <button type="button" class="sub-pill ${state.mediaSourceFilter === 'all' ? 'active' : ''}" data-msrc="all">全部</button>
          ${CATEGORY_CONFIG.adaptationTags.map((src) =>
            `<button type="button" class="sub-pill ${state.mediaSourceFilter === src ? 'active' : ''}" data-msrc="${escapeHtml(src)}">${escapeHtml(getCategoryDisplayName(src, state.lang))}</button>`
          ).join('')}
        </div>
      `;
      subBar.querySelectorAll('[data-msrc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.mediaSourceFilter = btn.dataset.msrc || 'all';
          state.currentPage = 1;
          renderSubCategoryBar();
          renderShelf();
        });
      });
      return;
    }

    if (state.mediaFilter !== 'book' || state.bookMainCat !== '漫畫') {
      subBar.style.display = 'none';
      subBar.innerHTML = '';
      return;
    }

    const showBlLayer4 = state.mangaSubCats.has('BL');
    let html = `
      <div class="sub-cat-row">
        <span class="sub-cat-label">漫畫分類（可複選）：</span>
        <button type="button" class="sub-pill ${state.mangaSubCats.size === 0 ? 'active' : ''}" data-msub="all">全漫畫</button>
        ${CATEGORY_CONFIG.mangaTenCategories.map((tag) =>
          `<button type="button" class="sub-pill ${state.mangaSubCats.has(tag) ? 'active' : ''}" data-msub="${escapeHtml(tag)}">${escapeHtml(getCategoryDisplayName(tag, state.lang))}</button>`
        ).join('')}
      </div>
    `;

    if (showBlLayer4) {
      const usedDetailTags = new Set();
      runtime.allItems.forEach((it) => {
        if (it.mediaType !== 'book') return;
        const cats = normalizeCategories(it.categories, it.category);
        if (!cats.includes('漫畫') || !cats.includes('BL')) return;
        CATEGORY_CONFIG.blDetailTags.forEach((dt) => { if (cats.includes(dt)) usedDetailTags.add(dt); });
      });
      const visibleDetailTags = CATEGORY_CONFIG.blDetailTags.filter((dt) => usedDetailTags.has(dt));

      html += `
        <div class="sub-cat-row">
          <span class="sub-cat-label">追更：</span>
          ${CATEGORY_CONFIG.blTrackingOptions.map((o) =>
            `<button type="button" class="sub-pill ${state.mangaStatusFilter === o.key ? 'active' : ''}" data-mstatus="${o.key}">${escapeHtml(o.label)}</button>`
          ).join('')}
          <span class="sub-cat-label" style="margin-left:8px;">分級：</span>
          ${CATEGORY_CONFIG.blRatingOptions.map((o) =>
            `<button type="button" class="sub-pill ${state.mangaSubRating === o.key ? 'active' : ''}" data-mrating="${o.key}">${escapeHtml(o.label)}</button>`
          ).join('')}
        </div>
        <div class="sub-cat-row">
          <span class="sub-cat-label">地區：</span>
          <button type="button" class="sub-pill ${state.blRegionFilter === 'all' ? 'active' : ''}" data-blregion="all">全部</button>
          ${CATEGORY_CONFIG.blRegionOptions.map((r) =>
            `<button type="button" class="sub-pill ${state.blRegionFilter === r ? 'active' : ''}" data-blregion="${escapeHtml(r)}">${escapeHtml(getCategoryDisplayName(r, state.lang))}</button>`
          ).join('')}
        </div>
      `;
      if (visibleDetailTags.length > 0) {
        html += `
          <div class="sub-cat-row">
            <span class="sub-cat-label">細項（複選）：</span>
            ${visibleDetailTags.map((dt) =>
              `<button type="button" class="sub-pill ${state.blDetailCats.has(dt) ? 'active' : ''}" data-bldetail="${escapeHtml(dt)}">${escapeHtml(getCategoryDisplayName(dt, state.lang))}</button>`
            ).join('')}
          </div>
        `;
      }
    }

    subBar.style.display = 'flex';
    subBar.innerHTML = html;

    subBar.querySelectorAll('[data-msub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.msub;
        if (val === 'all') {
          state.mangaSubCats.clear(); state.mangaStatusFilter = 'all'; state.mangaSubRating = 'all';
          state.blRegionFilter = 'all'; state.blDetailCats.clear();
        } else if (state.mangaSubCats.has(val)) {
          state.mangaSubCats.delete(val);
          if (val === 'BL') {
            state.mangaStatusFilter = 'all'; state.mangaSubRating = 'all';
            state.blRegionFilter = 'all'; state.blDetailCats.clear();
          }
        } else {
          state.mangaSubCats.add(val);
        }
        state.currentPage = 1; renderSubCategoryBar(); renderShelf();
      });
    });
    subBar.querySelectorAll('[data-mstatus]').forEach((btn) => {
      btn.addEventListener('click', () => { state.mangaStatusFilter = btn.dataset.mstatus || 'all'; state.currentPage = 1; renderSubCategoryBar(); renderShelf(); });
    });
    subBar.querySelectorAll('[data-mrating]').forEach((btn) => {
      btn.addEventListener('click', () => { state.mangaSubRating = btn.dataset.mrating || 'all'; state.currentPage = 1; renderSubCategoryBar(); renderShelf(); });
    });
    subBar.querySelectorAll('[data-blregion]').forEach((btn) => {
      btn.addEventListener('click', () => { state.blRegionFilter = btn.dataset.blregion || 'all'; state.currentPage = 1; renderSubCategoryBar(); renderShelf(); });
    });
    subBar.querySelectorAll('[data-bldetail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dt = btn.dataset.bldetail;
        if (state.blDetailCats.has(dt)) state.blDetailCats.delete(dt); else state.blDetailCats.add(dt);
        state.currentPage = 1; renderSubCategoryBar(); renderShelf();
      });
    });
  }

  function renderCoverHtml(coverUrl, altTitle, rating = 0) {
    const imgInner = isSafeImageSrc(coverUrl)
      ? `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(altTitle)}" class="book-cover-img" loading="lazy" />`
      : `<div class="no-cover-placeholder"><span>${escapeHtml(altTitle ? altTitle.slice(0, 2) : '無封面')}</span></div>`;
    const ratingOverlay = rating > 0 ? `<div class="cover-rating-overlay" title="評分：${rating} 星">★ ${rating}</div>` : '';
    return `${imgInner}${ratingOverlay}`;
  }

  function renderActiveChipsAndBatchBar(entries) {
    let summaryWrap = document.getElementById('shelfSummaryWrap');
    if (!summaryWrap) {
      summaryWrap = document.createElement('div');
      summaryWrap.id = 'shelfSummaryWrap';
      summaryWrap.style.cssText = 'margin: 8px 14px 0;';
      const container = document.getElementById('shelfContainer');
      container?.parentNode?.insertBefore(summaryWrap, container);
    }
    summaryWrap.innerHTML = `
      <div id="shelfSummaryBar" style="padding: 8px 12px; border-radius: 10px; background: var(--surface); border: 1px solid var(--border); font-size: 12px; color: var(--sub); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px;">
        <span>${escapeHtml(buildShelfSummaryText(entries))}</span>
        <div style="display:flex; gap:4px; align-items:center;">
          <button type="button" id="matchIntersectionBtn" class="match-btn ${state.matchMode === 'intersection' ? 'active' : ''}" title="交集（同時符合）">∩</button>
          <button type="button" id="matchUnionBtn" class="match-btn ${state.matchMode === 'union' ? 'active' : ''}" title="聯集（符合任一）">∪</button>
        </div>
      </div>
    `;
    document.getElementById('matchIntersectionBtn')?.addEventListener('click', () => { state.matchMode = 'intersection'; renderShelf(); });
    document.getElementById('matchUnionBtn')?.addEventListener('click', () => { state.matchMode = 'union'; renderShelf(); });
  }

  function renderShelf() {
    const container = document.getElementById('shelfContainer');
    const pagBar = document.getElementById('paginationBar');
    if (!container || !pagBar) return;

    container.className = `shelf-grid view-${state.view}`;
    const entries = getFilteredEntries();
    renderActiveChipsAndBatchBar(entries);

    const totalPages = Math.max(1, Math.ceil(entries.length / state.pageSize));
    if (state.currentPage > totalPages) state.currentPage = totalPages;
    const start = (state.currentPage - 1) * state.pageSize;
    const pageItems = entries.slice(start, start + state.pageSize);
    const t = getLangDict();

    if (pageItems.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div style="font-size:36px; margin-bottom:8px;">🍃</div>
          <div style="font-weight:700; margin-bottom:4px; font-size:15px;">${escapeHtml(t.emptyTitle)}</div>
          <div style="font-size:12px; color:var(--sub);">${escapeHtml(t.emptySub)}</div>
        </div>
      `;
      pagBar.innerHTML = '';
      return;
    }

    if (state.view === 'small') {
      container.innerHTML = pageItems.map((entry) => {
        if (entry.kind === 'series') {
          const hitTitle = typeof entry.matchedCount === 'number' ? ` title="符合 ${entry.matchedCount}/${entry.totalCount} · ${escapeHtml(entry.matchedVolFull)}"` : '';
          return `
            <div class="small-card" data-series="${escapeHtml(entry.seriesName)}" data-media="${escapeHtml(entry.mediaType)}"${hitTitle}>
              <div class="cover-wrap">
                ${renderCoverHtml(entry.cover, entry.title, entry.rating)}
                <span class="badge series">${escapeHtml(typeof entry.matchedCount === 'number' ? `符合 ${entry.matchedCount}/${entry.totalCount}` : t.seriesVols(entry.members.length))}</span>
              </div>
              <div class="small-card-title">${escapeHtml(entry.title)}</div>
            </div>
          `;
        }
        const it = entry.item;
        return `<div class="small-card" data-id="${escapeHtml(it.id)}"><div class="cover-wrap">${renderCoverHtml(it.cover, it.title, it.rating)}</div><div class="small-card-title">${escapeHtml(it.title)}</div></div>`;
      }).join('');
    } else if (state.view === 'list') {
      container.innerHTML = pageItems.map((entry) => {
        if (entry.kind === 'series') {
          const sumTxt = t.seriesSummary(entry.info.owned, entry.info.pending);
          const matchBadge = typeof entry.matchedCount === 'number' ? ` · 符合 ${entry.matchedCount}/${entry.totalCount}（${entry.matchedVolShort}）` : '';
          const titleAttr = typeof entry.matchedCount === 'number' ? ` title="符合 ${entry.matchedCount}/${entry.totalCount} · ${escapeHtml(entry.matchedVolFull)}"` : '';
          return `
            <div class="list-row" data-series="${escapeHtml(entry.seriesName)}" data-media="${escapeHtml(entry.mediaType)}"${titleAttr}>
              <div class="list-thumb">${isSafeImageSrc(entry.cover) ? `<img src="${escapeHtml(entry.cover)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:6px;" />` : '系列'}</div>
              <div class="list-body">
                <div class="list-title">📚 ${escapeHtml(entry.title)}</div>
                <div class="list-sub">${escapeHtml(sumTxt + matchBadge)}</div>
              </div>
              <div class="list-right"><div>${escapeHtml(t.seriesVols(entry.members.length))}</div><div class="stars">${'★'.repeat(entry.rating || 0)}</div></div>
            </div>
          `;
        }
        const it = entry.item;
        const prog = getProgressSummaryText(it);
        return `
          <div class="list-row" data-id="${escapeHtml(it.id)}">
            <div class="list-thumb">${isSafeImageSrc(it.cover) ? `<img src="${escapeHtml(it.cover)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:6px;" />` : '無圖'}</div>
            <div class="list-body"><div class="list-title">${escapeHtml(it.title)}</div><div class="list-sub">${escapeHtml([it.author, it.volume, prog].filter(Boolean).join(' · ') || '—')}</div></div>
            <div class="list-right"><div>${escapeHtml(getStatusLabel(it.status))}</div><div class="stars">${'★'.repeat(it.rating || 0)}</div></div>
          </div>
        `;
      }).join('');
    } else {
      container.innerHTML = pageItems.map((entry) => {
        if (entry.kind === 'series') {
          const sumTxt = t.seriesSummary(entry.info.owned, entry.info.pending);
          const hasMatch = typeof entry.matchedCount === 'number';
          const matchBadge = hasMatch
            ? `<span class="mini-cat-pill perk" title="符合 ${entry.matchedCount}/${entry.totalCount} · ${escapeHtml(entry.matchedVolFull)}">符合 ${entry.matchedCount}/${entry.totalCount} · ${escapeHtml(entry.matchedVolShort)}</span>`
            : '';
          const trackHint = entry.info.lastProgressItem ? `${t.lastWatched}：${entry.info.lastProgressItem.volume || entry.info.lastProgressItem.title}` : '';
          return `
            <div class="book-card is-series" data-series="${escapeHtml(entry.seriesName)}" data-media="${escapeHtml(entry.mediaType)}">
              <div class="cover-wrap">
                ${renderCoverHtml(entry.cover, entry.title, entry.rating)}
                <span class="badge series">${escapeHtml(hasMatch ? `符合 ${entry.matchedCount}/${entry.totalCount}` : t.seriesVols(entry.members.length))}</span>
                <span class="page-pill">${escapeHtml(sumTxt)}</span>
              </div>
              <div class="book-title">${escapeHtml(entry.title)}</div>
              <div class="book-author">${escapeHtml(entry.seriesOriginalTitle || entry.author || '系列合輯')}</div>
              <div class="mini-cats">
                ${matchBadge}
                ${!hasMatch && trackHint ? `<span class="mini-cat-pill">${escapeHtml(trackHint)}</span>` : (!hasMatch ? '<span class="mini-cat-pill">系列</span>' : '')}
              </div>
              <div class="book-meta"><span class="stars">${'★'.repeat(entry.rating || 0)}${'☆'.repeat(5 - (entry.rating || 0))}</span><span class="date-txt">${escapeHtml((entry.date || '').slice(5))}</span></div>
              <div class="progress-slot"></div>
            </div>
          `;
        }
        const it = entry.item;
        const progTxt = getProgressSummaryText(it);
        const perkCount = (it.perksList || []).length;
        const cat1 = (it.categories || [])[0] ? getCategoryDisplayName(it.categories[0], state.lang) : '';
        return `
          <div class="book-card" data-id="${escapeHtml(it.id)}">
            <div class="cover-wrap">
              ${renderCoverHtml(it.cover, it.title, it.rating)}
              <span class="badge ${escapeHtml(it.status)}">${escapeHtml(getStatusLabel(it.status))}</span>
              ${progTxt ? `<span class="page-pill">${escapeHtml(progTxt)}</span>` : ''}
            </div>
            <div class="book-title">${escapeHtml(it.title)}</div>
            <div class="book-author">${escapeHtml(it.author || it.publisher || '')}</div>
            <div class="mini-cats">
              ${cat1 ? `<span class="mini-cat-pill">${escapeHtml(cat1)}</span>` : ''}
              ${perkCount > 0 ? `<span class="mini-cat-pill perk">${escapeHtml(t.perkBadge(perkCount))}</span>` : ''}
            </div>
            <div class="book-meta"><span class="stars">${'★'.repeat(it.rating || 0)}${'☆'.repeat(5 - (it.rating || 0))}</span><span class="date-txt">${escapeHtml((entry.date || '').slice(5))}</span></div>
            <div class="progress-slot"></div>
          </div>
        `;
      }).join('');
    }

    container.querySelectorAll('[data-id]').forEach((el) => {
      el.addEventListener('click', () => {
        state.returnToSeriesAfterDetail = false;
        window.VaultModals.openDetailModal(el.dataset.id);
      });
    });
    container.querySelectorAll('[data-series]').forEach((el) => {
      el.addEventListener('click', () => {
        window.VaultModals.openSeriesModal(el.dataset.series, el.dataset.media);
      });
    });

    if (totalPages > 1) {
      const buttons = [`<button type="button" class="page-btn" data-p="${state.currentPage - 1}" ${state.currentPage <= 1 ? 'disabled' : ''}>‹</button>`];
      for (let p = 1; p <= totalPages; p++) buttons.push(`<button type="button" class="page-btn ${p === state.currentPage ? 'active' : ''}" data-p="${p}">${p}</button>`);
      buttons.push(`<button type="button" class="page-btn" data-p="${state.currentPage + 1}" ${state.currentPage >= totalPages ? 'disabled' : ''}>›</button>`);
      pagBar.innerHTML = buttons.join('');
      pagBar.querySelectorAll('.page-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = Number(btn.dataset.p);
          if (p >= 1 && p <= totalPages) { state.currentPage = p; renderShelf(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
        });
      });
    } else {
      pagBar.innerHTML = '';
    }
  }

  function applyAppearance() {
    document.documentElement.lang = state.lang;
    document.body.classList.remove('font-sm', 'font-md', 'font-lg', 'font-xl');
    document.body.classList.add(`font-${state.fontSize}`);
    document.body.classList.remove('theme-white', 'theme-warm', 'theme-dark');
    if (state.theme === 'white') document.body.classList.add('theme-white');
    else if (state.theme === 'warm') document.body.classList.add('theme-warm');
    else if (state.theme === 'dark') document.body.classList.add('theme-dark');

    const t = getLangDict();
    const titleEl = document.getElementById('appTitleTxt'); if (titleEl) titleEl.textContent = t.appTitle;
    const searchInput = document.getElementById('searchInput'); if (searchInput) searchInput.placeholder = t.searchPlaceholder;
    const addFab = document.getElementById('addFab'); if (addFab) addFab.textContent = t.addBtn;
    const fontPreview = document.getElementById('fontPreviewBox'); if (fontPreview) fontPreview.textContent = t.fontPreview;

    syncFontSizeOptionsLabels();
    updateSortOptionsLabels();
    renderMediaBar();
    renderTabsBar();
    renderShelf();
    updateBackupReminderBox();
  }

  window.VaultShelfUI = {
    applyAppearance, renderMediaBar, renderTabsBar, renderSubCategoryBar, renderShelf, renderCoverHtml, updateBackupReminderBox
  };
})();
'''
