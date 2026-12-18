/**
 * seriesIntegrator.js
 * 同系列書在首頁只出現一次、完整整合，並支援搜尋命中數、下一集提示與自動對齊系列名。
 */

export function normalizeSeriesKey(mediaType = '', seriesName = '') {
  const cleanType = String(mediaType ?? '').trim().toLowerCase();
  const cleanSeries = String(seriesName ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
  return `${cleanType}::${cleanSeries}`;
}

/**
 * 新增或編輯單筆書籍／作品時，自動整理系列名稱空白，並沿用既有同系列原文名稱，
 * 避免大小寫或全半形空白差異導致系列被拆散。
 */
export function alignSeriesName(entry, allEntries = []) {
  const trimmed = String(entry?.series ?? '').trim().replace(/\s+/g, ' ');
  if (!trimmed) {
    return { ...entry, series: '' };
  }

  const targetKey = normalizeSeriesKey(entry.mediaType, trimmed);
  const existing = allEntries.find(
    (item) =>
      item.id !== entry.id &&
      item.series &&
      normalizeSeriesKey(item.mediaType, item.series) === targetKey
  );

  return {
    ...entry,
    series: existing ? existing.series : trimmed,
  };
}

/**
 * 解析集數數字（支援「第 3 集」、「3」、「Vol.3」等常見寫法），用於排序與推算下一集。
 */
export function parseVolumeNumber(entry) {
  const raw = String(entry?.volume ?? entry?.episode ?? entry?.title ?? '');
  const match = raw.match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

/**
 * 計算同系列中「下一集」的建議編號（例如目前最高到第 5 集，建議第 6 集）。
 */
export function suggestNextVolume(groupItems = []) {
  const nums = groupItems
    .map(parseVolumeNumber)
    .filter((n) => typeof n === 'number' && !Number.isNaN(n));

  if (nums.length === 0) {
    return groupItems.length > 0 ? `第 ${groupItems.length + 1} 集` : '第 1 集';
  }
  const maxVol = Math.max(...nums);
  const nextNum = Number.isInteger(maxVol) ? maxVol + 1 : Math.floor(maxVol) + 1;
  return `第 ${nextNum} 集`;
}

/**
 * 整合首頁顯示項目：
 * - mergeSeries === false：維持單筆卡片
 * - mergeSeries === true：同系列（同媒體類型 + 標準化系列名）在整個首頁只輸出一張整合卡片，
 *   不會在其他區域或篩選結果中重複出現；若有搜尋關鍵字，會附上「符合 X 筆」提示。
 */
export function buildHomeDisplayItems(entries = [], options = {}) {
  const {
    mergeSeries = true,
    searchQuery = '',
    statusFilter = 'all',
    mediaFilter = 'all',
  } = options;

  const q = String(searchQuery ?? '').trim().toLowerCase();

  // 先建立全庫系列索引，讓系列卡能看到「整套」資訊，而不只是單一分頁下的殘缺片段
  const fullSeriesMap = new Map();
  for (const item of entries) {
    if (!item?.series || !String(item.series).trim()) continue;
    const key = normalizeSeriesKey(item.mediaType, item.series);
    if (!fullSeriesMap.has(key)) {
      fullSeriesMap.set(key, []);
    }
    fullSeriesMap.get(key).push(item);
  }

  // 篩選符合目前條件的項目
  const matchedEntries = entries.filter((item) => {
    const passStatus = statusFilter === 'all' || item.status === statusFilter;
    const passMedia = mediaFilter === 'all' || item.mediaType === mediaFilter;
    if (!passStatus || !passMedia) return false;

    if (!q) return true;
    const haystack = [
      item.title,
      item.series,
      item.author,
      item.volume,
      item.note,
      item.tags?.join(' '),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  if (!mergeSeries) {
    return matchedEntries.map((item) => ({
      type: 'single',
      id: item.id,
      entry: item,
      matchedCount: 1,
    }));
  }

  const emittedSeriesKeys = new Set();
  const output = [];

  for (const item of matchedEntries) {
    const hasSeries = Boolean(item?.series && String(item.series).trim());

    if (!hasSeries) {
      output.push({
        type: 'single',
        id: item.id,
        entry: item,
        matchedCount: 1,
      });
      continue;
    }

    const seriesKey = normalizeSeriesKey(item.mediaType, item.series);
    // 確保同系列在整個首頁只出現一次
    if (emittedSeriesKeys.has(seriesKey)) {
      continue;
    }
    emittedSeriesKeys.add(seriesKey);

    const allInSeries = fullSeriesMap.get(seriesKey) ?? [item];
    const matchedInSeries = matchedEntries.filter(
      (m) => normalizeSeriesKey(m.mediaType, m.series) === seriesKey
    );

    const sortedItems = [...allInSeries].sort((a, b) => {
      const va = parseVolumeNumber(a);
      const vb = parseVolumeNumber(b);
      if (va !== null && vb !== null && va !== vb) return va - vb;
      return String(a.updatedAt ?? '').localeCompare(String(b.updatedAt ?? ''));
    });

    const latestItem = sortedItems[sortedItems.length - 1] ?? item;
    const nextVolumeSuggestion = suggestNextVolume(sortedItems);

    output.push({
      type: 'series',
      id: `series:${seriesKey}`,
      seriesKey,
      seriesName: latestItem.series,
      mediaType: latestItem.mediaType,
      items: sortedItems,
      totalCount: sortedItems.length,
      matchedCount: q ? matchedInSeries.length : null, // 搜尋時顯示「符合 X 筆」
      latestEntry: latestItem,
      nextVolumeSuggestion,
      statusSummary: summarizeSeriesStatus(sortedItems),
    });
  }

  return output;
}

function summarizeSeriesStatus(items = []) {
  const counts = {};
  for (const it of items) {
    const st = it.status || '未分類';
    counts[st] = (counts[st] || 0) + 1;
  }
  return counts;
}

/**
 * 點擊系列卡片「＋ 新增下一集」時，產生下一集的草稿資料，方便直接開啟表單或寫入。
 */
export function createNextVolumeDraft(seriesCardModel) {
  const base = seriesCardModel.latestEntry ?? {};
  return {
    title: `${seriesCardModel.seriesName} ${seriesCardModel.nextVolumeSuggestion}`,
    series: seriesCardModel.seriesName,
    volume: seriesCardModel.nextVolumeSuggestion,
    mediaType: seriesCardModel.mediaType,
    author: base.author ?? '',
    status: base.status ?? '待購',
  };
}
