/* ==========================================================================
   diagrams.js – reusable, interactive SVG Venn diagrams.
   Each Venn region is a real SVG element built from nested clip-paths (for
   the sets the region is INSIDE) plus a mask (for the sets it is OUTSIDE),
   so highlighting, hovering and clicking work on exact regions.
   Regions are identified by a bit-mask: bit0 = A, bit1 = B, bit2 = C.
   ========================================================================== */
(function () {
  'use strict';
  const VD = (globalThis.VD = globalThis.VD || {});
  const S = VD.Sets;
  const NS = 'http://www.w3.org/2000/svg';
  const VBW = 400, VBH = 270;
  const U_RECT = { x: 8, y: 8, w: 384, h: 254 };

  /* ------------------------------- Layouts ------------------------------ */
  const LAYOUTS = {
    single: {
      n: 1, title: 'Single set in a universal set',
      circles: [{ cx: 200, cy: 135, r: 80 }], angles: [225]
    },
    disj2: {
      n: 2, title: 'Two disjoint sets',
      circles: [{ cx: 115, cy: 135, r: 70 }, { cx: 285, cy: 135, r: 70 }], angles: [225, 315]
    },
    disj3: {
      n: 3, title: 'Three disjoint sets',
      circles: [{ cx: 85, cy: 135, r: 50 }, { cx: 200, cy: 135, r: 50 }, { cx: 315, cy: 135, r: 50 }], angles: [270, 270, 270]
    },
    inter2: {
      n: 2, title: 'Two intersecting sets',
      circles: [{ cx: 155, cy: 135, r: 80 }, { cx: 245, cy: 135, r: 80 }], angles: [225, 315]
    },
    inter3: {
      n: 3, title: 'Three intersecting sets',
      circles: [{ cx: 158, cy: 108, r: 70 }, { cx: 242, cy: 108, r: 70 }, { cx: 200, cy: 175, r: 70 }], angles: [225, 315, 45]
    },
    subset: {
      n: 2, title: 'B is a subset of A',
      circles: [{ cx: 200, cy: 135, r: 95 }, { cx: 215, cy: 148, r: 45 }], angles: [225, 315]
    }
  };

  /* --------------------------- Region information ----------------------- */
  const GENERIC = {
    1: {
      0: { tex: "A'", name: 'Outside A (complement)', desc: 'Elements of U that are not in A: the complement A′ = U − A.' },
      1: { tex: 'A', name: 'Set A', desc: 'All elements that belong to A.' }
    },
    2: {
      0: { tex: "(A \\cup B)'", name: 'Outside both sets', desc: 'Elements of U that are in neither A nor B: (A ∪ B)′ = A′ ∩ B′.' },
      1: { tex: 'A - B', name: 'Only A', desc: 'In A but not in B: A − B = A ∩ B′.' },
      2: { tex: 'B - A', name: 'Only B', desc: 'In B but not in A: B − A = B ∩ A′.' },
      3: { tex: 'A \\cap B', name: 'A and B (intersection)', desc: 'In both A and B: the shared elements.' }
    },
    3: {
      0: { tex: "(A \\cup B \\cup C)'", name: 'Outside all three sets', desc: 'In U but in none of A, B, C: (A ∪ B ∪ C)′.' },
      1: { tex: 'A - (B \\cup C)', name: 'Only A', desc: 'In A but in neither B nor C: A ∩ B′ ∩ C′.' },
      2: { tex: 'B - (A \\cup C)', name: 'Only B', desc: 'In B but in neither A nor C: B ∩ A′ ∩ C′.' },
      4: { tex: 'C - (A \\cup B)', name: 'Only C', desc: 'In C but in neither A nor B: C ∩ A′ ∩ B′.' },
      3: { tex: '(A \\cap B) - C', name: 'A and B only', desc: 'In A and B but not in C: A ∩ B ∩ C′.' },
      5: { tex: '(A \\cap C) - B', name: 'A and C only', desc: 'In A and C but not in B: A ∩ C ∩ B′.' },
      6: { tex: '(B \\cap C) - A', name: 'B and C only', desc: 'In B and C but not in A: B ∩ C ∩ A′.' },
      7: { tex: 'A \\cap B \\cap C', name: 'All three sets', desc: 'In A, B and C at the same time: the triple intersection.' }
    }
  };
  const OVERRIDE = {
    disj2: {
      1: { tex: 'A', name: 'Set A', desc: 'All elements of A. Since A ∩ B = ∅, every element of A is automatically outside B, so A − B = A.' },
      2: { tex: 'B', name: 'Set B', desc: 'All elements of B. Since A ∩ B = ∅, B − A = B.' }
    },
    disj3: {
      0: { tex: "(A \\cup B \\cup C)'", name: 'Outside all three sets', desc: 'In U but in none of A, B, C.' },
      1: { tex: 'A', name: 'Set A', desc: 'All elements of A. A shares nothing with B or C.' },
      2: { tex: 'B', name: 'Set B', desc: 'All elements of B. B shares nothing with A or C.' },
      4: { tex: 'C', name: 'Set C', desc: 'All elements of C. C shares nothing with A or B.' }
    },
    subset: {
      0: { tex: "A'", name: 'Outside A', desc: 'Elements of U not in A. Because B ⊂ A they are not in B either.' },
      1: { tex: 'A - B', name: 'In A but not in B', desc: 'The part of A that is outside the smaller circle B.' },
      3: { tex: 'B', name: 'Set B (inside A)', desc: 'All of B. Every element of B is also in A, so A ∩ B = B and A ∪ B = A.' }
    }
  };

  /** Notation, name and definition for one region of a layout. */
  function regionInfo(layoutKey, mask) {
    const L = LAYOUTS[layoutKey];
    const o = OVERRIDE[layoutKey] && OVERRIDE[layoutKey][mask];
    const info = o || GENERIC[L.n][mask];
    return Object.assign({ mask }, info);
  }

  /* ------------------------------- Geometry ----------------------------- */
  const maskAt = (L, x, y) => {
    let m = 0;
    L.circles.forEach((c, i) => { if (Math.hypot(x - c.cx, y - c.cy) <= c.r) m |= 1 << i; });
    return m;
  };

  /** Most-interior point of a region (and its inscribed radius) – used for labels. */
  function labelPoint(layoutKey, mask) {
    const L = LAYOUTS[layoutKey];
    L._lp = L._lp || {};
    if (L._lp[mask] !== undefined) return L._lp[mask];
    let best = null;
    // keep element text away from the set letters and the "U" label
    const avoid = [[U_RECT.x + 14, U_RECT.y + 20]].concat(L.circles.map((c, i) => {
      const a = (L.angles[i] * Math.PI) / 180, R = c.r + 15;
      return [c.cx + R * Math.cos(a), c.cy + R * Math.sin(a)];
    }));
    for (let x = U_RECT.x + 2; x < U_RECT.x + U_RECT.w; x += 2) {
      for (let y = U_RECT.y + 2; y < U_RECT.y + U_RECT.h; y += 2) {
        if (maskAt(L, x, y) !== mask) continue;
        if (avoid.some(([ax, ay]) => Math.hypot(x - ax, y - ay) < 34)) continue;
        let score = Math.min(x - U_RECT.x, U_RECT.x + U_RECT.w - x, y - U_RECT.y, U_RECT.y + U_RECT.h - y);
        L.circles.forEach((c) => { score = Math.min(score, Math.abs(Math.hypot(x - c.cx, y - c.cy) - c.r)); });
        if (!best || score > best.score) best = { x, y, score };
      }
    }
    if (best && best.score < 2) best = null; // sliver: treat as empty
    L._lp[mask] = best;
    return best;
  }
  const regionExists = (layoutKey, mask) => !!labelPoint(layoutKey, mask);
  const existingMasks = (layoutKey) => {
    const out = [];
    for (let m = 0; m < 1 << LAYOUTS[layoutKey].n; m++) if (regionExists(layoutKey, m)) out.push(m);
    return out;
  };

  /* -------------------------------- SVG ---------------------------------- */
  let uidCounter = 0;
  function svg(tag, attrs, parent) {
    const el = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }

  /** Pack text items into lines that fit a region of the given inscribed radius. */
  function packLines(items, radius) {
    const width = Math.max(18, radius * 1.85);
    const maxChars = Math.max(2, Math.floor(width / 6.2));
    const maxLines = Math.max(1, Math.floor((radius * 1.7) / 13));
    const lines = [];
    let cur = '';
    items.forEach((it) => {
      const s = String(it);
      const trial = cur ? cur + ', ' + s : s;
      if (cur && trial.length > maxChars) { lines.push(cur + ','); cur = s; } else cur = trial;
    });
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      const shown = lines.slice(0, Math.max(1, maxLines - 1));
      const shownCount = shown.join(' ').split(',').filter((x) => x.trim()).length;
      const more = items.length - shownCount;
      shown.push('+' + more);
      return shown;
    }
    return lines;
  }

  /**
   * Draw a diagram into `container`.
   * opts: layout, names[], highlight (iterable of masks), selected (mask),
   *       interactive, onSelect(mask), regionText {mask:[strings]}, dashed[],
   *       ariaLabel, titleFor(mask) → tooltip text, showU
   */
  function create(container, opts) {
    const layoutKey = opts.layout || 'inter2';
    const L = LAYOUTS[layoutKey];
    const names = opts.names || ['A', 'B', 'C'];
    const uid = 'vd' + (++uidCounter);
    const state = { hl: new Set(opts.highlight || []), sel: opts.selected == null ? null : opts.selected };
    const regionEls = {};

    container.innerHTML = '';
    const root = svg('svg', {
      viewBox: '0 0 ' + VBW + ' ' + VBH, class: 'venn' + (opts.interactive ? ' venn-interactive' : ''),
      role: 'img', 'aria-label': opts.ariaLabel || L.title, preserveAspectRatio: 'xMidYMid meet'
    });
    const defs = svg('defs', null, root);

    L.circles.forEach((c, i) => {
      const cp = svg('clipPath', { id: uid + 'c' + i }, defs);
      svg('circle', { cx: c.cx, cy: c.cy, r: c.r }, cp);
    });
    const maskOut = (mask) => {
      const id = uid + 'm' + mask;
      const m = svg('mask', { id, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: VBW, height: VBH }, defs);
      svg('rect', { x: 0, y: 0, width: VBW, height: VBH, fill: '#fff' }, m);
      L.circles.forEach((c, i) => { if (!(mask & (1 << i))) svg('circle', { cx: c.cx, cy: c.cy, r: c.r, fill: '#000' }, m); });
      return id;
    };

    svg('rect', { class: 'venn-u', x: U_RECT.x, y: U_RECT.y, width: U_RECT.w, height: U_RECT.h, rx: 8 }, root);
    const tints = svg('g', { class: 'venn-tints' }, root);
    L.circles.forEach((c, i) => {
      const dashed = opts.dashed && opts.dashed.includes(i);
      svg('circle', { class: 'venn-tint set-' + 'abc'[i] + (dashed ? ' is-empty' : ''), cx: c.cx, cy: c.cy, r: c.r }, tints);
    });

    // Regions: fewer sets first so smaller regions sit on top and receive the clicks.
    const regionsG = svg('g', { class: 'venn-regions' }, root);
    const masks = existingMasks(layoutKey).sort((a, b) => popcount(a) - popcount(b) || a - b);
    masks.forEach((mask) => {
      const g = svg('g', { class: 'region-g', 'data-mask': mask }, regionsG);
      const info = regionInfo(layoutKey, mask);
      const tip = opts.titleFor ? opts.titleFor(mask) : info.name;
      svg('title', null, g).textContent = tip;
      let host = g;
      L.circles.forEach((c, i) => {
        if (mask & (1 << i)) host = svg('g', { 'clip-path': 'url(#' + uid + 'c' + i + ')' }, host);
      });
      const rect = svg('rect', {
        class: 'region', x: U_RECT.x, y: U_RECT.y, width: U_RECT.w, height: U_RECT.h,
        mask: 'url(#' + maskOut(mask) + ')'
      }, host);
      if (opts.interactive) {
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', info.name);
        const act = () => { api.setSelected(mask); if (opts.onSelect) opts.onSelect(mask); };
        g.addEventListener('click', act);
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
      }
      regionEls[mask] = { g, rect };
    });

    const outlines = svg('g', { class: 'venn-outlines' }, root);
    L.circles.forEach((c, i) => {
      const dashed = opts.dashed && opts.dashed.includes(i);
      svg('circle', { class: 'venn-outline set-' + 'abc'[i] + (dashed ? ' is-empty' : ''), cx: c.cx, cy: c.cy, r: c.r }, outlines);
    });

    const labels = svg('g', { class: 'venn-labels' }, root);
    if (opts.showU !== false) {
      svg('text', { class: 'venn-ulabel', x: U_RECT.x + 14, y: U_RECT.y + 24 }, labels).textContent = 'U';
    }
    L.circles.forEach((c, i) => {
      const a = (L.angles[i] * Math.PI) / 180;
      const R = c.r + 15;
      const t = svg('text', {
        class: 'venn-setlabel set-' + 'abc'[i], x: c.cx + R * Math.cos(a), y: c.cy + R * Math.sin(a) + 5,
        'text-anchor': 'middle'
      }, labels);
      t.textContent = names[i] || 'ABC'[i];
    });

    const textG = svg('g', { class: 'venn-text' }, root);
    container.appendChild(root);

    function popcount(x) { let c = 0; while (x) { c += x & 1; x >>= 1; } return c; }

    function paint() {
      masks.forEach((m) => {
        regionEls[m].g.classList.toggle('on', state.hl.has(m));
        regionEls[m].g.classList.toggle('sel', state.sel === m);
        if (opts.interactive) regionEls[m].g.setAttribute('aria-pressed', String(state.sel === m));
      });
    }
    function drawText(map) {
      textG.innerHTML = '';
      if (!map) return;
      Object.keys(map).forEach((k) => {
        const m = Number(k);
        const p = labelPoint(layoutKey, m);
        const items = map[k];
        if (!p || items == null || (Array.isArray(items) && !items.length)) return;
        const arr = Array.isArray(items) ? items : [items];
        const lines = packLines(arr, p.score);
        const t = svg('text', { class: 'venn-elem', x: p.x, y: p.y - ((lines.length - 1) * 13) / 2 + 4, 'text-anchor': 'middle' }, textG);
        lines.forEach((ln, i) => {
          const ts = svg('tspan', { x: p.x, dy: i === 0 ? 0 : 13 }, t);
          ts.textContent = ln.replace(/,$/, i === lines.length - 1 ? '' : ',');
        });
      });
    }

    const api = {
      svg: root, layout: layoutKey, masks,
      setHighlight(iter) { state.hl = new Set(iter || []); paint(); return api; },
      setSelected(m) { state.sel = m; paint(); return api; },
      setRegionText(map) { drawText(map); return api; },
      setNames(arr) {
        labels.querySelectorAll('.venn-setlabel').forEach((t, i) => { t.textContent = arr[i] || 'ABC'[i]; });
        return api;
      },
      get highlight() { return [...state.hl]; },
      get selected() { return state.sel; }
    };
    paint();
    drawText(opts.regionText);
    return api;
  }

  VD.Diagram = { create, LAYOUTS, regionInfo, labelPoint, regionExists, existingMasks, maskAt, packLines, U_RECT };
})();
