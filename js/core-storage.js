core_storage_code = '''(() => {
  'use strict';

  const {
    DB_NAME, DB_VERSION, STORE_NAME,
    CATEGORY_ALIASES, REMOVED_CATEGORY_TAGS, CATEGORY_TRANSLATIONS, I18N
  } = window.VaultTaxonomy;

  const TAG_MAP = new Map();

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isSafeImageSrc(src) {
    if (typeof src !== 'string' || !src.trim()) return false;
    const trimmed = src.trim();
    if (/^data:image\\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
      return trimmed.length < 3_500_000;
    }
    try {
      const u = new URL(trimmed, window.location.origin);
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch {
      return false;
    }
  }

  function sanitizeText(val, maxLen = 400) {
    if (typeof val !== 'string') return '';
    return val.trim().slice(0, maxLen);
  }

  function sanitizeNumber(val, min = 0, max = 1_000_000) {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function normalizeSeriesText(rawSeries) {
    return sanitizeText(rawSeries, 160).replace(/\\s+/g, ' ');
  }

  function normalizeCategory(rawCat) {
    const clean = sanitizeText(rawCat, 40);
    if (!clean) return '';
    if (REMOVED_CATEGORY_TAGS.has(clean)) return '';
    if (CATEGORY_ALIASES[clean]) return CATEGORY_ALIASES[clean];
    const lower = clean.toLowerCase();
    if (CATEGORY_ALIASES[lower]) return CATEGORY_ALIASES[lower];

    for (const item of TAG_MAP.values()) {
      if (item.canonicalName === clean || item.aliases.has(clean) || item.aliases.has(lower)) {
        return item.canonicalName;
      }
    }
    for (const [key, dict] of Object.entries(CATEGORY_TRANSLATIONS)) {
      for (const locLabel of Object.values(dict)) {
        if (String(locLabel).toLowerCase() === lower) {
          return REMOVED_CATEGORY_TAGS.has(key) ? '' : key;
        }
      }
    }
    return clean;
  }

  function normalizeCategories(cats, fallbackCat) {
    const list = [];
    if (Array.isArray(cats)) {
      cats.forEach((c) => {
        const norm = normalizeCategory(c);
        if (norm && !REMOVED_CATEGORY_TAGS.has(norm) && !list.includes(norm)) list.push(norm);
      });
    }
    if (fallbackCat) {
      const norm = normalizeCategory(fallbackCat);
      if (norm && !REMOVED_CATEGORY_TAGS.has(norm) && !list.includes(norm)) list.push(norm);
    }
    return list;
  }

  function getCategoryDisplayName(catKey, lang = 'zh-Hant') {
    const normKey = normalizeCategory(catKey);
    const entry = CATEGORY_TRANSLATIONS[normKey];
    if (entry) return entry[lang] || entry['zh-Hant'] || normKey;
    return normKey;
  }

  function normalizePerksList(rawList, legacyName, legacyPhoto, legacyFav = false) {
    const out = [];
    if (Array.isArray(rawList)) {
      rawList.slice(0, 25).forEach((p) => {
        if (!p || typeof p !== 'object') return;
        const pName = sanitizeText(p.name, 160);
        const pSrc = sanitizeText(p.source, 120);
        const pPhoto = isSafeImageSrc(p.photo) ? p.photo : '';
        const favorite = Boolean(p.favorite || p.isFavorite);
        if (pName || pSrc || pPhoto || favorite) out.push({ name: pName, source: pSrc, photo: pPhoto, favorite });
      });
    }
    if (out.length === 0 && (legacyName || legacyPhoto)) {
      out.push({
        name: sanitizeText(legacyName, 160),
        source: '',
        photo: isSafeImageSrc(legacyPhoto) ? legacyPhoto : '',
        favorite: Boolean(legacyFav)
      });
    }
    return out;
  }

  function normalizeItemRecord(raw, idx = 0) {
    if (!raw || typeof raw !== 'object') return null;
    const title = sanitizeText(raw.title, 240);
    if (!title) return null;

    const validTypes = ['book', 'movie', 'anime', 'series'];
    const mediaType = validTypes.includes(raw.mediaType) ? raw.mediaType : 'book';
    const validEditionTypes = ['main', 'reissue', 'side', 'special'];
    const editionType = validEditionTypes.includes(raw.editionType) ? raw.editionType : 'main';
    const validStatuses = ['done', 'reading', 'preorder', 'buy', 'wishlist'];
    const status = validStatuses.includes(raw.status) ? raw.status : 'done';

    const perksList = normalizePerksList(raw.perksList, raw.perks, raw.perkPhoto, raw.perkFavorite);
    const categories = normalizeCategories(raw.categories, raw.category);
    const updatedAt = Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : Date.now() - idx * 1000;

    return {
      id: sanitizeText(String(raw.id || ''), 80) || `item_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      mediaType, editionType, title,
      originalTitle: sanitizeText(raw.originalTitle, 240),
      author: sanitizeText(raw.author, 160),
      publisher: sanitizeText(raw.publisher, 160),
      series: normalizeSeriesText(raw.series),
      seriesOriginalTitle: sanitizeText(raw.seriesOriginalTitle, 240),
      volume: sanitizeText(raw.volume, 80),
      status,
      date: sanitizeText(raw.date, 30),
      currentPage: sanitizeNumber(raw.currentPage, 0, 50000),
      totalPage: sanitizeNumber(raw.totalPage, 0, 50000),
      currentEpisode: sanitizeNumber(raw.currentEpisode, 0, 10000),
      totalEpisode: sanitizeNumber(raw.totalEpisode, 0, 10000),
      acquisition: sanitizeText(raw.acquisition, 40),
      bookBorrowSource: sanitizeText(raw.bookBorrowSource, 120),
      bookPrice: sanitizeNumber(raw.bookPrice, 0, 10_000_000),
      bookPurchaseDate: sanitizeText(raw.bookPurchaseDate, 30),
      bookEdition: sanitizeText(raw.bookEdition, 60),
      bookFirstEdition: sanitizeText(raw.bookFirstEdition, 40),
      isbn: sanitizeText(raw.isbn, 40),
      movieDuration: sanitizeNumber(raw.movieDuration, 0, 5000),
      movieVenueType: sanitizeText(raw.movieVenueType, 40),
      movieTheaterName: sanitizeText(raw.movieTheaterName, 140),
      movieCost: sanitizeNumber(raw.movieCost, 0, 10_000_000),
      moviePurchaseDate: sanitizeText(raw.moviePurchaseDate, 30),
      perksList,
      perks: perksList.map((x) => x.name).filter(Boolean).join('、'),
      perkPhoto: perksList.find((x) => x.photo)?.photo || '',
      categories,
      category: categories[0] || '',
      rating: sanitizeNumber(raw.rating, 0, 5),
      review: sanitizeText(raw.review, 10000),
      cover: isSafeImageSrc(raw.cover) ? raw.cover : '',
      updatedAt
    };
  }

  const state = {
    lang: localStorage.getItem('vault_lang') || 'zh-Hant',
    theme: localStorage.getItem('vault_theme') || 'default',
    fontSize: localStorage.getItem('vault_font_size') || 'md',
    view: localStorage.getItem('vault_view') || 'large',
    sortBy: localStorage.getItem('vault_sort_by') || 'default',
    sortDir: localStorage.getItem('vault_sort_dir') || 'desc',
    pageSize: Number(localStorage.getItem('vault_page_size') || 30) || 30,
    monthlyBudget: Number(localStorage.getItem('vault_monthly_budget') || 0) || 0,
    groupSeries: localStorage.getItem('vault_group_series') !== 'false',
    customCategories: JSON.parse(localStorage.getItem('vault_custom_cats') || '[]'),
    mediaFilter: 'all',
    tabFilter: 'all',
    searchQuery: '',
    currentPage: 1,
    activeSeriesContext: null,
    returnToSeriesAfterDetail: false,
    currentDetailId: null,
    editRating: 0,
    editCoverData: '',
    editPerksList: [],
    activePerkPhotoIndex: null,
    selectedFormCategories: [],
    cropSourceData: '',
    cropRotation: 0,
    lightboxItems: [],
    lightboxIndex: -1,
    perksWallOnlyFav: false,
    selectedCategories: new Set(),
    activeFocusTab: null,
    matchMode: 'union',
    // 補齊階層篩選初始欄位
    bookMainCat: 'all',
    mangaSubCats: new Set(),
    mangaSubRating: 'all',
    mangaStatusFilter: 'all',
    blRegionFilter: 'all',
    blDetailCats: new Set(),
    mediaGenreFilter: 'all',
    mediaSourceFilter: 'all',
    enableDinoTrack: localStorage.getItem('vault_enable_dino') !== 'false',
    enableMiniMusic: localStorage.getItem('vault_enable_mini_music') !== 'false',
    dinoStyle: localStorage.getItem('vault_dino_style') || 'pixel',
    dinoCompanion: localStorage.getItem('vault_dino_companion') || 'random',
    dinoGridShare: 6,
    isTabsExpanded: false,
    isTagTreeEditMode: false
  };

  const audioState = {
    audioElement: new Audio(),
    playlist: [],
    currentIndex: -1,
    isPlaying: false,
    playMode: 'shuffle',
    currentCategory: '全部',
    customCategories: JSON.parse(localStorage.getItem('vault_custom_music_cats') || '[]'),
    tracks: []
  };

  const runtime = { db: null, musicDb: null, allItems: [], dinoTrackController: null };

  function getLangDict() { return I18N[state.lang] || I18N['zh-Hant']; }

  function showToast(msg, type = 'info') {
    const box = document.getElementById('toastBox');
    if (!box) return;
    box.textContent = msg;
    box.style.background = type === 'warning' ? 'rgba(146, 64, 14, 0.95)' : 'rgba(31, 35, 40, 0.92)';
    box.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => box.classList.remove('show'), 2200);
  }

  function fallbackCopy(text, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast(okMsg); } catch { showToast('無法自動複製，請手動選取', 'warning'); }
    document.body.removeChild(ta);
  }

  function copyToClipboard(text, successMsg) {
    const okMsg = successMsg || getLangDict().copiedToast;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(() => showToast(okMsg)).catch(() => fallbackCopy(text, okMsg));
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) { reject(new Error('IndexedDB not supported')); return; }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const database = e.target.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME, { keyPath: 'id' });
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = () => reject(req.error);
    });
  }

  function dbGetAll() {
    return new Promise((resolve, reject) => {
      if (!runtime.db) { resolve([]); return; }
      const tx = runtime.db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
  }

  function dbPut(item) {
    return new Promise((resolve, reject) => {
      if (!runtime.db) { reject(new Error('DB not ready')); return; }
      const tx = runtime.db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  function dbDelete(id) {
    return new Promise((resolve, reject) => {
      if (!runtime.db) { reject(new Error('DB not ready')); return; }
      const tx = runtime.db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async function refreshAllItems() {
    const rawList = await dbGetAll();
    runtime.allItems = rawList.map((item, idx) => normalizeItemRecord(item, idx)).filter(Boolean);
  }

  function initMusicDatabase() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('VaultMusicVaultDB', 1);
      req.onupgradeneeded = (e) => {
        const mdb = e.target.result;
        if (!mdb.objectStoreNames.contains('tracks')) {
          const store = mdb.createObjectStore('tracks', { keyPath: 'id' });
          store.createIndex('category', 'category', { unique: false });
        }
      };
      req.onsuccess = (e) => { runtime.musicDb = e.target.result; resolve(runtime.musicDb); };
      req.onerror = () => reject(req.error);
    });
  }

  async function dbSaveMusicTrack(trackRecord) {
    if (!runtime.musicDb) return;
    return new Promise((resolve, reject) => {
      const tx = runtime.musicDb.transaction('tracks', 'readwrite');
      const req = tx.objectStore('tracks').put(trackRecord);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbGetAllMusicTracks() {
    if (!runtime.musicDb) return [];
    return new Promise((resolve, reject) => {
      const tx = runtime.musicDb.transaction('tracks', 'readonly');
      const req = tx.objectStore('tracks').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbDeleteMusicTrack(id) {
    if (!runtime.musicDb) return;
    return new Promise((resolve, reject) => {
      const tx = runtime.musicDb.transaction('tracks', 'readwrite');
      const req = tx.objectStore('tracks').delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  window.VaultCore = {
    TAG_MAP, state, audioState, runtime,
    escapeHtml, isSafeImageSrc, sanitizeText, sanitizeNumber, normalizeSeriesText,
    normalizeCategory, normalizeCategories, getCategoryDisplayName, normalizePerksList, normalizeItemRecord,
    getLangDict, showToast, copyToClipboard,
    openDatabase, dbGetAll, dbPut, dbDelete, refreshAllItems,
    initMusicDatabase, dbSaveMusicTrack, dbGetAllMusicTracks, dbDeleteMusicTrack
  };
})();
'''
