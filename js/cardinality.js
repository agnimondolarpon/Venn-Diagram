/* cardinality.js – Module 7: Cardinality and Counting Formulas */
(function () {
  'use strict';
  const VD = globalThis.VD;
  const S = VD.Sets, C = S.card, R = String.raw;
  const m = (t) => '$' + t + '$';

  /** Worked problems – all numbers in the solutions are computed from the givens. */
  const PROBLEMS = [
    { id: 'p1', title: 'Two sets: how many like neither?', n: 2,
      text: 'In a class of 50 students, 30 like Mathematics (M), 25 like Physics (P) and 10 like both. How many like at least one subject, and how many like neither?',
      t: { U: 50, A: 30, B: 25, AB: 10 }, names: ['M', 'P'] },
    { id: 'p2', title: 'Two sets: find the overlap', n: 2,
      text: 'In a group of 40 people, 24 speak Bengali (B) and 20 speak English (E). Everyone speaks at least one of the two. How many speak both?',
      t: { U: 40, A: 24, B: 20, union: 40 }, names: ['B', 'E'], findOverlap: true },
    { id: 'p3', title: 'Three sets: inclusion–exclusion', n: 3,
      text: 'A survey of 45 people: 21 like tea (A), 18 like coffee (B), 15 like juice (C). 7 like tea and coffee, 5 like coffee and juice, 6 like juice and tea, and 2 like all three. How many like at least one drink, and how many like none?',
      t: { U: 45, A: 21, B: 18, C: 15, AB: 7, BC: 5, CA: 6, ABC: 2 }, names: ['A', 'B', 'C'] }
  ];

  function solve(p) {
    const t = p.t;
    if (p.n === 2 && p.findOverlap) {
      const inter = t.A + t.B - t.union;
      return { answer: inter, lines: [
        m(R`n(A \cup B) = n(A) + n(B) - n(A \cap B)`),
        m(R`${t.union} = ${t.A} + ${t.B} - n(A \cap B)`),
        m(R`n(A \cap B) = ${t.A} + ${t.B} - ${t.union} = ${inter}`),
        'So <b>' + inter + '</b> people speak both languages.'
      ] };
    }
    if (p.n === 2) {
      const u = C.union2(t.A, t.B, t.AB), none = t.U - u;
      return { answer: [u, none], lines: [
        m(R`n(M \cup P) = n(M) + n(P) - n(M \cap P) = ${t.A} + ${t.B} - ${t.AB} = ${u}`),
        'At least one subject: <b>' + u + '</b> students.',
        m(R`n\bigl((M \cup P)'\bigr) = n(U) - n(M \cup P) = ${t.U} - ${u} = ${none}`),
        'Neither subject: <b>' + none + '</b> students.'
      ] };
    }
    const u = C.union3(t.A, t.B, t.C, t.AB, t.BC, t.CA, t.ABC), none = t.U - u;
    return { answer: [u, none], lines: [
      m(R`n(A \cup B \cup C) = n(A)+n(B)+n(C)-n(A\cap B)-n(B\cap C)-n(C\cap A)+n(A\cap B\cap C)`),
      m(R`= ${t.A}+${t.B}+${t.C}-${t.AB}-${t.BC}-${t.CA}+${t.ABC}`),
      m(R`= ${t.A + t.B + t.C} - ${t.AB + t.BC + t.CA} + ${t.ABC} = ${u}`),
      'At least one drink: <b>' + u + '</b> people.',
      m(R`n(\text{none}) = ${t.U} - ${u} = ${none}`) + ' → <b>' + none + '</b> people like none.'
    ] };
  }

  VD.Counting = { PROBLEMS, solve };
  if (!VD.pages) return;
  const ui = VD.ui;

  const LABELS3 = [[1, 'Only A'], [2, 'Only B'], [4, 'Only C'], [3, 'A ∩ B only'], [5, 'A ∩ C only'], [6, 'B ∩ C only'], [7, 'A ∩ B ∩ C'], [0, 'Outside all']];
  const LABELS2 = [[1, 'Only A'], [2, 'Only B'], [3, 'A ∩ B'], [0, 'Outside both']];

  VD.pages.register({
    id: 'cardinality', num: 7, title: 'Cardinality and Counting Formulas',
    lead: 'How many elements are in a union, an intersection, a complement? Learn the counting formulas, see where they come from, and try your own numbers.',
    blurb: 'n(A ∪ B), n(A ∪ B ∪ C), complements and the inclusion–exclusion principle.',
    desc: 'cardinality counting n(A) number of elements union intersection complement inclusion exclusion principle formula',
    sections: [
      { id: 'basics', title: 'Counting elements', kw: 'n(A) cardinality' },
      { id: 'two', title: 'Two-set formula', kw: 'n(A ∪ B)' },
      { id: 'other', title: 'Intersection, outside, complement, difference', kw: 'n(A\') outside' },
      { id: 'three', title: 'Three-set formula', kw: 'n(A ∪ B ∪ C)' },
      { id: 'ie', title: 'Inclusion–exclusion principle', kw: 'general alternating' },
      { id: 'calc', title: 'Interactive calculator', kw: 'try numbers' },
      { id: 'problems', title: 'Worked problems', kw: 'examples solutions' }
    ],
    render(root) {
      const d2 = VD.Data.samples.inter2, r2 = S.regionMap({ A: d2.A, B: d2.B }, d2.U, 2);
      root.innerHTML = R`
      <section class="sec" id="basics"><h2 id="basics-h">Counting elements</h2>
        <div class="def"><b>Definition.</b> The cardinality of a finite set A, written ${m('n(A)')} (or ${m('|A|')}), is the number of distinct elements in A.</div>
        <p>${m(R`n(\{a, b, c\}) = 3`)}, ${m(R`n(\varnothing) = 0`)}. Repeated entries count once: ${m(R`n(\{1,1,2\}) = 2`)}.</p></section>

      <section class="sec" id="two"><h2 id="two-h">Two-set formula</h2>
        <div class="split"><div>
          ${ui.formula(R`n(A \cup B) = n(A) + n(B) - n(A \cap B)`)}
          <p><b>Why?</b> Adding ${m('n(A)')} and ${m('n(B)')} counts every element of the overlap twice. Subtracting ${m(R`n(A \cap B)`)} once fixes the double count.</p>
          <div class="callout note">If A and B are disjoint, ${m(R`n(A \cap B) = 0`)} and the formula becomes ${m(R`n(A \cup B) = n(A) + n(B)`)}.</div>
          <p><b>Example.</b> ${m(R`A = ${S.fmtSetTex(d2.A)},\ B = ${S.fmtSetTex(d2.B)}`)}: ${m(R`n(A \cup B) = ${d2.A.length} + ${d2.B.length} - ${r2[3].length} = ${d2.A.length + d2.B.length - r2[3].length}`)}. Listing the union directly, ${m(R`A \cup B = ${S.fmtSetTex(S.union(d2.A, d2.B))}`)}, also has ${S.union(d2.A, d2.B).size} elements ✓.</p>
        </div><div class="panel">${ui.venn('inter2', { sample: 1, hl: 'A ∪ B' })}<div class="venn-caption">Shaded: A ∪ B. Region counts: ${r2[1].length} + ${r2[3].length} + ${r2[2].length}.</div></div></div></section>

      <section class="sec" id="other"><h2 id="other-h">Intersection, outside, complement, difference</h2>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>You want</th><th>Formula</th><th>Reason</th></tr></thead><tbody>
          <tr><td>Elements in a union</td><td>${m(R`n(A \cup B) = n(A)+n(B)-n(A \cap B)`)}</td><td>Add, then remove the double count.</td></tr>
          <tr><td>Elements in an intersection</td><td>${m(R`n(A \cap B) = n(A)+n(B)-n(A \cup B)`)}</td><td>Rearranged two-set formula.</td></tr>
          <tr><td>Elements in A only</td><td>${m(R`n(A - B) = n(A) - n(A \cap B)`)}</td><td>Remove the overlap from A.</td></tr>
          <tr><td>Elements outside a set</td><td>${m(R`n(A') = n(U) - n(A)`)}</td><td>A and A′ split U into two parts.</td></tr>
          <tr><td>Elements in a complement</td><td>${m(R`n\bigl((A \cup B)'\bigr) = n(U) - n(A \cup B)`)}</td><td>Everything not in the union.</td></tr>
          <tr><td>Exactly one of A, B</td><td>${m(R`n(A \triangle B) = n(A)+n(B)-2\,n(A \cap B)`)}</td><td>The overlap is removed from both.</td></tr>
        </tbody></table></div></section>

      <section class="sec" id="three"><h2 id="three-h">Three-set formula</h2>
        <div class="split"><div>
          ${ui.formula(R`n(A \cup B \cup C) = n(A) + n(B) + n(C) - n(A \cap B) - n(B \cap C) - n(C \cap A) + n(A \cap B \cap C)`)}
          <p>Add the three sets, subtract the three pairwise overlaps (elements in two sets were counted twice), then add back the triple overlap (elements in all three were added 3 times and subtracted 3 times, so they have been removed completely).</p>
          <p><a href="#/proofs/count-three">See the full proof →</a></p>
        </div><div class="panel">${ui.venn('inter3', { hl: 'A ∪ B ∪ C' })}<div class="venn-caption">Shaded: A ∪ B ∪ C.</div></div></div></section>

      <section class="sec" id="ie"><h2 id="ie-h">Inclusion–exclusion principle</h2>
        <p>The pattern continues for any number of sets: <b>add</b> the sizes of single sets, <b>subtract</b> the sizes of all pairwise intersections, <b>add</b> all triple intersections, and so on, alternating signs.</p>
        ${ui.formula(R`\left|\bigcup_{i=1}^{k} A_i\right| = \sum_{j=1}^{k} (-1)^{j+1} \sum_{1 \le i_1 < \cdots < i_j \le k} \left| A_{i_1} \cap \cdots \cap A_{i_j} \right|`)}
        <p>For k = 2 and k = 3 this gives exactly the formulas above. The calculator below checks the three-set formula against a direct count of all regions.</p></section>

      <section class="sec" id="calc"><h2 id="calc-h">Interactive calculator</h2>
        <div class="row"><div class="seg" id="calc-mode"><button type="button" data-k="2">Two sets</button><button type="button" data-k="3" class="is-active">Three sets</button></div>
        <button class="btn btn-sm" id="calc-reset" type="button">Reset</button></div>
        <p class="small muted">Type how many elements lie in each region. Everything else is calculated.</p>
        <div class="split even"><div><div class="calc-grid" id="calc-inputs"></div><div class="calc-out" id="calc-out"></div></div>
        <div class="panel"><div class="venn-host" id="calc-dia"></div></div></div></section>

      <section class="sec" id="problems"><h2 id="problems-h">Worked problems</h2><div class="stack" id="problem-list"></div></section>`;

      /* worked problems */
      const plist = root.querySelector('#problem-list');
      PROBLEMS.forEach((p) => {
        const sol = solve(p);
        plist.appendChild(ui.el('div', { class: 'card', html: '<h3>' + p.title + '</h3><p>' + p.text + '</p><ol class="steps-list">' +
          sol.lines.map((l) => '<li>' + l + '</li>').join('') + '</ol>' }));
      });

      /* calculator */
      const DEFAULTS = { 3: { 1: 10, 2: 8, 4: 6, 3: 5, 5: 4, 6: 3, 7: 2, 0: 7 }, 2: { 1: 12, 2: 7, 3: 6, 0: 5 } };
      let k = 3, vals = Object.assign({}, DEFAULTS[3]), dia = null;
      const inputs = root.querySelector('#calc-inputs'), out = root.querySelector('#calc-out');
      function build() {
        const lbls = k === 3 ? LABELS3 : LABELS2;
        inputs.innerHTML = '';
        lbls.forEach(([mask, text]) => {
          const inp = ui.el('input', { type: 'number', min: 0, max: 999, step: 1, value: vals[mask], 'data-mask': mask, 'aria-label': text });
          inp.addEventListener('input', () => { const v = Math.max(0, Math.min(999, Math.floor(Number(inp.value) || 0))); vals[mask] = v; update(); });
          inputs.appendChild(ui.el('label', { class: 'field' }, text, inp));
        });
        dia = VD.Diagram.create(root.querySelector('#calc-dia'), { layout: k === 3 ? 'inter3' : 'inter2', ariaLabel: 'Region counts' });
        update();
      }
      function update() {
        const regions = vals;
        dia.setRegionText(Object.fromEntries(Object.keys(regions).map((mk) => [mk, [String(regions[mk])]])));
        const t = C.totalsFromRegions(regions, k);
        const direct = Object.keys(regions).filter((mk) => Number(mk) !== 0).reduce((s, mk) => s + regions[mk], 0);
        let formula, value;
        if (k === 2) {
          value = C.union2(t.A, t.B, t.AB);
          formula = R`n(A \cup B) = ${t.A} + ${t.B} - ${t.AB} = ${value}`;
        } else {
          value = C.union3(t.A, t.B, t.C, t.AB, t.BC, t.CA, t.ABC);
          formula = R`n(A \cup B \cup C) = ${t.A} + ${t.B} + ${t.C} - ${t.AB} - ${t.BC} - ${t.CA} + ${t.ABC} = ${value}`;
        }
        const names = k === 2 ? m(R`n(A)=${t.A},\ n(B)=${t.B},\ n(A \cap B)=${t.AB},\ n(U)=${t.U}`)
          : m(R`n(A)=${t.A},\ n(B)=${t.B},\ n(C)=${t.C},\ n(A \cap B)=${t.AB},\ n(B \cap C)=${t.BC},\ n(C \cap A)=${t.CA},\ n(A \cap B \cap C)=${t.ABC},\ n(U)=${t.U}`);
        out.innerHTML = '<div class="result-box">' + names + '</div><div class="result-box">' + m(formula) + '</div>' +
          '<div class="result-box">' + m(R`n\bigl((\text{union})'\bigr) = n(U) - n(\text{union}) = ${t.U} - ${value} = ${t.U - value}`) + '</div>' +
          '<div class="callout ' + (direct === value ? 'tip' : 'warn') + '">Direct check – adding all shaded regions: <b>' + direct + '</b> ' + (direct === value ? '= formula ✓' : '≠ formula ✗') + '</div>';
        ui.renderMath(out);
      }
      root.querySelector('#calc-mode').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        k = Number(b.dataset.k); vals = Object.assign({}, DEFAULTS[k]);
        root.querySelectorAll('#calc-mode button').forEach((x) => x.classList.toggle('is-active', x === b));
        build();
      });
      root.querySelector('#calc-reset').addEventListener('click', () => { vals = Object.assign({}, DEFAULTS[k]); build(); });
      build();
    }
  });
})();
