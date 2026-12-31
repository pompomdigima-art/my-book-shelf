filter_engine_code = '''(() => {
  'use strict';

  const { CATEGORY_CONFIG } = window.VaultTaxonomy;
  const {
    state, runtime, normalizeSeriesText, normalizeCategory, normalizeCategories, getCategoryDisplayName, getLangDict
  } = window.VaultCore;

  const EDITION_RANK = { main: 4, reissue: 3, side: 2, special: 1 };

  function isMediaTypeVideo(t = state.mediaFilter) {
    return t === 'movie' || t === 'anime' || t === 'series';
  }

  function resetBookHierarchyFilters() {
    state.bookMainCat = 'all';
    state.mangaSubCats.clear();
    state.mangaStatusFilter = 'all';
    state.mangaSubRating = 'all';
    state.blRegionFilter = 'all';
    state.blDetailCats.clear();
  }

  function resetMediaHierarchyFilters() {
    state.mediaGenreFilter = 'all';
    state.mediaSourceFilter = 'all';
  }

  function hasActiveFilterCriteria() {
    return Boolean(
      state.searchQuery.trim() ||
      ['done', 'reading', 'preorder', 'buy', 'wishlist'].includes(state.tabFilter) ||
      state.selectedCategories.size > 0 ||
      state.bookMainCat !== 'all' ||
      state.mangaSubCats.size > 0 ||
      state.mangaStatusFilter !== 'all' ||
      state.mangaSubRating !== 'all' ||
      state.blRegionFilter !== 'all' ||
      state.blDetailCats.size > 0 ||
      state.mediaGenreFilter !== 'all' ||
      state.mediaSourceFilter !== 'all'
    );
  }

  function itemMatchesCurrentFilters(it) {
    const cats = normalizeCategories(it.categories, it.category);

    if (['done', 'reading', 'preorder', 'buy', 'wishlist'].includes(state.tabFilter)) {
      if (it.status !== state.tabFilter) return false;
    }

    if (state.selectedCategories.size > 0) {
      const selectedArr = Array.from(state.selectedCategories).map(normalizeCategory);
      const ok = state.matchMode === 'intersection'
        ? selectedArr.every((c) => cats.includes(c))
        : selectedArr.some((c) => cats.includes(c));
      if (!ok) return false;
    }

    const q = state.searchQuery.trim().toLowerCase();
    if (q) {
      const hay = [
        it.title, it.originalTitle, it.author, it.publisher,
        it.series, it.seriesOriginalTitle, it.volume, it.review, it.perks
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }

    if (state.mediaFilter === 'book' || (state.mediaFilter === 'all' && it.mediaType === 'book')) {
      if (state.bookMainCat !== 'all' && !cats.includes(state.bookMainCat)) return false;
      if (state.bookMainCat === '漫畫') {
        for (const mc of state.mangaSubCats) {
          if (!cats.includes(mc)) return false;
        }
        if (state.mangaSubCats.has('BL')) {
          if (state.mangaStatusFilter === 'ongoing' && !cats.includes('連載中')) return false;
          if (state.mangaStatusFilter === 'completed' && !cats.includes('已完結')) return false;
          if (state.mangaSubRating === 'sfw' && !cats.includes('清水')) return false;
          if (state.mangaSubRating === 'nsfw' && !cats.includes('澀澀')) return false;
          if (state.blRegionFilter !== 'all' && !cats.includes(state.blRegionFilter)) return false;
          for (const dt of state.blDetailCats) {
            if (!cats.includes(dt)) return false;
          }
        }
      }
    }

    if (isMediaTypeVideo(state.mediaFilter)) {
      if (state.mediaGenreFilter !== 'all' && !cats.includes(state.mediaGenreFilter)) return false;
      if (state.mediaSourceFilter !== 'all' && !cats.includes(state.mediaSourceFilter)) return false;
    }

    return true;
  }

  function formatMatchedVolumesText(matchedItems) {
    const labels = matchedItems.map((m) => (m.volume && m.volume.trim()) || m.title || '未標集數');
    const fullText = labels.join('、');
    if (labels.length > 4) return { short: `${labels.slice(0, 3).join('、')}…`, full: fullText };
    return { short: fullText, full: fullText };
  }

  function getMediaLabel(type) {
    const t = getLangDict();
    if (type === 'book') return t.mediaBook || '📚 書籍';
    if (type === 'movie') return t.mediaMovie || '🎬 電影';
    if (type === 'anime') return t.mediaAnime || '✨ 動漫';
    if (type === 'series') return t.mediaSeries || '📺 影集';
    return t.allMedia || '全部';
  }

  function getStatusLabel(status) {
    const t = getLangDict();
    if (status === 'reading') return t.statusReading;
    if (status === 'preorder') return t.statusPreorder;
    if (status === 'buy') return t.statusBuy;
    if (status === 'wishlist') return t.statusWishlist;
    return t.statusDone;
  }

  function getFormCategories(targetMedia = state.mediaFilter) {
    const baseList = (targetMedia === 'book' || targetMedia === 'novel' || targetMedia === 'manga')
      ? [...CATEGORY_CONFIG.bookMainCategories]
      : [...CATEGORY_CONFIG.mediaCategories, ...CATEGORY_CONFIG.adaptationTags];
    const set = new Set(baseList.map(normalizeCategory));
    (state.customCategories || []).forEach((c) => { const n = normalizeCategory(c); if (n) set.add(n); });
    return Array.from(set);
  }

  function getSeriesMembers(seriesName, mediaType) {
    const targetKey = normalizeSeriesText(seriesName).toLowerCase();
    return runtime.allItems.filter((item) => {
      if (normalizeSeriesText(item.series).toLowerCase() !== targetKey) return false;
      if (mediaType && mediaType !== 'all') {
        const isTargetBookLike = mediaType === 'novel' || mediaType === 'manga' || mediaType === 'book';
        const isItemBookLike = item.mediaType === 'novel' || item.mediaType === 'manga' || item.mediaType === 'book';
        if (isTargetBookLike && isItemBookLike) return true;
        if (item.mediaType !== mediaType) return false;
      }
      return true;
    }).sort((a, b) => {
      const va = parseFloat((a.volume || '').replace(/[^\\d.]/g, ''));
      const vb = parseFloat((b.volume || '').replace(/[^\\d.]/g, ''));
      if (!Number.isNaN(va) && !Number.isNaN(vb) && va !== vb) return va - vb;
      return String(a.volume || '').localeCompare(String(b.volume || ''), 'zh-Hant') || ((a.updatedAt || 0) - (b.updatedAt || 0));
    });
  }

  function getSeriesTrackInfo(members) {
    if (!members || members.length === 0) {
      return { owned: 0, pending: 0, lastProgressItem: null, latestItem: null, seriesOriginalTitle: '', avgRating: 0, ratedCount: 0 };
    }
    let owned = 0, pending = 0, seriesOriginalTitle = '', totalRatingSum = 0, ratedCount = 0;
    members.forEach((m) => {
      if (!seriesOriginalTitle && m.seriesOriginalTitle) seriesOriginalTitle = m.seriesOriginalTitle;
      if (m.status === 'buy' || m.status === 'preorder' || m.status === 'wishlist') pending += 1;
      else owned += 1;
      const r = Number(m.rating) || 0;
      if (r > 0) { totalRatingSum += r; ratedCount += 1; }
    });
    const avgRating = ratedCount > 0 ? Math.round(totalRatingSum / ratedCount) : 0;
    const progressCandidates = members.filter((m) => m.status === 'reading' || (m.currentPage || 0) > 0 || (m.currentEpisode || 0) > 0);
    progressCandidates.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const latestItem = [...members].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0] || members[members.length - 1];
    return { owned, pending, lastProgressItem: progressCandidates[0] || null, latestItem, seriesOriginalTitle, avgRating, ratedCount };
  }

  function getProgressSummaryText(item) {
    if (!item) return '';
    if (item.mediaType === 'book') {
      if (item.totalPage > 0) return `${item.currentPage || 0}/${item.totalPage}p`;
      return item.currentPage > 0 ? `p.${item.currentPage}` : '';
    }
    if (item.totalEpisode > 0) return `${item.currentEpisode || 0}/${item.totalEpisode}集`;
    return item.currentEpisode > 0 ? `第${item.currentEpisode}集` : '';
  }

  function parseVolumeNumber(volText) {
    if (typeof volText === 'number' && Number.isFinite(volText)) return volText;
    const m = String(volText || '').match(/(\\d+(?:\\.\\d+)?)/);
    return m ? Number(m[1]) : -1;
  }

  function pickSeriesRepresentativeItem(members) {
    if (!Array.isArray(members) || members.length === 0) return null;
    const score = (it) => [EDITION_RANK[it?.editionType] || EDITION_RANK.main, parseVolumeNumber(it?.volume), Number(it?.updatedAt) || 0];
    return [...members].sort((a, b) => {
      const sa = score(a), sb = score(b);
      for (let i = 0; i < 3; i++) if (sb[i] !== sa[i]) return sb[i] - sa[i];
      return 0;
    })[0];
  }

  function getFilteredEntries() {
    const mediaScopedItems = runtime.allItems.filter((it) => state.mediaFilter === 'all' || it.mediaType === state.mediaFilter);
    const filteringActive = hasActiveFilterCriteria();

    const seriesBuckets = new Map();
    const singles = [];

    mediaScopedItems.forEach((it) => {
      if (state.groupSeries && it.series) {
        const key = `${it.mediaType}::${normalizeSeriesText(it.series).toLowerCase()}`;
        if (!seriesBuckets.has(key)) seriesBuckets.set(key, []);
        seriesBuckets.get(key).push(it);
      } else if (!filteringActive || itemMatchesCurrentFilters(it)) {
        singles.push(it);
      }
    });

    const entries = [];
    seriesBuckets.forEach((members) => {
      const matchedMembers = filteringActive ? members.filter(itemMatchesCurrentFilters) : members;
      if (filteringActive && matchedMembers.length === 0) return;
      const info = getSeriesTrackInfo(members);
      const volSummary = filteringActive ? formatMatchedVolumesText(matchedMembers) : null;
      entries.push({
        kind: 'series',
        seriesName: members[0].series,
        seriesOriginalTitle: info.seriesOriginalTitle || '',
        mediaType: members[0].mediaType,
        members,
        matchedMembers,
        matchedIds: new Set(matchedMembers.map((m) => m.id)),
        matchedCount: filteringActive ? matchedMembers.length : null,
        totalCount: members.length,
        matchedVolShort: volSummary ? volSummary.short : '',
        matchedVolFull: volSummary ? volSummary.full : '',
        cover: members.find((m) => m.cover)?.cover || '',
        title: members[0].series,
        author: info.latestItem?.author || '',
        rating: info.avgRating,
        ratedCount: info.ratedCount,
        date: info.latestItem?.date || '',
        updatedAt: info.latestItem?.updatedAt || 0,
        info
      });
    });

    singles.forEach((it) => {
      entries.push({
        kind: 'item', item: it, title: it.title, author: it.author || '',
        rating: it.rating || 0, date: it.date || '', updatedAt: it.updatedAt || 0
      });
    });

    if (state.sortBy !== 'default') {
      const mult = state.sortDir === 'asc' ? 1 : -1;
      entries.sort((a, b) => {
        if (state.sortBy === 'rating') return ((a.rating || 0) - (b.rating || 0)) * mult;
        if (state.sortBy === 'updatedAt') return ((a.updatedAt || 0) - (b.updatedAt || 0)) * mult;
        if (state.sortBy === 'date') return String(a.date || '').localeCompare(String(b.date || '')) * mult;
        if (state.sortBy === 'title') return String(a.title || '').localeCompare(String(b.title || ''), 'zh-Hant') * mult;
        return 0;
      });
    }
    return entries;
  }

  function buildShelfSummaryText(entries) {
    const list = Array.isArray(entries) ? entries : [];
    const statusCounts = { reading: 0, done: 0, preorder: 0, buy: 0, wishlist: 0 };
    for (const entry of list) {
      let st = 'done';
      if (entry.kind === 'series') {
        const rep = pickSeriesRepresentativeItem(entry.members || entry.info?.members || []);
        st = rep?.status || entry.info?.latestItem?.status || 'done';
      } else {
        st = entry.item?.status || 'done';
      }
      if (statusCounts[st] !== undefined) statusCounts[st] += 1;
    }
    const parts = [];
    for (const key of ['reading', 'done', 'preorder', 'buy', 'wishlist']) {
      if (statusCounts[key] > 0) parts.push(`${getStatusLabel(key)} ${statusCounts[key]}`);
    }
    const scopeLabel = state.mediaFilter === 'all' ? getLangDict().allMedia : getMediaLabel(state.mediaFilter);
    const tabLabel = state.tabFilter === 'all'
      ? getLangDict().allTab
      : (['done', 'reading', 'preorder', 'buy', 'wishlist'].includes(state.tabFilter)
        ? getStatusLabel(state.tabFilter)
        : getCategoryDisplayName(state.tabFilter, state.lang));
    const heading = state.tabFilter === 'all' ? scopeLabel : `${scopeLabel} · ${tabLabel}`;
    const detail = parts.length > 0 ? `，其中${parts.join('、')}` : '';
    return `${heading} · 共 ${list.length} 筆（系列合輯以 1 筆計）${detail}`;
  }

  window.VaultFilterEngine = {
    isMediaTypeVideo, resetBookHierarchyFilters, resetMediaHierarchyFilters,
    hasActiveFilterCriteria, itemMatchesCurrentFilters, formatMatchedVolumesText,
    getMediaLabel, getStatusLabel, getFormCategories, getSeriesMembers,
    getSeriesTrackInfo, getProgressSummaryText, pickSeriesRepresentativeItem,
    getFilteredEntries, buildShelfSummaryText
  };
})();
'''
