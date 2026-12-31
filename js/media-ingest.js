media_ingest_code = '''(() => {
  'use strict';

  const { MAX_IMAGE_PX, MAX_THUMB_PX } = window.VaultTaxonomy;
  const { state, isSafeImageSrc, showToast, dbPut, refreshAllItems, normalizeItemRecord } = window.VaultCore;

  let codeReader = null;
  let scannerStream = null;
  let scannerLocked = false;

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
        if (width > maxSide || height > maxSide) {
          if (width >= height) { height = Math.round((height * maxSide) / width); width = maxSide; }
          else { width = Math.round((width * maxSide) / height); height = maxSide; }
        }
        const c = document.createElement('canvas');
        c.width = width; c.height = height;
        c.getContext('2d').drawImage(img, 0, 0, width, height);
        try { resolve(c.toDataURL('image/jpeg', quality)); } catch { resolve(dataUrl); }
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
      canvas.width = 300; canvas.height = 450;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 300, 450);
      ctx.save();
      ctx.translate(150, 225);
      ctx.rotate((state.cropRotation * Math.PI) / 180);
      ctx.scale(zoom, zoom);
      const rot90 = Math.abs(state.cropRotation % 180) === 90;
      const iw = rot90 ? img.height : img.width;
      const ih = rot90 ? img.width : img.height;
      const scale = Math.max(300 / iw, 450 / ih);
      ctx.drawImage(img, (-img.width * scale) / 2, (-img.height * scale) / 2, img.width * scale, img.height * scale);
      ctx.restore();
    };
    img.src = state.cropSourceData;
  }

  function normalizeIsbnCode(rawIsbn) {
    const clean = String(rawIsbn || '').replace(/[^0-9Xx]/g, '').toUpperCase();
    if (clean.length === 13 && (clean.startsWith('978') || clean.startsWith('979'))) {
      let sum = 0;
      for (let i = 0; i < 12; i++) sum += Number(clean[i]) * (i % 2 === 0 ? 1 : 3);
      return ((10 - (sum % 10)) % 10) === Number(clean[12]) ? clean : '';
    }
    if (clean.length === 10) {
      let sum = 0;
      for (let i = 0; i < 9; i++) sum += Number(clean[i]) * (10 - i);
      const last = clean[9] === 'X' ? 10 : Number(clean[9]);
      return (sum + last) % 11 === 0 ? clean : '';
    }
    return '';
  }

  async function lookupIsbn(rawIsbn) {
    const rawClean = String(rawIsbn || '').replace(/[^0-9Xx]/g, '').toUpperCase();
    const validIsbn = normalizeIsbnCode(rawClean);
    const statusEl = document.getElementById('isbnLookupStatus');
    const isbnInp = document.getElementById('fIsbn');
    if (!rawClean) { if (statusEl) statusEl.textContent = '請先輸入或掃描 ISBN'; return; }
    if (isbnInp) isbnInp.value = rawClean;
    if (statusEl) statusEl.textContent = `查詢 Google Books 中（${validIsbn || rawClean}）...`;
    try {
      const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${encodeURIComponent(validIsbn || rawClean)}`);
      const data = await res.json();
      const info = data?.items?.[0]?.volumeInfo;
      if (!info) { if (statusEl) statusEl.textContent = '查無此 ISBN 書訊'; return; }
      const titleInput = document.getElementById('fTitle');
      const authorInput = document.getElementById('fAuthor');
      const pubInput = document.getElementById('fPublisher');
      if (titleInput && !titleInput.value.trim()) titleInput.value = info.title || '';
      if (authorInput && !authorInput.value.trim() && Array.isArray(info.authors)) authorInput.value = info.authors.join('、');
      if (pubInput && !pubInput.value.trim() && info.publisher) pubInput.value = info.publisher;
      if (statusEl) statusEl.textContent = '已帶入書訊！';
    } catch {
      if (statusEl) statusEl.textContent = '查書連線失敗';
    }
  }

  async function runCoverOcr() {
    if (!state.editCoverData || !window.Tesseract) { showToast('請先選擇封面圖片', 'warning'); return; }
    showToast('正在辨識封面文字...');
    try {
      const ocrRes = await Tesseract.recognize(state.editCoverData, 'chi_tra+eng');
      const lines = (ocrRes?.data?.text || '').split(/\\r?\\n/).map((s) => s.trim()).filter((s) => s.length > 1);
      const titleInp = document.getElementById('fTitle');
      if (titleInp && !titleInp.value.trim() && lines.length > 0) titleInp.value = lines[0];
      showToast('OCR 辨識完成！');
    } catch {
      showToast('OCR 辨識失敗', 'warning');
    }
  }

  function releaseScannerMediaOnly() {
    scannerLocked = false;
    try { codeReader?.reset?.(); codeReader = null; } catch {}
    try { scannerStream?.getTracks?.().forEach((tr) => { tr.stop(); tr.enabled = false; }); scannerStream = null; } catch {}
  }

  async function startScannerModal() {
    releaseScannerMediaOnly();
    window.VaultModals.openModal('scannerModal');
    const statusEl = document.getElementById('scannerStatus');
    const videoEl = document.getElementById('scannerVideo');
    if (!window.ZXing || !navigator.mediaDevices?.getUserMedia) {
      if (statusEl) statusEl.textContent = '請改用相簿選圖或手動輸入。';
      return;
    }
    try {
      codeReader = new ZXing.BrowserMultiFormatReader();
      scannerStream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } });
      videoEl.srcObject = scannerStream;
      await videoEl.play();
      codeReader.decodeFromStream(scannerStream, videoEl, (result) => {
        if (scannerLocked || !result?.getText) return;
        const text = result.getText().trim();
        if (!text) return;
        scannerLocked = true;
        stopScannerModal();
        window.VaultModals.openEditModal(null, { defaultMediaType: 'book' });
        document.getElementById('fIsbn').value = text;
        lookupIsbn(text);
      });
    } catch {
      releaseScannerMediaOnly();
      if (statusEl) statusEl.textContent = '無法開啟相機，請改用相簿選圖。';
    }
  }

  function stopScannerModal() {
    releaseScannerMediaOnly();
    window.VaultModals.closeModal('scannerModal');
  }

  async function handleBatchPhotoFiles(files) {
    const statusEl = document.getElementById('batchPhotoStatus');
    const mediaType = document.getElementById('batchMediaType').value;
    const statusVal = document.getElementById('batchStatus').value;
    const list = Array.from(files || []).slice(0, 20);
    let added = 0;
    for (let i = 0; i < list.length; i++) {
      if (statusEl) statusEl.textContent = `處理第 ${i + 1} / ${list.length} 張...`;
      const rawUrl = await readFileAsDataUrl(list[i]);
      const compCover = await compressImageDataUrl(rawUrl, MAX_THUMB_PX, 0.8);
      const rec = normalizeItemRecord({
        mediaType,
        title: list[i].name.replace(/\\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || `未命名 ${i + 1}`,
        status: statusVal,
        date: new Date().toISOString().slice(0, 10),
        cover: compCover,
        updatedAt: Date.now() + i
      });
      if (rec) { await dbPut(rec); added += 1; }
    }
    await refreshAllItems();
    window.VaultShelfUI.renderTabsBar();
    window.VaultShelfUI.renderShelf();
    showToast(`已建立 ${added} 筆收藏`);
  }

  window.VaultMediaIngest = {
    readFileAsDataUrl, compressImageDataUrl, renderCropCanvas, lookupIsbn, runCoverOcr,
    releaseScannerMediaOnly, startScannerModal, stopScannerModal, handleBatchPhotoFiles
  };
})();
'''
