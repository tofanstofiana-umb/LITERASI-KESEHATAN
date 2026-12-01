(function () {
  'use strict';

  const STORE_KEY = 'saktiPremiumProgress.v2';
  const LAST_KEY = 'saktiPremiumLastOpened.v2';
  const FONT_KEY = 'saktiAccessibilityFont.v1';
  const EASY_KEY = 'saktiEasyReading.v1';
  const FALLBACK_PREFIX = 'saktiFallback.v1.';
  const pageKey = decodeURIComponent((location.pathname.split('/').pop() || 'index.html').replace(/\+/g, ' '));
  const isIndex = pageKey.toLowerCase() === 'index.html' || pageKey === '';

  const storage = {
    get(key, fallback) {
      try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : value;
      } catch (error) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
        return true;
      } catch (error) {
        return false;
      }
    },
    remove(key) {
      try {
        localStorage.removeItem(key);
        return true;
      } catch (error) {
        return false;
      }
    }
  };

  function readStore() {
    try {
      return JSON.parse(storage.get(STORE_KEY, '{}')) || {};
    } catch (error) {
      return {};
    }
  }

  function writeStore(store) {
    storage.set(STORE_KEY, JSON.stringify(store));
  }

  function normalizeKey(value) {
    try {
      return decodeURIComponent((value || '').split('#')[0].split('?')[0]).replace(/^\.\//, '');
    } catch (error) {
      return value || '';
    }
  }

  function toast(message, duration) {
    let node = document.querySelector('.sakti-premium-toast');
    if (!node) {
      node = document.createElement('div');
      node.className = 'sakti-premium-toast';
      node.setAttribute('role', 'status');
      node.setAttribute('aria-live', 'polite');
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.classList.add('show');
    window.clearTimeout(node._hideTimer);
    node._hideTimer = window.setTimeout(() => node.classList.remove('show'), duration || 2200);
  }

  function ensureSkipLink() {
    const main = document.querySelector('main, [role="main"], .app');
    if (!main || document.querySelector('.sakti-skip-link, .skip-link, a[href="#mainContent"]')) return;
    if (!main.id) main.id = 'mainContent';
    const link = document.createElement('a');
    link.className = 'sakti-skip-link';
    link.href = '#' + main.id;
    link.textContent = 'Lewati ke konten utama';
    document.body.insertBefore(link, document.body.firstChild);
  }

  function setFontSize(size, announce) {
    const valid = ['normal', 'besar', 'sangat-besar'];
    const selected = valid.includes(size) ? size : 'normal';
    document.documentElement.dataset.saktiFont = selected;
    storage.set(FONT_KEY, selected);
    document.querySelectorAll('[data-sakti-font]').forEach(button => {
      const active = button.dataset.saktiFont === selected;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (announce) {
      const labels = { normal: 'normal', besar: 'besar', 'sangat-besar': 'sangat besar' };
      toast('Ukuran huruf ' + labels[selected] + '.');
    }
  }

  function toggleEasyReading(force, announce) {
    const next = typeof force === 'boolean' ? force : !document.body.classList.contains('sakti-easy-reading');
    document.body.classList.toggle('sakti-easy-reading', next);
    storage.set(EASY_KEY, next ? '1' : '0');
    document.querySelectorAll('[data-sakti-easy]').forEach(button => {
      button.classList.toggle('active', next);
      button.setAttribute('aria-pressed', String(next));
      button.textContent = next ? 'Keluar Mode Mudah' : 'Mode Mudah Dibaca';
    });
    if (announce) toast(next ? 'Mode mudah dibaca diaktifkan.' : 'Tampilan normal diaktifkan.');
  }

  function createGuideDialog() {
    if (document.getElementById('saktiGuideDialog')) return;
    const backdrop = document.createElement('div');
    backdrop.className = 'sakti-global-dialog';
    backdrop.id = 'saktiGuideDialog';
    backdrop.hidden = true;
    backdrop.innerHTML = [
      '<div class="sakti-global-dialog-card" role="dialog" aria-modal="true" aria-labelledby="saktiGuideHeading">',
      '  <button class="sakti-global-dialog-close" type="button" aria-label="Tutup panduan">×</button>',
      '  <p class="sakti-global-eyebrow">Panduan Penggunaan</p>',
      '  <h2 id="saktiGuideHeading">Cara menggunakan aplikasi SAKTI</h2>',
      '  <ol class="sakti-guide-list">',
      '    <li><b>Pilih materi.</b><span>Buka Katalog untuk memilih topik dan bentuk teks yang tersedia.</span></li>',
      '    <li><b>Ikuti tahap materi.</b><span>Gunakan tombol tahap atau navigasi di dalam modul secara berurutan.</span></li>',
      '    <li><b>Atur tampilan.</b><span>Gunakan A, A+, atau A++ dan Mode Mudah Dibaca untuk meningkatkan keterbacaan.</span></li>',
      '    <li><b>Isi dan simpan.</b><span>Jawaban disimpan pada browser perangkat ini. Hindari data pribadi pada perangkat bersama.</span></li>',
      '    <li><b>Selesai membaca.</b><span>Pilih Kembali ke Katalog atau Beranda Utama pada bagian akhir materi.</span></li>',
      '  </ol>',
      '  <div class="sakti-guide-actions">',
      '    <a class="sakti-global-btn primary" href="index.html#katalog">Buka Katalog</a>',
      '    <button class="sakti-global-btn" type="button" data-close-guide>Tutup Panduan</button>',
      '  </div>',
      '</div>'
    ].join('');
    document.body.appendChild(backdrop);

    function close() {
      backdrop.hidden = true;
      document.body.classList.remove('sakti-dialog-open');
    }
    backdrop.addEventListener('click', event => {
      if (event.target === backdrop || event.target.closest('.sakti-global-dialog-close, [data-close-guide]')) close();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !backdrop.hidden) close();
    });
  }

  function openGuide() {
    createGuideDialog();
    const dialog = document.getElementById('saktiGuideDialog');
    dialog.hidden = false;
    document.body.classList.add('sakti-dialog-open');
    const close = dialog.querySelector('.sakti-global-dialog-close');
    if (close) close.focus();
  }

  function createCoreSummaryDialog() {
    if (document.getElementById('saktiCoreDialog')) return;
    const backdrop = document.createElement('div');
    backdrop.className = 'sakti-global-dialog';
    backdrop.id = 'saktiCoreDialog';
    backdrop.hidden = true;
    backdrop.innerHTML = [
      '<div class="sakti-global-dialog-card sakti-core-card" role="dialog" aria-modal="true" aria-labelledby="saktiCoreHeading">',
      '  <button class="sakti-global-dialog-close" type="button" aria-label="Tutup inti materi">×</button>',
      '  <p class="sakti-global-eyebrow">Versi informatif ringkas</p>',
      '  <h2 id="saktiCoreHeading">Inti materi</h2>',
      '  <p class="sakti-core-note">Bagian ini menyusun ulang poin yang sudah ada pada materi, tanpa menambahkan informasi medis baru.</p>',
      '  <div class="sakti-core-content"></div>',
      '  <div class="sakti-guide-actions"><button class="sakti-global-btn primary" type="button" data-close-core>Kembali ke Materi</button></div>',
      '</div>'
    ].join('');
    document.body.appendChild(backdrop);

    function close() {
      backdrop.hidden = true;
      document.body.classList.remove('sakti-dialog-open');
    }
    backdrop.addEventListener('click', event => {
      if (event.target === backdrop || event.target.closest('.sakti-global-dialog-close, [data-close-core]')) close();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !backdrop.hidden) close();
    });
  }

  function cleanText(value) {
    return (value || '').replace(/\s+/g, ' ').trim();
  }

  function openCoreSummary() {
    createCoreSummaryDialog();
    const dialog = document.getElementById('saktiCoreDialog');
    const content = dialog.querySelector('.sakti-core-content');
    const title = cleanText((document.querySelector('h1') || document.querySelector('title')).textContent);
    const description = document.querySelector('meta[name="description"]');
    const snippets = [];
    const seen = new Set();

    function add(text) {
      const value = cleanText(text);
      if (value.length < 28 || value.length > 280 || seen.has(value.toLowerCase())) return;
      if (/^(sebelumnya|selanjutnya|kembali|salin|cetak|reset|buka aplikasi)/i.test(value)) return;
      seen.add(value.toLowerCase());
      snippets.push(value);
    }

    if (description) add(description.content);
    document.querySelectorAll('main li, .app li, main .notice, .app .notice, main .alert, .app .alert, main .mini-card, .app .mini-card, main .fact, .app .fact').forEach(node => add(node.textContent));
    if (snippets.length < 8) {
      document.querySelectorAll('main p, .app p').forEach(node => add(node.textContent));
    }

    const selected = snippets.slice(0, 18);
    content.innerHTML = '<h3>' + escapeHtml(title || 'Materi SAKTI') + '</h3>' +
      (selected.length ? '<ul>' + selected.map(item => '<li>' + escapeHtml(item) + '</li>').join('') + '</ul>' : '<p>Poin ringkas belum tersedia pada modul ini. Gunakan Mode Mudah Dibaca untuk menampilkan materi secara linear.</p>');
    dialog.hidden = false;
    document.body.classList.add('sakti-dialog-open');
    const close = dialog.querySelector('.sakti-global-dialog-close');
    if (close) close.focus();
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
  }

  function createAccessibilityBar() {
    if (document.querySelector('.sakti-accessibility-bar')) return;
    const bar = document.createElement('nav');
    bar.className = 'sakti-accessibility-bar';
    bar.setAttribute('aria-label', 'Navigasi utama dan pengaturan tampilan');
    const homeLinks = isIndex ? '' : [
      '<a class="sakti-global-btn primary" href="index.html">Beranda Utama</a>',
      '<a class="sakti-global-btn" href="index.html#katalog">Katalog</a>'
    ].join('');
    bar.innerHTML = [
      '<div class="sakti-accessibility-inner">',
      '  <div class="sakti-global-nav">', homeLinks,
      '    <button class="sakti-global-btn" type="button" data-open-guide>Panduan</button>',
      !isIndex ? '    <button class="sakti-global-btn" type="button" data-open-core>Inti Materi</button>' : '',
      '  </div>',
      '  <div class="sakti-font-tools" aria-label="Pilih ukuran huruf">',
      '    <span>Ukuran teks</span>',
      '    <button type="button" data-sakti-font="normal" aria-label="Ukuran teks normal">A</button>',
      '    <button type="button" data-sakti-font="besar" aria-label="Ukuran teks besar">A+</button>',
      '    <button type="button" data-sakti-font="sangat-besar" aria-label="Ukuran teks sangat besar">A++</button>',
      '    <button class="sakti-easy-button" type="button" data-sakti-easy>Mode Mudah Dibaca</button>',
      '  </div>',
      '</div>'
    ].join('');
    document.body.insertBefore(bar, document.body.firstChild);

    bar.addEventListener('click', event => {
      const fontButton = event.target.closest('[data-sakti-font]');
      if (fontButton) setFontSize(fontButton.dataset.saktiFont, true);
      if (event.target.closest('[data-sakti-easy]')) toggleEasyReading(undefined, true);
      if (event.target.closest('[data-open-guide]')) openGuide();
      if (event.target.closest('[data-open-core]')) openCoreSummary();
    });
  }

  function relabelInternalHomeButtons() {
    if (isIndex) return;
    document.querySelectorAll('button[data-to="home"], button[data-target="home"], button[data-target="beranda"], button[data-nav="beranda"]').forEach(button => {
      button.setAttribute('aria-label', 'Kembali ke awal materi');
      const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(node => {
        if (/Beranda/i.test(node.nodeValue)) node.nodeValue = node.nodeValue.replace(/Beranda/gi, 'Awal Materi');
      });
    });
  }

  function addCompletionNavigation() {
    if (isIndex || document.querySelector('.sakti-completion-nav')) return;
    const block = document.createElement('aside');
    block.className = 'sakti-completion-nav';
    block.setAttribute('aria-label', 'Navigasi setelah selesai membaca');
    block.innerHTML = [
      '<div><b>Selesai membaca materi ini?</b><span>Pilih tujuan berikutnya tanpa harus mencari tombol kembali.</span></div>',
      '<div class="sakti-completion-actions">',
      '  <a class="sakti-global-btn primary" href="index.html#katalog">Pilih Materi Lain</a>',
      '  <a class="sakti-global-btn" href="index.html">Beranda Utama</a>',
      '  <button class="sakti-global-btn" type="button" data-scroll-top>Awal Materi</button>',
      '</div>'
    ].join('');

    const summary = document.getElementById('ringkasan');
    if (summary) summary.appendChild(block);
    else document.body.appendChild(block);

    block.addEventListener('click', event => {
      if (event.target.closest('[data-scroll-top]')) window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function enhanceExistingHomeReturn() {
    const homeReturn = document.querySelector('.sakti-home-return');
    if (!homeReturn) return;
    homeReturn.href = 'index.html#katalog';
    homeReturn.setAttribute('aria-label', 'Kembali ke Katalog SAKTI');
    const text = homeReturn.querySelector('span') || homeReturn;
    text.textContent = 'Pilih Materi Lain';
    homeReturn.classList.add('sakti-home-return-static');
    if (homeReturn.parentElement !== document.body) document.body.appendChild(homeReturn);
  }

  function controlKey(control, index) {
    return FALLBACK_PREFIX + pageKey + '.' + (control.id || control.name || control.dataset.save || control.dataset.choice || control.getAttribute('aria-label') || control.type || control.tagName) + '.' + index;
  }

  function persistControls(showMessage) {
    let saved = 0;
    const controls = Array.from(document.querySelectorAll('textarea, input:not([type="button"]):not([type="submit"]):not([type="hidden"]), select'));
    controls.forEach((control, index) => {
      const key = controlKey(control, index);
      const value = (control.type === 'checkbox' || control.type === 'radio') ? String(control.checked) : control.value;
      if (storage.set(key, value)) saved++;
    });
    if (showMessage) toast(saved ? 'Jawaban berhasil disimpan pada perangkat ini.' : 'Penyimpanan browser tidak tersedia.');
    return saved;
  }

  function restoreControls() {
    const controls = Array.from(document.querySelectorAll('textarea, input:not([type="button"]):not([type="submit"]):not([type="hidden"]), select'));
    controls.forEach((control, index) => {
      const value = storage.get(controlKey(control, index), null);
      if (value === null) return;
      if (control.type === 'checkbox' || control.type === 'radio') {
        if (!control.checked) control.checked = value === 'true';
      } else if (!control.value) {
        control.value = value;
      }
    });
  }

  function enhanceSaving() {
    if (isIndex) return;
    restoreControls();
    document.addEventListener('input', event => {
      if (event.target.matches('textarea, input, select')) persistControls(false);
    });
    document.addEventListener('change', event => {
      if (event.target.matches('textarea, input, select')) persistControls(false);
    });
    document.addEventListener('click', event => {
      const button = event.target.closest('button, a');
      if (!button) return;
      const label = cleanText(button.textContent);
      if (/simpan/i.test(label) && !/cetak/i.test(label)) {
        window.setTimeout(() => persistControls(true), 30);
      }
    }, true);
  }

  function standardizeExpandedImage() {
    const image = document.querySelector('.modal-bg.open .poster-full, .modal.open .poster-full, [role="dialog"] .poster-full');
    if (!image || image.closest('.sakti-image-pan')) return;
    const pan = document.createElement('div');
    pan.className = 'sakti-image-pan';
    pan.setAttribute('tabindex', '0');
    pan.setAttribute('aria-label', 'Infografis dapat digulir ke segala arah');
    const canvas = document.createElement('div');
    canvas.className = 'sakti-image-canvas';
    image.parentNode.insertBefore(pan, image);
    pan.appendChild(canvas);
    canvas.appendChild(image);

    let zoom = 1;
    const toolbar = document.createElement('div');
    toolbar.className = 'sakti-image-toolbar';
    toolbar.innerHTML = [
      '<button type="button" data-image-zoom="out" aria-label="Perkecil infografis">−</button>',
      '<output aria-live="polite">100%</output>',
      '<button type="button" data-image-zoom="in" aria-label="Perbesar infografis">+</button>',
      '<button type="button" data-image-zoom="reset">Atur Ulang</button>'
    ].join('');
    pan.parentNode.insertBefore(toolbar, pan);

    function paint() {
      image.style.width = Math.round(zoom * 100) + '%';
      image.style.maxWidth = 'none';
      toolbar.querySelector('output').textContent = Math.round(zoom * 100) + '%';
    }
    toolbar.addEventListener('click', event => {
      const action = event.target.dataset.imageZoom;
      if (!action) return;
      if (action === 'in') zoom = Math.min(3, zoom + 0.25);
      if (action === 'out') zoom = Math.max(0.75, zoom - 0.25);
      if (action === 'reset') zoom = 1;
      paint();
    });
    paint();
  }

  function enhanceInfographics() {
    document.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (/perbesar poster/i.test(cleanText(button.textContent))) {
        window.setTimeout(standardizeExpandedImage, 40);
      }
    }, true);
  }

  function enhanceIndex() {
    const modules = Array.from(document.querySelectorAll('.module[href]'));
    const toolbar = document.querySelector('.toolbar');
    if (!modules.length || !toolbar) return;

    const dashboard = document.createElement('section');
    dashboard.className = 'sakti-premium-dashboard';
    dashboard.setAttribute('aria-label', 'Dashboard progres belajar');
    dashboard.innerHTML = [
      '<div class="sakti-premium-dashboard-grid">',
      '  <div><h3>Dashboard Belajar SAKTI</h3><p>Pantau modul yang sudah dibuka, lanjutkan bacaan terakhir, dan gunakan katalog sebagai pusat kendali literasi kesehatan.</p></div>',
      '  <div class="sakti-premium-metric"><span>Selesai</span><strong data-premium-done>0</strong></div>',
      '  <div class="sakti-premium-metric"><span>Sedang dibaca</span><strong data-premium-started>0</strong></div>',
      '  <div class="sakti-premium-metric"><span>Rata-rata progres</span><strong data-premium-average>0%</strong></div>',
      '</div>'
    ].join('');
    toolbar.parentNode.insertBefore(dashboard, toolbar);

    modules.forEach(module => {
      const key = normalizeKey(module.getAttribute('href'));
      module.dataset.progressKey = key;
      module.addEventListener('click', () => storage.set(LAST_KEY, key));
      if (!module.querySelector('.sakti-premium-card-status')) {
        const status = document.createElement('span');
        status.className = 'sakti-premium-card-status';
        status.innerHTML = '<span class="sakti-premium-status-row"><span data-premium-label>Belum mulai</span><span data-premium-percent>0%</span></span><span class="sakti-premium-meter"><span></span></span>';
        module.appendChild(status);
      }
    });

    function paintCards() {
      const store = readStore();
      let done = 0;
      let started = 0;
      let totalProgress = 0;
      modules.forEach(module => {
        const record = store[module.dataset.progressKey] || {};
        const percent = Math.max(0, Math.min(100, Number(record.progress || 0)));
        const complete = Boolean(record.completed) || percent >= 100;
        if (complete) done++;
        if (!complete && percent > 0) started++;
        totalProgress += complete ? 100 : percent;
        const label = module.querySelector('[data-premium-label]');
        const value = module.querySelector('[data-premium-percent]');
        const meter = module.querySelector('.sakti-premium-meter span');
        if (label) label.textContent = complete ? 'Selesai' : percent > 0 ? 'Sedang dibaca' : 'Belum mulai';
        if (value) value.textContent = (complete ? 100 : percent) + '%';
        if (meter) meter.style.width = (complete ? 100 : percent) + '%';
      });
      const avg = modules.length ? Math.round(totalProgress / modules.length) : 0;
      const doneNode = dashboard.querySelector('[data-premium-done]');
      const startedNode = dashboard.querySelector('[data-premium-started]');
      const averageNode = dashboard.querySelector('[data-premium-average]');
      if (doneNode) doneNode.textContent = String(done);
      if (startedNode) startedNode.textContent = String(started);
      if (averageNode) averageNode.textContent = avg + '%';
    }
    paintCards();
    window.addEventListener('storage', paintCards);
  }

  function markOpened() {
    if (isIndex) return;
    storage.set(LAST_KEY, pageKey);
    const store = readStore();
    const previous = store[pageKey] || {};
    store[pageKey] = Object.assign({}, previous, { progress: Math.max(5, Number(previous.progress || 0)), updatedAt: new Date().toISOString() });
    writeStore(store);
  }

  function boot() {
    ensureSkipLink();
    createAccessibilityBar();
    createGuideDialog();
    setFontSize(storage.get(FONT_KEY, 'normal'), false);
    toggleEasyReading(storage.get(EASY_KEY, '0') === '1', false);
    if (isIndex) {
      enhanceIndex();
    } else {
      markOpened();
      relabelInternalHomeButtons();
      enhanceExistingHomeReturn();
      addCompletionNavigation();
      enhanceSaving();
      enhanceInfographics();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
