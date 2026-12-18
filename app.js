(() => {
  'use strict';

  // =========================================================================
  // 1. 常數、多語系（繁中 / 英 / 日 / 德）與分類正規化
  // =========================================================================
  const DB_NAME = 'BookShelfVaultDB';
  const DB_VERSION = 2;
  const STORE_NAME = 'books';

  const DEFAULT_CATEGORIES = [
    '文學小說', '漫畫', '輕小說', '推理懸疑', '奇幻科幻', '心理勵志',
    '商業理財', '歷史傳記', '自然科學', '藝術設計', '生活旅遊', '工具書',
    '冒險', '耽美 (BL)', '社會寫實', '語言學習', '日文檢定', '恐怖驚悚',
    '哲學', '神怪靈異', '畫冊', '電影', '動漫', '影集', '其他'
  ];

  const CATEGORY_TRANSLATIONS = {
    '文學小說': { 'zh-Hant': '文學小說', en: 'Fiction & Literature', ja: '文芸・小説', de: 'Belletristik' },
    '漫畫': { 'zh-Hant': '漫畫', en: 'Manga & Comics', ja: 'マンガ', de: 'Manga & Comics' },
    '輕小說': { 'zh-Hant': '輕小說', en: 'Light Novels', ja: 'ライトノベル', de: 'Light Novels' },
    '推理懸疑': { 'zh-Hant': '推理懸疑', en: 'Mystery & Thriller', ja: 'ミステリー・サスペンス', de: 'Krimi & Thriller' },
    '奇幻科幻': { 'zh-Hant': '奇幻科幻', en: 'Sci-Fi & Fantasy', ja: 'SF・ファンタジー', de: 'Sci-Fi & Fantasy' },
    '心理勵志': { 'zh-Hant': '心理勵志', en: 'Psychology & Growth', ja: '心理・自己啓発', de: 'Psychologie & Wachstum' },
    '商業理財': { 'zh-Hant': '商業理財', en: 'Business & Finance', ja: 'ビジネス・マネー', de: 'Wirtschaft & Finanzen' },
    '歷史傳記': { 'zh-Hant': '歷史傳記', en: 'History & Biography', ja: '歴史・伝記', de: 'Geschichte & Biografie' },
    '自然科學': { 'zh-Hant': '自然科學', en: 'Science & Nature', ja: '自然科学', de: 'Naturwissenschaften' },
    '藝術設計': { 'zh-Hant': '藝術設計', en: 'Art & Design', ja: 'アート・デザイン', de: 'Kunst & Design' },
    '生活旅遊': { 'zh-Hant': '生活旅遊', en: 'Lifestyle & Travel', ja: 'ライフスタイル・旅行', de: 'Alltag & Reisen' },
    '工具書': { 'zh-Hant': '工具書', en: 'Reference', ja: '実用・辞典', de: 'Nachschlagewerke' },
    '冒險': { 'zh-Hant': '冒險', en: 'Adventure', ja: 'アドベンチャー', de: 'Abenteuer' },
    '耽美 (BL)': { 'zh-Hant': '耽美 (BL)', en: 'Boys Love (BL)', ja: 'BL', de: 'Boys Love (BL)' },
    '社會寫實': { 'zh-Hant': '社會寫實', en: 'Social Realism', ja: '社会派・ヒューマン', de: 'Gesellschaft & Realismus' },
    '語言學習': { 'zh-Hant': '語言學習', en: 'Language Learning', ja: '語学学習', de: 'Sprachen lernen' },
    '日文檢定': { 'zh-Hant': '日文檢定', en: 'JLPT Prep', ja: '日本語能力試験', de: 'JLPT-Vorbereitung' },
    '恐怖驚悚': { 'zh-Hant': '恐怖驚悚', en: 'Horror', ja: 'ホラー', de: 'Horror' },
    '哲學': { 'zh-Hant': '哲學', en: 'Philosophy', ja: '哲学', de: 'Philosophie' },
    '神怪靈異': { 'zh-Hant': '神怪靈異', en: 'Supernatural & Folklore', ja: '怪異・オカルト', de: 'Übernatürliches & Folklore' },
    '畫冊': { 'zh-Hant': '畫冊', en: 'Artbooks', ja: '画集・イラスト集', de: 'Artbooks' },
    '電影': { 'zh-Hant': '電影', en: 'Movies', ja: '映画', de: 'Filme' },
    '動漫': { 'zh-Hant': '動漫', en: 'Anime', ja: 'アニメ', de: 'Anime' },
    '影集': { 'zh-Hant': '影集', en: 'TV Series', ja: 'ドラマ・シリーズ', de: 'Serien' },
    '其他': { 'zh-Hant': '其他', en: 'Other', ja: 'その他', de: 'Sonstiges' }
  };

  const FONT_SIZE_LABELS = {
    sm: { 'zh-Hant': '小', en: 'Small', ja: '小', de: 'Klein' },
    md: { 'zh-Hant': '中', en: 'Medium', ja: '中', de: 'Mittel' },
    lg: { 'zh-Hant': '大', en: 'Large', ja: '大', de: 'Groß' },
    xl: { 'zh-Hant': '特大', en: 'Extra Large', ja: '特大', de: 'Sehr groß' }
  };

  const I18N = {
    'zh-Hant': {
      appTitle: '閱讀與影音收藏庫',
      searchPlaceholder: '搜尋書名、原文名、作者、出版社、系列、心得或特典...',
      allMedia: '全部',
      mediaBook: '📚 書籍',
      mediaMovie: '🎬 電影',
      mediaAnime: '✨ 動漫',
      mediaSeries: '📺 影集',
      allTab: '全部',
      statusDone: '已完成 / 已看完',
      statusReading: '進行中 / 追番中',
      statusPreorder: '待進貨 / 預購中',
      statusBuy: '待搶購 / 想買',
      statusWishlist: '待看清單',
      sortDefault: '預設順序',
      sortUpdated: '最近更新',
      sortDate: '完成/日期',
      sortRating: '評分高低',
      sortTitle: '書名/片名',
      scanBtn: '📷 掃碼',
      batchBtn: '🖼️ 相簿加',
      addBtn: '＋ 新增',
      emptyTitle: '目前沒有符合條件的收藏',
      emptySub: '試著切換分類、清除搜尋，或點右下角新增第一筆紀錄吧！',
      backToSeries: '← 回系列',
      cloneNext: '📄 建下一筆',
      editBtn: '✏️ 編輯',
      copyBtn: '複製',
      copiedToast: '已複製到剪貼簿',
      savedToast: '已儲存',
      deletedToast: '已刪除',
      shoppingEmpty: '目前沒有「待搶購 / 想買」或「待進貨 / 預購中」的書籍項目',
      shoppingCopied: '已複製購書清單！',
      noReview: '尚未填寫心得筆記。',
      seriesVols: (n) => `${n} 集`,
      seriesSummary: (owned, pending) => pending > 0 ? `已收 ${owned} · ${pending} 待購/預購` : `已收 ${owned} 集`,
      lastWatched: '最近進度',
      latestItem: '最新一筆',
      perkBadge: (n) => `🎁 ${n}`,
      fontPreview: '字體預覽：閱讀是一場跨越時空的溫柔對話（v2.8）。',
      backupWarn: (days) => days === null
        ? '尚未匯出過 JSON 備份，建議定期匯出備份以免瀏覽器清除資料。'
        : `距離上次匯出 JSON 備份已過 ${days} 天，建議趁現在備份一份。`
    },
    'en': {
      appTitle: 'Media & Book Vault',
      searchPlaceholder: 'Search title, original title, author, publisher, series, notes, perks...',
      allMedia: 'All',
      mediaBook: '📚 Books',
      mediaMovie: '🎬 Movies',
      mediaAnime: '✨ Anime',
      mediaSeries: '📺 Series',
      allTab: 'All',
      statusDone: 'Completed',
      statusReading: 'In Progress',
      statusPreorder: 'Pre-ordered',
      statusBuy: 'To Buy',
      statusWishlist: 'Watchlist',
      sortDefault: 'Default',
      sortUpdated: 'Updated',
      sortDate: 'Date',
      sortRating: 'Rating',
      sortTitle: 'Title',
      scanBtn: '📷 Scan',
      batchBtn: '🖼️ Batch',
      addBtn: '＋ Add',
      emptyTitle: 'No matching items found',
      emptySub: 'Try another filter or search term, or add your first item!',
      backToSeries: '← Series',
      cloneNext: '📄 Next',
      editBtn: '✏️ Edit',
      copyBtn: 'Copy',
      copiedToast: 'Copied to clipboard',
      savedToast: 'Saved',
      deletedToast: 'Deleted',
      shoppingEmpty: 'No items in To Buy or Pre-ordered books.',
      shoppingCopied: 'Shopping list copied!',
      noReview: 'No review notes yet.',
      seriesVols: (n) => `${n} items`,
      seriesSummary: (owned, pending) => pending > 0 ? `Owned ${owned} · ${pending} pending` : `Owned ${owned}`,
      lastWatched: 'Last Progress',
      latestItem: 'Latest',
      perkBadge: (n) => `🎁 ${n}`,
      fontPreview: 'Font preview: Reading is a quiet conversation across time (v2.8).',
      backupWarn: (days) => days === null
        ? 'No JSON backup exported yet. Export periodically to protect your library.'
        : `It has been ${days} days since your last JSON backup.`
    },
    'ja': {
      appTitle: '読書・映像コレクション庫',
      searchPlaceholder: 'タイトル、原題、著者、出版社、シリーズ、感想、特典を検索...',
      allMedia: 'すべて',
      mediaBook: '📚 書籍',
      mediaMovie: '🎬 映画',
      mediaAnime: '✨ アニメ',
      mediaSeries: '📺 ドラマ',
      allTab: 'すべて',
      statusDone: '完了・視聴済',
      statusReading: '進行中・視聴中',
      statusPreorder: '予約・入荷待ち',
      statusBuy: '購入予定',
      statusWishlist: '気になるリスト',
      sortDefault: 'デフォルト',
      sortUpdated: '更新順',
      sortDate: '日付順',
      sortRating: '評価順',
      sortTitle: 'タイトル順',
      scanBtn: '📷 スキャン',
      batchBtn: '🖼️ 一括追加',
      addBtn: '＋ 追加',
      emptyTitle: '該当するアイテムがありません',
      emptySub: '条件を変えるか、右下のボタンから最初の1件を追加しましょう！',
      backToSeries: '← シリーズへ',
      cloneNext: '📄 次巻を作成',
      editBtn: '✏️ 編集',
      copyBtn: 'コピー',
      copiedToast: 'クリップボードにコピーしました',
      savedToast: '保存しました',
      deletedToast: '削除しました',
      shoppingEmpty: '「購入予定」または「予約・入荷待ち」の書籍はありません',
      shoppingCopied: '購入リストをコピーしました！',
      noReview: '感想・メモはまだありません。',
      seriesVols: (n) => `${n}件`,
      seriesSummary: (owned, pending) => pending > 0 ? `所持${owned}・未購入${pending}` : `所持${owned}`,
      lastWatched: '最新進捗',
      latestItem: '最新更新',
      perkBadge: (n) => `🎁 ${n}`,
      fontPreview: 'フォントプレビュー：読書は時空を超えた静かな対話です（v2.8）。',
      backupWarn: (days) => days === null
        ? 'JSONバックアップがまだありません。定期的な書き出しをおすすめします。'
        : `前回のJSONバックアップから ${days} 日が経過しています。`
    },
    'de': {
      appTitle: 'Medien- & Bucharchiv',
      searchPlaceholder: 'Titel, Originaltitel, Autor, Verlag, Reihe, Notizen, Extras suchen...',
      allMedia: 'Alle',
      mediaBook: '📚 Bücher',
      mediaMovie: '🎬 Filme',
      mediaAnime: '✨ Anime',
      mediaSeries: '📺 Serien',
      allTab: 'Alle',
      statusDone: 'Abgeschlossen',
      statusReading: 'Laufend',
      statusPreorder: 'Vorbestellt',
      statusBuy: 'Kaufen',
      statusWishlist: 'Merkliste',
      sortDefault: 'Standard',
      sortUpdated: 'Aktualisiert',
      sortDate: 'Datum',
      sortRating: 'Bewertung',
      sortTitle: 'Titel',
      scanBtn: '📷 Scan',
      batchBtn: '🖼️ Stapel',
      addBtn: '＋ Neu',
      emptyTitle: 'Keine passenden Einträge',
      emptySub: 'Filter anpassen oder unten rechts den ersten Eintrag anlegen!',
      backToSeries: '← Reihe',
      cloneNext: '📄 Nächster',
      editBtn: '✏️ Bearbeiten',
      copyBtn: 'Kopieren',
      copiedToast: 'In die Zwischenablage kopiert',
      savedToast: 'Gespeichert',
      deletedToast: 'Gelöscht',
      shoppingEmpty: 'Keine Bücher auf der Kauf- oder Vorbestellliste.',
      shoppingCopied: 'Einkaufsliste kopiert!',
      noReview: 'Noch keine Notizen vorhanden.',
      seriesVols: (n) => `${n} Teile`,
      seriesSummary: (owned, pending) => pending > 0 ? `${owned} Besitz · ${pending} Offen` : `${owned} Besitz`,
      lastWatched: 'Letzter Stand',
      latestItem: 'Aktuell',
      perkBadge: (n) => `🎁 ${n}`,
      fontPreview: 'Schriftvorschau: Lesen ist ein Gespräch über Zeiten hinweg (v2.8).',
      backupWarn: (days) => days === null
        ? 'Noch kein JSON-Backup erstellt. Bitte regelmäßig exportieren.'
        : `Letztes JSON-Backup vor ${days} Tagen.`
    }
  };

  const CATEGORY_SYNONYMS = {
    '未分類': '其他',
    'uncategorized': '其他',
    '文学': '文學小說',
    '推理': '推理懸疑',
    '懸疑': '推理懸疑',
    '科幻': '奇幻科幻',
    '奇幻': '奇幻科幻',
    '心理成長': '心理勵志',
    '勵志': '心理勵志',
    '商業': '商業理財',
    '理財': '商業理財',
    '歷史': '歷史傳記',
    '傳記': '歷史傳記',
    '藝術': '藝術設計',
    '設計': '藝術設計',
    '旅遊': '生活旅遊',
    '生活': '生活旅遊'
  };

  const MAX_IMPORT_ITEMS = 5000;
  const MAX_IMAGE_PX = 960;
  const MAX_THUMB_PX = 640;

  // =========================================================================
  // 2. 資安與防呆工具函式
  // =========================================================================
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
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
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

  function normalizeSeriesKey(rawSeries) {
    return sanitizeText(rawSeries, 160).replace(/\s+/g, ' ');
  }

  function normalizeCategory(rawCat) {
    const clean = sanitizeText(rawCat, 40);
    if (!clean) return '';
    if (CATEGORY_SYNONYMS[clean]) return CATEGORY_SYNONYMS[clean];

    const lower = clean.toLowerCase();
    if (CATEGORY_SYNONYMS[lower]) return CATEGORY_SYNONYMS[lower];

    for (const [key, dict] of Object.entries(CATEGORY_TRANSLATIONS)) {
      for (const locLabel of Object.values(dict)) {
        if (String(locLabel).toLowerCase() === lower) {
          return key;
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
        if (norm && !list.includes(norm)) list.push(norm);
      });
    }
    if (fallbackCat) {
      const norm = normalizeCategory(fallbackCat);
      if (norm && !list.includes(norm)) list.push(norm);
    }
    return list;
  }

  function getCategoryDisplayName(catKey, lang = state.lang) {
    const normKey = normalizeCategory(catKey);
    const entry = CATEGORY_TRANSLATIONS[normKey];
    if (entry) {
      return entry[lang] || entry['zh-Hant'] || normKey;
    }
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
        if (pName || pSrc || pPhoto || favorite) {
          out.push({ name: pName, source: pSrc, photo: pPhoto, favorite });
        }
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

    const validStatuses = ['done', 'reading', 'preorder', 'buy', 'wishlist'];
    const status = validStatuses.includes(raw.status) ? raw.status : 'done';

    const perksList = normalizePerksList(raw.perksList, raw.perks, raw.perkPhoto, raw.perkFavorite);
    const categories = normalizeCategories(raw.categories, raw.category);
    const updatedAt = Number.isFinite(Number(raw.updatedAt))
      ? Number(raw.updatedAt)
      : Date.now() - idx * 1000;

    return {
      id: sanitizeText(String(raw.id || ''), 80) || `item_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      mediaType,
      title,
      originalTitle: sanitizeText(raw.originalTitle, 240),
      author: sanitizeText(raw.author, 160),
      publisher: sanitizeText(raw.publisher, 160),
      series: normalizeSeriesKey(raw.series),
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

  function showToast(msg) {
    const box = document.getElementById('toastBox');
    if (!box) return;
    box.textContent = msg;
    box.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => box.classList.remove('show'), 2200);
  }

  function copyToClipboard(text, successMsg) {
    const t = getLangDict();
    const okMsg = successMsg || t.copiedToast;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(() => showToast(okMsg)).catch(() => fallbackCopy(text, okMsg));
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function fallbackCopy(text, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(okMsg);
    } catch {
      showToast('無法自動複製，請手動選取');
    }
    document.body.removeChild(ta);
  }

  // =========================================================================
  // 3. IndexedDB 與狀態管理
  // =========================================================================
  let db = null;
  let allItems = [];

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
    perksWallOnlyFav: false
  };

  function getLangDict() {
    return I18N[state.lang] || I18N['zh-Hant'];
  }

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB not supported'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const database = e.target.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = () => reject(req.error);
    });
  }

  function dbGetAll() {
    return new Promise((resolve, reject) => {
      if (!db) { resolve([]); return; }
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
  }

  function dbPut(item) {
    return new Promise((resolve, reject) => {
      if (!db) { reject(new Error('DB not ready')); return; }
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  function dbDelete(id) {
    return new Promise((resolve, reject) => {
      if (!db) { reject(new Error('DB not ready')); return; }
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async function refreshAllItems() {
    const rawList = await dbGetAll();
    allItems = rawList
      .map((item, idx) => normalizeItemRecord(item, idx))
      .filter(Boolean);
  }

  // =========================================================================
  // 4. 主題、字級、多語系、系列原文名欄位與備份提醒
  // =========================================================================
  function ensureSeriesOriginalTitleField() {
    const seriesInput = document.getElementById('fSeries');
    if (!seriesInput || document.getElementById('fSeriesOriginalTitle')) return;

    const wrap = document.createElement('div');
    wrap.style.marginTop = '8px';
    wrap.innerHTML = `
      <label for="fSeriesOriginalTitle" style="display:block; font-size:12px; color:var(--sub); margin-bottom:4px;">系列原文名（選填）</label>
      <input type="text" id="fSeriesOriginalTitle" placeholder="例：葬送のフリーレン、薬屋のひとりごと" />
    `;
    seriesInput.insertAdjacentElement('afterend', wrap);
  }

  function syncFontSizeOptionsLabels() {
    const fontSelect = document.getElementById('fontSizeSelect');
    if (!fontSelect) return;
    Array.from(fontSelect.options).forEach((opt) => {
      const map = FONT_SIZE_LABELS[opt.value];
      if (map) {
        opt.textContent = map[state.lang] || map['zh-Hant'] || opt.value;
      }
    });
    fontSelect.value = state.fontSize;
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
    const titleEl = document.getElementById('appTitleTxt');
    if (titleEl) titleEl.textContent = t.appTitle;

    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.placeholder = t.searchPlaceholder;

    const scanFab = document.getElementById('scanFab');
    const batchPhotoFab = document.getElementById('batchPhotoFab');
    const addFab = document.getElementById('addFab');
    if (scanFab) scanFab.textContent = t.scanBtn;
    if (batchPhotoFab) batchPhotoFab.textContent = t.batchBtn;
    if (addFab) addFab.textContent = t.addBtn;

    const backBtn = document.getElementById('backToSeriesBtn');
    const cloneBtn = document.getElementById('cloneNextBtn');
    const editBtn = document.getElementById('editFromDetailBtn');
    if (backBtn) backBtn.textContent = t.backToSeries;
    if (cloneBtn) cloneBtn.textContent = t.cloneNext;
    if (editBtn) editBtn.textContent = t.editBtn;

    const fontPreview = document.getElementById('fontPreviewBox');
    if (fontPreview) fontPreview.textContent = t.fontPreview;

    syncFontSizeOptionsLabels();
    updateSortOptionsLabels();
    renderMediaBar();
    renderTabsBar();
    renderShelf();
    updateBackupReminderBox();
  }

  function updateSortOptionsLabels() {
    const t = getLangDict();
    const sel = document.getElementById('sortSelect');
    if (!sel) return;
    const map = {
      default: t.sortDefault,
      updatedAt: t.sortUpdated,
      date: t.sortDate,
      rating: t.sortRating,
      title: t.sortTitle
    };
    Array.from(sel.options).forEach((opt) => {
      if (map[opt.value]) opt.textContent = map[opt.value];
    });
    sel.value = state.sortBy;

    const dirBtn = document.getElementById('sortDirBtn');
    if (dirBtn) {
      dirBtn.disabled = state.sortBy === 'default';
      dirBtn.textContent = state.sortDir === 'asc' ? '↑' : '↓';
    }
  }

  function getDaysSinceLastBackup() {
    const ts = Number(localStorage.getItem('vault_last_backup_at') || 0);
    if (!ts) return null;
    return Math.max(0, Math.floor((Date.now() - ts) / 86_400_000));
  }

  function updateBackupReminderBox() {
    const box = document.getElementById('backupReminderBox');
    if (!box) return;
    const days = getDaysSinceLastBackup();
    const t = getLangDict();
    if (days === null || days >= 14) {
      box.style.display = 'block';
      box.textContent = t.backupWarn(days);
    } else {
      box.style.display = 'none';
    }
  }

  // =========================================================================
  // 5. 小恐龍天氣跑道（悠閒慢走 + 偶爾停頓張望 + 立體比例 + 樹木與飛鳥）
  // =========================================================================
  const dinoState = {
    y: 0,
    vy: 0,
    ducking: false,
    frame: 0,
    walkClock: 0,
    groundOffset: 0,
    sceneryOffset: 0,
    pauseRemaining: 0,
    pauseCooldown: 240,
    weatherMode: 'day',
    tempText: '--°',
    cityText: ''
  };

  function classifyWeatherMode(code, isDay, temp) {
    if (typeof code === 'number') {
      if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
      if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) return 'rain';
    }
    const hour = new Date().getHours();
    if ((hour >= 17 && hour <= 19) || isDay === 0) {
      if (hour >= 17 && hour <= 18) return 'dusk';
      return 'night';
    }
    if (typeof temp === 'number' && temp <= 4) return 'snow';
    return 'day';
  }

  async function fetchWeatherByLocation(forceToast = false) {
    const badge = document.getElementById('weatherBadge');
    const detail = document.getElementById('weatherDetailTxt');
    if (!('geolocation' in navigator)) {
      if (detail) detail.textContent = '此裝置不支援定位，使用預設跑道情境';
      return;
    }
    if (detail) detail.textContent = '正在取得定位與天氣...';

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = Number(pos.coords.latitude.toFixed(4));
          const lon = Number(pos.coords.longitude.toFixed(4));
          const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,weather_code,is_day&timezone=auto`;
          const controller = new AbortController();
          const tid = setTimeout(() => controller.abort(), 7000);
          const res = await fetch(url, { signal: controller.signal });
          clearTimeout(tid);
          if (!res.ok) throw new Error('Weather API failed');
          const data = await res.json();
          const cur = data && data.current ? data.current : {};
          const temp = typeof cur.temperature_2m === 'number' ? Math.round(cur.temperature_2m) : null;
          const code = cur.weather_code;
          const isDay = cur.is_day;

          dinoState.weatherMode = classifyWeatherMode(code, isDay, temp);
          dinoState.tempText = temp !== null ? `${temp}°` : '--°';
          dinoState.cityText = `${lat}, ${lon}`;

          if (badge) badge.textContent = `${dinoState.weatherMode.toUpperCase()} · ${dinoState.tempText}`;
          if (detail) detail.textContent = `目前模式：${dinoState.weatherMode}（${dinoState.tempText}，座標 ${dinoState.cityText}）`;
          if (forceToast) showToast(`已更新天氣跑道：${dinoState.tempText}`);
        } catch {
          if (detail) detail.textContent = '無法取得即時天氣，維持目前跑道模式';
          if (forceToast) showToast('天氣查詢逾時，稍後再試');
        }
      },
      () => {
        if (detail) detail.textContent = '未取得定位權限，可點「點擊跑道」互動或使用預設天氣';
        if (forceToast) showToast('請允許瀏覽器定位權限');
      },
      { timeout: 6000, maximumAge: 600_000 }
    );
  }

  function drawSceneryTree(ctx, x, groundY, scale, trunkColor, foliageColor) {
    const trunkW = Math.max(2, Math.round(2.6 * scale));
    const trunkH = Math.max(5, Math.round(6.5 * scale));
    const crownR = Math.max(4, Math.round(5.5 * scale));

    ctx.fillStyle = trunkColor;
    ctx.fillRect(Math.round(x - trunkW / 2), groundY - trunkH, trunkW, trunkH);

    ctx.fillStyle = foliageColor;
    ctx.beginPath();
    ctx.arc(Math.round(x), groundY - trunkH - crownR + 1, crownR, 0, Math.PI * 2);
    ctx.arc(Math.round(x - crownR * 0.65), groundY - trunkH - crownR * 0.45 + 1, crownR * 0.72, 0, Math.PI * 2);
    ctx.arc(Math.round(x + crownR * 0.65), groundY - trunkH - crownR * 0.45 + 1, crownR * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFlyingBird(ctx, x, y, wingPhase, birdColor) {
    const bx = Math.round(x);
    const by = Math.round(y);
    const lift = wingPhase % 2 === 0 ? -1.8 : 1;

    ctx.strokeStyle = birdColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bx - 3.5, by + lift);
    ctx.quadraticCurveTo(bx - 1.5, by - 0.8, bx, by);
    ctx.quadraticCurveTo(bx + 1.5, by - 0.8, bx + 3.5, by + lift);
    ctx.stroke();
  }

  function drawLeisureDino(ctx, dx, groundY, yOffset, walkClock, isPaused, isLookingUp, fgColor, bgSkyColor) {
    const isAirborne = yOffset > 0;
    const baseFootY = groundY - yOffset;
    ctx.fillStyle = fgColor;

    // 挺拔站立比例（不壓扁）：頸部＋頭部＋軀幹＋尾巴＋雙腿
    const headY = baseFootY - 21 + (isLookingUp ? -1.2 : 0);
    const neckY = baseFootY - 15;
    const bodyY = baseFootY - 12;

    // 尾巴與前肢
    ctx.fillRect(dx, bodyY + 1, 3, 4);
    ctx.fillRect(dx + 2, bodyY + 2.5, 2, 2.5);
    ctx.fillRect(dx + 10.5, bodyY + 4, 2, 2.5);

    // 軀幹與頸部、頭部
    ctx.fillRect(dx + 3, bodyY, 7.5, 7.5);
    ctx.fillRect(dx + 7, neckY, 4, 4);
    ctx.fillRect(dx + 7, headY, 7.5, 6.5);
    ctx.fillRect(dx + 10.5, headY + 2.5, 4.5, 2.5);

    // 眼睛
    ctx.fillStyle = bgSkyColor;
    ctx.fillRect(dx + 11.5, headY + 1.2, 1.5, 1.5);

    // 雙腿（悠閒慢步；停頓時雙腳並攏站穩）
    ctx.fillStyle = fgColor;
    if (isAirborne || isPaused) {
      ctx.fillRect(dx + 4, bodyY + 7.5, 2.3, 4.5);
      ctx.fillRect(dx + 7.8, bodyY + 7.5, 2.3, 4.5);
    } else {
      const legPhase = Math.floor(walkClock / 18) % 2;
      if (legPhase === 0) {
        ctx.fillRect(dx + 4, bodyY + 7.5, 2.3, 4.5);
        ctx.fillRect(dx + 7.8, bodyY + 7.5, 2.3, 2.8);
      } else {
        ctx.fillRect(dx + 4, bodyY + 7.5, 2.3, 2.8);
        ctx.fillRect(dx + 7.8, bodyY + 7.5, 2.3, 4.5);
      }
    }
  }

  function startDinoLoop() {
    const canvas = document.getElementById('dinoCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function tick() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || 220;
      const cssH = canvas.clientHeight || 44;
      const targetW = Math.max(120, Math.round(cssW * dpr));
      const targetH = Math.max(36, Math.round(cssH * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const w = cssW;
      const h = cssH;
      const groundY = h - 5;

      let skyTop = '#e8f5ff';
      let skyBot = '#ffffff';
      let fgColor = '#2f6f5e';
      let treeTrunk = '#7c583a';
      let treeFoliage = '#66a182';
      let birdColor = '#475569';

      if (dinoState.weatherMode === 'dusk') {
        skyTop = '#fde68a';
        skyBot = '#fed7aa';
        fgColor = '#7c2d12';
        treeTrunk = '#5c3a21';
        treeFoliage = '#c26d4a';
        birdColor = '#7c2d12';
      } else if (dinoState.weatherMode === 'night') {
        skyTop = '#0f172a';
        skyBot = '#1e293b';
        fgColor = '#86efac';
        treeTrunk = '#334155';
        treeFoliage = '#1e4d3b';
        birdColor = '#cbd5e1';
      } else if (dinoState.weatherMode === 'rain') {
        skyTop = '#cbd5e1';
        skyBot = '#e2e8f0';
        fgColor = '#1e3a8a';
        treeTrunk = '#475569';
        treeFoliage = '#4b7968';
        birdColor = '#334155';
      } else if (dinoState.weatherMode === 'snow') {
        skyTop = '#f1f5f9';
        skyBot = '#ffffff';
        fgColor = '#0369a1';
        treeTrunk = '#64748b';
        treeFoliage = '#94a3b8';
        birdColor = '#475569';
      }

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, skyTop);
      grad.addColorStop(1, skyBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      dinoState.frame += 1;

      // 悠閒慢走：偶爾停頓張望，不衝刺
      if (dinoState.y === 0) {
        if (dinoState.pauseRemaining > 0) {
          dinoState.pauseRemaining -= 1;
        } else {
          dinoState.pauseCooldown -= 1;
          if (dinoState.pauseCooldown <= 0) {
            dinoState.pauseRemaining = 55;
            dinoState.pauseCooldown = 260 + (dinoState.frame % 140);
          }
        }
      }

      const isPaused = dinoState.y === 0 && dinoState.pauseRemaining > 0;
      const moveSpeed = isPaused ? 0 : 0.36;

      if (!isPaused) {
        dinoState.walkClock += 1;
      }
      dinoState.groundOffset = (dinoState.groundOffset + moveSpeed) % 16;
      dinoState.sceneryOffset = (dinoState.sceneryOffset + moveSpeed * 0.45) % 240;

      // 背景樹木
      const treeSpan = 240;
      for (let base = -treeSpan; base <= w + treeSpan; base += treeSpan) {
        drawSceneryTree(ctx, base - dinoState.sceneryOffset + 54, groundY, 0.82, treeTrunk, treeFoliage);
        drawSceneryTree(ctx, base - dinoState.sceneryOffset + 128, groundY, 1.0, treeTrunk, treeFoliage);
        drawSceneryTree(ctx, base - dinoState.sceneryOffset + 198, groundY, 0.76, treeTrunk, treeFoliage);
      }

      // 天空飛鳥
      const wingPhase = Math.floor(dinoState.frame / 22);
      const bird1X = ((w + 24) - ((dinoState.frame * 0.22) % (w + 48)));
      const bird1Y = 9 + Math.sin(dinoState.frame * 0.02) * 2;
      drawFlyingBird(ctx, bird1X, bird1Y, wingPhase, birdColor);

      const bird2X = ((w + 64) - ((dinoState.frame * 0.18 + 90) % (w + 96)));
      const bird2Y = 14 + Math.cos(dinoState.frame * 0.018) * 1.8;
      drawFlyingBird(ctx, bird2X, bird2Y, wingPhase + 1, birdColor);

      // 地面線與草點
      ctx.strokeStyle = fgColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      for (let x = -dinoState.groundOffset; x < w; x += 16) {
        ctx.fillStyle = fgColor;
        ctx.fillRect(x, groundY + 1.5, 3.5, 1.2);
      }

      // 雨雪特效
      if (dinoState.weatherMode === 'rain') {
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.4)';
        for (let i = 0; i < 10; i++) {
          const rx = ((i * 29 + dinoState.frame * 0.85) % (w - 10)) + 5;
          const ry = ((i * 11 + dinoState.frame * 0.75) % (groundY - 4));
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 1, ry + 3);
          ctx.stroke();
        }
      } else if (dinoState.weatherMode === 'snow') {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.5)';
        for (let i = 0; i < 10; i++) {
          const sx = ((i * 31 + Math.sin(dinoState.frame * 0.02 + i) * 2.5) % (w - 10)) + 5;
          const sy = ((i * 9 + dinoState.frame * 0.28) % (groundY - 3));
          ctx.fillRect(sx, sy, 2.2, 2.2);
        }
      }

      // 跳躍物理
      if (dinoState.y > 0 || dinoState.vy !== 0) {
        dinoState.y += dinoState.vy;
        dinoState.vy -= 0.28;
        if (dinoState.y <= 0) {
          dinoState.y = 0;
          dinoState.vy = 0;
        }
      }

      const isLookingUp = isPaused && (dinoState.pauseRemaining % 36 < 18);
      drawLeisureDino(ctx, 18, groundY, dinoState.y, dinoState.walkClock, isPaused, isLookingUp, fgColor, skyBot);

      ctx.restore();
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  // =========================================================================
  // 6. 篩選、排序、分頁與系列追更統計
  // =========================================================================
  function getMediaLabel(type) {
    const t = getLangDict();
    if (type === 'book') return t.mediaBook;
    if (type === 'movie') return t.mediaMovie;
    if (type === 'anime') return t.mediaAnime;
    if (type === 'series') return t.mediaSeries;
    return t.allMedia;
  }

  function getStatusLabel(status) {
    const t = getLangDict();
    if (status === 'reading') return t.statusReading;
    if (status === 'preorder') return t.statusPreorder;
    if (status === 'buy') return t.statusBuy;
    if (status === 'wishlist') return t.statusWishlist;
    return t.statusDone;
  }

  function getAllCategories() {
    const set = new Set(DEFAULT_CATEGORIES.map(normalizeCategory));
    (state.customCategories || []).forEach((c) => {
      const n = normalizeCategory(c);
      if (n) set.add(n);
    });
    allItems.forEach((item) => {
      (item.categories || []).forEach((c) => {
        const n = normalizeCategory(c);
        if (n) set.add(n);
      });
    });
    return Array.from(set);
  }

  function getSeriesMembers(seriesName, mediaType) {
    const targetKey = normalizeSeriesKey(seriesName).toLowerCase();
    return allItems.filter((item) => {
      if (normalizeSeriesKey(item.series).toLowerCase() !== targetKey) return false;
      if (mediaType && mediaType !== 'all' && item.mediaType !== mediaType) return false;
      return true;
    }).sort((a, b) => {
      const va = parseFloat((a.volume || '').replace(/[^\d.]/g, ''));
      const vb = parseFloat((b.volume || '').replace(/[^\d.]/g, ''));
      if (!Number.isNaN(va) && !Number.isNaN(vb) && va !== vb) return va - vb;
      return String(a.volume || '').localeCompare(String(b.volume || ''), 'zh-Hant') || ((a.updatedAt || 0) - (b.updatedAt || 0));
    });
  }

  function getSeriesTrackInfo(members) {
    if (!members || members.length === 0) {
      return { owned: 0, pending: 0, lastProgressItem: null, latestItem: null, seriesOriginalTitle: '' };
    }
    let owned = 0;
    let pending = 0;
    let seriesOriginalTitle = '';

    members.forEach((m) => {
      if (!seriesOriginalTitle && m.seriesOriginalTitle) seriesOriginalTitle = m.seriesOriginalTitle;
      if (m.status === 'buy' || m.status === 'preorder' || m.status === 'wishlist') pending += 1;
      else owned += 1;
    });

    const progressCandidates = members.filter((m) =>
      m.status === 'reading' || (m.currentPage || 0) > 0 || (m.currentEpisode || 0) > 0
    );
    progressCandidates.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const lastProgressItem = progressCandidates[0] || null;

    const sortedByUpdate = [...members].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const latestItem = sortedByUpdate[0] || members[members.length - 1];

    return { owned, pending, lastProgressItem, latestItem, seriesOriginalTitle };
  }

  function getProgressSummaryText(item) {
    if (!item) return '';
    if (item.mediaType === 'book') {
      if (item.totalPage > 0) return `${item.currentPage || 0}/${item.totalPage}p`;
      if (item.currentPage > 0) return `p.${item.currentPage}`;
      return '';
    }
    if (item.totalEpisode > 0) return `${item.currentEpisode || 0}/${item.totalEpisode}集`;
    if (item.currentEpisode > 0) return `第${item.currentEpisode}集`;
    return '';
  }

  function matchesTab(item, tab) {
    if (tab === 'all') return true;
    if (['done', 'reading', 'preorder', 'buy', 'wishlist'].includes(tab)) {
      return item.status === tab;
    }
    const normTab = normalizeCategory(tab);
    const cats = normalizeCategories(item.categories, item.category);
    return cats.includes(normTab);
  }

  function matchesSearch(item, q) {
    if (!q) return true;
    const hay = [
      item.title,
      item.originalTitle,
      item.author,
      item.publisher,
      item.series,
      item.seriesOriginalTitle,
      item.volume,
      item.isbn,
      item.review,
      ...(item.categories || []),
      ...(item.categories || []).map((c) => getCategoryDisplayName(c, state.lang)),
      ...(item.perksList || []).map((p) => `${p.name} ${p.source}`)
    ].join(' ').toLowerCase();
    return hay.includes(q.toLowerCase());
  }

  function getFilteredEntries() {
    const q = state.searchQuery.trim();
    const base = allItems.filter((item) => {
      if (state.mediaFilter !== 'all' && item.mediaType !== state.mediaFilter) return false;
      if (!matchesSearch(item, q)) return false;
      return true;
    });

    const entries = [];
    const seenSeries = new Set();

    base.forEach((item) => {
      const seriesKeyNorm = normalizeSeriesKey(item.series);
      const hasSeries = Boolean(seriesKeyNorm);
      if (state.groupSeries && hasSeries) {
        const key = `${item.mediaType}::${seriesKeyNorm.toLowerCase()}`;
        if (seenSeries.has(key)) return;
        seenSeries.add(key);

        const members = getSeriesMembers(seriesKeyNorm, item.mediaType);
        const matchingMembers = members.filter((m) => matchesTab(m, state.tabFilter));
        if (matchingMembers.length === 0) return;

        const info = getSeriesTrackInfo(members);
        const displaySeriesName = members[0]?.series || seriesKeyNorm;
        entries.push({
          kind: 'series',
          seriesName: displaySeriesName,
          seriesOriginalTitle: info.seriesOriginalTitle || item.seriesOriginalTitle || '',
          mediaType: item.mediaType,
          members,
          matchingMembers,
          cover: members.find((m) => m.cover)?.cover || item.cover || '',
          title: displaySeriesName,
          author: item.author || '',
          rating: Math.round(
            members.reduce((acc, m) => acc + (m.rating || 0), 0) / Math.max(1, members.length)
          ),
          date: info.latestItem?.date || '',
          updatedAt: info.latestItem?.updatedAt || item.updatedAt || 0,
          info
        });
      } else {
        if (!matchesTab(item, state.tabFilter)) return;
        entries.push({
          kind: 'item',
          item,
          title: item.title,
          author: item.author || '',
          rating: item.rating || 0,
          date: item.date || '',
          updatedAt: item.updatedAt || 0
        });
      }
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

  // =========================================================================
  // 7. 渲染：Media Bar、Tabs、書架與分頁
  // =========================================================================
  function renderMediaBar() {
    const bar = document.getElementById('mediaBar');
    if (!bar) return;
    const types = ['all', 'book', 'movie', 'anime', 'series'];
    bar.innerHTML = types.map((tKey) => {
      const active = state.mediaFilter === tKey ? 'active' : '';
      return `<button type="button" class="media-pill ${active}" data-media="${escapeHtml(tKey)}">${escapeHtml(getMediaLabel(tKey))}</button>`;
    }).join('');

    bar.querySelectorAll('.media-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mediaFilter = btn.dataset.media;
        state.currentPage = 1;
        renderMediaBar();
        renderShelf();
      });
    });
  }

  function renderTabsBar() {
    const bar = document.getElementById('tabsBar');
    if (!bar) return;
    const t = getLangDict();
    const statusTabs = [
      ['all', t.allTab],
      ['reading', t.statusReading],
      ['preorder', t.statusPreorder],
      ['buy', t.statusBuy],
      ['wishlist', t.statusWishlist],
      ['done', t.statusDone]
    ];
    const cats = getAllCategories();

    const html = [
      ...statusTabs.map(([k, lbl]) =>
        `<button type="button" class="tab ${state.tabFilter === k ? 'active' : ''}" data-tab="${escapeHtml(k)}">${escapeHtml(lbl)}</button>`
      ),
      ...cats.map((c) => {
        const displayName = getCategoryDisplayName(c, state.lang);
        const active = state.tabFilter === c ? 'active' : '';
        return `<button type="button" class="tab ${active}" data-tab="${escapeHtml(c)}">${escapeHtml(displayName)}</button>`;
      })
    ].join('');

    bar.innerHTML = html;
    bar.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tabFilter = btn.dataset.tab;
        state.currentPage = 1;
        renderTabsBar();
        renderShelf();
      });
    });
  }

  function renderCoverHtml(src, fallbackTitle) {
    if (isSafeImageSrc(src)) {
      return `<img src="${escapeHtml(src)}" alt="${escapeHtml(fallbackTitle)}" loading="lazy" />`;
    }
    return `<div class="cover-placeholder">${escapeHtml(fallbackTitle || '無封面')}</div>`;
  }

  function renderShelf() {
    const container = document.getElementById('shelfContainer');
    const pagBar = document.getElementById('paginationBar');
    if (!container || !pagBar) return;

    container.className = `shelf-grid view-${state.view}`;
    const entries = getFilteredEntries();
    const totalPages = Math.max(1, Math.ceil(entries.length / state.pageSize));
    if (state.currentPage > totalPages) state.currentPage = totalPages;

    const start = (state.currentPage - 1) * state.pageSize;
    const pageItems = entries.slice(start, start + state.pageSize);
    const t = getLangDict();

    if (pageItems.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div style="font-size:32px; margin-bottom:8px;">🍃</div>
          <div style="font-weight:700; margin-bottom:4px;">${escapeHtml(t.emptyTitle)}</div>
          <div style="font-size:12px;">${escapeHtml(t.emptySub)}</div>
        </div>
      `;
      pagBar.innerHTML = '';
      return;
    }

    if (state.view === 'small') {
      container.innerHTML = pageItems.map((entry) => {
        if (entry.kind === 'series') {
          return `
            <div class="small-card" data-series="${escapeHtml(entry.seriesName)}" data-media="${escapeHtml(entry.mediaType)}">
              <div class="cover-wrap">
                ${renderCoverHtml(entry.cover, entry.title)}
                <span class="badge series">${escapeHtml(t.seriesVols(entry.members.length))}</span>
              </div>
              <div class="small-card-title">${escapeHtml(entry.title)}</div>
            </div>
          `;
        }
        const it = entry.item;
        return `
          <div class="small-card" data-id="${escapeHtml(it.id)}">
            <div class="cover-wrap">${renderCoverHtml(it.cover, it.title)}</div>
            <div class="small-card-title">${escapeHtml(it.title)}</div>
          </div>
        `;
      }).join('');
    } else if (state.view === 'list') {
      container.innerHTML = pageItems.map((entry) => {
        if (entry.kind === 'series') {
          const sumTxt = t.seriesSummary(entry.info.owned, entry.info.pending);
          return `
            <div class="list-row" data-series="${escapeHtml(entry.seriesName)}" data-media="${escapeHtml(entry.mediaType)}">
              <div class="list-thumb">${isSafeImageSrc(entry.cover) ? `<img src="${escapeHtml(entry.cover)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:6px;" />` : '系列'}</div>
              <div class="list-body">
                <div class="list-title">📚 ${escapeHtml(entry.title)}${entry.seriesOriginalTitle ? ` <span style="font-weight:400;color:var(--sub);font-size:12px;">(${escapeHtml(entry.seriesOriginalTitle)})</span>` : ''}</div>
                <div class="list-sub">${escapeHtml(sumTxt)}${entry.info.lastProgressItem ? ` · ${t.lastWatched}：${escapeHtml(entry.info.lastProgressItem.volume || entry.info.lastProgressItem.title)}` : ''}</div>
              </div>
              <div class="list-right">
                <div>${escapeHtml(t.seriesVols(entry.members.length))}</div>
                <div class="stars">${'★'.repeat(entry.rating || 0)}</div>
              </div>
            </div>
          `;
        }
        const it = entry.item;
        const prog = getProgressSummaryText(it);
        return `
          <div class="list-row" data-id="${escapeHtml(it.id)}">
            <div class="list-thumb">${isSafeImageSrc(it.cover) ? `<img src="${escapeHtml(it.cover)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:6px;" />` : '無圖'}</div>
            <div class="list-body">
              <div class="list-title">${escapeHtml(it.title)}</div>
              <div class="list-sub">${escapeHtml([it.author, it.volume, prog].filter(Boolean).join(' · ') || '—')}</div>
            </div>
            <div class="list-right">
              <div>${escapeHtml(getStatusLabel(it.status))}</div>
              <div class="stars">${'★'.repeat(it.rating || 0)}</div>
            </div>
          </div>
        `;
      }).join('');
    } else {
      container.innerHTML = pageItems.map((entry) => {
        if (entry.kind === 'series') {
          const sumTxt = t.seriesSummary(entry.info.owned, entry.info.pending);
          const trackHint = entry.info.lastProgressItem
            ? `${t.lastWatched}：${entry.info.lastProgressItem.volume || entry.info.lastProgressItem.title}`
            : (entry.info.latestItem ? `${t.latestItem}：${entry.info.latestItem.volume || entry.info.latestItem.title}` : '');
          return `
            <div class="book-card is-series" data-series="${escapeHtml(entry.seriesName)}" data-media="${escapeHtml(entry.mediaType)}">
              <div class="cover-wrap">
                ${renderCoverHtml(entry.cover, entry.title)}
                <span class="badge series">${escapeHtml(t.seriesVols(entry.members.length))}</span>
                <span class="page-pill">${escapeHtml(sumTxt)}</span>
              </div>
              <div class="book-title">${escapeHtml(entry.title)}</div>
              <div class="book-author">${escapeHtml(entry.seriesOriginalTitle || entry.author || '系列合輯')}</div>
              <div class="mini-cats">
                ${trackHint ? `<span class="mini-cat-pill">${escapeHtml(trackHint)}</span>` : '<span class="mini-cat-pill">系列</span>'}
              </div>
              <div class="book-meta">
                <span class="stars">${'★'.repeat(entry.rating || 0)}${'☆'.repeat(5 - (entry.rating || 0))}</span>
                <span class="date-txt">${escapeHtml((entry.date || '').slice(5))}</span>
              </div>
              <div class="progress-slot"></div>
            </div>
          `;
        }

        const it = entry.item;
        const progTxt = getProgressSummaryText(it);
        const perkCount = (it.perksList || []).length;
        const cat1 = (it.categories || [])[0] ? getCategoryDisplayName(it.categories[0], state.lang) : '';
        let pct = 0;
        if (it.mediaType === 'book' && it.totalPage > 0) {
          pct = Math.min(100, Math.round(((it.currentPage || 0) / it.totalPage) * 100));
        } else if (it.mediaType !== 'book' && it.totalEpisode > 0) {
          pct = Math.min(100, Math.round(((it.currentEpisode || 0) / it.totalEpisode) * 100));
        }
        const showBar = it.status === 'reading' && pct > 0;

        return `
          <div class="book-card" data-id="${escapeHtml(it.id)}">
            <div class="cover-wrap">
              ${renderCoverHtml(it.cover, it.title)}
              <span class="badge ${escapeHtml(it.status)}">${escapeHtml(getStatusLabel(it.status))}</span>
              ${progTxt ? `<span class="page-pill">${escapeHtml(progTxt)}</span>` : ''}
            </div>
            <div class="book-title">${escapeHtml(it.title)}</div>
            <div class="book-author">${escapeHtml(it.author || it.publisher || '')}</div>
            <div class="mini-cats">
              ${cat1 ? `<span class="mini-cat-pill">${escapeHtml(cat1)}</span>` : ''}
              ${perkCount > 0 ? `<span class="mini-cat-pill perk">${escapeHtml(t.perkBadge(perkCount))}</span>` : ''}
            </div>
            <div class="book-meta">
              <span class="stars">${'★'.repeat(it.rating || 0)}${'☆'.repeat(5 - (it.rating || 0))}</span>
              <span class="date-txt">${escapeHtml((entry.date || '').slice(5))}</span>
            </div>
            <div class="progress-slot ${showBar ? 'has-bar' : ''}">
              ${showBar ? `<div class="progress-fill" style="width:${pct}%;"></div>` : ''}
            </div>
          </div>
        `;
      }).join('');
    }

    container.querySelectorAll('[data-id]').forEach((el) => {
      el.addEventListener('click', () => {
        state.returnToSeriesAfterDetail = false;
        openDetailModal(el.dataset.id);
      });
    });

    container.querySelectorAll('[data-series]').forEach((el) => {
      el.addEventListener('click', () => {
        openSeriesModal(el.dataset.series, el.dataset.media);
      });
    });

    if (totalPages > 1) {
      const buttons = [];
      buttons.push(`<button type="button" class="page-btn" data-p="${state.currentPage - 1}" ${state.currentPage <= 1 ? 'disabled' : ''}>‹</button>`);
      for (let p = 1; p <= totalPages; p++) {
        buttons.push(`<button type="button" class="page-btn ${p === state.currentPage ? 'active' : ''}" data-p="${p}">${p}</button>`);
      }
      buttons.push(`<button type="button" class="page-btn" data-p="${state.currentPage + 1}" ${state.currentPage >= totalPages ? 'disabled' : ''}>›</button>`);
      pagBar.innerHTML = buttons.join('');
      pagBar.querySelectorAll('.page-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = Number(btn.dataset.p);
          if (p >= 1 && p <= totalPages) {
            state.currentPage = p;
            renderShelf();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        });
      });
    } else {
      pagBar.innerHTML = '';
    }
  }

  // =========================================================================
  // 8. 詳情 Modal、系列返回、複製建下一筆與可切上一張/下一張＋最愛燈箱
  // =========================================================================
  function openModal(id) {
    const m = document.getElementById(id);
    if (m) {
      m.classList.add('open');
      m.setAttribute('aria-hidden', 'false');
    }
  }

  function closeModal(id) {
    const m = document.getElementById(id);
    if (m) {
      m.classList.remove('open');
      m.setAttribute('aria-hidden', 'true');
    }
  }

  function ensureLightboxNavControls() {
    const lb = document.getElementById('imageLightbox');
    if (!lb || document.getElementById('lightboxPrevBtn')) return;

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.id = 'lightboxPrevBtn';
    prevBtn.textContent = '‹ 上一張';
    prevBtn.style.cssText = 'position:fixed; left:14px; top:50%; transform:translateY(-50%); z-index:1005; padding:8px 12px; border-radius:999px; border:1px solid rgba(255,255,255,0.25); background:rgba(15,23,42,0.82); color:#fff; cursor:pointer; font-size:13px;';

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.id = 'lightboxNextBtn';
    nextBtn.textContent = '下一張 ›';
    nextBtn.style.cssText = 'position:fixed; right:14px; top:50%; transform:translateY(-50%); z-index:1005; padding:8px 12px; border-radius:999px; border:1px solid rgba(255,255,255,0.25); background:rgba(15,23,42,0.82); color:#fff; cursor:pointer; font-size:13px;';

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.id = 'lightboxFavBtn';
    favBtn.textContent = '♡ 我的最愛';
    favBtn.style.cssText = 'position:fixed; bottom:20px; left:50%; transform:translateX(-50%); z-index:1005; padding:8px 16px; border-radius:999px; border:1px solid rgba(255,255,255,0.25); background:rgba(15,23,42,0.88); color:#fde047; cursor:pointer; font-size:13px; font-weight:700; display:none;';

    lb.appendChild(prevBtn);
    lb.appendChild(nextBtn);
    lb.appendChild(favBtn);

    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      stepLightbox(-1);
    });
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      stepLightbox(1);
    });
    favBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      await toggleCurrentLightboxFavorite();
    });
  }

  function renderLightboxCurrent() {
    ensureLightboxNavControls();
    const lb = document.getElementById('imageLightbox');
    const img = document.getElementById('lightboxImg');
    const cap = document.getElementById('lightboxCap');
    const prevBtn = document.getElementById('lightboxPrevBtn');
    const nextBtn = document.getElementById('lightboxNextBtn');
    const favBtn = document.getElementById('lightboxFavBtn');
    if (!lb || !img) return;

    const list = state.lightboxItems || [];
    const entry = list[state.lightboxIndex];
    if (!entry || !isSafeImageSrc(entry.src)) return;

    img.src = entry.src;
    const total = list.length;
    const posPrefix = total > 1 ? `(${state.lightboxIndex + 1}/${total}) ` : '';
    if (cap) cap.textContent = `${posPrefix}${entry.caption || ''}`.trim();

    if (prevBtn && nextBtn) {
      const showNav = total > 1;
      prevBtn.style.display = showNav ? 'inline-block' : 'none';
      nextBtn.style.display = showNav ? 'inline-block' : 'none';
    }

    if (favBtn) {
      if (entry.isPerk && entry.itemId && typeof entry.perkIndex === 'number') {
        favBtn.style.display = 'inline-block';
        favBtn.textContent = entry.favorite ? '★ 已設為最愛' : '♡ 設為最愛';
      } else {
        favBtn.style.display = 'none';
      }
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
    if (!entry || !entry.isPerk || !entry.itemId || typeof entry.perkIndex !== 'number') return;

    const item = allItems.find((x) => x.id === entry.itemId);
    if (!item || !item.perksList || !item.perksList[entry.perkIndex]) return;

    const nextFav = !item.perksList[entry.perkIndex].favorite;
    item.perksList[entry.perkIndex].favorite = nextFav;
    entry.favorite = nextFav;

    await dbPut({ ...item, updatedAt: Date.now() });
    await refreshAllItems();
    renderLightboxCurrent();

    if (document.getElementById('detailModal')?.classList.contains('open') && state.currentDetailId === item.id) {
      openDetailModal(item.id);
    }
    if (document.getElementById('perksWallModal')?.classList.contains('open')) {
      openPerksWallModal();
    }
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
    const item = allItems.find((x) => x.id === id);
    if (!item) return;
    state.currentDetailId = id;
    const t = getLangDict();

    const backBtn = document.getElementById('backToSeriesBtn');
    if (backBtn) {
      backBtn.style.display = (state.returnToSeriesAfterDetail && item.series) ? 'inline-block' : 'none';
    }

    const seriesOrig = item.seriesOriginalTitle || getSeriesTrackInfo(getSeriesMembers(item.series, item.mediaType)).seriesOriginalTitle;

    const perksHtml = (item.perksList && item.perksList.length > 0)
      ? `
        <div class="detail-section">
          <div class="detail-section-label">🎁 特典紀錄（點擊圖片可切換上一張／下一張與設最愛）</div>
          <div class="detail-perks-grid">
            ${item.perksList.map((p, i) => `
              <div class="detail-perk-card">
                ${isSafeImageSrc(p.photo)
                  ? `<div class="detail-perk-img-wrap" data-perk-idx="${i}"><img src="${escapeHtml(p.photo)}" alt="${escapeHtml(p.name || '特典')}" /></div>`
                  : `<div class="detail-perk-img-wrap">🎁</div>`
                }
                <div class="detail-perk-name">${p.favorite ? '★ ' : ''}${escapeHtml(p.name || `特典 ${i + 1}`)}</div>
                ${p.source ? `<div class="detail-perk-src">通路／來源：${escapeHtml(p.source)}</div>` : ''}
                <button type="button" class="copy-mini-btn" data-toggle-perk-fav="${i}" style="margin-top:4px;">${p.favorite ? '★ 已最愛' : '♡ 最愛'}</button>
              </div>
            `).join('')}
          </div>
        </div>
      `
      : '';

    let seriesStripHtml = '';
    if (item.series) {
      const siblings = getSeriesMembers(item.series, item.mediaType);
      if (siblings.length > 1) {
        seriesStripHtml = `
          <div class="detail-section">
            <div class="detail-section-label">📚 同系列集數快捷切換（${siblings.length}）</div>
            <div class="series-quick-strip">
              ${siblings.map((sib) => `
                <div class="series-quick-item ${sib.id === item.id ? 'current' : ''}" data-sib-id="${escapeHtml(sib.id)}">
                  <div class="series-quick-thumb">${renderCoverHtml(sib.cover, sib.volume || sib.title)}</div>
                  <div class="series-quick-label">${escapeHtml(sib.volume || sib.title)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }
    }

    const infoCards = [];
    if (item.series) infoCards.push(['系列', item.series]);
    if (seriesOrig) infoCards.push(['系列原文名', seriesOrig]);
    if (item.volume) infoCards.push(['集數／卷次', item.volume]);
    if (item.publisher) infoCards.push(['出版社／發行', item.publisher]);
    if (item.date) infoCards.push(['完成／日期', item.date]);
    const prog = getProgressSummaryText(item);
    if (prog) infoCards.push(['進度', prog]);
    if (item.mediaType === 'book') {
      if (item.bookEdition) infoCards.push(['版本', item.bookEdition]);
      if (item.bookFirstEdition) infoCards.push(['首刷', item.bookFirstEdition]);
      if (item.bookPrice > 0) infoCards.push(['購入金額', `$${item.bookPrice}`]);
      if (item.isbn) infoCards.push(['ISBN', item.isbn]);
    } else if (item.mediaType === 'movie') {
      if (item.movieDuration > 0) infoCards.push(['片長', `${item.movieDuration} 分鐘`]);
      if (item.movieTheaterName) infoCards.push(['影城／平台', item.movieTheaterName]);
      if (item.movieCost > 0) infoCards.push(['花費', `$${item.movieCost}`]);
    }
    if ((item.categories || []).length > 0) {
      infoCards.push(['分類', item.categories.map((c) => getCategoryDisplayName(c, state.lang)).join('、')]);
    }

    const body = document.getElementById('detailBody');
    body.innerHTML = `
      <div class="detail-hero">
        <div class="detail-cover" id="detailCoverBox" style="${isSafeImageSrc(item.cover) ? 'cursor:zoom-in;' : ''}">
          ${renderCoverHtml(item.cover, item.title)}
        </div>
        <div class="detail-info">
          <div class="detail-book-title">${escapeHtml(item.title)}</div>
          ${item.originalTitle ? `
            <div class="detail-orig-line">
              <span>原文：${escapeHtml(item.originalTitle)}</span>
              <button type="button" class="copy-mini-btn" id="copyOrigTitleBtn">${escapeHtml(t.copyBtn)}</button>
            </div>
          ` : ''}
          ${item.author ? `<div class="detail-meta-line">${escapeHtml(item.author)}</div>` : ''}
          <div class="detail-stars">${'★'.repeat(item.rating || 0)}${'☆'.repeat(5 - (item.rating || 0))}</div>
          <span class="status-pill ${escapeHtml(item.status)}">${escapeHtml(getStatusLabel(item.status))}</span>
        </div>
      </div>

      ${infoCards.length > 0 ? `
        <div class="detail-info-grid">
          ${infoCards.map(([k, v]) => `
            <div class="detail-info-card">
              <div class="k">${escapeHtml(k)}</div>
              <div class="v">${escapeHtml(v)}</div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${perksHtml}

      <div class="detail-section">
        <div class="detail-section-label">📝 心得／筆記</div>
        <div class="detail-review-box ${item.review ? '' : 'detail-review-empty'}">${escapeHtml(item.review || t.noReview)}</div>
      </div>

      ${seriesStripHtml}
    `;

    const coverBox = document.getElementById('detailCoverBox');
    if (coverBox && isSafeImageSrc(item.cover)) {
      coverBox.addEventListener('click', () => openLightbox(item.cover, item.title));
    }

    const copyOrigBtn = document.getElementById('copyOrigTitleBtn');
    if (copyOrigBtn && item.originalTitle) {
      copyOrigBtn.addEventListener('click', () => copyToClipboard(item.originalTitle));
    }

    const photoPerks = (item.perksList || [])
      .map((p, idx) => ({ p, idx }))
      .filter(({ p }) => isSafeImageSrc(p.photo));

    const galleryEntries = photoPerks.map(({ p, idx }) => ({
      src: p.photo,
      caption: `${item.title} — ${p.name || '特典'}${p.source ? ` (${p.source})` : ''}`,
      isPerk: true,
      itemId: item.id,
      perkIndex: idx,
      favorite: Boolean(p.favorite)
    }));

    body.querySelectorAll('[data-perk-idx]').forEach((el) => {
      el.addEventListener('click', () => {
        const clickedPerkIdx = Number(el.dataset.perkIdx);
        const targetPos = Math.max(0, photoPerks.findIndex((x) => x.idx === clickedPerkIdx));
        openLightbox(galleryEntries[targetPos]?.src || '', '', galleryEntries, targetPos);
      });
    });

    body.querySelectorAll('[data-toggle-perk-fav]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.dataset.togglePerkFav);
        if (!item.perksList[idx]) return;
        item.perksList[idx].favorite = !item.perksList[idx].favorite;
        await dbPut({ ...item, updatedAt: Date.now() });
        await refreshAllItems();
        openDetailModal(item.id);
      });
    });

    body.querySelectorAll('[data-sib-id]').forEach((el) => {
      el.addEventListener('click', () => openDetailModal(el.dataset.sibId));
    });

    openModal('detailModal');
  }

  // =========================================================================
  // 9. 新增 / 編輯表單、複製建下一筆與儲存
  // =========================================================================
  function syncMediaFormPanels(mediaType) {
    const isBook = mediaType === 'book';
    const bookProg = document.getElementById('bookProgressPanel');
    const epProg = document.getElementById('episodeProgressPanel');
    const bookExtra = document.getElementById('bookExtraPanel');
    const movieExtra = document.getElementById('movieExtraPanel');
    const lblAuthor = document.getElementById('lblAuthor');
    const lblPublisher = document.getElementById('lblPublisher');

    if (bookProg) bookProg.style.display = isBook ? 'block' : 'none';
    if (epProg) epProg.style.display = isBook ? 'none' : 'block';
    if (bookExtra) bookExtra.style.display = isBook ? 'block' : 'none';
    if (movieExtra) movieExtra.style.display = mediaType === 'movie' ? 'block' : 'none';

    if (lblAuthor) {
      lblAuthor.textContent = isBook ? '作者' : (mediaType === 'movie' ? '導演' : '原作／監督');
    }
    if (lblPublisher) {
      lblPublisher.textContent = isBook ? '出版社' : (mediaType === 'movie' ? '發行商' : '製作公司／平台');
    }
  }

  function renderFormTagSelector() {
    const wrap = document.getElementById('tagSelector');
    if (!wrap) return;
    const cats = getAllCategories();
    wrap.innerHTML = cats.map((c) => {
      const sel = state.selectedFormCategories.includes(c) ? 'selected' : '';
      const lbl = getCategoryDisplayName(c, state.lang);
      return `<button type="button" class="tag-chip ${sel}" data-cat="${escapeHtml(c)}">${escapeHtml(lbl)}</button>`;
    }).join('');

    wrap.querySelectorAll('.tag-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const c = chip.dataset.cat;
        if (state.selectedFormCategories.includes(c)) {
          state.selectedFormCategories = state.selectedFormCategories.filter((x) => x !== c);
        } else {
          state.selectedFormCategories.push(c);
        }
        renderFormTagSelector();
      });
    });
  }

  function renderStarPicker() {
    const picker = document.getElementById('starPicker');
    if (!picker) return;
    picker.querySelectorAll('span').forEach((sp) => {
      const v = Number(sp.dataset.v);
      sp.classList.toggle('active', v <= state.editRating);
    });
  }

  function renderPerkEditList() {
    const listEl = document.getElementById('perkEditList');
    if (!listEl) return;
    if (state.editPerksList.length === 0) {
      listEl.innerHTML = `<div style="font-size:12px; color:var(--sub);">尚未新增特典，可點右上角「＋ 加一筆特典」。</div>`;
      return;
    }
    listEl.innerHTML = state.editPerksList.map((p, idx) => `
      <div class="perk-edit-row">
        <div class="perk-edit-thumb" data-perk-pick="${idx}" title="點擊挑選特典圖片">
          ${isSafeImageSrc(p.photo) ? `<img src="${escapeHtml(p.photo)}" alt="特典圖" />` : '<span>📷</span>'}
        </div>
        <div class="perk-edit-fields">
          <input type="text" class="perk-name-input" data-idx="${idx}" value="${escapeHtml(p.name || '')}" placeholder="特典名稱（例：首刷書卡、明信片）" />
          <input type="text" class="perk-src-input" data-idx="${idx}" value="${escapeHtml(p.source || '')}" placeholder="通路／來源（例：誠品、博客來、特裝附錄）" />
          <button type="button" class="copy-mini-btn" data-perk-fav="${idx}" style="align-self:flex-start; margin-top:4px;">${p.favorite ? '★ 最愛特典' : '♡ 設為最愛'}</button>
        </div>
        <button type="button" class="perk-del-btn" data-perk-del="${idx}" title="移除這筆特典">✕</button>
      </div>
    `).join('');

    listEl.querySelectorAll('.perk-name-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const i = Number(inp.dataset.idx);
        if (state.editPerksList[i]) state.editPerksList[i].name = inp.value;
      });
    });
    listEl.querySelectorAll('.perk-src-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const i = Number(inp.dataset.idx);
        if (state.editPerksList[i]) state.editPerksList[i].source = inp.value;
      });
    });
    listEl.querySelectorAll('[data-perk-fav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.perkFav);
        if (!state.editPerksList[i]) return;
        state.editPerksList[i].favorite = !state.editPerksList[i].favorite;
        renderPerkEditList();
      });
    });
    listEl.querySelectorAll('[data-perk-pick]').forEach((box) => {
      box.addEventListener('click', () => {
        state.activePerkPhotoIndex = Number(box.dataset.perkPick);
        const fi = document.getElementById('perkSingleFileInput');
        if (fi) { fi.value = ''; fi.click(); }
      });
    });
    listEl.querySelectorAll('[data-perk-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.perkDel);
        state.editPerksList.splice(i, 1);
        renderPerkEditList();
      });
    });
  }

  function populateSeriesDatalist() {
    const dl = document.getElementById('seriesDatalist');
    if (!dl) return;
    const set = new Set(allItems.map((x) => x.series).filter(Boolean));
    dl.innerHTML = Array.from(set).map((s) => `<option value="${escapeHtml(s)}"></option>`).join('');
  }

  function setCoverPreview(dataUrl) {
    state.editCoverData = isSafeImageSrc(dataUrl) ? dataUrl : '';
    const img = document.getElementById('coverPreviewImg');
    const ph = document.getElementById('coverPlaceholder');
    if (state.editCoverData) {
      if (img) { img.src = state.editCoverData; img.style.display = 'block'; }
      if (ph) ph.style.display = 'none';
    } else {
      if (img) { img.src = ''; img.style.display = 'none'; }
      if (ph) ph.style.display = 'block';
    }
  }

  function openEditModal(existingItem = null, options = {}) {
    ensureSeriesOriginalTitleField();
    populateSeriesDatalist();
    const isClone = Boolean(options.cloneFrom);
    const source = existingItem || options.cloneFrom || null;

    document.getElementById('modalTitle').textContent = existingItem
      ? '編輯收藏'
      : (isClone ? '複製並建立下一筆' : '新增收藏');

    document.getElementById('editId').value = existingItem ? existingItem.id : '';
    document.getElementById('dupAlertBox').style.display = 'none';
    document.getElementById('coverCandidatesRow').style.display = 'none';
    document.getElementById('isbnLookupStatus').textContent = '';

    const mediaType = source?.mediaType || options.defaultMediaType || (state.mediaFilter !== 'all' ? state.mediaFilter : 'book');
    document.getElementById('fMediaType').value = mediaType;
    syncMediaFormPanels(mediaType);

    if (isClone && source) {
      document.getElementById('fTitle').value = '';
      document.getElementById('fOriginalTitle').value = '';
      document.getElementById('fVolume').value = '';
      setCoverPreview('');
    } else {
      document.getElementById('fTitle').value = source?.title || options.draftTitle || '';
      document.getElementById('fOriginalTitle').value = source?.originalTitle || '';
      document.getElementById('fVolume').value = source?.volume || '';
      setCoverPreview(source?.cover || options.draftCover || '');
    }

    const seriesNameVal = normalizeSeriesKey(source?.series || options.defaultSeries || '');
    const matchedSeriesOrig = seriesNameVal
      ? (source?.seriesOriginalTitle || options.defaultSeriesOriginalTitle || getSeriesTrackInfo(getSeriesMembers(seriesNameVal, mediaType)).seriesOriginalTitle || '')
      : '';

    document.getElementById('fAuthor').value = source?.author || '';
    document.getElementById('fPublisher').value = source?.publisher || '';
    document.getElementById('fSeries').value = seriesNameVal;
    const seriesOrigInput = document.getElementById('fSeriesOriginalTitle');
    if (seriesOrigInput) seriesOrigInput.value = matchedSeriesOrig;

    document.getElementById('fStatus').value = isClone ? 'buy' : (source?.status || options.defaultStatus || 'done');
    document.getElementById('fDate').value = existingItem?.date || new Date().toISOString().slice(0, 10);

    document.getElementById('fCurrentPage').value = isClone ? 0 : (source?.currentPage || '');
    document.getElementById('fTotalPage').value = source?.totalPage || '';
    document.getElementById('fCurrentEpisode').value = isClone ? 0 : (source?.currentEpisode || '');
    document.getElementById('fTotalEpisode').value = source?.totalEpisode || '';

    document.getElementById('fAcquisition').value = source?.acquisition || '';
    document.getElementById('fBorrowSource').value = source?.bookBorrowSource || '';
    document.getElementById('borrowSourceRow').style.display = source?.acquisition === 'borrowed' ? 'block' : 'none';
    document.getElementById('fBookPrice').value = isClone ? '' : (source?.bookPrice || '');
    document.getElementById('fBookPurchaseDate').value = isClone ? '' : (source?.bookPurchaseDate || '');
    document.getElementById('fBookEdition').value = source?.bookEdition || '';
    document.getElementById('fBookFirstEdition').value = source?.bookFirstEdition || '';
    document.getElementById('fIsbn').value = isClone ? '' : (source?.isbn || '');

    document.getElementById('fMovieDuration').value = source?.movieDuration || '';
    document.getElementById('fMovieVenueType').value = source?.movieVenueType || '';
    document.getElementById('fMovieTheaterName').value = source?.movieTheaterName || '';
    document.getElementById('fMovieCost').value = isClone ? '' : (source?.movieCost || '');
    document.getElementById('fMoviePurchaseDate').value = isClone ? '' : (source?.moviePurchaseDate || '');

    state.editPerksList = isClone ? [] : (source?.perksList ? source.perksList.map((x) => ({ ...x })) : []);
    renderPerkEditList();

    state.selectedFormCategories = normalizeCategories(source?.categories, source?.category);
    renderFormTagSelector();

    state.editRating = isClone ? 0 : (source?.rating || 0);
    renderStarPicker();

    document.getElementById('fReview').value = isClone ? '' : (source?.review || '');
    document.getElementById('deleteBtn').style.display = existingItem ? 'block' : 'none';

    openModal('editModal');
    checkDuplicateHint();
  }

  function checkDuplicateHint() {
    const box = document.getElementById('dupAlertBox');
    if (!box) return;
    const editId = document.getElementById('editId').value;
    const titleVal = document.getElementById('fTitle').value.trim().toLowerCase();
    const isbnVal = document.getElementById('fIsbn').value.trim();

    if (!titleVal && !isbnVal) {
      box.style.display = 'none';
      return;
    }

    const hit = allItems.find((it) => {
      if (editId && it.id === editId) return false;
      if (isbnVal && it.isbn && it.isbn.trim() === isbnVal) return true;
      if (titleVal && it.title.trim().toLowerCase() === titleVal) return true;
      return false;
    });

    if (hit) {
      box.style.display = 'block';
      box.innerHTML = `
        <div class="dup-alert-title">⚠️ 發現相似的既有收藏：${escapeHtml(hit.title)}</div>
        <div>狀態：${escapeHtml(getStatusLabel(hit.status))}${hit.volume ? ` · ${escapeHtml(hit.volume)}` : ''}</div>
        <button type="button" class="dup-btn" id="openDupItemBtn">查看該筆紀錄</button>
      `;
      const btn = document.getElementById('openDupItemBtn');
      if (btn) {
        btn.addEventListener('click', () => {
          closeModal('editModal');
          openDetailModal(hit.id);
        });
      }
    } else {
      box.style.display = 'none';
    }
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    const title = sanitizeText(document.getElementById('fTitle').value, 240);
    if (!title) {
      showToast('請先填寫作品名稱');
      return;
    }

    const existingId = document.getElementById('editId').value;
    const seriesVal = normalizeSeriesKey(document.getElementById('fSeries').value);
    const seriesOrigVal = sanitizeText(document.getElementById('fSeriesOriginalTitle')?.value || '', 240);

    const cleanPerks = state.editPerksList
      .map((p) => ({
        name: sanitizeText(p.name, 160),
        source: sanitizeText(p.source, 120),
        photo: isSafeImageSrc(p.photo) ? p.photo : '',
        favorite: Boolean(p.favorite)
      }))
      .filter((p) => p.name || p.source || p.photo || p.favorite);

    const record = normalizeItemRecord({
      id: existingId || `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      mediaType: document.getElementById('fMediaType').value,
      title,
      originalTitle: document.getElementById('fOriginalTitle').value,
      author: document.getElementById('fAuthor').value,
      publisher: document.getElementById('fPublisher').value,
      series: seriesVal,
      seriesOriginalTitle: seriesOrigVal,
      volume: document.getElementById('fVolume').value,
      status: document.getElementById('fStatus').value,
      date: document.getElementById('fDate').value,
      currentPage: document.getElementById('fCurrentPage').value,
      totalPage: document.getElementById('fTotalPage').value,
      currentEpisode: document.getElementById('fCurrentEpisode').value,
      totalEpisode: document.getElementById('fTotalEpisode').value,
      acquisition: document.getElementById('fAcquisition').value,
      bookBorrowSource: document.getElementById('fBorrowSource').value,
      bookPrice: document.getElementById('fBookPrice').value,
      bookPurchaseDate: document.getElementById('fBookPurchaseDate').value,
      bookEdition: document.getElementById('fBookEdition').value,
      bookFirstEdition: document.getElementById('fBookFirstEdition').value,
      isbn: document.getElementById('fIsbn').value,
      movieDuration: document.getElementById('fMovieDuration').value,
      movieVenueType: document.getElementById('fMovieVenueType').value,
      movieTheaterName: document.getElementById('fMovieTheaterName').value,
      movieCost: document.getElementById('fMovieCost').value,
      moviePurchaseDate: document.getElementById('fMoviePurchaseDate').value,
      perksList: cleanPerks,
      categories: state.selectedFormCategories,
      rating: state.editRating,
      review: document.getElementById('fReview').value,
      cover: state.editCoverData,
      updatedAt: Date.now()
    });

    await dbPut(record);

    if (seriesVal && seriesOrigVal) {
      const targetLower = seriesVal.toLowerCase();
      const sameSeries = allItems.filter((x) =>
        normalizeSeriesKey(x.series).toLowerCase() === targetLower && x.id !== record.id && !x.seriesOriginalTitle
      );
      for (const peer of sameSeries) {
        await dbPut({ ...peer, seriesOriginalTitle: seriesOrigVal });
      }
    }

    await refreshAllItems();
    renderTabsBar();
    renderShelf();
    closeModal('editModal');
    showToast(getLangDict().savedToast);

    if (state.activeSeriesContext) {
      openSeriesModal(state.activeSeriesContext.seriesName, state.activeSeriesContext.mediaType);
    }
  }

  // =========================================================================
  // 10. 圖片重繪壓縮、裁切、ISBN 查詢、條碼與批次 OCR
  // =========================================================================
  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  function compressImageDataUrl(dataUrl, maxSide = MAX_IMAGE_PX, quality = 0.82) {
    return new Promise((resolve) => {
      if (!isSafeImageSrc(dataUrl)) { resolve(''); return; }
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (!width || !height) { resolve(dataUrl); return; }
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const c = document.createElement('canvas');
        c.width = width;
        c.height = height;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        try {
          resolve(c.toDataURL('image/jpeg', quality));
        } catch {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve('');
      img.src = dataUrl;
    });
  }

  function renderCropCanvas() {
    const canvas = document.getElementById('cropCanvas');
    if (!canvas || !state.cropSourceData) return;
    const zoom = Number(document.getElementById('cropZoomRange').value || 1);
    const img = new Image();
    img.onload = () => {
      const outW = 300;
      const outH = 450;
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, outW, outH);

      ctx.save();
      ctx.translate(outW / 2, outH / 2);
      ctx.rotate((state.cropRotation * Math.PI) / 180);
      ctx.scale(zoom, zoom);

      const rot90 = Math.abs(state.cropRotation % 180) === 90;
      const iw = rot90 ? img.height : img.width;
      const ih = rot90 ? img.width : img.height;
      const scale = Math.max(outW / iw, outH / ih);

      ctx.drawImage(img, (-img.width * scale) / 2, (-img.height * scale) / 2, img.width * scale, img.height * scale);
      ctx.restore();
    };
    img.src = state.cropSourceData;
  }

  async function lookupIsbn(rawIsbn) {
    const clean = (rawIsbn || '').replace(/[^0-9Xx]/g, '');
    const statusEl = document.getElementById('isbnLookupStatus');
    if (!clean) {
      if (statusEl) statusEl.textContent = '請先輸入或掃描 ISBN';
      return;
    }
    if (statusEl) statusEl.textContent = '查詢 Google Books 資料中...';

    try {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${encodeURIComponent(clean)}`, { signal: controller.signal });
      clearTimeout(tid);
      if (!res.ok) throw new Error('Network error');
      const data = await res.json();
      const info = data?.items?.[0]?.volumeInfo;
      if (!info) {
        if (statusEl) statusEl.textContent = '查無此 ISBN 紀錄，可手動填寫';
        return;
      }

      const titleInput = document.getElementById('fTitle');
      const authorInput = document.getElementById('fAuthor');
      const pubInput = document.getElementById('fPublisher');

      if (titleInput && !titleInput.value.trim()) {
        titleInput.value = info.subtitle ? `${info.title}：${info.subtitle}` : (info.title || '');
      }
      if (authorInput && !authorInput.value.trim() && Array.isArray(info.authors)) {
        authorInput.value = info.authors.join('、');
      }
      if (pubInput && !pubInput.value.trim() && info.publisher) {
        pubInput.value = info.publisher;
      }

      const candidates = [];
      if (info.imageLinks?.thumbnail) candidates.push(info.imageLinks.thumbnail.replace(/^http:\/\//i, 'https://'));
      if (info.imageLinks?.smallThumbnail) candidates.push(info.imageLinks.smallThumbnail.replace(/^http:\/\//i, 'https://'));

      const candRow = document.getElementById('coverCandidatesRow');
      const candStrip = document.getElementById('coverCandidates');
      if (candidates.length > 0 && candRow && candStrip) {
        candRow.style.display = 'block';
        candStrip.innerHTML = candidates.map((u) => `<div class="candidate-item"><img src="${escapeHtml(u)}" alt="候選封面" /></div>`).join('');
        candStrip.querySelectorAll('.candidate-item img').forEach((imgEl) => {
          imgEl.addEventListener('click', async () => {
            try {
              const r = await fetch(imgEl.src);
              const blob = await r.blob();
              const reader = new FileReader();
              reader.onload = async () => {
                const comp = await compressImageDataUrl(String(reader.result || ''), MAX_IMAGE_PX, 0.82);
                setCoverPreview(comp);
                showToast('已套用候選封面');
              };
              reader.readAsDataURL(blob);
            } catch {
              setCoverPreview(imgEl.src);
            }
          });
        });
      }

      if (statusEl) statusEl.textContent = '已帶入書訊！';
      checkDuplicateHint();
    } catch {
      if (statusEl) statusEl.textContent = '查書連線逾時或失敗，請稍後再試';
    }
  }

  let codeReader = null;
  let scannerStream = null;

  async function startScannerModal() {
    openModal('scannerModal');
    const statusEl = document.getElementById('scannerStatus');
    const videoEl = document.getElementById('scannerVideo');
    if (statusEl) statusEl.textContent = '啟動相機中...';

    if (!window.ZXing || !navigator.mediaDevices?.getUserMedia) {
      if (statusEl) statusEl.textContent = '此環境不支援即時相機，請改用「從相簿選條碼圖」。';
      return;
    }

    try {
      codeReader = new ZXing.BrowserMultiFormatReader();
      scannerStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      videoEl.srcObject = scannerStream;
      await videoEl.play();
      if (statusEl) statusEl.textContent = '請將 ISBN 條碼對準框線內...';

      codeReader.decodeFromVideoDevice(null, videoEl, (result) => {
        if (result && result.getText) {
          const text = result.getText().trim();
          stopScannerModal();
          openEditModal(null, { defaultMediaType: 'book' });
          const isbnInp = document.getElementById('fIsbn');
          if (isbnInp) isbnInp.value = text;
          lookupIsbn(text);
        }
      });
    } catch {
      if (statusEl) statusEl.textContent = '無法開啟相機，請檢查權限或改用相簿選圖。';
    }
  }

  function stopScannerModal() {
    try {
      if (codeReader) { codeReader.reset(); codeReader = null; }
    } catch {}
    try {
      if (scannerStream) {
        scannerStream.getTracks().forEach((tr) => tr.stop());
        scannerStream = null;
      }
    } catch {}
    closeModal('scannerModal');
  }

  async function handleBatchPhotoFiles(files) {
    const statusEl = document.getElementById('batchPhotoStatus');
    const mediaType = document.getElementById('batchMediaType').value;
    const statusVal = document.getElementById('batchStatus').value;
    const useOcr = Boolean(document.getElementById('batchEnableOcr').checked) && Boolean(window.Tesseract);

    const list = Array.from(files || []).slice(0, 20);
    if (list.length === 0) return;

    let added = 0;
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (statusEl) statusEl.textContent = `處理第 ${i + 1} / ${list.length} 張...`;
      const rawUrl = await readFileAsDataUrl(f);
      const compCover = await compressImageDataUrl(rawUrl, MAX_THUMB_PX, 0.8);
      let guessedTitle = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || `未命名收藏 ${i + 1}`;

      if (useOcr && compCover) {
        try {
          const ocrRes = await Tesseract.recognize(compCover, 'chi_tra+eng');
          const lines = (ocrRes?.data?.text || '')
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter((s) => s.length >= 2);
          if (lines.length > 0) guessedTitle = lines[0].slice(0, 80);
        } catch {}
      }

      const rec = normalizeItemRecord({
        mediaType,
        title: guessedTitle,
        status: statusVal,
        date: new Date().toISOString().slice(0, 10),
        cover: compCover,
        updatedAt: Date.now() + i
      });
      if (rec) {
        await dbPut(rec);
        added += 1;
      }
    }

    await refreshAllItems();
    renderTabsBar();
    renderShelf();
    if (statusEl) statusEl.textContent = `完成！共建立 ${added} 筆草稿。`;
    showToast(`已建立 ${added} 筆收藏`);
  }

  // =========================================================================
  // 11. 系列視窗、進度儀表板、特典牆、統計與購書清單、分享卡
  // =========================================================================
  function openSeriesModal(seriesName, mediaType) {
    state.activeSeriesContext = { seriesName, mediaType };
    const t = getLangDict();
    const members = getSeriesMembers(seriesName, mediaType);
    const info = getSeriesTrackInfo(members);

    document.getElementById('seriesModalTitle').textContent = `📚 ${seriesName}`;

    const summaryBanner = `
      <div class="sub-panel" style="margin-bottom:12px;">
        <div style="font-weight:700; margin-bottom:4px;">${escapeHtml(t.seriesSummary(info.owned, info.pending))}（共 ${members.length} 筆）</div>
        ${info.seriesOriginalTitle ? `<div style="font-size:12px; color:var(--sub); margin-bottom:6px;">系列原文名：${escapeHtml(info.seriesOriginalTitle)}</div>` : ''}
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">
          ${info.lastProgressItem ? `<button type="button" class="edit-trigger-btn" id="jumpLastProgBtn">▶ ${escapeHtml(t.lastWatched)}：${escapeHtml(info.lastProgressItem.volume || info.lastProgressItem.title)}</button>` : ''}
          ${info.latestItem ? `<button type="button" class="edit-trigger-btn subtle" id="jumpLatestBtn">🕒 ${escapeHtml(t.latestItem)}：${escapeHtml(info.latestItem.volume || info.latestItem.title)}</button>` : ''}
        </div>
      </div>
    `;

    const listHtml = members.map((m) => {
      const prog = getProgressSummaryText(m);
      return `
        <div class="series-item" data-open-id="${escapeHtml(m.id)}">
          ${isSafeImageSrc(m.cover)
            ? `<img class="series-thumb" src="${escapeHtml(m.cover)}" alt="" />`
            : `<div class="series-thumb" style="display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--sub);">無圖</div>`
          }
          <div style="flex:1; min-width:0;">
            <div style="font-weight:700; font-size:14px;">${escapeHtml(m.title)}</div>
            <div style="font-size:12px; color:var(--sub);">${escapeHtml([m.volume, getStatusLabel(m.status), prog].filter(Boolean).join(' · '))}</div>
          </div>
          <div class="stars">${'★'.repeat(m.rating || 0)}</div>
        </div>
      `;
    }).join('');

    const body = document.getElementById('seriesListBody');
    body.innerHTML = summaryBanner + listHtml;

    body.querySelectorAll('[data-open-id]').forEach((row) => {
      row.addEventListener('click', () => {
        state.returnToSeriesAfterDetail = true;
        closeModal('seriesModal');
        openDetailModal(row.dataset.openId);
      });
    });

    const jumpProg = document.getElementById('jumpLastProgBtn');
    if (jumpProg && info.lastProgressItem) {
      jumpProg.addEventListener('click', () => {
        state.returnToSeriesAfterDetail = true;
        closeModal('seriesModal');
        openDetailModal(info.lastProgressItem.id);
      });
    }

    const jumpLat = document.getElementById('jumpLatestBtn');
    if (jumpLat && info.latestItem) {
      jumpLat.addEventListener('click', () => {
        state.returnToSeriesAfterDetail = true;
        closeModal('seriesModal');
        openDetailModal(info.latestItem.id);
      });
    }

    openModal('seriesModal');
  }

  function openDashModal() {
    const body = document.getElementById('dashBody');
    const groups = [
      ['reading', '進行中／追番中'],
      ['buy', '待搶購／想買'],
      ['preorder', '待進貨／預購中'],
      ['wishlist', '待看清單']
    ];

    body.innerHTML = groups.map(([st, label]) => {
      const list = allItems.filter((x) => x.status === st);
      return `
        <div class="dash-group">
          <div class="dash-group-title"><span>${escapeHtml(label)}</span><span>${list.length} 筆</span></div>
          ${list.length === 0
            ? `<div style="font-size:12px; color:var(--sub);">目前沒有此狀態項目</div>`
            : list.map((it) => `
              <div class="dash-item" data-dash-id="${escapeHtml(it.id)}">
                ${isSafeImageSrc(it.cover) ? `<img class="dash-item-thumb" src="${escapeHtml(it.cover)}" alt="" />` : '<div class="dash-item-thumb"></div>'}
                <div style="flex:1; min-width:0;">
                  <div style="font-weight:700; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(it.title)}</div>
                  <div style="font-size:11px; color:var(--sub);">${escapeHtml([it.series, it.volume, getProgressSummaryText(it)].filter(Boolean).join(' · '))}</div>
                </div>
              </div>
            `).join('')
          }
        </div>
      `;
    }).join('');

    body.querySelectorAll('[data-dash-id]').forEach((el) => {
      el.addEventListener('click', () => {
        closeModal('dashModal');
        state.returnToSeriesAfterDetail = false;
        openDetailModal(el.dataset.dashId);
      });
    });

    openModal('dashModal');
  }

  function openPerksWallModal() {
    const body = document.getElementById('perksWallBody');
    const allPerks = [];
    allItems.forEach((it) => {
      (it.perksList || []).forEach((p, idx) => {
        if (p.name || p.photo || p.source || p.favorite) {
          allPerks.push({
            item: it,
            perk: p,
            perkIndex: idx,
            favorite: Boolean(p.favorite)
          });
        }
      });
    });

    // 最愛排在前面
    allPerks.sort((a, b) => Number(b.favorite) - Number(a.favorite));
    const visiblePerks = state.perksWallOnlyFav ? allPerks.filter((x) => x.favorite) : allPerks;

    const filterToolbar = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
        <div style="font-size:12px; color:var(--sub);">
          ${state.perksWallOnlyFav ? `最愛特典 ${visiblePerks.length} 筆` : `共 ${allPerks.length} 筆特典（★ 最愛優先，點擊可切上一張／下一張）`}
        </div>
        <button type="button" class="edit-trigger-btn ${state.perksWallOnlyFav ? '' : 'subtle'}" id="togglePerksFavFilterBtn">
          ${state.perksWallOnlyFav ? '★ 只看最愛（已開啟）' : '♡ 只看最愛'}
        </button>
      </div>
    `;

    if (visiblePerks.length === 0) {
      body.innerHTML = filterToolbar + `<div class="empty-state">${state.perksWallOnlyFav ? '目前還沒有標記為「最愛」的特典。' : '尚未紀錄任何特典，編輯收藏時可新增特典名稱與照片。'}</div>`;
    } else {
      const photoEntries = visiblePerks
        .filter((entry) => isSafeImageSrc(entry.perk.photo))
        .map((entry) => ({
          src: entry.perk.photo,
          caption: `${entry.item.title} — ${entry.perk.name || '特典'}${entry.perk.source ? ` (${entry.perk.source})` : ''}`,
          isPerk: true,
          itemId: entry.item.id,
          perkIndex: entry.perkIndex,
          favorite: entry.favorite
        }));

      body.innerHTML = filterToolbar + `
        <div class="perk-wall-grid">
          ${visiblePerks.map((entry, idx) => `
            <div class="perk-wall-card" data-wall-idx="${idx}">
              <div class="perk-wall-img-box">
                ${isSafeImageSrc(entry.perk.photo) ? `<img src="${escapeHtml(entry.perk.photo)}" alt="" />` : '🎁'}
              </div>
              <div style="font-weight:700; font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                ${entry.favorite ? '★ ' : ''}${escapeHtml(entry.perk.name || '特典')}
              </div>
              <div style="font-size:11px; color:var(--sub); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(entry.item.title)}${entry.perk.source ? ` · ${escapeHtml(entry.perk.source)}` : ''}</div>
              <button type="button" class="copy-mini-btn" data-wall-fav="${idx}" style="margin-top:4px;">${entry.favorite ? '★ 最愛' : '♡ 最愛'}</button>
            </div>
          `).join('')}
        </div>
      `;

      body.querySelectorAll('[data-wall-fav]').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const entry = visiblePerks[Number(btn.dataset.wallFav)];
          if (!entry) return;
          const targetItem = allItems.find((x) => x.id === entry.item.id);
          if (!targetItem || !targetItem.perksList[entry.perkIndex]) return;
          targetItem.perksList[entry.perkIndex].favorite = !targetItem.perksList[entry.perkIndex].favorite;
          await dbPut({ ...targetItem, updatedAt: Date.now() });
          await refreshAllItems();
          openPerksWallModal();
        });
      });

      body.querySelectorAll('[data-wall-idx]').forEach((card) => {
        card.addEventListener('click', () => {
          const entry = visiblePerks[Number(card.dataset.wallIdx)];
          if (entry && isSafeImageSrc(entry.perk.photo)) {
            const startIdx = Math.max(0, photoEntries.findIndex((p) => p.itemId === entry.item.id && p.perkIndex === entry.perkIndex));
            openLightbox(entry.perk.photo, '', photoEntries, startIdx);
          } else if (entry) {
            closeModal('perksWallModal');
            openDetailModal(entry.item.id);
          }
        });
      });
    }

    document.getElementById('togglePerksFavFilterBtn')?.addEventListener('click', () => {
      state.perksWallOnlyFav = !state.perksWallOnlyFav;
      openPerksWallModal();
    });

    openModal('perksWallModal');
  }

  function buildShoppingListText() {
    const t = getLangDict();
    const targets = allItems.filter((it) => it.status === 'buy' || it.status === 'preorder');
    if (targets.length === 0) return '';

    const buyList = targets.filter((x) => x.status === 'buy');
    const preList = targets.filter((x) => x.status === 'preorder');
    const lines = [`【購書／採購清單】（共 ${targets.length} 項）`];

    const fmt = (x) => {
      const parts = [x.title];
      if (x.volume) parts.push(`(${x.volume})`);
      if (x.originalTitle) parts.push(`[${x.originalTitle}]`);
      if (x.isbn) parts.push(`ISBN:${x.isbn}`);
      return `• ${parts.join(' ')}`;
    };

    if (buyList.length > 0) {
      lines.push('', `■ ${t.statusBuy}（${buyList.length}）`);
      buyList.forEach((x) => lines.push(fmt(x)));
    }
    if (preList.length > 0) {
      lines.push('', `■ ${t.statusPreorder}（${preList.length}）`);
      preList.forEach((x) => lines.push(fmt(x)));
    }

    return lines.join('\n');
  }

  function openStatsModal() {
    const body = document.getElementById('statsBody');
    const totalCount = allItems.length;
    const doneCount = allItems.filter((x) => x.status === 'done').length;
    const totalSpend = allItems.reduce((sum, x) => sum + (x.bookPrice || 0) + (x.movieCost || 0), 0);
    const totalPerks = allItems.reduce((sum, x) => sum + (x.perksList || []).length, 0);

    const ym = new Date().toISOString().slice(0, 7);
    const monthSpend = allItems.reduce((sum, x) => {
      const d = x.bookPurchaseDate || x.moviePurchaseDate || x.date || '';
      if (d.startsWith(ym)) return sum + (x.bookPrice || 0) + (x.movieCost || 0);
      return sum;
    }, 0);

    const budget = state.monthlyBudget || 0;
    const ratio = budget > 0 ? Math.min(150, Math.round((monthSpend / budget) * 100)) : 0;
    const barCls = ratio > 100 ? 'over' : (ratio >= 80 ? 'near' : '');

    const shopTargets = allItems.filter((x) => x.status === 'buy' || x.status === 'preorder');

    body.innerHTML = `
      <div class="stat-grid">
        <div class="stat-box"><div class="label">總收藏數</div><div class="num">${totalCount}</div></div>
        <div class="stat-box"><div class="label">已完成／已看完</div><div class="num">${doneCount}</div></div>
        <div class="stat-box"><div class="label">累計花費</div><div class="num">$${totalSpend.toLocaleString()}</div></div>
        <div class="stat-box"><div class="label">特典總數</div><div class="num">${totalPerks}</div></div>
      </div>

      ${budget > 0 ? `
        <div class="budget-card">
          <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:700;">
            <span>本月預算進度（${ym}）</span>
            <span>$${monthSpend.toLocaleString()} / $${budget.toLocaleString()}</span>
          </div>
          <div class="budget-bar-track">
            <div class="budget-bar-fill ${barCls}" style="width:${Math.min(100, ratio)}%;"></div>
          </div>
          <div style="font-size:11px; color:var(--sub);">已使用 ${ratio}%</div>
        </div>
      ` : ''}

      <div class="sub-panel">
        <div class="sub-panel-title">🛒 待搶購／待進貨預覽（${shopTargets.length} 筆）</div>
        ${shopTargets.length === 0
          ? `<div style="font-size:12px; color:var(--sub);">目前沒有待搶購或待進貨項目</div>`
          : shopTargets.slice(0, 8).map((x) => `
            <div style="font-size:12px; padding:4px 0; border-bottom:1px dashed var(--border);">
              <strong>[${escapeHtml(getStatusLabel(x.status))}]</strong> ${escapeHtml(x.title)}${x.volume ? `（${escapeHtml(x.volume)}）` : ''}
            </div>
          `).join('')
        }
      </div>
    `;

    openModal('statsModal');
  }

  function openShareModal() {
    const topItems = [...allItems]
      .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.updatedAt || 0) - (a.updatedAt || 0))
      .slice(0, 4);

    document.getElementById('shareCardSub').textContent = `共 ${allItems.length} 筆收藏 · 精選推薦`;
    document.getElementById('shareCardBooks').innerHTML = topItems.length === 0
      ? `<div style="font-size:13px; opacity:0.85;">先新增幾筆收藏，就能生成精選推薦卡！</div>`
      : topItems.map((it) => `
        <div class="share-book-row">
          ${isSafeImageSrc(it.cover) ? `<img src="${escapeHtml(it.cover)}" alt="" />` : '<div style="width:42px;height:62px;border-radius:4px;background:rgba(255,255,255,0.12);"></div>'}
          <div style="flex:1; min-width:0;">
            <div style="font-weight:700; font-size:14px;">${escapeHtml(it.title)}</div>
            <div style="font-size:12px; opacity:0.85;">${escapeHtml(it.author || '')} ${'★'.repeat(it.rating || 0)}</div>
          </div>
        </div>
      `).join('');

    document.getElementById('shareStatus').textContent = '';
    openModal('shareModal');
  }

  // =========================================================================
  // 12. JSON 備份與匯入防呆
  // =========================================================================
  function exportBackupJson() {
    const payload = {
      app: 'BookShelfVault',
      version: '2.8',
      exportedAt: new Date().toISOString(),
      items: allItems,
      settings: {
        lang: state.lang,
        theme: state.theme,
        fontSize: state.fontSize,
        monthlyBudget: state.monthlyBudget,
        pageSize: state.pageSize,
        groupSeries: state.groupSeries,
        customCategories: state.customCategories
      }
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vault-backup-v2.8-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    localStorage.setItem('vault_last_backup_at', String(Date.now()));
    updateBackupReminderBox();
    const st = document.getElementById('backupStatus');
    if (st) st.textContent = `已匯出 ${allItems.length} 筆資料`;
    showToast('已匯出 JSON 備份');
  }

  async function importBackupJsonFile(file) {
    const st = document.getElementById('backupStatus');
    if (!file) return;
    if (file.size > 40_000_000) {
      if (st) st.textContent = '備份檔案過大（上限 40MB）';
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawArr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.items) ? parsed.items : null);
      if (!rawArr) {
        if (st) st.textContent = 'JSON 格式不符，缺少 items 陣列';
        return;
      }
      if (rawArr.length > MAX_IMPORT_ITEMS) {
        if (st) st.textContent = `單次匯入上限為 ${MAX_IMPORT_ITEMS} 筆`;
        return;
      }

      const validItems = rawArr.map((x, idx) => normalizeItemRecord(x, idx)).filter(Boolean);
      const ok = window.confirm(`即將匯入 ${validItems.length} 筆收藏（同 ID 會覆蓋更新，原有其他紀錄會保留）。是否繼續？`);
      if (!ok) return;

      for (const item of validItems) {
        await dbPut(item);
      }
      await refreshAllItems();
      renderTabsBar();
      renderShelf();
      if (st) st.textContent = `成功匯入 ${validItems.length} 筆收藏`;
      showToast(`已匯入 ${validItems.length} 筆資料`);
    } catch {
      if (st) st.textContent = 'JSON 解析失敗，請確認檔案是否完整';
    }
  }

  // =========================================================================
  // 13. 事件綁定與初始化
  // =========================================================================
  function bindEvents() {
    // 點左上角標題：回首頁並打開追蹤紀錄
    document.getElementById('brandHomeBtn')?.addEventListener('click', () => {
      state.mediaFilter = 'all';
      state.tabFilter = 'all';
      state.searchQuery = '';
      state.currentPage = 1;
      const si = document.getElementById('searchInput');
      if (si) si.value = '';
      renderMediaBar();
      renderTabsBar();
      renderShelf();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      openDashModal();
    });

    const searchBar = document.getElementById('searchBar');
    const searchInput = document.getElementById('searchInput');
    document.getElementById('searchToggleBtn')?.addEventListener('click', () => {
      searchBar.classList.toggle('open');
      if (searchBar.classList.contains('open')) searchInput.focus();
    });
    document.getElementById('clearSearchBtn')?.addEventListener('click', () => {
      searchInput.value = '';
      state.searchQuery = '';
      state.currentPage = 1;
      renderShelf();
    });
    searchInput?.addEventListener('input', () => {
      state.searchQuery = searchInput.value;
      state.currentPage = 1;
      renderShelf();
    });

    const moreBtn = document.getElementById('moreMenuBtn');
    const morePop = document.getElementById('morePopover');
    moreBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = morePop.classList.toggle('open');
      moreBtn.setAttribute('aria-expanded', String(isOpen));
    });
    document.addEventListener('click', () => {
      morePop?.classList.remove('open');
      moreBtn?.setAttribute('aria-expanded', 'false');
    });

    const triggerRandom = () => {
      if (allItems.length === 0) { showToast('收藏庫目前是空的'); return; }
      const pick = allItems[Math.floor(Math.random() * allItems.length)];
      state.returnToSeriesAfterDetail = false;
      openDetailModal(pick.id);
    };

    document.getElementById('randomBtn')?.addEventListener('click', triggerRandom);
    document.getElementById('mRandomBtn')?.addEventListener('click', () => { morePop?.classList.remove('open'); triggerRandom(); });

    document.getElementById('dashBtn')?.addEventListener('click', openDashModal);
    document.getElementById('mDashBtn')?.addEventListener('click', () => { morePop?.classList.remove('open'); openDashModal(); });

    document.getElementById('perksWallBtn')?.addEventListener('click', openPerksWallModal);
    document.getElementById('mPerksWallBtn')?.addEventListener('click', () => { morePop?.classList.remove('open'); openPerksWallModal(); });

    document.getElementById('statsBtn')?.addEventListener('click', openStatsModal);
    document.getElementById('mStatsBtn')?.addEventListener('click', () => { morePop?.classList.remove('open'); openStatsModal(); });

    document.getElementById('settingsBtn')?.addEventListener('click', () => openModal('settingsModal'));
    document.getElementById('mSettingsBtn')?.addEventListener('click', () => { morePop?.classList.remove('open'); openModal('settingsModal'); });

    document.getElementById('sortSelect')?.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      localStorage.setItem('vault_sort_by', state.sortBy);
      updateSortOptionsLabels();
      renderShelf();
    });
    document.getElementById('sortDirBtn')?.addEventListener('click', () => {
      if (state.sortBy === 'default') return;
      state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      localStorage.setItem('vault_sort_dir', state.sortDir);
      updateSortOptionsLabels();
      renderShelf();
    });

    document.querySelectorAll('.view-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === state.view);
      btn.addEventListener('click', () => {
        state.view = btn.dataset.view;
        localStorage.setItem('vault_view', state.view);
        document.querySelectorAll('.view-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderShelf();
      });
    });

    const dinoWrap = document.getElementById('dinoLaneWrap');
    dinoWrap?.addEventListener('click', () => {
      if (dinoState.y === 0) dinoState.vy = 4.6;
    });
    dinoWrap?.addEventListener('dblclick', () => fetchWeatherByLocation(true));
    document.getElementById('refreshWeatherBtn')?.addEventListener('click', () => fetchWeatherByLocation(true));

    document.getElementById('addFab')?.addEventListener('click', () => {
      state.activeSeriesContext = null;
      openEditModal(null);
    });
    document.getElementById('scanFab')?.addEventListener('click', startScannerModal);
    document.getElementById('batchPhotoFab')?.addEventListener('click', () => openModal('batchPhotoModal'));

    document.getElementById('closeDetailBtn')?.addEventListener('click', () => closeModal('detailModal'));
    document.getElementById('backToSeriesBtn')?.addEventListener('click', () => {
      const item = allItems.find((x) => x.id === state.currentDetailId);
      closeModal('detailModal');
      if (item && item.series) {
        openSeriesModal(item.series, item.mediaType);
      }
    });
    document.getElementById('cloneNextBtn')?.addEventListener('click', () => {
      const item = allItems.find((x) => x.id === state.currentDetailId);
      if (!item) return;
      closeModal('detailModal');
      openEditModal(null, { cloneFrom: item });
    });
    document.getElementById('editFromDetailBtn')?.addEventListener('click', () => {
      const item = allItems.find((x) => x.id === state.currentDetailId);
      if (!item) return;
      closeModal('detailModal');
      openEditModal(item);
    });

    document.getElementById('closeModalBtn')?.addEventListener('click', () => closeModal('editModal'));
    document.getElementById('fMediaType')?.addEventListener('change', (e) => syncMediaFormPanels(e.target.value));
    document.getElementById('fAcquisition')?.addEventListener('change', (e) => {
      const row = document.getElementById('borrowSourceRow');
      if (row) row.style.display = e.target.value === 'borrowed' ? 'block' : 'none';
    });
    document.getElementById('fTitle')?.addEventListener('input', checkDuplicateHint);
    document.getElementById('fIsbn')?.addEventListener('input', checkDuplicateHint);
    document.getElementById('lookupIsbnBtn')?.addEventListener('click', () => lookupIsbn(document.getElementById('fIsbn').value));

    const coverFileInput = document.getElementById('coverFileInput');
    document.getElementById('coverPickerBox')?.addEventListener('click', () => {
      coverFileInput.value = '';
      coverFileInput.click();
    });
    coverFileInput?.addEventListener('change', async () => {
      const f = coverFileInput.files?.[0];
      if (!f) return;
      const raw = await readFileAsDataUrl(f);
      const comp = await compressImageDataUrl(raw, MAX_IMAGE_PX, 0.84);
      setCoverPreview(comp);
    });
    document.getElementById('clearCoverBtn')?.addEventListener('click', () => setCoverPreview(''));

    document.getElementById('cropCoverBtn')?.addEventListener('click', () => {
      if (!state.editCoverData) { showToast('請先選擇封面圖片'); return; }
      state.cropSourceData = state.editCoverData;
      state.cropRotation = 0;
      const zoomEl = document.getElementById('cropZoomRange');
      if (zoomEl) zoomEl.value = '1';
      renderCropCanvas();
      openModal('cropModal');
    });
    document.getElementById('closeCropBtn')?.addEventListener('click', () => closeModal('cropModal'));
    document.getElementById('cropZoomRange')?.addEventListener('input', renderCropCanvas);
    document.getElementById('cropRotateBtn')?.addEventListener('click', () => {
      state.cropRotation = (state.cropRotation + 90) % 360;
      renderCropCanvas();
    });
    document.getElementById('applyCropBtn')?.addEventListener('click', async () => {
      const c = document.getElementById('cropCanvas');
      if (!c) return;
      const dataUrl = c.toDataURL('image/jpeg', 0.85);
      const comp = await compressImageDataUrl(dataUrl, MAX_IMAGE_PX, 0.84);
      setCoverPreview(comp);
      closeModal('cropModal');
      showToast('已套用裁切封面');
    });

    document.getElementById('addPerkRowBtn')?.addEventListener('click', () => {
      state.editPerksList.push({ name: '', source: '', photo: '', favorite: false });
      renderPerkEditList();
    });
    const perkSingleFileInput = document.getElementById('perkSingleFileInput');
    perkSingleFileInput?.addEventListener('change', async () => {
      const f = perkSingleFileInput.files?.[0];
      const idx = state.activePerkPhotoIndex;
      if (!f || idx === null || !state.editPerksList[idx]) return;
      const raw = await readFileAsDataUrl(f);
      const comp = await compressImageDataUrl(raw, MAX_THUMB_PX, 0.82);
      state.editPerksList[idx].photo = comp;
      renderPerkEditList();
    });

    document.getElementById('addCustomCatBtn')?.addEventListener('click', () => {
      const inp = document.getElementById('newCustomCatInput');
      const val = normalizeCategory(inp.value);
      if (!val) return;
      if (!DEFAULT_CATEGORIES.includes(val) && !state.customCategories.includes(val)) {
        state.customCategories.push(val);
        localStorage.setItem('vault_custom_cats', JSON.stringify(state.customCategories));
      }
      if (!state.selectedFormCategories.includes(val)) {
        state.selectedFormCategories.push(val);
      }
      inp.value = '';
      renderFormTagSelector();
      renderTabsBar();
    });

    document.getElementById('starPicker')?.querySelectorAll('span').forEach((sp) => {
      sp.addEventListener('click', () => {
        const v = Number(sp.dataset.v);
        state.editRating = state.editRating === v ? 0 : v;
        renderStarPicker();
      });
    });

    document.getElementById('bookForm')?.addEventListener('submit', handleFormSubmit);
    document.getElementById('deleteBtn')?.addEventListener('click', async () => {
      const id = document.getElementById('editId').value;
      if (!id) return;
      if (!window.confirm('確定要刪除這筆收藏紀錄嗎？')) return;
      await dbDelete(id);
      await refreshAllItems();
      renderTabsBar();
      renderShelf();
      closeModal('editModal');
      showToast(getLangDict().deletedToast);
    });

    document.getElementById('closeScannerBtn')?.addEventListener('click', stopScannerModal);
    const scanFileInput = document.getElementById('scanFileInput');
    document.getElementById('scanPhotoFallbackBtn')?.addEventListener('click', () => {
      scanFileInput.value = '';
      scanFileInput.click();
    });
    scanFileInput?.addEventListener('change', async () => {
      const f = scanFileInput.files?.[0];
      if (!f || !window.ZXing) return;
      try {
        const reader = new ZXing.BrowserMultiFormatReader();
        const url = await readFileAsDataUrl(f);
        const res = await reader.decodeFromImageUrl(url);
        const code = res?.getText?.().trim();
        stopScannerModal();
        openEditModal(null, { defaultMediaType: 'book' });
        if (code) {
          document.getElementById('fIsbn').value = code;
          lookupIsbn(code);
        }
      } catch {
        showToast('無法從圖片辨識條碼');
      }
    });

    document.getElementById('closeBatchPhotoBtn')?.addEventListener('click', () => closeModal('batchPhotoModal'));
    const batchPhotosInput = document.getElementById('batchPhotosInput');
    document.getElementById('pickBatchPhotosBtn')?.addEventListener('click', () => {
      batchPhotosInput.value = '';
      batchPhotosInput.click();
    });
    batchPhotosInput?.addEventListener('change', () => handleBatchPhotoFiles(batchPhotosInput.files));

    document.getElementById('closeSeriesBtn')?.addEventListener('click', () => {
      state.activeSeriesContext = null;
      closeModal('seriesModal');
    });
    document.getElementById('addToSeriesBtn')?.addEventListener('click', () => {
      if (!state.activeSeriesContext) return;
      const ctx = { ...state.activeSeriesContext };
      const seriesOrig = getSeriesTrackInfo(getSeriesMembers(ctx.seriesName, ctx.mediaType)).seriesOriginalTitle;
      closeModal('seriesModal');
      openEditModal(null, {
        defaultSeries: ctx.seriesName,
        defaultSeriesOriginalTitle: seriesOrig,
        defaultMediaType: ctx.mediaType
      });
    });

    document.getElementById('closeDashBtn')?.addEventListener('click', () => closeModal('dashModal'));
    document.getElementById('closePerksWallBtn')?.addEventListener('click', () => closeModal('perksWallModal'));
    document.getElementById('closeStatsBtn')?.addEventListener('click', () => closeModal('statsModal'));

    document.getElementById('copyShoppingListBtn')?.addEventListener('click', () => {
      const txt = buildShoppingListText();
      if (!txt) {
        showToast(getLangDict().shoppingEmpty);
        return;
      }
      copyToClipboard(txt, getLangDict().shoppingCopied);
    });

    document.getElementById('openShareCardBtn')?.addEventListener('click', () => {
      closeModal('statsModal');
      openShareModal();
    });
    document.getElementById('closeShareBtn')?.addEventListener('click', () => closeModal('shareModal'));
    document.getElementById('downloadShareImgBtn')?.addEventListener('click', async () => {
      const target = document.getElementById('shareCardCapture');
      const st = document.getElementById('shareStatus');
      if (!target || !window.html2canvas) {
        if (st) st.textContent = '圖片匯出元件未載入';
        return;
      }
      if (st) st.textContent = '產生圖片中...';
      try {
        const canvas = await html2canvas(target, { backgroundColor: null, scale: 2 });
        const link = document.createElement('a');
        link.download = `vault-share-${new Date().toISOString().slice(0, 10)}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        if (st) st.textContent = '已下載分享卡圖片';
      } catch {
        if (st) st.textContent = '無法產生圖片，請稍後再試';
      }
    });

    document.getElementById('closeSettingsBtn')?.addEventListener('click', () => closeModal('settingsModal'));
    const langSelect = document.getElementById('langSelect');
    const themeSelect = document.getElementById('themeSelect');
    const fontSelect = document.getElementById('fontSizeSelect');
    const budgetInp = document.getElementById('monthlyBudgetInput');
    const pageSizeSel = document.getElementById('pageSizeSelect');
    const groupSeriesChk = document.getElementById('groupSeriesChk');

    if (langSelect) langSelect.value = state.lang;
    if (themeSelect) themeSelect.value = state.theme;
    if (fontSelect) fontSelect.value = state.fontSize;
    if (budgetInp) budgetInp.value = state.monthlyBudget || '';
    if (pageSizeSel) pageSizeSel.value = String(state.pageSize);
    if (groupSeriesChk) groupSeriesChk.checked = state.groupSeries;

    langSelect?.addEventListener('change', (e) => {
      state.lang = e.target.value;
      localStorage.setItem('vault_lang', state.lang);
      applyAppearance();
    });
    themeSelect?.addEventListener('change', (e) => {
      state.theme = e.target.value;
      localStorage.setItem('vault_theme', state.theme);
      applyAppearance();
    });
    fontSelect?.addEventListener('change', (e) => {
      state.fontSize = e.target.value;
      localStorage.setItem('vault_font_size', state.fontSize);
      applyAppearance();
    });
    budgetInp?.addEventListener('change', (e) => {
      state.monthlyBudget = sanitizeNumber(e.target.value, 0, 100_000_000);
      localStorage.setItem('vault_monthly_budget', String(state.monthlyBudget));
    });
    pageSizeSel?.addEventListener('change', (e) => {
      state.pageSize = Number(e.target.value) || 30;
      localStorage.setItem('vault_page_size', String(state.pageSize));
      state.currentPage = 1;
      renderShelf();
    });
    groupSeriesChk?.addEventListener('change', (e) => {
      state.groupSeries = Boolean(e.target.checked);
      localStorage.setItem('vault_group_series', String(state.groupSeries));
      state.currentPage = 1;
      renderShelf();
    });

    document.getElementById('exportJsonBtn')?.addEventListener('click', exportBackupJson);
    const importFileInput = document.getElementById('importFileInput');
    document.getElementById('importJsonBtn')?.addEventListener('click', () => {
      importFileInput.value = '';
      importFileInput.click();
    });
    importFileInput?.addEventListener('change', () => {
      const f = importFileInput.files?.[0];
      if (f) importBackupJsonFile(f);
    });

    document.getElementById('openChangelogBtn')?.addEventListener('click', () => openModal('changelogModal'));
    document.getElementById('closeChangelogBtn')?.addEventListener('click', () => closeModal('changelogModal'));

    const lb = document.getElementById('imageLightbox');
    document.getElementById('closeLightboxBtn')?.addEventListener('click', closeLightbox);
    lb?.addEventListener('click', (e) => {
      if (e.target === lb) closeLightbox();
    });

    document.querySelectorAll('.modal').forEach((m) => {
      m.addEventListener('click', (e) => {
        if (e.target === m && m.id !== 'cropModal') {
          closeModal(m.id);
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (lb?.classList.contains('open')) {
        if (e.key === 'Escape') { closeLightbox(); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); return; }
        if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); return; }
      }
      if (e.key === 'Escape') {
        const openModals = Array.from(document.querySelectorAll('.modal.open'));
        if (openModals.length > 0) {
          closeModal(openModals[openModals.length - 1].id);
        }
      }
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  async function init() {
    ensureSeriesOriginalTitleField();
    bindEvents();
    startDinoLoop();
    registerServiceWorker();

    try {
      db = await openDatabase();
      await refreshAllItems();
    } catch {
      allItems = [];
      showToast('本機資料庫初始化異常，請檢查瀏覽器儲存權限');
    }

    applyAppearance();
    fetchWeatherByLocation(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
