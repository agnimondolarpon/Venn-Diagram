/* applications.js – Module 9: Real-Life Applications */
(function () {
  'use strict';
  const VD = globalThis.VD;
  const S = VD.Sets, C = S.card, R = String.raw;
  const m = (t) => '$' + t + '$';

  const Q_ALL = { union: 'A ∪ B', both: 'A ∩ B' };
  const SCENARIOS = [
    { id: 'math-physics', title: 'Mathematics & Physics', mode: 'elements', n: 2, labels: ['Mathematics', 'Physics'],
      story: 'Twelve students were asked which of two subjects they like.',
      regions: { 1: ['Asha', 'Bilal', 'Chitra'], 3: ['Dan', 'Esha', 'Farhan'], 2: ['Gita', 'Hasan'], 0: ['Ila', 'Jon', 'Kabir', 'Lina'] },
      questions: [
        ['Which students like both subjects?', 'A ∩ B'], ['Which students like at least one subject?', 'A ∪ B'],
        ['Who likes Mathematics but not Physics?', 'A − B'], ['Who likes neither?', "(A ∪ B)'"], ['Who likes exactly one subject?', 'A △ B']] },
    { id: 'multi-subject', title: 'Students studying several subjects', mode: 'elements', n: 3, labels: ['Maths', 'Science', 'English'],
      story: 'Thirteen students were asked which of Maths, Science and English they study this term.',
      regions: { 1: ['Amir', 'Bina'], 2: ['Chen'], 4: ['Dola', 'Emon'], 3: ['Faisal', 'Gina'], 5: ['Hugo'], 6: ['Ivy', 'Jai'], 7: ['Kiran'], 0: ['Lia', 'Mou'] },
      questions: [
        ['Who studies at least one subject?', 'A ∪ B ∪ C'], ['Who studies all three?', 'A ∩ B ∩ C'],
        ['Who studies at least two subjects?', '(A ∩ B) ∪ (B ∩ C) ∪ (C ∩ A)'],
        ['Who studies exactly two subjects?', '((A ∩ B) ∪ (B ∩ C) ∪ (C ∩ A)) − (A ∩ B ∩ C)'],
        ['Who studies exactly one subject?', '(A ∪ B ∪ C) − ((A ∩ B) ∪ (B ∩ C) ∪ (C ∩ A))'], ['Who studies none?', "(A ∪ B ∪ C)'"]] },
    { id: 'languages', title: 'People who speak different languages', mode: 'elements', n: 3, labels: ['Bengali', 'English', 'Hindi'],
      story: 'Fourteen colleagues listed the languages they speak.',
      regions: { 1: ['Rima', 'Sohan', 'Tania'], 2: ['Tom'], 4: ['Uma'], 3: ['Vik', 'Wasi'], 5: ['Yusuf'], 6: ['Zara'], 7: ['Anik'], 0: ['Boby', 'Chandra'] },
      questions: [
        ['Who speaks Bengali and English but not Hindi?', '(A ∩ B) − C'], ['Who speaks only Bengali?', 'A − (B ∪ C)'],
        ['Who speaks Bengali or Hindi?', 'A ∪ C'], ['Who speaks all three languages?', 'A ∩ B ∩ C'], ['Who speaks none of the three?', "(A ∪ B ∪ C)'"]] },
    { id: 'sports', title: 'Sports preferences', mode: 'counts', n: 2, labels: ['Football', 'Cricket'],
      story: 'In a survey of 40 students, 22 play football, 18 play cricket and 7 play both.',
      totals: { U: 40, A: 22, B: 18, AB: 7 },
      questions: [
        ['How many play both sports?', 'A ∩ B'], ['How many play at least one sport?', 'A ∪ B'],
        ['How many play only football?', 'A − B'], ['How many play neither?', "(A ∪ B)'"], ['How many play exactly one sport?', 'A △ B']] },
    { id: 'music', title: 'Music preferences', mode: 'counts', n: 3, labels: ['Pop', 'Rock', 'Classical'],
      story: 'Of 60 listeners: 28 like Pop, 25 like Rock, 18 like Classical; 10 like Pop and Rock, 6 like Rock and Classical, 8 like Pop and Classical; 3 like all three.',
      totals: { U: 60, A: 28, B: 25, C: 18, AB: 10, BC: 6, CA: 8, ABC: 3 },
      questions: [
        ['How many like at least one genre?', 'A ∪ B ∪ C'], ['How many like none of them?', "(A ∪ B ∪ C)'"],
        ['How many like only Pop?', 'A − (B ∪ C)'], ['How many like Pop and Rock but not Classical?', '(A ∩ B) − C'],
        ['How many like exactly two genres?', '((A ∩ B) ∪ (B ∩ C) ∪ (C ∩ A)) − (A ∩ B ∩ C)']] },
    { id: 'survey', title: 'Survey data analysis', mode: 'counts', n: 3, labels: ['Tea', 'Coffee', 'Juice'],
      story: 'A survey of 100 people about drinks: 45 drink Tea, 38 Coffee, 30 Juice; 15 drink Tea and Coffee, 10 Coffee and Juice, 12 Tea and Juice; 5 drink all three.',
      totals: { U: 100, A: 45, B: 38, C: 30, AB: 15, BC: 10, CA: 12, ABC: 5 },
      questions: [
        ['How many drink exactly one of the three?', '(A ∪ B ∪ C) − ((A ∩ B) ∪ (B ∩ C) ∪ (C ∩ A))'], ['How many drink at least two?', '(A ∩ B) ∪ (B ∩ C) ∪ (C ∩ A)'],
        ['How many drink none?', "(A ∪ B ∪ C)'"], ['How many drink Tea but not Coffee?', 'A − B'], ['How many drink at least one?', 'A ∪ B ∪ C']] }
  ];

  /** Region counts (mask → number) and, for element scenarios, the member lists. */
  function regionsOf(sc) {
    if (sc.mode === 'elements') {
      const counts = {};
      for (let mk = 0; mk < 1 << sc.n; mk++) counts[mk] = (sc.regions[mk] || []).length;
      return { counts, items: sc.regions };
    }
    return { counts: C.regionsFromTotals(sc.totals, sc.n), items: null };
  }
  /** Answer to one question = sum of the region counts the expression covers. */
  function answer(sc, expr) {
    const { counts, items } = regionsOf(sc);
    const masks = S.regionsOf(expr, sc.n);
    const total = masks.reduce((s, mk) => s + counts[mk], 0);
    const who = items ? S.sortElems(masks.flatMap((mk) => items[mk] || [])) : null;
    return { masks, total, who, counts };
  }
  function regionLabel(sc, mask) {
    if (mask === 0) return 'none of the ' + (sc.n === 2 ? 'two' : 'three');
    const inn = sc.labels.filter((_, i) => mask & (1 << i));
    if (inn.length === sc.n) return 'all ' + (sc.n === 2 ? 'both' : 'three') + ' (' + inn.join(' + ') + ')';
    return inn.length === 1 ? 'only ' + inn[0] : inn.join(' + ') + ' only';
  }
  VD.Applications = { SCENARIOS, regionsOf, answer, regionLabel };

  if (!VD.pages) return;
  const ui = VD.ui;

  function countLines(sc) {
    const t = sc.totals, r = C.regionsFromTotals(t, sc.n), L = sc.labels;
    if (sc.n === 2) return [
      m(R`\text{${L[0]} and ${L[1]}} = ${t.AB}`) + ' (given)',
      m(R`\text{only ${L[0]}} = ${t.A} - ${t.AB} = ${r[1]}`),
      m(R`\text{only ${L[1]}} = ${t.B} - ${t.AB} = ${r[2]}`),
      m(R`\text{neither} = ${t.U} - (${r[1]} + ${r[3]} + ${r[2]}) = ${r[0]}`)
    ];
    return [
      m(R`\text{all three} = ${t.ABC}`) + ' (given)',
      m(R`\text{${L[0]} + ${L[1]} only} = ${t.AB} - ${t.ABC} = ${r[3]}`),
      m(R`\text{${L[1]} + ${L[2]} only} = ${t.BC} - ${t.ABC} = ${r[6]}`),
      m(R`\text{${L[0]} + ${L[2]} only} = ${t.CA} - ${t.ABC} = ${r[5]}`),
      m(R`\text{only ${L[0]}} = ${t.A} - ${t.AB} - ${t.CA} + ${t.ABC} = ${r[1]}`),
      m(R`\text{only ${L[1]}} = ${t.B} - ${t.AB} - ${t.BC} + ${t.ABC} = ${r[2]}`),
      m(R`\text{only ${L[2]}} = ${t.C} - ${t.BC} - ${t.CA} + ${t.ABC} = ${r[4]}`),
      m(R`\text{none} = ${t.U} - (${r[1]}+${r[2]}+${r[4]}+${r[3]}+${r[5]}+${r[6]}+${r[7]}) = ${r[0]}`)
    ];
  }

  VD.pages.register({
    id: 'applications', num: 9, title: 'Real-Life Applications',
    lead: 'Venn diagrams turn survey answers into pictures. Six scenarios with real data – pick a question and follow the solution step by step.',
    blurb: 'Subjects, languages, sports, music and survey analysis with worked solutions.',
    desc: 'real life applications survey students mathematics physics languages sports music data analysis word problems',
    sections: [
      { id: 'scenarios', title: 'Scenarios', kw: 'math physics subjects languages sports music survey' },
      { id: 'method', title: 'A method that always works', kw: 'strategy steps solve word problems' }
    ],
    render(root) {
      root.innerHTML = R`<section class="sec" id="scenarios"><h2 id="scenarios-h">Scenarios</h2><div id="sc-tabs"></div>
        <div class="card" id="sc-body"></div></section>
        <section class="sec" id="method"><h2 id="method-h">A method that always works</h2>
          <ol class="steps-list"><li><b>Draw</b> the rectangle and one circle per set.</li>
          <li><b>Fill from the inside out:</b> start with the most-shared region (all sets), then pairs, then single sets, then outside.</li>
          <li><b>Translate</b> the question into a set expression.</li>
          <li><b>Shade</b> that expression and <b>add</b> the numbers in the shaded regions.</li></ol></section>`;
      const body = root.querySelector('#sc-body');

      function show(id) {
        const sc = SCENARIOS.find((s) => s.id === id);
        const { counts, items } = regionsOf(sc);
        const L = sc.labels;
        const layout = { 2: 'inter2', 3: 'inter3' }[sc.n];
        let given = '';
        if (sc.mode === 'elements') {
          const env = { A: [], B: [], C: [] }, U = [];
          Object.keys(items).forEach((mk) => items[mk].forEach((x) => { U.push(x); for (let i = 0; i < sc.n; i++) if (Number(mk) & (1 << i)) env['ABC'[i]].push(x); }));
          given = '<table class="tbl data-table"><thead><tr><th>Set</th><th>Members</th><th>n</th></tr></thead><tbody>' +
            L.map((l, i) => '<tr><td><b>' + 'ABC'[i] + '</b> = ' + l + '</td><td>' + env['ABC'[i]].sort().join(', ') + '</td><td>' + env['ABC'[i]].length + '</td></tr>').join('') +
            '<tr><td><b>U</b> = all ' + U.length + ' people</td><td>' + S.sortElems(U).join(', ') + '</td><td>' + U.length + '</td></tr></tbody></table>';
        } else {
          given = '<div class="callout note"><b>Given:</b> ' + Object.entries(sc.totals).map(([k, v]) => m(k === 'U' ? 'n(U)=' + v : R`n(${k.length === 1 ? k : k.split('').join(R`\cap `)})=${v}`)).join(', ') +
            '<br><span class="small">A = ' + L[0] + ', B = ' + L[1] + (sc.n === 3 ? ', C = ' + L[2] : '') + '</span></div>' +
            '<h3>Step 1 · Fill the diagram from the inside out</h3><ol class="steps-list">' + countLines(sc).map((l) => '<li>' + l + '</li>').join('') + '</ol>';
        }
        body.innerHTML = '<h3>' + sc.title + '</h3><p>' + sc.story + '</p>' + given +
          '<div class="split even mt"><div><h3>' + (sc.mode === 'counts' ? 'Step 2 · ' : '') + 'Choose a question</h3><div class="q-btns" id="q-btns"></div><div id="q-sol" aria-live="polite"></div></div>' +
          '<div class="panel"><div class="venn-host" id="sc-dia"></div><div class="venn-caption" id="sc-cap"></div></div></div>';
        const text = {};
        for (let mk = 0; mk < 1 << sc.n; mk++) text[mk] = items ? (items[mk] || []) : [String(counts[mk])];
        const dia = VD.Diagram.create(body.querySelector('#sc-dia'), { layout, regionText: text, names: ['A', 'B', 'C'], ariaLabel: sc.title });
        const qb = body.querySelector('#q-btns'), sol = body.querySelector('#q-sol');
        function ask(i) {
          const [q, expr] = sc.questions[i];
          qb.querySelectorAll('button').forEach((b, j) => b.classList.toggle('is-active', i === j));
          const a = answer(sc, expr);
          dia.setHighlight(a.masks);
          const parts = a.masks.map((mk) => regionLabel(sc, mk) + ' (' + counts[mk] + ')');
          sol.innerHTML = '<div class="card flat"><p><b>' + q + '</b></p><ol class="steps-list">' +
            '<li>Translate: ' + m(S.toTex(expr)) + '</li>' +
            '<li>Shaded regions: ' + (parts.length ? parts.join('; ') : 'none') + '.</li>' +
            '<li>Add: ' + m(a.masks.length ? a.masks.map((mk) => counts[mk]).join(' + ') + ' = ' + a.total : '0') + '</li></ol>' +
            '<p class="answer">Answer: ' + a.total + (a.who ? ' – ' + (a.who.length ? a.who.join(', ') : 'nobody') : '') + '</p></div>';
          body.querySelector('#sc-cap').innerHTML = 'Shaded: ' + ui.tex(S.toTex(expr)) + ' &nbsp; (A = ' + L[0] + ', B = ' + L[1] + (sc.n === 3 ? ', C = ' + L[2] : '') + ')';
          ui.renderMath(sol);
        }
        sc.questions.forEach(([q], i) => qb.appendChild(ui.el('button', { type: 'button', text: q, onclick: () => ask(i) })));
        ask(0);
        ui.renderMath(body);
      }
      ui.tabs(root.querySelector('#sc-tabs'), SCENARIOS.map((s) => ({ id: s.id, label: s.title })), show, 'math-physics');
    }
  });
})();
