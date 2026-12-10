/* ==========================================================================
   content.js – Overview, Modules 1–4 (Introduction, Diagram Types,
   Diagram Components, Set Operations)
   ========================================================================== */
(function () {
  'use strict';
  const VD = globalThis.VD;
  if (!VD.pages) return; // loaded by the test-runner without a DOM
  const S = VD.Sets, ui = VD.ui, R = String.raw;
  const m = (t) => '$' + t + '$';               // inline math helper
  const F = (set) => S.fmtSetTex(set);           // {1, 2, 3} as LaTeX
  const club = VD.Data.club;
  const clubEnv = { A: club.A, B: club.B, C: club.C };

  /* ====================================================================== */
  /*  OVERVIEW                                                               */
  /* ====================================================================== */
  const SHOWCASE = [
    ['A', 'Set A – everything inside circle A'],
    ['A ∪ B', 'Union – in A or in B (or both)'],
    ['A ∩ B', 'Intersection – in both A and B'],
    ['A − B', 'Difference – in A but not in B'],
    ['A △ B', 'Symmetric difference – in exactly one of A, B'],
    ["(A ∪ B ∪ C)'", 'Outside all three sets'],
    ['A ∩ B ∩ C', 'All three sets at once'],
    ['(A ∩ B) ∪ (B ∩ C) ∪ (C ∩ A)', 'In at least two of the three sets']
  ];

  VD.pages.register({
    id: 'overview', num: 0, title: 'Venn Diagram Lab',
    lead: 'Learn sets the visual way: explore diagrams, apply the laws, follow step-by-step proofs, practise, and test yourself – all offline in your browser.',
    desc: 'welcome start learning path modules notation reference',
    sections: [
      { id: 'modules', title: 'Learning path', kw: 'modules start' },
      { id: 'how', title: 'How to use this lab', kw: 'help guide' },
      { id: 'symbols', title: 'Symbols at a glance', kw: 'notation cheat sheet' }
    ],
    render(root) {
      root.innerHTML = R`
      <section class="hero sec">
        <div>
          <p>Every module combines a short explanation, the exact mathematical notation, and a diagram you can click. Start at the beginning or jump to the topic you need.</p>
          <div class="row mt">
            <a class="btn btn-primary" href="#/intro">Start with the basics →</a>
            <a class="btn" href="#/playground">Open the playground</a>
          </div>
          <div class="callout tip mt"><b>Mathematical accuracy:</b> every diagram is generated from the set expression itself, and every law and proof in this app is re-checked by an automated test against all ${m('2^3 = 8')} Venn regions.</div>
        </div>
        <div class="panel">
          <div id="hero-diagram"></div>
          <div class="venn-caption" id="hero-caption" aria-live="polite"></div>
          <div class="row" style="justify-content:center;margin-top:8px"><button class="btn btn-sm" id="hero-toggle" type="button">Pause</button></div>
        </div>
      </section>

      <section class="sec" id="modules"><h2 id="modules-h">Learning path</h2><div class="cards" id="module-cards"></div></section>

      <section class="sec" id="how"><h2 id="how-h">How to use this lab</h2>
        <div class="cards">
          <div class="card"><h3>1 · Click the diagrams</h3><p>Regions light up and tell you their notation. Press <kbd>Tab</kbd> then <kbd>Enter</kbd> to select a region with the keyboard.</p></div>
          <div class="card"><h3>2 · Follow the proofs</h3><p>Use Previous / Next to walk through each identity, with the matching regions shaded at every step.</p></div>
          <div class="card"><h3>3 · Experiment</h3><p>Type your own elements in the Playground, then test yourself in the Quiz. Mark modules complete to track progress.</p></div>
        </div>
        <p class="small muted mt">Tips: press <kbd>/</kbd> to search · ☆ bookmarks a formula · ◐ switches light/dark theme · progress is saved in this browser only.</p>
      </section>

      <section class="sec" id="symbols"><h2 id="symbols-h">Symbols at a glance</h2>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>Symbol</th><th>Name</th><th>Read as</th></tr></thead><tbody>
          <tr><td>${m(R`x \in A`)}</td><td>element of</td><td>“x belongs to A”</td></tr>
          <tr><td>${m(R`A \subseteq B`)}</td><td>subset</td><td>“every element of A is in B”</td></tr>
          <tr><td>${m(R`A \cup B`)}</td><td>union</td><td>“A or B”</td></tr>
          <tr><td>${m(R`A \cap B`)}</td><td>intersection</td><td>“A and B”</td></tr>
          <tr><td>${m(R`A - B`)}</td><td>difference</td><td>“A but not B”</td></tr>
          <tr><td>${m(R`A'`)}</td><td>complement</td><td>“not A” (inside U)</td></tr>
          <tr><td>${m(R`A \triangle B`)}</td><td>symmetric difference</td><td>“exactly one of A, B”</td></tr>
          <tr><td>${m(R`\varnothing`)}</td><td>empty set</td><td>“the set with no elements”</td></tr>
          <tr><td>${m('n(A)')}</td><td>cardinality</td><td>“number of elements of A”</td></tr>
        </tbody></table></div>
      </section>`;

      // module cards
      const done = new Set(VD.Storage.get('completed', []));
      const holder = root.querySelector('#module-cards');
      VD.pages.list.filter((p) => p.num > 0).sort((a, b) => a.num - b.num).forEach((p) => {
        const a = ui.el('a', { class: 'card mod-card', href: '#/' + p.id },
          ui.el('span', { class: 'n', text: 'MODULE ' + p.num }),
          ui.el('h3', { text: VD.i18n.t('nav.' + p.id) }),
          ui.el('p', { text: p.blurb || '' }),
          done.has(p.id) ? ui.el('span', { class: 'done', text: '✓' }) : null);
        holder.appendChild(a);
      });

      // hero diagram: cycles through regions, pauses on interaction
      const host = root.querySelector('#hero-diagram');
      const cap = root.querySelector('#hero-caption');
      const toggle = root.querySelector('#hero-toggle');
      host.className = 'venn-host';
      const dia = VD.Diagram.create(host, { layout: 'inter3', interactive: true, regionText: ui.textMap(club, 3), ariaLabel: 'Three intersecting sets' });
      let i = 0, timer = null;
      const show = (k) => {
        const [expr, text] = SHOWCASE[k];
        dia.setSelected(null).setHighlight(S.regionsOf(expr, 3));
        cap.innerHTML = '<b>' + ui.tex(S.toTex(expr)) + '</b> &nbsp;·&nbsp; ' + text;
      };
      const play = () => { clearInterval(timer); timer = setInterval(() => { i = (i + 1) % SHOWCASE.length; show(i); }, 2600); toggle.textContent = 'Pause'; };
      const pause = () => { clearInterval(timer); timer = null; toggle.textContent = 'Play'; };
      toggle.addEventListener('click', () => (timer ? pause() : play()));
      host.addEventListener('click', (e) => {
        const g = e.target.closest('.region-g');
        if (!g) return;
        pause();
        const mk = Number(g.dataset.mask);
        const info = VD.Diagram.regionInfo('inter3', mk);
        dia.setHighlight([mk]);
        cap.innerHTML = '<b>' + ui.tex(info.tex) + '</b> &nbsp;·&nbsp; ' + info.name;
      });
      show(0);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) play(); else pause();
      return () => clearInterval(timer);
    }
  });

  /* ====================================================================== */
  /*  MODULE 1 – INTRODUCTION                                                */
  /* ====================================================================== */
  function concept(o) {
    return R`<section class="sec" id="${o.id}"><h2 id="${o.id}-h">${o.title}</h2>
      <div class="split"><div>
        <div class="def"><b>Definition.</b> ${o.def}</div>
        ${o.body}
        <dl class="kv">
          <dt>Notation</dt><dd>${o.notation}</dd>
          <dt>Example</dt><dd>${o.example}</dd>
        </dl>
      </div>
      <div class="panel">${o.visual}<div class="venn-caption">${o.caption}</div></div></div></section>`;
  }

  const SYMBOLS = [
    { s: '∈', name: 'is an element of', tex: R`x \in A`, read: '“x is an element of A”', ex: R`3 \in \{1,2,3\}`, meaning: 'x is one of the objects inside the set A.' },
    { s: '∉', name: 'is not an element of', tex: R`x \notin A`, read: '“x is not an element of A”', ex: R`5 \notin \{1,2,3\}`, meaning: 'x is not one of the objects of A.' },
    { s: '⊆', name: 'is a subset of', tex: R`A \subseteq B`, read: '“A is a subset of B”', ex: R`\{2,4\} \subseteq \{1,2,3,4\}`, meaning: 'Every element of A is also an element of B (A may equal B).', layout: 'subset', expr: 'B' , note: 'Here the small circle is the subset.' },
    { s: '⊂', name: 'is a proper subset of', tex: R`A \subset B`, read: '“A is a proper subset of B”', ex: R`\{2,4\} \subset \{1,2,3,4\}`, meaning: 'A ⊆ B and A ≠ B: B has at least one extra element.', layout: 'subset', expr: 'B', note: 'Small circle B ⊂ A.' },
    { s: '∪', name: 'union', tex: R`A \cup B`, read: '“A union B” (A or B)', ex: R`\{1,2\} \cup \{2,3\} = \{1,2,3\}`, meaning: 'All elements that are in A, in B, or in both.', layout: 'inter2', expr: 'A ∪ B' },
    { s: '∩', name: 'intersection', tex: R`A \cap B`, read: '“A intersection B” (A and B)', ex: R`\{1,2\} \cap \{2,3\} = \{2\}`, meaning: 'Only the elements that are in both A and B.', layout: 'inter2', expr: 'A ∩ B' },
    { s: '−', name: 'set difference', tex: R`A - B`, read: '“A minus B” (A but not B)', ex: R`\{1,2\} - \{2,3\} = \{1\}`, meaning: 'Elements of A that are not in B. (Also written A \\ B.)', layout: 'inter2', expr: 'A − B' },
    { s: '′', name: 'complement', tex: R`A'`, read: '“A prime” or “A complement” (not A)', ex: R`U=\{1,2,3\},\ A=\{1\} \Rightarrow A'=\{2,3\}`, meaning: 'Everything in the universal set U that is not in A. Also written Aᶜ.', layout: 'inter2', expr: "A'" },
    { s: '△', name: 'symmetric difference', tex: R`A \triangle B`, read: '“A delta B” (exactly one of A, B)', ex: R`\{1,2\} \triangle \{2,3\} = \{1,3\}`, meaning: 'Elements in exactly one of the two sets – not in both.', layout: 'inter2', expr: 'A △ B' },
    { s: '∅', name: 'empty set', tex: R`\varnothing`, read: '“the empty set”', ex: R`\varnothing = \{\ \}`, meaning: 'The set with no elements at all. Its size is 0.', layout: 'single', expr: '∅', empty: true },
    { s: 'U', name: 'universal set', tex: 'U', read: '“the universal set”', ex: R`U = \{1,2,\dots,10\}`, meaning: 'The set of everything we are talking about; the rectangle in a Venn diagram.', layout: 'single', expr: 'U' },
    { s: 'n( )', name: 'cardinality', tex: 'n(A)', read: '“n of A” (number of elements)', ex: R`n(\{a,b,c\}) = 3`, meaning: 'How many elements the set A has.' },
    { s: '{ }', name: 'braces', tex: R`A = \{1,2,3\}`, read: '“A is the set whose elements are 1, 2, 3”', ex: R`\{x : x \text{ is a vowel}\}=\{a,e,i,o,u\}`, meaning: 'Braces list or describe the members of a set. A colon (or bar) means “such that”.' }
  ];

  VD.pages.register({
    id: 'intro', num: 1, title: 'Introduction to Venn Diagrams',
    lead: 'Start from zero: what sets are, what the rectangle and circles mean, and the vocabulary you will use in every other module.',
    blurb: 'Sets, elements, universal set, subsets, empty set, complement.',
    desc: 'what is a venn diagram set theory universal set subset element empty set complement why venn diagrams',
    sections: [
      { id: 'venn', title: 'What is a Venn diagram?', kw: 'definition john venn rectangle circle' },
      { id: 'settheory', title: 'What is set theory?', kw: 'set roster set-builder cantor' },
      { id: 'universal', title: 'What is a universal set?', kw: 'U everything' },
      { id: 'subset', title: 'What is a subset?', kw: 'subseteq proper subset power set' },
      { id: 'element', title: 'What is an element?', kw: 'member belongs' },
      { id: 'empty', title: 'What is an empty set?', kw: 'null set void' },
      { id: 'complement', title: 'What is a complement set?', kw: 'not A prime' },
      { id: 'why', title: 'Why are Venn diagrams used?', kw: 'uses applications probability logic' },
      { id: 'notation', title: 'Notation explorer', kw: 'symbols meaning interactive' }
    ],
    render(root) {
      const sIn = VD.Data.samples.single, sInter = VD.Data.samples.inter2;
      let html = '';
      html += concept({
        id: 'venn', title: 'What is a Venn diagram?',
        def: 'A Venn diagram shows sets as closed curves (usually circles) drawn inside a rectangle. The place where an element sits tells you which sets it belongs to.',
        body: '<p>The <span class="term" tabindex="0" data-tip="The set of everything under discussion – drawn as the rectangle.">rectangle</span> stands for the universal set. Each circle is one set. Where two circles overlap, the elements belong to <i>both</i> sets. The diagrams are named after the English logician John Venn (1834–1923), who popularised them in 1880.</p>',
        notation: m(R`A \subseteq U,\quad B \subseteq U`),
        example: m(R`A = ${F(sInter.A)},\ B = ${F(sInter.B)}`) + ' – the numbers 5 and 6 sit in the overlap because they belong to both.',
        visual: ui.venn('inter2', { sample: 1, label: 'Two overlapping sets with their elements' }),
        caption: 'Two overlapping circles inside the rectangle U.'
      });
      html += concept({
        id: 'settheory', title: 'What is set theory?',
        def: 'Set theory is the branch of mathematics that studies sets – well-defined collections of distinct objects – and the relationships and operations between them.',
        body: '<p>“Well-defined” means that for any object you can decide whether it is in the set or not. Order and repetition do not matter: {1, 2, 3} and {3, 2, 1, 1} are the same set. Set theory was developed by Georg Cantor in the 1870s and now underlies almost all of mathematics.</p><p>There are two ways to write a set: list its elements (<b>roster form</b>) or describe them (<b>set-builder form</b>).</p>',
        notation: m(R`A = \{1,2,3\}`) + ' &nbsp;or&nbsp; ' + m(R`A = \{x : x \text{ is a positive integer},\ x \le 3\}`),
        example: m(R`A = ${F(sIn.A)}`) + ' = the even numbers from 1 to 10.',
        visual: ui.venn('single', { sample: 1, label: 'The set A of even numbers' }),
        caption: 'A set drawn as a circle; its elements are written inside.'
      });
      html += concept({
        id: 'universal', title: 'What is a universal set?',
        def: 'The universal set, written U, is the set of all objects under discussion in a particular problem. Every other set in the problem is a subset of U.',
        body: '<p>U is not one fixed set: it depends on the question. When talking about digits, U = {0, 1, …, 9}; when talking about the students in a class, U is that class. In a Venn diagram, U is the whole rectangle.</p>',
        notation: m('U') + ' &nbsp;(sometimes ' + m(R`\xi`) + ' or ' + m(R`\mathcal{U}`) + ')',
        example: m(R`U = ${F(sIn.U)}`),
        visual: ui.venn('single', { sample: 1, hl: 'U', label: 'The whole rectangle is the universal set' }),
        caption: 'The shaded rectangle is U.'
      });
      html += concept({
        id: 'subset', title: 'What is a subset?',
        def: 'A is a subset of B when every element of A is also an element of B. If, in addition, B has at least one element that A lacks, A is a proper subset.',
        body: '<p>Two special facts: the empty set is a subset of every set, and every set is a subset of itself. A set with <i>n</i> elements has exactly 2<sup><i>n</i></sup> subsets (for example, {a, b, c} has 8).</p>',
        notation: m(R`A \subseteq B \iff (x \in A \Rightarrow x \in B)`) + ' &nbsp; proper: ' + m(R`A \subset B`),
        example: m(R`\{2,4\} \subseteq \{1,2,3,4\}`) + ' ; ' + m(R`n(\{a,b,c\}) = 3 \Rightarrow 2^3 = 8 \text{ subsets}`),
        visual: ui.venn('subset', { sample: 1, hl: 'B', label: 'B is a subset of A' }),
        caption: 'Circle B lies completely inside circle A, so B ⊂ A.'
      });
      html += concept({
        id: 'element', title: 'What is an element?',
        def: 'An element (or member) of a set is one of the objects that belong to it. We write x ∈ A to say “x is an element of A”.',
        body: '<p>Membership is a yes/no question. In the diagram, an element inside the circle is a member of A; an element in the rectangle but outside the circle is not.</p>',
        notation: m(R`x \in A`) + ' (member) &nbsp; ' + m(R`x \notin A`) + ' (not a member)',
        example: m(R`4 \in A`) + ' and ' + m(R`7 \notin A`) + ' where ' + m(R`A = ${F(sIn.A)}`),
        visual: ui.venn('single', { sample: 1, label: 'Elements inside and outside the circle' }),
        caption: '4 is inside the circle; 7 is outside it.'
      });
      html += concept({
        id: 'empty', title: 'What is an empty set?',
        def: 'The empty set, written ∅ or { }, is the unique set that has no elements at all.',
        body: '<p>It is not “nothing” – it is a perfectly good set, just one with zero members. Be careful: {∅} is <i>not</i> the empty set; it is a set with one element (the empty set). The intersection of two disjoint sets is the empty set.</p>',
        notation: m(R`\varnothing = \{\ \}`) + ', ' + m(R`n(\varnothing) = 0`) + ', ' + m(R`\varnothing \subseteq A`),
        example: m(R`\{x : x \in \{1,2,3\},\ x > 5\} = \varnothing`),
        visual: ui.venn('single', { empty: 1, label: 'An empty set drawn as a dashed circle' }),
        caption: 'A dashed circle with nothing inside: A = ∅.'
      });
      html += concept({
        id: 'complement', title: 'What is a complement set?',
        def: 'The complement of A, written A′ (or Aᶜ), is the set of all elements of U that are not in A: A′ = U − A.',
        body: '<p>The complement depends on U. A set and its complement together make up U and never overlap, so A ∪ A′ = U and A ∩ A′ = ∅. The number of elements is n(A′) = n(U) − n(A).</p>',
        notation: m(R`A' = \{x \in U : x \notin A\} = U - A`),
        example: m(R`A' = ${F(S.comp(sIn.U, sIn.A))}`) + ' and ' + m(R`n(A') = ${sIn.U.length} - ${sIn.A.length} = ${sIn.U.length - sIn.A.length}`),
        visual: ui.venn('single', { sample: 1, hl: "A'", label: 'The complement is the shaded region outside the circle' }),
        caption: 'The shaded region outside the circle is A′.'
      });

      html += R`<section class="sec" id="why"><h2 id="why-h">Why are Venn diagrams used in mathematics?</h2>
        <div class="split"><div>
          <ul class="steps-list">
            <li><b>Seeing relationships at a glance</b> – overlap, containment and separation are visible.</li>
            <li><b>Counting without double-counting</b> – the inclusion–exclusion formulas come straight from the regions (Module 7).</li>
            <li><b>Checking identities</b> – shade both sides of an equation; if the same regions are shaded, the identity holds (Module 6).</li>
            <li><b>Logic and probability</b> – “and”, “or”, “not” correspond to ∩, ∪ and complement.</li>
            <li><b>Data and databases</b> – surveys, search filters and SQL joins are all overlaps of sets.</li>
          </ul>
        </div>
        <div class="panel">${ui.venn('inter2', { hl: 'A ∩ B', label: 'The overlap means AND' })}<div class="venn-caption">The overlap = “in A <b>and</b> in B”.</div></div></div></section>`;

      html += R`<section class="sec" id="notation"><h2 id="notation-h">Notation explorer</h2>
        <p>Tap a symbol to see what it means, how to read it, and – when it makes sense – what it looks like in a Venn diagram.</p>
        <div class="sym-grid" id="sym-grid"></div>
        <div class="card mt" id="sym-detail" aria-live="polite"></div></section>`;

      root.innerHTML = html;

      // Notation explorer
      const grid = root.querySelector('#sym-grid'), detail = root.querySelector('#sym-detail');
      function pick(sym) {
        grid.querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', b.dataset.s === sym.s));
        detail.innerHTML = R`<div class="split even"><div>
          <h3>${sym.s} &nbsp;${sym.name}</h3>
          ${ui.formula(sym.tex)}
          <p><b>Read as:</b> ${sym.read}</p><p>${sym.meaning}</p>
          <p><b>Example:</b> ${m(sym.ex)}</p></div>
          <div>${sym.layout ? '<div class="venn-host sm" id="sym-venn"></div><div class="venn-caption">' + (sym.note || ui.esc(sym.expr)) + '</div>' : '<p class="muted">This symbol has no single region in a Venn diagram.</p>'}</div></div>`;
        if (sym.layout) {
          const L = VD.Diagram.LAYOUTS[sym.layout];
          VD.Diagram.create(detail.querySelector('#sym-venn'), {
            layout: sym.layout, highlight: S.regionsOf(sym.expr, L.n), dashed: sym.empty ? [0] : null
          });
        }
        ui.renderMath(detail);
      }
      SYMBOLS.forEach((sym, i) => {
        const b = ui.el('button', { type: 'button', 'data-s': sym.s, text: sym.s, title: sym.name, 'aria-label': sym.name });
        b.addEventListener('click', () => pick(sym));
        grid.appendChild(b);
        if (i === 4) setTimeout(() => {}, 0);
      });
      pick(SYMBOLS[4]);
    }
  });

  /* ====================================================================== */
  /*  MODULE 2 – TYPES OF VENN DIAGRAMS                                      */
  /* ====================================================================== */
  const TYPES = [
    { id: 'single', label: '1 · Single set', anatomy(d, reg) {
      return [
        ['Universal set (U)', m(R`U = ${F(d.U)}`) + ' – everything under discussion; the rectangle.'],
        ['Set A', m(R`A = ${F(d.A)}`) + ' – one circle inside U.'],
        ['Individual set regions', 'The inside of the circle is the only set region: ' + m('A') + '.'],
        ['Intersection regions', 'None – with a single set there is nothing to overlap with.'],
        ['Non-intersecting regions', 'All of A: there is no other set to avoid.'],
        ['Outside region', m(R`A' = U - A = ${F(reg[0])}`) + ' – the part of the rectangle outside the circle.'],
        ['Shared elements', 'None. Every element of U is either in A or in A′ – never both.'],
        ['Notation', m(R`A \subseteq U,\quad A \cup A' = U,\quad A \cap A' = \varnothing`)]
      ];
    } },
    { id: 'disj2', label: '2 · Two disjoint', anatomy(d, reg) {
      return [
        ['Universal set (U)', m(R`U = ${F(d.U)}`)],
        ['Sets A and B', m(R`A = ${F(d.A)}`) + ', ' + m(R`B = ${F(d.B)}`) + ' – two separate circles.'],
        ['Individual set regions', m('A') + ' and ' + m('B') + ' – each circle on its own.'],
        ['Intersection regions', 'None. The circles do not touch, so ' + m(R`A \cap B = \varnothing`) + '.'],
        ['Non-intersecting regions', 'Both circles completely: ' + m(R`A - B = A`) + ' and ' + m(R`B - A = B`) + '.'],
        ['Outside region', m(R`(A \cup B)' = ${F(reg[0])}`)],
        ['Shared elements', 'None. Sets with no shared elements are called disjoint (or mutually exclusive).'],
        ['Notation', m(R`A \cap B = \varnothing,\quad n(A \cup B) = n(A) + n(B) = ${d.A.length} + ${d.B.length} = ${d.A.length + d.B.length}`)]
      ];
    } },
    { id: 'disj3', label: '3 · Three disjoint', anatomy(d, reg) {
      return [
        ['Universal set (U)', m(R`U = ${F(d.U)}`)],
        ['Sets A, B, C', m(R`A = ${F(d.A)}`) + ', ' + m(R`B = ${F(d.B)}`) + ', ' + m(R`C = ${F(d.C)}`)],
        ['Individual set regions', 'Three separate circles: ' + m('A') + ', ' + m('B') + ', ' + m('C') + '.'],
        ['Intersection regions', 'None: ' + m(R`A \cap B = B \cap C = A \cap C = \varnothing`) + ', and so ' + m(R`A \cap B \cap C = \varnothing`) + '.'],
        ['Non-intersecting regions', 'Every circle in full – each set is “only” itself.'],
        ['Outside region', m(R`(A \cup B \cup C)' = ${F(reg[0])}`)],
        ['Shared elements', 'None – the sets are pairwise disjoint.'],
        ['Notation', m(R`n(A \cup B \cup C) = n(A)+n(B)+n(C) = ${d.A.length + d.B.length + d.C.length}`)]
      ];
    } },
    { id: 'inter2', label: '4 · Two intersecting', anatomy(d, reg) {
      return [
        ['Universal set (U)', m(R`U = ${F(d.U)}`)],
        ['Sets A and B', m(R`A = ${F(d.A)}`) + ', ' + m(R`B = ${F(d.B)}`)],
        ['Individual set regions', m('A') + ' (whole left circle) and ' + m('B') + ' (whole right circle).'],
        ['Intersection regions', m(R`A \cap B = ${F(reg[3])}`) + ' – the lens where the circles overlap.'],
        ['Non-intersecting regions', m(R`A - B = ${F(reg[1])}`) + ' and ' + m(R`B - A = ${F(reg[2])}`) + ' – the parts of each circle outside the other.'],
        ['Outside region', m(R`(A \cup B)' = ${F(reg[0])}`)],
        ['Shared elements', m(R`${F(reg[3])}`) + ' belong to both A and B.'],
        ['Notation', m(R`n(A \cup B) = n(A)+n(B)-n(A \cap B) = ${d.A.length}+${d.B.length}-${reg[3].length} = ${d.A.length + d.B.length - reg[3].length}`)]
      ];
    } },
    { id: 'inter3', label: '5 · Three intersecting', anatomy(d, reg) {
      const inter = (x, y) => S.inter(d[x], d[y]);
      const u = d.A.length + d.B.length + d.C.length - inter('A', 'B').size - inter('B', 'C').size - inter('C', 'A').size + reg[7].length;
      return [
        ['Universal set (U)', m(R`U = ${F(d.U)}`)],
        ['Sets A, B, C', m(R`A = ${F(d.A)}`) + ', ' + m(R`B = ${F(d.B)}`) + ', ' + m(R`C = ${F(d.C)}`)],
        ['Individual set regions', 'Each whole circle: ' + m('A') + ', ' + m('B') + ', ' + m('C') + '.'],
        ['Intersection regions', 'Three pairwise overlaps and one triple overlap: ' + m(R`A \cap B = ${F(inter('A', 'B'))}`) + ', ' + m(R`B \cap C = ${F(inter('B', 'C'))}`) + ', ' + m(R`C \cap A = ${F(inter('C', 'A'))}`) + ', ' + m(R`A \cap B \cap C = ${F(reg[7])}`) + '.'],
        ['Non-intersecting regions', 'The three “only” regions: ' + m(R`${F(reg[1])}`) + ' (only A), ' + m(R`${F(reg[2])}`) + ' (only B), ' + m(R`${F(reg[4])}`) + ' (only C). The pairwise overlap regions that avoid the third set hold ' + m(R`${F(reg[3])}`) + ', ' + m(R`${F(reg[5])}`) + ', ' + m(R`${F(reg[6])}`) + '.'],
        ['Outside region', m(R`(A \cup B \cup C)' = ${F(reg[0])}`)],
        ['Shared elements', m(R`${F(reg[7])}`) + ' is shared by all three sets; every pairwise intersection also contains it.'],
        ['Notation', m(R`n(A \cup B \cup C) = ${d.A.length}+${d.B.length}+${d.C.length}-${inter('A', 'B').size}-${inter('B', 'C').size}-${inter('C', 'A').size}+${reg[7].length} = ${u}`)]
      ];
    } }
  ];

  VD.pages.register({
    id: 'types', num: 2, title: 'Types of Venn Diagrams',
    lead: 'Five configurations cover almost every situation: one set, two or three disjoint sets, and two or three intersecting sets. Click any region to see its definition.',
    blurb: 'Single, disjoint and intersecting configurations – click every region.',
    desc: 'single set disjoint intersecting two sets three sets regions universal outside shared elements',
    sections: [
      { id: 'explorer', title: 'Interactive diagram', kw: 'click region' },
      { id: 'anatomy', title: 'Anatomy of the diagram', kw: 'universal set intersection outside shared notation' },
      { id: 'compare', title: 'Disjoint or intersecting?', kw: 'compare difference mutually exclusive' }
    ],
    render(root) {
      root.innerHTML = R`
      <section class="sec" id="explorer"><h2 id="explorer-h">Interactive diagram</h2>
        <div id="types-tabs"></div>
        <div class="split even">
          <div class="panel"><div class="venn-host lg" id="types-diagram"></div>
            <div class="legend"><span><i style="background:var(--set-a)"></i>Set A</span><span><i style="background:var(--set-b)"></i>Set B</span><span><i style="background:var(--set-c)"></i>Set C</span></div>
            <div class="region-list" id="types-regions" role="group" aria-label="Regions of this diagram"></div></div>
          <div class="card region-info" id="types-info" aria-live="polite"></div>
        </div></section>
      <section class="sec" id="anatomy"><h2 id="anatomy-h">Anatomy of the diagram</h2><dl class="kv" id="types-anatomy"></dl></section>
      <section class="sec" id="compare"><h2 id="compare-h">Disjoint or intersecting?</h2>
        <div class="cards">
          <div class="card"><h3>Disjoint sets</h3><p>No common elements: ${m(R`A \cap B = \varnothing`)}. The circles are drawn apart and the sizes simply add: ${m(R`n(A \cup B) = n(A) + n(B)`)}.</p></div>
          <div class="card"><h3>Intersecting sets</h3><p>At least one common element: ${m(R`A \cap B \neq \varnothing`)}. The overlap would be counted twice, so we subtract it once: ${m(R`n(A \cup B) = n(A) + n(B) - n(A \cap B)`)}.</p></div>
          <div class="card"><h3>Subset (special case)</h3><p>If ${m(R`B \subseteq A`)} then ${m(R`A \cap B = B`)} and ${m(R`A \cup B = A`)}; circle B sits entirely inside circle A.</p></div>
        </div></section>`;

      const host = root.querySelector('#types-diagram');
      const info = root.querySelector('#types-info');
      const regionsEl = root.querySelector('#types-regions');
      const anat = root.querySelector('#types-anatomy');
      let dia = null, cur = null;

      function showRegion(type, mask) {
        const d = VD.Data.samples[type.id], n = VD.Diagram.LAYOUTS[type.id].n;
        const reg = S.regionMap({ A: d.A, B: d.B, C: d.C }, d.U, n);
        const ri = VD.Diagram.regionInfo(type.id, mask);
        info.innerHTML = R`<h3>${ri.name}</h3>${ui.formula(ri.tex)}
          <p>${ri.desc}</p>
          <p class="elems"><b>Elements here:</b> ${m(F(reg[mask]))} &nbsp; <span class="badge">${reg[mask].length} element${reg[mask].length === 1 ? '' : 's'}</span></p>`;
        regionsEl.querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.mask) === mask));
        ui.renderMath(info);
      }

      function select(id) {
        const type = TYPES.find((t) => t.id === id);
        cur = type;
        const L = VD.Diagram.LAYOUTS[id], d = VD.Data.samples[id];
        const reg = S.regionMap({ A: d.A, B: d.B, C: d.C }, d.U, L.n);
        dia = VD.Diagram.create(host, {
          layout: id, interactive: true, regionText: reg, ariaLabel: L.title,
          onSelect: (mk) => showRegion(type, mk)
        });
        info.innerHTML = '<h3>Select a region</h3><p class="muted">Click or tab to any part of the diagram – a circle part, an overlap, or the area outside – to see its notation, meaning and elements.</p>';
        regionsEl.innerHTML = '';
        VD.Diagram.existingMasks(id).forEach((mk) => {
          const ri = VD.Diagram.regionInfo(id, mk);
          const b = ui.el('button', { type: 'button', 'data-mask': mk, html: ui.tex(ri.tex), title: ri.name });
          b.addEventListener('click', () => { dia.setSelected(mk); showRegion(type, mk); });
          regionsEl.appendChild(b);
        });
        anat.innerHTML = type.anatomy(d, reg).map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('');
        ui.renderMath(anat);
      }
      ui.tabs(root.querySelector('#types-tabs'), TYPES.map((t) => ({ id: t.id, label: t.label })), select, 'inter2');
    }
  });

  /* ====================================================================== */
  /*  MODULE 3 – PARTS AND REGIONS                                           */
  /* ====================================================================== */
  const PARTS = [
    { id: 'setA', expr: 'A', layout: 'inter3', title: 'Set A', def: R`A = \{x \in U : x \text{ belongs to } A\}`, notation: 'A',
      expl: 'The whole circle A is shaded: the part only in A, the overlaps with B and C, and the centre where all three sets meet.', story: 'Everyone in the Chess club.' },
    { id: 'setB', expr: 'B', layout: 'inter3', title: 'Set B', def: R`B = \{x \in U : x \text{ belongs to } B\}`, notation: 'B',
      expl: 'The whole circle B is shaded, including every overlap that lies inside it.', story: 'Everyone on the Football team.' },
    { id: 'setC', expr: 'C', layout: 'inter3', title: 'Set C', def: R`C = \{x \in U : x \text{ belongs to } C\}`, notation: 'C',
      expl: 'The whole circle C is shaded, including every overlap that lies inside it.', story: 'Everyone in the Choir.' },
    { id: 'union', expr: 'A ∪ B', layout: 'inter2', title: 'Union', def: R`A \cup B = \{x : x \in A \text{ or } x \in B\}`, notation: R`A \cup B`,
      expl: 'Everything inside at least one of the two circles is shaded – the whole combined outline. The overlap is shaded once, not twice.', story: 'Students who play Chess or Football (or both).' },
    { id: 'inter', expr: 'A ∩ B', layout: 'inter2', title: 'Intersection', def: R`A \cap B = \{x : x \in A \text{ and } x \in B\}`, notation: R`A \cap B`,
      expl: 'Only the lens-shaped overlap is shaded: the elements the two circles have in common.', story: 'Students who play both Chess and Football.' },
    { id: 'diffAB', expr: 'A − B', layout: 'inter2', title: 'Difference A − B', def: R`A - B = \{x : x \in A \text{ and } x \notin B\}`, notation: R`A - B \ (= A \setminus B = A \cap B')`,
      expl: 'The crescent of A that lies outside B: A with the overlap removed.', story: 'Chess players who do not play Football.' },
    { id: 'diffBA', expr: 'B − A', layout: 'inter2', title: 'Difference B − A', def: R`B - A = \{x : x \in B \text{ and } x \notin A\}`, notation: R`B - A \ (= B \cap A')`,
      expl: 'The crescent of B that lies outside A. Note A − B and B − A are different regions – difference is not commutative.', story: 'Football players who do not play Chess.' },
    { id: 'compl', expr: "A'", layout: 'inter2', title: 'Complement of A', def: R`A' = \{x \in U : x \notin A\} = U - A`, notation: R`A' \ (= A^c)`,
      expl: 'Everything in the rectangle outside circle A – this includes the part of B that is not in A and the area outside both circles.', story: 'Students who are not in the Chess club.' },
    { id: 'notUnion', expr: "(A ∪ B)'", layout: 'inter2', title: "Complement of A ∪ B", def: R`(A \cup B)' = \{x \in U : x \notin A \text{ and } x \notin B\}`, notation: R`(A \cup B)' = A' \cap B' \ \text{(De Morgan)}`,
      expl: 'Only the area outside both circles is shaded: elements in neither set.', story: 'Students who play neither Chess nor Football.' },
    { id: 'notInter', expr: "(A ∩ B)'", layout: 'inter2', title: "Complement of A ∩ B", def: R`(A \cap B)' = \{x \in U : x \notin A \cap B\}`, notation: R`(A \cap B)' = A' \cup B' \ \text{(De Morgan)}`,
      expl: 'Everything except the lens: the crescents of A and B and the outside are all shaded. Only the overlap is left white.', story: 'Students who do not play both games.' },
    { id: 'symdiff', expr: 'A △ B', layout: 'inter2', title: 'Symmetric difference', def: R`A \triangle B = (A - B) \cup (B - A)`, notation: R`A \triangle B = (A \cup B) - (A \cap B)`,
      expl: 'Both crescents are shaded; the overlap and the outside stay white. These are the elements in exactly one of the two sets.', story: 'Students who play exactly one of Chess and Football.' },
    { id: 'triple', expr: 'A ∩ B ∩ C', layout: 'inter3', title: 'Triple intersection', def: R`A \cap B \cap C = \{x : x \in A,\ x \in B,\ x \in C\}`, notation: R`A \cap B \cap C`,
      expl: 'Only the small central region where all three circles overlap is shaded.', story: 'Students who play Chess and Football and sing in the Choir.' },
    { id: 'outside', expr: "(A ∪ B ∪ C)'", layout: 'inter3', title: 'Outside all sets', def: R`(A \cup B \cup C)' = \{x \in U : x \notin A,\ x \notin B,\ x \notin C\}`, notation: R`(A \cup B \cup C)' = A' \cap B' \cap C'`,
      expl: 'Only the part of the rectangle outside all three circles is shaded.', story: 'Students who do none of the three activities.' }
  ];

  VD.pages.register({
    id: 'components', num: 3, title: 'Parts and Regions of Venn Diagrams',
    lead: 'Every shaded region has a name and a formula. Pick any of the 13 regions below to see its definition, notation, picture, explanation and a worked example.',
    blurb: 'Union, intersection, differences, complements and more – 13 regions.',
    desc: 'regions notation union intersection difference complement symmetric difference triple intersection outside',
    sections: [
      { id: 'gallery', title: 'Choose a region', kw: 'gallery' },
      { id: 'detail', title: 'Region details', kw: 'definition notation example' },
      { id: 'tips', title: 'Reading regions correctly', kw: 'union vs intersection mistakes' }
    ],
    render(root) {
      root.innerHTML = R`
      <section class="sec" id="gallery"><h2 id="gallery-h">Choose a region</h2><div class="gallery" id="parts-gallery"></div></section>
      <section class="sec" id="detail"><h2 id="detail-h">Region details</h2><div class="card" id="parts-detail" aria-live="polite"></div></section>
      <section class="sec" id="tips"><h2 id="tips-h">Reading regions correctly</h2>
        <div class="cards">
          <div class="card"><h3>Union ≠ intersection</h3><p>∪ means “or” – everything in either circle. ∩ means “and” – only the overlap. If you shade the whole outline you drew a union; if you shade only the lens you drew an intersection.</p></div>
          <div class="card"><h3>Difference has a direction</h3><p>${m('A - B')} is the crescent of A. ${m('B - A')} is the crescent of B. They are different regions, so ${m(R`A - B \neq B - A`)} unless A = B.</p></div>
          <div class="card"><h3>Complements depend on U</h3><p>${m("A'")} is measured inside the rectangle. Change U and the complement changes.</p></div>
        </div></section>`;

      const gal = root.querySelector('#parts-gallery'), detail = root.querySelector('#parts-detail');
      function show(p) {
        gal.querySelectorAll('.gal-item').forEach((g) => g.classList.toggle('is-active', g.dataset.id === p.id));
        const n = VD.Diagram.LAYOUTS[p.layout].n;
        const used = S.varsIn(p.expr);
        const res = S.evalSets(p.expr, clubEnv, club.U);
        detail.innerHTML = R`<header class="row" style="justify-content:space-between"><h3 style="margin:0">${p.title}</h3><span class="badge red">${ui.tex(p.notation)}</span></header>
          <div class="split even mt"><div>
            <dl class="kv" style="grid-template-columns:120px 1fr">
              <dt>1 · Definition</dt><dd>${m(p.def)}</dd>
              <dt>2 · Notation</dt><dd>${m(p.notation)}</dd>
              <dt>4 · Explanation</dt><dd>${p.expl}</dd>
              <dt>5 · Example</dt><dd><p style="margin-bottom:6px">${p.story}</p>
                ${used.map((v) => m(R`${v} = ${F(clubEnv[v])}`) + ' <span class="muted small">(' + club.names[v] + ')</span>').join('<br>')}
                <div class="result-box">${m(R`${S.toTex(p.expr)} = ${F(res)}`)} &nbsp; <span class="badge">${res.size} student${res.size === 1 ? '' : 's'}</span></div></dd>
            </dl></div>
            <div><b class="small muted">3 · Visual representation</b><div class="panel mt"><div class="venn-host" id="part-venn"></div>
            <div class="venn-caption">Shaded: ${ui.tex(S.toTex(p.expr))} &nbsp; (students shown by name)</div></div></div></div>`;
        VD.Diagram.create(detail.querySelector('#part-venn'), {
          layout: p.layout, highlight: S.regionsOf(p.expr, n), regionText: ui.textMap(club, n),
          titleFor: (mk) => VD.Diagram.regionInfo(p.layout, mk).name
        });
        ui.renderMath(detail);
      }
      PARTS.forEach((p) => {
        const b = ui.el('button', { class: 'gal-item', type: 'button', 'data-id': p.id, 'aria-label': p.title },
          ui.el('div', { class: 'venn-host xs', 'data-venn': p.layout, 'data-hl': p.expr }),
          ui.el('div', { class: 'lbl', html: ui.tex(S.toTex(p.expr)) }));
        b.addEventListener('click', () => { show(p); detail.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
        gal.appendChild(b);
      });
      show(PARTS[3]);
    }
  });

  /* ====================================================================== */
  /*  MODULE 4 – SET OPERATIONS                                              */
  /* ====================================================================== */
  const OPS = [
    { id: 'union', title: 'Union', sym: '∪', bin: true, expr: (x, y) => x + ' ∪ ' + y,
      defTex: R`A \cup B = \{x : x \in A \text{ or } x \in B\}`,
      how: (x, y) => 'Collect every element that is in ' + x + ', in ' + y + ', or in both. Write each element once.',
      props: R`A \cup B = B \cup A \quad\text{and}\quad n(A \cup B) = n(A) + n(B) - n(A \cap B)` },
    { id: 'intersection', title: 'Intersection', sym: '∩', bin: true, expr: (x, y) => x + ' ∩ ' + y,
      defTex: R`A \cap B = \{x : x \in A \text{ and } x \in B\}`,
      how: (x, y) => 'Keep only the elements that appear in both ' + x + ' and ' + y + '.',
      props: R`A \cap B = B \cap A \quad\text{and}\quad A \cap B \subseteq A,\ A \cap B \subseteq B` },
    { id: 'difference', title: 'Difference', sym: '−', bin: true, expr: (x, y) => x + ' − ' + y,
      defTex: R`A - B = \{x : x \in A \text{ and } x \notin B\}`,
      how: (x, y) => 'Start with ' + x + ' and remove every element that also belongs to ' + y + '.',
      props: R`A - B = A \cap B' \quad\text{but}\quad A - B \neq B - A \text{ in general}` },
    { id: 'complement', title: 'Complement', sym: "′", bin: false, expr: (x) => x + "'",
      defTex: R`A' = U - A = \{x \in U : x \notin A\}`,
      how: (x) => 'Take every element of the universal set U and discard those that are in ' + x + '.',
      props: R`A \cup A' = U,\quad A \cap A' = \varnothing,\quad n(A') = n(U) - n(A)` },
    { id: 'symdiff', title: 'Symmetric difference', sym: '△', bin: true, expr: (x, y) => x + ' △ ' + y,
      defTex: R`A \triangle B = (A - B) \cup (B - A)`,
      how: (x, y) => 'Keep elements that are in exactly one of ' + x + ' and ' + y + ' – drop those in both or in neither.',
      props: R`A \triangle B = (A \cup B) - (A \cap B) \quad\text{and}\quad A \triangle B = B \triangle A` }
  ];

  VD.pages.register({
    id: 'operations', num: 4, title: 'Set Operations',
    lead: 'Five operations build new sets from old ones. For each, choose the sets yourself and watch the matching region and elements update.',
    blurb: 'Union, intersection, difference, complement, symmetric difference.',
    desc: 'union intersection difference complement symmetric difference operations interactive',
    sections: [
      { id: 'op-union', title: '1 · Union', kw: 'A ∪ B or' },
      { id: 'op-intersection', title: '2 · Intersection', kw: 'A ∩ B and' },
      { id: 'op-difference', title: '3 · Difference', kw: 'A − B minus' },
      { id: 'op-complement', title: '4 · Complement', kw: "A' not" },
      { id: 'op-symdiff', title: '5 · Symmetric difference', kw: 'A △ B xor exactly one' },
      { id: 'summary', title: 'Summary table', kw: 'compare all operations' }
    ],
    render(root) {
      const intro = R`<section class="sec"><div class="callout note">Our running example: a school club of eight students. ${m(R`U = ${F(club.U)}`)}.
        ${['A', 'B', 'C'].map((v) => m(R`${v} = ${F(clubEnv[v])}`) + ' (' + club.names[v] + ')').join('; ')}.</div></section>`;
      root.innerHTML = intro + OPS.map((op, i) => R`<section class="sec" id="op-${op.id}"><h2 id="op-${op.id}-h">${i + 1} · ${op.title}</h2>
        <div class="def"><b>Definition.</b> ${m(op.defTex)}</div>
        <div class="op-card"><div>
          <div class="op-controls" data-op="${op.id}"></div>
          <div class="result-box" data-result="${op.id}"></div>
          <p class="mt" data-how="${op.id}"></p>
          <div class="callout tip"><b>Properties:</b> ${m(op.props)}</div>
        </div><div class="panel"><div class="venn-host" data-dia="${op.id}"></div>
          <div class="venn-caption" data-cap="${op.id}"></div></div></div></section>`).join('') + R`
      <section class="sec" id="summary"><h2 id="summary-h">Summary table</h2>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Operation</th><th>Notation</th><th>Region in the diagram</th><th>Reads as</th></tr></thead><tbody>
        ${[['Union', 'A ∪ B', 'in A or B'], ['Intersection', 'A ∩ B', 'in A and B'], ['Difference', 'A − B', 'in A, not in B'], ['Complement', "A'", 'in U, not in A'], ['Symmetric difference', 'A △ B', 'in exactly one']].map(([n, e, w]) =>
          '<tr><td><b>' + n + '</b></td><td>' + m(S.toTex(e)) + '</td><td><div class="venn-host xs" data-venn="inter2" data-hl="' + e + '"></div></td><td>' + w + '</td></tr>').join('')}
      </tbody></table></div></section>`;

      OPS.forEach((op) => {
        const ctl = root.querySelector('[data-op="' + op.id + '"]');
        const res = root.querySelector('[data-result="' + op.id + '"]');
        const how = root.querySelector('[data-how="' + op.id + '"]');
        const cap = root.querySelector('[data-cap="' + op.id + '"]');
        const dia = VD.Diagram.create(root.querySelector('[data-dia="' + op.id + '"]'), {
          layout: 'inter3', regionText: ui.textMap(club, 3), interactive: false
        });
        const mkSel = (label, val) => {
          const s = ui.el('select', { 'aria-label': label });
          ['A', 'B', 'C'].forEach((v) => s.appendChild(ui.el('option', { value: v, text: v + ' – ' + club.names[v], selected: v === val ? 'selected' : null })));
          return ui.el('label', { class: 'field' }, label, s);
        };
        const sx = mkSel(op.bin ? 'First set' : 'Set', 'A');
        const sy = op.bin ? mkSel('Second set', 'B') : null;
        ctl.append(sx, sy || '');
        function update() {
          const x = sx.querySelector('select').value, y = sy ? sy.querySelector('select').value : null;
          const expr = op.expr(x, y);
          const val = S.evalSets(expr, clubEnv, club.U);
          dia.setHighlight(S.regionsOf(expr, 3));
          res.innerHTML = m(S.toTex(expr) + ' = ' + F(val)) + ' &nbsp; <span class="badge">n = ' + val.size + '</span>';
          how.textContent = op.how(x, y);
          cap.innerHTML = 'Shaded: ' + ui.tex(S.toTex(expr));
          ui.renderMath(res);
        }
        ctl.addEventListener('change', update);
        update();
      });
    }
  });
})();
