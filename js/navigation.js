/* ==========================================================================
   navigation.js – hash router, sidebar, search, progress, bookmarks, theme
   ========================================================================== */
(function () {
  'use strict';
  const VD = (globalThis.VD = globalThis.VD || {});
  const { el, esc } = VD.ui;
  const T = (k) => VD.i18n.t(k);
  const $ = (id) => document.getElementById(id);

  let cleanup = null;
  let current = null;
  let tocObserver = null;

  const modulePages = () => VD.pages.list.filter((p) => p.num > 0);
  const orderedPages = () => VD.pages.list.slice().sort((a, b) => a.num - b.num);

  function parseHash() {
    const h = location.hash.replace(/^#\/?/, '');
    const parts = h.split('/');
    return { id: parts[0] || 'overview', param: parts[1] ? decodeURIComponent(parts[1]) : null };
  }
  const go = (id, param) => { location.hash = '#/' + id + (param ? '/' + encodeURIComponent(param) : ''); };

  /* ------------------------------ Sidebar ------------------------------- */
  function buildNav() {
    const nav = $('nav');
    nav.innerHTML = '';
    orderedPages().forEach((p) => {
      const a = el('a', { class: 'nav-item', href: '#/' + p.id, 'data-id': p.id },
        el('span', { class: 'num', text: p.num > 0 ? String(p.num) : '★' }),
        el('span', { text: T('nav.' + p.id) }),
        el('span', { class: 'tick', text: '' }));
      nav.appendChild(a);
    });
    $('brand-sub').textContent = T('app.subtitle');
    $('search').placeholder = T('ui.search');
    $('progress-title').textContent = T('ui.progress');
    $('bm-title').textContent = T('ui.bookmarks');
    $('reset-progress').textContent = T('ui.resetProgress');
    $('theme-btn').title = T('ui.theme');
  }

  function refreshProgress() {
    const done = new Set(VD.Storage.get('completed', []));
    const mods = modulePages();
    document.querySelectorAll('.nav-item').forEach((a) => {
      const isDone = done.has(a.dataset.id);
      a.classList.toggle('is-done', isDone);
      a.querySelector('.tick').textContent = isDone ? '✓' : '';
    });
    const count = mods.filter((m) => done.has(m.id)).length;
    const pct = Math.round((count / mods.length) * 100);
    $('progress-fill').style.width = pct + '%';
    $('progress-bar').setAttribute('aria-valuenow', String(pct));
    $('progress-text').textContent = count + ' of ' + mods.length + ' modules';
  }

  function refreshBookmarks() {
    const ul = $('bm-list');
    ul.innerHTML = '';
    const ids = VD.Storage.get('bookmarks', []);
    if (!ids.length) { ul.appendChild(el('li', { class: 'bm-empty', text: T('ui.noBookmarks') })); return; }
    ids.forEach((id) => {
      const item = VD.Proofs.byId[id];
      if (!item) return;
      const page = VD.Laws.byId[id] ? 'laws' : 'proofs';
      ul.appendChild(el('li', null, el('a', { href: '#/' + page + '/' + encodeURIComponent(id), html: '<span>' + esc(item.name) + '</span>' })));
    });
  }

  function markActive(id) {
    document.querySelectorAll('.nav-item').forEach((a) => {
      const on = a.dataset.id === id;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /* ------------------------------- Search ------------------------------- */
  let index = null;
  function buildIndex() {
    index = [];
    VD.pages.list.forEach((p) => {
      index.push({ title: T('nav.' + p.id), sub: 'Module', page: p.id, kw: (p.desc || '') + ' ' + (p.keywords || '') });
      (p.sections || []).forEach((s) => index.push({ title: s.title, sub: T('nav.' + p.id), page: p.id, param: s.id, kw: s.kw || '' }));
    });
    VD.Laws.list.forEach((l) => index.push({ title: l.name, sub: 'Set law · ' + l.plain, page: 'laws', param: l.id, kw: l.plain + ' ' + l.explain }));
    VD.Proofs.all.forEach((l) => index.push({ title: 'Proof: ' + l.name, sub: l.plain, page: 'proofs', param: l.id, kw: 'proof derivation ' + l.plain }));
  }
  function search(q) {
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return [];
    return index.map((it) => {
      const title = it.title.toLowerCase(), hay = title + ' ' + (it.sub || '').toLowerCase() + ' ' + (it.kw || '').toLowerCase();
      let score = 0;
      for (const t of tokens) {
        if (!hay.includes(t)) return null;
        score += title.includes(t) ? 3 : 1;
        if (title.startsWith(t)) score += 2;
      }
      return { it, score };
    }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 8).map((x) => x.it);
  }
  function setupSearch() {
    const input = $('search'), box = $('search-results');
    let focus = -1;
    const items = () => [...box.querySelectorAll('a')];
    function close() { box.hidden = true; focus = -1; }
    function render() {
      const res = search(input.value);
      box.innerHTML = '';
      if (!input.value.trim()) { close(); return; }
      if (!res.length) box.appendChild(el('div', { class: 'search-empty', text: T('ui.noResults') }));
      res.forEach((r) => {
        const a = el('a', { href: '#/' + r.page + (r.param ? '/' + encodeURIComponent(r.param) : '') });
        a.append(r.title, el('small', { text: r.sub || '' }));
        a.addEventListener('click', () => { close(); input.value = ''; input.blur(); });
        box.appendChild(a);
      });
      box.hidden = false;
      focus = -1;
    }
    input.addEventListener('input', render);
    input.addEventListener('keydown', (e) => {
      const list = items();
      if (e.key === 'ArrowDown' && list.length) { e.preventDefault(); focus = (focus + 1) % list.length; }
      else if (e.key === 'ArrowUp' && list.length) { e.preventDefault(); focus = (focus - 1 + list.length) % list.length; }
      else if (e.key === 'Enter') { e.preventDefault(); (list[Math.max(focus, 0)] || {}).click && list[Math.max(focus, 0)].click(); return; }
      else if (e.key === 'Escape') { input.value = ''; close(); input.blur(); return; }
      else return;
      list.forEach((a, i) => a.classList.toggle('is-focus', i === focus));
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.search')) close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); }
    });
  }

  /* -------------------------------- Theme ------------------------------- */
  function setupTheme() {
    const root = document.documentElement;
    $('theme-btn').addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      VD.Storage.set('theme', next);
    });
  }

  /* ------------------------------- Drawer ------------------------------- */
  function setupDrawer() {
    const set = (open) => {
      document.body.classList.toggle('nav-open', open);
      $('menu-btn').setAttribute('aria-expanded', String(open));
    };
    $('menu-btn').addEventListener('click', () => set(!document.body.classList.contains('nav-open')));
    $('scrim').addEventListener('click', () => set(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    window.addEventListener('hashchange', () => set(false));
  }

  /* -------------------------------- Pages ------------------------------- */
  function buildToc(body, tocEl) {
    const heads = [...body.querySelectorAll('h2[id]')];
    const ol = tocEl.querySelector('ol');
    ol.innerHTML = '';
    heads.forEach((h) => {
      const a = el('a', { href: '#' + h.id, text: h.textContent });
      a.addEventListener('click', (e) => {
        e.preventDefault();
        h.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      ol.appendChild(el('li', null, a));
    });
    if (tocObserver) tocObserver.disconnect();
    if (!('IntersectionObserver' in window) || !heads.length) return;
    tocObserver = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        ol.querySelectorAll('a').forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    heads.forEach((h) => tocObserver.observe(h));
    if (!heads.length) tocEl.hidden = true;
  }

  function syncTocOpen() {
    const toc = document.querySelector('.toc');
    if (toc) toc.open = window.matchMedia('(min-width: 1280px)').matches;
  }

  function render() {
    const { id, param } = parseHash();
    const page = VD.pages.byId[id] || VD.pages.byId.overview;
    if (cleanup) { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
    current = page;
    markActive(page.id);
    VD.Storage.set('last', page.id);
    const visited = VD.Storage.get('visited', []);
    if (!visited.includes(page.id)) { visited.push(page.id); VD.Storage.set('visited', visited); }

    const root = $('content');
    root.innerHTML = '';
    const ordered = orderedPages();
    const idx = ordered.indexOf(page);

    const body = el('div', { class: 'page-body', id: 'page-body' });
    const toc = el('details', { class: 'toc' }, el('summary', { text: T('ui.onThisPage') }), el('ol'));
    const art = el('article', { class: 'page', id: 'page-' + page.id });
    art.appendChild(el('header', { class: 'page-head' },
      el('span', { class: 'eyebrow', text: page.num > 0 ? 'Module ' + page.num : 'Welcome' }),
      el('h1', { text: page.title }),
      page.lead ? el('p', { class: 'lead', text: page.lead }) : null));
    art.appendChild(el('div', { class: 'page-grid has-toc' }, body, toc));

    // footer
    const foot = el('footer', { class: 'page-foot' });
    if (page.num > 0) {
      const btn = el('button', { class: 'btn', type: 'button', id: 'complete-btn' });
      const paint = () => {
        const done = VD.Storage.has('completed', page.id);
        btn.textContent = done ? T('ui.completed') : T('ui.complete');
        btn.classList.toggle('btn-ok', done);
      };
      btn.addEventListener('click', () => { VD.Storage.toggle('completed', page.id); paint(); refreshProgress(); });
      paint();
      foot.appendChild(el('div', { class: 'row' }, btn));
    }
    const pager = el('nav', { class: 'pager', 'aria-label': 'Previous and next module' });
    const prev = ordered[idx - 1], next = ordered[idx + 1];
    if (prev) pager.appendChild(el('a', { class: 'prev', href: '#/' + prev.id }, el('small', { text: '← ' + T('ui.prev') }), T('nav.' + prev.id)));
    if (next) pager.appendChild(el('a', { class: 'next', href: '#/' + next.id }, el('small', { text: T('ui.next') + ' →' }), T('nav.' + next.id)));
    foot.appendChild(pager);
    art.appendChild(foot);
    root.appendChild(art);

    $('crumb').textContent = (page.num > 0 ? 'Module ' + page.num + ' · ' : '') + T('nav.' + page.id);
    document.title = T('nav.' + page.id) + ' – Venn Diagram Lab';

    try {
      cleanup = page.render(body, { param, go }) || null;
    } catch (err) {
      console.error(err);
      body.appendChild(el('div', { class: 'callout warn', text: 'Sorry – this section failed to load: ' + err.message }));
    }
    VD.ui.hydrate(body);
    buildToc(body, toc);
    syncTocOpen();

    window.scrollTo(0, 0);
    if (param) {
      const target = document.getElementById(param);
      if (target) setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    }
    refreshProgress();
  }

  function init() {
    const qs = new URLSearchParams(location.search);
    const lang = qs.get('lang') || VD.Storage.get('lang', 'en');
    VD.i18n.setLocale(lang);
    if (qs.get('lang')) VD.Storage.set('lang', lang);

    buildNav();
    buildIndex();
    setupSearch();
    setupTheme();
    setupDrawer();
    refreshBookmarks();
    VD.bus.on('bookmarks', refreshBookmarks);
    $('reset-progress').addEventListener('click', () => {
      if (confirm('Reset all completed modules and quiz scores?')) { VD.Storage.clearProgress(); refreshProgress(); VD.ui.toast('Progress reset'); render(); }
    });
    window.matchMedia('(min-width: 1280px)').addEventListener('change', syncTocOpen);
    window.addEventListener('hashchange', render);
    if (!location.hash) location.hash = '#/overview'; else render();
    refreshProgress();
  }

  VD.Nav = { init, go, refreshProgress, parseHash };
})();
