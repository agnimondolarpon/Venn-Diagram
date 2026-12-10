/* ui.js – small DOM helpers, math rendering, page registry, event bus */
(function () {
  'use strict';
  const VD = (globalThis.VD = globalThis.VD || {});
  const S = VD.Sets;

  /* ----------------------------- Event bus ------------------------------ */
  const handlers = {};
  VD.bus = {
    on(evt, fn) { (handlers[evt] = handlers[evt] || []).push(fn); },
    emit(evt, data) { (handlers[evt] || []).forEach((fn) => fn(data)); }
  };

  /* --------------------------- Page registry ---------------------------- */
  VD.pages = {
    list: [],
    byId: {},
    register(page) { VD.pages.list.push(page); VD.pages.byId[page.id] = page; }
  };

  /* ------------------------------- Helpers ------------------------------ */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function tex(str, display) {
    if (globalThis.katex) {
      try { return globalThis.katex.renderToString(str, { displayMode: !!display, throwOnError: false }); }
      catch (e) { return esc(str); }
    }
    return esc(str);
  }

  /** Create an element. props: class, text, html, data-*, on<Event>, other attributes. */
  function el(tag, props, ...kids) {
    const node = document.createElement(tag);
    Object.keys(props || {}).forEach((k) => {
      const v = props[k];
      if (v == null || v === false) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
      else node.setAttribute(k, v === true ? '' : v);
    });
    kids.flat().forEach((c) => { if (c != null) node.append(c.nodeType ? c : document.createTextNode(c)); });
    return node;
  }

  function renderMath(root) {
    if (!globalThis.renderMathInElement) return;
    globalThis.renderMathInElement(root, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '\\[', right: '\\]', display: true },
        { left: '\\(', right: '\\)', display: false },
        { left: '$', right: '$', display: false }
      ],
      throwOnError: false,
      ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']
    });
  }

  /** mask → [elements] for a sample/club data object and n sets. */
  function textMap(data, n) {
    const env = { A: data.A, B: data.B, C: data.C };
    return S.regionMap(env, data.U, n);
  }

  /** Mount every <div data-venn="layout"> found inside root, then render math. */
  function hydrate(root) {
    root.querySelectorAll('[data-venn]').forEach((host) => {
      if (host.dataset.mounted) return;
      host.dataset.mounted = '1';
      const key = host.dataset.venn;
      const L = VD.Diagram.LAYOUTS[key];
      const opts = { layout: key, interactive: host.dataset.interactive === '1' };
      if (host.dataset.hl) opts.highlight = S.regionsOf(host.dataset.hl, L.n);
      if (host.dataset.sample) opts.regionText = textMap(VD.Data.samples[key], L.n);
      if (host.dataset.club) opts.regionText = textMap(VD.Data.club, L.n);
      if (host.dataset.empty) opts.dashed = [0];
      if (host.dataset.label) opts.ariaLabel = host.dataset.label;
      VD.Diagram.create(host, opts);
    });
    renderMath(root);
  }

  /** A diagram placeholder as an HTML string (hydrated later). */
  function venn(layout, attrs) {
    const a = Object.keys(attrs || {}).map((k) => ' data-' + k + '="' + esc(attrs[k]) + '"').join('');
    return '<div class="venn-host" data-venn="' + layout + '"' + a + '></div>';
  }

  const formula = (t) => '<div class="formula">' + tex(t, true) + '</div>';

  /** Star button that bookmarks a formula (stored in LocalStorage). */
  function starButton(id) {
    const on = VD.Storage.has('bookmarks', id);
    const b = el('button', {
      class: 'star' + (on ? ' is-on' : ''), type: 'button', 'aria-pressed': String(on),
      'aria-label': 'Bookmark this formula', title: 'Bookmark this formula', text: on ? '★' : '☆'
    });
    b.addEventListener('click', () => {
      const now = VD.Storage.toggle('bookmarks', id);
      b.classList.toggle('is-on', now);
      b.setAttribute('aria-pressed', String(now));
      b.textContent = now ? '★' : '☆';
      VD.bus.emit('bookmarks');
      toast(now ? 'Formula bookmarked' : 'Bookmark removed');
    });
    return b;
  }

  let toastTimer = null;
  function toast(msg) {
    let t = document.getElementById('toast');
    if (!t) { t = el('div', { id: 'toast', class: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
  }

  /** Render a generic tab strip; returns {select(id)}. */
  function tabs(host, items, onChange, activeId) {
    host.innerHTML = '';
    host.classList.add('tabs');
    host.setAttribute('role', 'tablist');
    const btns = items.map((it) => {
      const b = el('button', { class: 'tab', type: 'button', role: 'tab', 'data-id': it.id, html: it.label });
      b.addEventListener('click', () => select(it.id));
      host.appendChild(b);
      return b;
    });
    function select(id) {
      btns.forEach((b) => {
        const on = b.dataset.id === id;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      onChange(id);
    }
    select(activeId || items[0].id);
    renderMath(host);
    return { select };
  }

  VD.ui = { esc, tex, el, renderMath, hydrate, venn, formula, starButton, toast, tabs, textMap };
})();
