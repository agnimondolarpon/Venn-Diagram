/* playground.js – Module 8: Interactive Venn Diagram Playground */
(function () {
  'use strict';
  const VD = globalThis.VD;
  const S = VD.Sets, R = String.raw;
  const m = (t) => '$' + t + '$';

  /* ---------- pure helpers (also used by the tests) ---------- */
  const MAX_EL = 30, MAX_LEN = 14;
  function cleanName(raw, fallback) {
    const s = String(raw || '').trim().replace(/\s+/g, '_').replace(/[^\p{L}\p{N}_]/gu, '').slice(0, 12);
    return s || fallback;
  }
  function uniqueNames(names) {
    const seen = new Set();
    return names.map((nm, i) => {
      let s = cleanName(nm, 'ABC'[i]);
      if (s === 'U') s = 'U1';
      while (seen.has(s)) s += '_';
      seen.add(s);
      return s;
    });
  }
  function parseElements(text) {
    return [...new Set(String(text).split(/[,;\n]+/).map((s) => s.trim().slice(0, MAX_LEN)).filter(Boolean))];
  }
  function defaultState() {
    const c = VD.Data.club;
    return { n: 3, names: [c.names.A, c.names.B, c.names.C], sets: { A: c.A.slice(), B: c.B.slice(), C: c.C.slice() }, extra: ['Hana'], op: 'union', x: c.names.A, y: c.names.B, custom: '' };
  }
  const universe = (st) => S.sortElems([...new Set([...st.extra, ...['A', 'B', 'C'].slice(0, st.n).flatMap((v) => st.sets[v])])]);
  const aliasesOf = (st) => { const a = {}; st.names.slice(0, st.n).forEach((nm, i) => { a[nm] = 'ABC'[i]; }); return a; };

  const OPS = [
    { id: 'set', label: 'Show one set', min: 1, unary: true, expr: (x) => x },
    { id: 'complement', label: 'Complement  X′', min: 1, unary: true, expr: (x) => x + "'" },
    { id: 'union', label: 'Union  X ∪ Y', min: 2, expr: (x, y) => x + ' ∪ ' + y },
    { id: 'intersection', label: 'Intersection  X ∩ Y', min: 2, expr: (x, y) => x + ' ∩ ' + y },
    { id: 'difference', label: 'Difference  X − Y', min: 2, expr: (x, y) => x + ' − ' + y },
    { id: 'symdiff', label: 'Symmetric difference  X △ Y', min: 2, expr: (x, y) => x + ' △ ' + y },
    { id: 'unionAll', label: 'Union of all sets', min: 2, all: true },
    { id: 'interAll', label: 'Intersection of all sets', min: 2, all: true },
    { id: 'custom', label: 'Custom expression…', min: 1, custom: true }
  ];

  /** Returns {ast, exprText} or {error}. */
  function buildExpr(st) {
    const op = OPS.find((o) => o.id === st.op) || OPS[2];
    const names = st.names.slice(0, st.n);
    try {
      let text;
      if (op.custom) text = st.custom;
      else if (op.all) text = names.join(op.id === 'unionAll' ? ' ∪ ' : ' ∩ ');
      else text = op.expr(st.x, st.y);
      return { ast: S.parse(text, aliasesOf(st)), text };
    } catch (e) { return { error: e.message }; }
  }

  /** Full computation for a state – used by the UI and by tests. */
  function compute(st) {
    const U = universe(st);
    const env = { A: st.sets.A, B: st.sets.B, C: st.sets.C };
    const names = {}; st.names.forEach((nm, i) => { names['ABC'[i]] = nm; });
    const built = buildExpr(st);
    const out = { U, env, regions: S.regionMap(env, U, st.n), common: [], all: [] };
    U.forEach((x) => {
      const k = S.membershipMask(x, env, st.n);
      const cnt = [0, 1, 2].filter((i) => k & (1 << i)).length;
      if (cnt >= 2) out.common.push(x);
      if (cnt === st.n && st.n > 1) out.all.push(x);
    });
    if (built.error) { out.error = built.error; return out; }
    out.ast = built.ast;
    out.result = S.sortElems(S.evalSets(built.ast, env, U));
    out.masks = S.regionsOf(built.ast, st.n);
    out.tex = S.toTex(built.ast, names);
    return out;
  }
  VD.Playground = { cleanName, uniqueNames, parseElements, defaultState, universe, compute, OPS, buildExpr };

  if (!VD.pages) return;
  const ui = VD.ui;

  VD.pages.register({
    id: 'playground', num: 8, title: 'Interactive Venn Diagram Playground',
    lead: 'Build your own sets. Rename them, add and remove elements, choose an operation, and watch the diagram, the result and the notation update instantly.',
    blurb: 'Your own sets, live diagram, any operation.',
    desc: 'playground sandbox create sets elements rename operations custom expression universal set reset',
    sections: [
      { id: 'sets', title: 'Sets and elements', kw: 'add remove rename' },
      { id: 'operation', title: 'Operation and result', kw: 'highlight notation' },
      { id: 'info', title: 'Universal set and common elements', kw: 'U shared' }
    ],
    render(root) {
      let st = VD.Storage.get('playground', null) || defaultState();
      let selected = null, dia = null, diaN = 0;
      const save = () => VD.Storage.set('playground', st);

      root.innerHTML = R`<div class="pg">
        <div class="stack"><section id="sets"><h2 id="sets-h">Sets and elements</h2>
          <div class="row"><span class="small muted">Number of sets:</span><div class="seg" id="pg-n"><button type="button" data-n="1">1</button><button type="button" data-n="2">2</button><button type="button" data-n="3">3</button></div>
            <button class="btn btn-sm" id="pg-reset" type="button">Reset</button><button class="btn btn-sm" id="pg-clear" type="button">Clear all</button></div>
          <div class="stack mt" id="pg-sets"></div>
          <div class="card flat mt"><label class="field">Add to the universal set only (not in any set)
            <div class="pg-add"><input type="text" id="pg-extra" placeholder="e.g. Hana, 12" maxlength="60"><button class="btn btn-sm" id="pg-extra-btn" type="button">Add</button></div></label></div>
        </section></div>
        <div class="stack">
          <div class="panel"><div class="venn-host lg" id="pg-dia"></div><div class="venn-caption" id="pg-region" aria-live="polite">Click a region to list its elements.</div></div>
          <section id="operation"><h2 id="operation-h">Operation and result</h2>
            <div class="card"><div class="op-controls"><label class="field">Operation<select id="pg-op"></select></label>
              <label class="field" id="pg-x-wrap">X<select id="pg-x"></select></label><label class="field" id="pg-y-wrap">Y<select id="pg-y"></select></label></div>
              <label class="field" id="pg-custom-wrap" hidden>Expression (use set names, ∪ ∩ − △ ′ and brackets; e.g. (Maths ∩ Art)')
                <input type="text" id="pg-custom" placeholder="A ∩ (B ∪ C)"></label>
              <div class="err" id="pg-err" role="alert"></div>
              <div class="result-box" id="pg-result"></div></div></section>
          <section id="info"><h2 id="info-h">Universal set and common elements</h2><div class="card stack" id="pg-info"></div></section>
        </div></div>`;
      const $ = (s) => root.querySelector(s);

      function chips(list, onRemove, cls) {
        const wrap = ui.el('div', { class: 'chips' });
        list.forEach((x) => {
          const b = ui.el('button', { type: 'button', 'aria-label': 'Remove ' + x, text: '×' });
          b.addEventListener('click', () => onRemove(x));
          wrap.appendChild(ui.el('span', { class: 'chip-el ' + (cls || '') }, x, b));
        });
        return wrap;
      }

      function renderSets() {
        const holder = $('#pg-sets'); holder.innerHTML = '';
        $('#pg-n').querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.n) === st.n));
        for (let i = 0; i < st.n; i++) {
          const v = 'ABC'[i];
          const nameIn = ui.el('input', { type: 'text', value: st.names[i], maxlength: 12, 'aria-label': 'Name of set ' + v });
          nameIn.addEventListener('change', () => {
            const old = st.names.slice(); st.names[i] = nameIn.value;
            st.names = uniqueNames(st.names.concat(['A', 'B', 'C']).slice(0, 3));
            if (st.op === 'custom') st.custom = st.custom; // user retypes with new names
            if (old[i] !== st.names[i] && st.custom) st.custom = st.custom.replace(new RegExp('\\b' + old[i] + '\\b', 'gu'), st.names[i]);
            refresh();
          });
          const addIn = ui.el('input', { type: 'text', placeholder: 'Add elements (comma-separated)', maxlength: 80, 'aria-label': 'Add elements to ' + st.names[i] });
          const add = () => {
            const items = parseElements(addIn.value);
            if (!items.length) return;
            const cur = st.sets[v];
            items.forEach((x) => { if (cur.length < MAX_EL && !cur.includes(x)) cur.push(x); });
            st.extra = st.extra.filter((x) => !cur.includes(x));
            refresh();
            root.querySelector('#pg-sets .pg-set:nth-child(' + (i + 1) + ') .pg-add input').focus();
          };
          addIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
          const addBtn = ui.el('button', { class: 'btn btn-sm', type: 'button', text: 'Add' });
          addBtn.addEventListener('click', add);
          const card = ui.el('div', { class: 'pg-set set-' + 'abc'[i] },
            ui.el('div', { class: 'head' }, ui.el('b', { text: v + ' =' }), nameIn, ui.el('span', { class: 'badge', text: 'n = ' + st.sets[v].length })),
            chips(S.sortElems(st.sets[v]), (x) => { st.sets[v] = st.sets[v].filter((y) => y !== x); refresh(); }),
            ui.el('div', { class: 'pg-add' }, addIn, addBtn));
          holder.appendChild(card);
        }
      }

      function renderOpControls() {
        const opSel = $('#pg-op'); opSel.innerHTML = '';
        OPS.filter((o) => o.min <= st.n).forEach((o) => opSel.appendChild(ui.el('option', { value: o.id, text: o.label, selected: o.id === st.op ? 'selected' : null })));
        if (!OPS.find((o) => o.id === st.op && o.min <= st.n)) st.op = st.n === 1 ? 'set' : 'union';
        opSel.value = st.op;
        const op = OPS.find((o) => o.id === st.op);
        const fill = (sel, val) => {
          sel.innerHTML = '';
          st.names.slice(0, st.n).forEach((nm) => sel.appendChild(ui.el('option', { value: nm, text: nm, selected: nm === val ? 'selected' : null })));
        };
        const names = st.names.slice(0, st.n);
        if (!names.includes(st.x)) st.x = names[0];
        if (!names.includes(st.y)) st.y = names[Math.min(1, names.length - 1)];
        fill($('#pg-x'), st.x); fill($('#pg-y'), st.y);
        $('#pg-x-wrap').hidden = !!(op.all || op.custom);
        $('#pg-y-wrap').hidden = !!(op.unary || op.all || op.custom);
        $('#pg-custom-wrap').hidden = !op.custom;
        $('#pg-custom').value = st.custom;
      }

      function renderResult() {
        const c = compute(st);
        $('#pg-err').textContent = c.error || '';
        if (!dia || diaN !== st.n) {
          diaN = st.n;
          dia = VD.Diagram.create($('#pg-dia'), {
            layout: { 1: 'single', 2: 'inter2', 3: 'inter3' }[st.n], interactive: true, ariaLabel: 'Your Venn diagram',
            onSelect: (mk) => {
              selected = mk;
              const els = compute(st).regions[mk] || [];
              $('#pg-region').innerHTML = '<b>' + ui.esc(S.regionName(st.n, mk)) + ':</b> ' + m(S.fmtSetTex(els));
              ui.renderMath($('#pg-region'));
            }
          });
        }
        dia.setNames(st.names);
        dia.setRegionText(c.regions);
        dia.setHighlight(c.error ? [] : c.masks);
        const res = $('#pg-result');
        if (c.error) { res.textContent = 'Fix the expression to see the result.'; }
        else res.innerHTML = m(c.tex + ' = ' + S.fmtSetTex(c.result)) + ' &nbsp; <span class="badge">n = ' + c.result.length + '</span>';
        const info = $('#pg-info');
        const names = {}; st.names.forEach((nm, i) => { names['ABC'[i]] = nm; });
        const uni = chips(c.U, (x) => {
          for (const v of ['A', 'B', 'C']) st.sets[v] = st.sets[v].filter((y) => y !== x);
          st.extra = st.extra.filter((y) => y !== x); refresh();
        });
        info.innerHTML = '';
        info.append(
          ui.el('div', { html: '<b>Universal set</b> ' + m(R`U = ${S.fmtSetTex(c.U)}`) + ' <span class="badge">n(U) = ' + c.U.length + '</span>' }),
          uni,
          ui.el('div', { html: '<b>Elements in two or more sets</b> ' + (c.common.length ? m(S.fmtSetTex(c.common)) : '<span class="muted">none yet</span>') }),
          st.n > 1 ? ui.el('div', { html: '<b>Elements in every set</b> ' + (c.all.length ? m(S.fmtSetTex(c.all)) : '<span class="muted">none</span>') }) : '',
          ui.el('div', { class: 'small muted', text: 'Elements you add to a set join the universal set automatically. Removing an element with × in the universal set deletes it everywhere.' }));
        ui.renderMath(res); ui.renderMath(info);
        if (selected != null && c.regions[selected] != null && st.n) {
          dia.setSelected(selected);
        }
      }

      function refresh() { save(); renderSets(); renderOpControls(); renderResult(); }

      $('#pg-n').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        st.n = Number(b.dataset.n); selected = null; dia = null;
        $('#pg-region').textContent = 'Click a region to list its elements.';
        refresh();
      });
      $('#pg-reset').addEventListener('click', () => { st = defaultState(); selected = null; dia = null; refresh(); ui.toast('Playground reset'); });
      $('#pg-clear').addEventListener('click', () => { st.sets = { A: [], B: [], C: [] }; st.extra = []; refresh(); });
      $('#pg-op').addEventListener('change', (e) => { st.op = e.target.value; refresh(); });
      $('#pg-x').addEventListener('change', (e) => { st.x = e.target.value; save(); renderResult(); });
      $('#pg-y').addEventListener('change', (e) => { st.y = e.target.value; save(); renderResult(); });
      $('#pg-custom').addEventListener('input', (e) => { st.custom = e.target.value; save(); renderResult(); });
      const addExtra = () => {
        const items = parseElements($('#pg-extra').value);
        items.forEach((x) => { if (!universe(st).includes(x) && st.extra.length < MAX_EL) st.extra.push(x); });
        $('#pg-extra').value = ''; refresh();
      };
      $('#pg-extra-btn').addEventListener('click', addExtra);
      $('#pg-extra').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addExtra(); } });

      // sanitise stored state
      st.names = uniqueNames((st.names || ['A', 'B', 'C']).concat(['A', 'B', 'C']).slice(0, 3));
      refresh();
    }
  });
})();
