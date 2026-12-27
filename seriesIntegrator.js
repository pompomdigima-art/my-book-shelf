/**
 * seriesIntegrator.js (Global / Non-Module 版本)
 * 掛載於 window.SeriesIntegrator，讓一般 <script src="..."> 也能直接使用。
 */
((global) => {
  'use strict';

  // [v3.3.3] 智慧標題歸併推導：當系列名稱留白時，嘗試解析「書名 N」或「書名 第N集」推導出系列名稱
  function inferSeriesTitle(title = '') {
    const clean = String(title ?? '').trim();
    if (!clean) return '';
    const match = clean.match(/^(.+?)\s*(?:[第vV]?[olOL\.]*\s*\d+(?:\.\d+)?\s*[集卷話期]?|[\\(（]\d+[\\)）])$/);
    if (match && match[1] && match[1].trim().length >= 2) {
      return match[1].trim();
    }
    return '';
  }

  function normalizeSeriesKey(mediaType = '', seriesName = '') {
    let cleanType = String(mediaType ?? '').trim().toLowerCase();
    // [v3.2.3] 將 book, novel, manga 歸併為相同的圖書大類 Key，解決電腦版大卡片同系列無法合併問題
    if (cleanType === 'book' || cleanType === 'novel' || cleanType === 'manga') {
      cleanType = 'book_group';
    }
    const cleanSeries = String(seriesName ?? '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
    return `${cleanType}::${cleanSeries}`;
  }

  function alignSeriesName(entry, allEntries = []) {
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

  function parseVolumeNumber(entry) {
    const raw = String(entry?.volume ?? entry?.episode ?? entry?.title ?? '');
    const match = raw.match(/(\d+(?:\.\d+)?)/);
    return match ? Number(match[1]) : null;
  }

  function suggestNextVolume(groupItems = []) {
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

  function summarizeSeriesStatus(items = []) {
    const counts = {};
    for (const it of items) {
      const st = it.status || '未分類';
      counts[st] = (counts[st] || 0) + 1;
    }
    return counts;
  }

  function buildHomeDisplayItems(entries = [], options = {}) {
    const {
      mergeSeries = true,
      searchQuery = '',
      statusFilter = 'all',
      mediaFilter = 'all',
    } = options;

    const q = String(searchQuery ?? '').trim().toLowerCase();

    const fullSeriesMap = new Map();
    for (const item of entries) {
      // [v3.3.3] 優先取手填系列名，留白時嘗試自動推導標題
      const effectiveSeries = String(item?.series ?? '').trim() || inferSeriesTitle(item?.title);
      if (!effectiveSeries) continue;
      const key = normalizeSeriesKey(item.mediaType, effectiveSeries);
      if (!fullSeriesMap.has(key)) {
        fullSeriesMap.set(key, []);
      }
      fullSeriesMap.get(key).push(item);
    }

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
        matchedCount: q ? matchedInSeries.length : null,
        latestEntry: latestItem,
        nextVolumeSuggestion,
        statusSummary: summarizeSeriesStatus(sortedItems),
      });
    }

    return output;
  }

  function createNextVolumeDraft(seriesCardModel) {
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

  global.SeriesIntegrator = {
    normalizeSeriesKey,
    alignSeriesName,
    parseVolumeNumber,
    suggestNextVolume,
    buildHomeDisplayItems,
    createNextVolumeDraft,
  };
})(window);
