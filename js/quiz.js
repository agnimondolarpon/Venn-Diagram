/* ==========================================================================
   quiz.js – Module 10: Practice & Quiz
   The generator is pure (seeded, DOM-free) so tests can check thousands of
   questions: every generated question must have exactly ONE correct option,
   verified by an independent recomputation.
   ========================================================================== */
(function () {
  'use strict';
  const VD = globalThis.VD;
  const S = VD.Sets, R = String.raw;
  const m = (t) => '$' + t + '$';

  /* ------------------------------- Random -------------------------------- */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  function shuffle(r, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function sample(r, arr, k) { return shuffle(r, arr).slice(0, k); }
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

  /** Put the correct option at a random place. opts = [{…}]; correct = first. */
  function finish(r, q, optionsCorrectFirst) {
    const idx = shuffle(r, optionsCorrectFirst.map((_, i) => i));
    q.options = idx.map((i) => optionsCorrectFirst[i]);
    q.correct = idx.indexOf(0);
    return q;
  }

  /* ----------------------------- Generators ------------------------------ */
  const POOL2 = ['A ∪ B', 'A ∩ B', 'A − B', 'B − A', "A'", "B'", "(A ∪ B)'", "(A ∩ B)'", 'A △ B', "A' ∩ B", "A ∪ B'"];
  const POOL3 = ['A ∩ B ∩ C', 'A ∪ B ∪ C', "(A ∪ B ∪ C)'", '(A ∩ B) − C', 'A − (B ∪ C)', '(A ∩ B) ∪ (B ∩ C) ∪ (C ∩ A)',
    'A ∩ (B ∪ C)', '(A ∪ B) ∩ C', '(A ∪ B) − C', 'B ∩ C', "(A ∩ B ∩ C)'", "A ∩ B' ∩ C'", 'C − (A ∩ B)', '(B ∩ C) − A'];

  function qRegion(r) {
    const n = r() < 0.45 ? 2 : 3, pool = n === 2 ? POOL2 : POOL3;
    const correct = pick(r, pool), key = S.regionsOf(correct, n).join();
    const seen = new Set([key]), wrong = [];
    shuffle(r, pool).forEach((e) => {
      const k = S.regionsOf(e, n).join();
      if (wrong.length < 3 && !seen.has(k)) { seen.add(k); wrong.push(e); }
    });
    const exprs = [correct].concat(wrong);
    const q = {
      type: 'region', cat: 'Regions', prompt: 'Which expression describes the <b>shaded region</b>?',
      diagram: { layout: n === 2 ? 'inter2' : 'inter3', hl: S.regionsOf(correct, n) },
      explanation: 'The shaded part is ' + m(S.toTex(correct)) + ': ' + VD.Proofs.regionsText(correct, n) + '.',
      meta: { kind: 'region', n, hl: S.regionsOf(correct, n) }
    };
    finish(r, q, exprs.map((e) => ({ tex: S.toTex(e) })));
    // keep the expression text next to each option so tests can verify independently
    q.meta.exprs = q.options.map((o) => exprs.find((e) => S.toTex(e) === o.tex));
    return q;
  }

  function qCompute(r) {
    const U = range(1, 10);
    const A = S.sortElems(sample(r, U, int(r, 3, 6))), B = S.sortElems(sample(r, U, int(r, 3, 6)));
    const env = { A, B };
    const ops = ['A ∪ B', 'A ∩ B', 'A − B', 'B − A', "A'", 'A △ B'];
    const expr = pick(r, ops);
    const fmt = (e) => S.fmtSetTex(S.evalSets(e, env, U));
    const correct = fmt(expr);
    const wrong = [];
    shuffle(r, ops).forEach((o) => { const f = fmt(o); if (f !== correct && !wrong.includes(f) && wrong.length < 3) wrong.push(f); });
    const base = S.evalSets(expr, env, U);
    let guard = 0;
    while (wrong.length < 3 && guard++ < 200) {
      const t = new Set(base), x = pick(r, U);
      if (t.has(x)) t.delete(x); else t.add(x);
      const f = S.fmtSetTex(t);
      if (f !== correct && !wrong.includes(f)) wrong.push(f);
    }
    const names = { 'A ∪ B': 'A \\cup B', 'A ∩ B': 'A \\cap B', 'A − B': 'A - B', 'B − A': 'B - A', "A'": "A'", 'A △ B': 'A \\triangle B' };
    const q = {
      type: 'compute', cat: 'Computation',
      prompt: 'Let ' + m(R`U = ${S.fmtSetTex(U)}`) + ', ' + m(R`A = ${S.fmtSetTex(A)}`) + ' and ' + m(R`B = ${S.fmtSetTex(B)}`) + '. Find ' + m(S.toTex(expr)) + '.',
      explanation: m(S.toTex(expr) + ' = ' + correct) + '. ' + {
        'A ∪ B': 'Union: every element that is in A or B.', 'A ∩ B': 'Intersection: only elements in both.',
        'A − B': 'Difference: elements of A that are not in B.', 'B − A': 'Difference: elements of B that are not in A.',
        "A'": 'Complement: elements of U that are not in A.', 'A △ B': 'Symmetric difference: elements in exactly one of A, B.'
      }[expr],
      meta: { kind: 'compute', U, A, B, expr, names }
    };
    return finish(r, q, [correct].concat(wrong).map((t) => ({ tex: t })));
  }

  function distinctNums(r, correct, candidates) {
    const out = [];
    candidates.forEach((c) => { if (c !== correct && c >= 0 && !out.includes(c) && out.length < 3) out.push(c); });
    let d = 1;
    while (out.length < 3) { [correct + d, correct - d].forEach((c) => { if (c >= 0 && c !== correct && !out.includes(c) && out.length < 3) out.push(c); }); d++; }
    return out;
  }

  function qCardinality(r) {
    const kind = pick(r, ['union2', 'inter2', 'neither', 'union3']);
    let prompt, correct, cands, expl;
    if (kind === 'union2') {
      const ab = int(r, 2, 9), a = ab + int(r, 3, 15), b = ab + int(r, 3, 15);
      prompt = 'If ' + m(`n(A)=${a},\\ n(B)=${b},\\ n(A \\cap B)=${ab}`) + ', find ' + m(R`n(A \cup B)`) + '.';
      correct = a + b - ab; cands = [a + b, a + b - 2 * ab, Math.abs(a - b), a + b + ab];
      expl = m(R`n(A \cup B) = n(A)+n(B)-n(A \cap B) = ${a}+${b}-${ab} = ${correct}`);
    } else if (kind === 'inter2') {
      const ab = int(r, 2, 9), a = ab + int(r, 3, 15), b = ab + int(r, 3, 15), u = a + b - ab;
      prompt = 'If ' + m(`n(A)=${a},\\ n(B)=${b},\\ n(A \\cup B)=${u}`) + ', find ' + m(R`n(A \cap B)`) + '.';
      correct = ab; cands = [u - a, a + b, u, Math.abs(a - b)];
      expl = m(R`n(A \cap B) = n(A)+n(B)-n(A \cup B) = ${a}+${b}-${u} = ${ab}`);
    } else if (kind === 'neither') {
      const ab = int(r, 2, 8), a = ab + int(r, 3, 12), b = ab + int(r, 3, 12), none = int(r, 2, 10), u = a + b - ab + none;
      prompt = 'In a group of ' + u + ' people, ' + a + ' like tea, ' + b + ' like coffee and ' + ab + ' like both. How many like neither?';
      correct = none; cands = [u - a - b, u - ab, a + b - ab, u - a];
      expl = m(R`n(\text{neither}) = ${u} - (${a}+${b}-${ab}) = ${u} - ${a + b - ab} = ${none}`);
    } else {
      const reg = {}; for (let k = 0; k < 8; k++) reg[k] = int(r, 1, 8);
      const t = S.card.totalsFromRegions(reg, 3);
      const u = S.card.union3(t.A, t.B, t.C, t.AB, t.BC, t.CA, t.ABC);
      prompt = 'Given ' + m(`n(A)=${t.A},\\ n(B)=${t.B},\\ n(C)=${t.C},\\ n(A\\cap B)=${t.AB},\\ n(B\\cap C)=${t.BC},\\ n(C\\cap A)=${t.CA},\\ n(A\\cap B\\cap C)=${t.ABC}`) + ', find ' + m(R`n(A \cup B \cup C)`) + '.';
      correct = u; cands = [t.A + t.B + t.C, t.A + t.B + t.C - t.AB - t.BC - t.CA, u - t.ABC, u + t.ABC];
      expl = m(R`${t.A}+${t.B}+${t.C}-${t.AB}-${t.BC}-${t.CA}+${t.ABC} = ${u}`);
    }
    const wrong = distinctNums(r, correct, cands);
    const q = { type: 'cardinality', cat: 'Counting', prompt, explanation: expl, meta: { kind: 'cardinality', sub: kind, answer: correct } };
    return finish(r, q, [correct].concat(wrong).map((v) => ({ text: String(v) })));
  }

  /* --- formula identification --- */
  const GROUP_NAME = { identity: 'Identity Law', domination: 'Domination Law', idempotent: 'Idempotent Law', complement: 'Complement Law',
    commutative: 'Commutative Law', associative: 'Associative Law', distributive: 'Distributive Law', demorgan: "De Morgan's Law" };

  function flipOne(r, ast) {
    const copy = JSON.parse(JSON.stringify(ast)), nodes = [];
    (function walk(n) {
      if (n.t === 'bin') { if (n.op === 'union' || n.op === 'inter') nodes.push(n); walk(n.l); walk(n.r); } else if (n.t === 'not') walk(n.a);
    })(copy);
    if (!nodes.length) return null;
    const nd = pick(r, nodes);
    nd.op = nd.op === 'union' ? 'inter' : 'union';
    return copy;
  }

  function qFormulaTrue(r) {
    for (let tries = 0; tries < 60; tries++) {
      const law = pick(r, VD.Laws.list);
      const L = S.parse(law.lhs), Rr = S.parse(law.rhs);
      const wrong = [], seen = new Set([law.tex]);
      for (let k = 0; k < 40 && wrong.length < 3; k++) {
        const side = r() < 0.5;
        const nl = side ? flipOne(r, L) : L, nr = side ? Rr : flipOne(r, Rr);
        if (!nl || !nr) continue;
        if (S.equivalent(nl, nr, 3)) continue;                  // keep only FALSE statements
        const tex = S.print(nl, 'tex') + ' = ' + S.print(nr, 'tex');
        if (seen.has(tex)) continue;
        seen.add(tex);
        wrong.push({ tex, lhs: nl, rhs: nr });
      }
      if (wrong.length < 3) continue;
      const q = {
        type: 'formula', cat: 'Formulas', prompt: 'Which of these statements is <b>true for all sets</b>?',
        explanation: m(law.tex) + ' is the ' + law.name + '. In each other option, swapping ∪ and ∩ on one side breaks the identity (check the shaded regions of both sides).',
        meta: { kind: 'formulaTrue', lawId: law.id }
      };
      finish(r, q, [{ tex: law.tex, lhs: L, rhs: Rr }].concat(wrong));
      return q;
    }
    return null;
  }

  function qFormulaName(r) {
    const law = pick(r, VD.Laws.list);
    const correct = GROUP_NAME[law.group];
    const others = shuffle(r, Object.values(GROUP_NAME).filter((n) => n !== correct)).slice(0, 3);
    const q = {
      type: 'formula', cat: 'Formulas', prompt: 'Which law is this?' + ui_formula(law.tex),
      explanation: 'It is the <b>' + correct + '</b> (' + law.name + '): ' + law.explain,
      meta: { kind: 'formulaName', lawId: law.id }
    };
    return finish(r, q, [correct].concat(others).map((t) => ({ text: t })));
  }
  function ui_formula(t) { return '<div class="formula">$$' + t + '$$</div>'; }

  /* --- static question banks --- */
  const PROOF_BANK = [
    { q: 'To prove that two sets A and B are equal by an element argument, you must show…', a: 'A ⊆ B and B ⊆ A', w: ['A ⊆ B only', 'n(A) = n(B)', 'A ∩ B = ∅'], e: 'Equality means the same elements, which is the same as each set being a subset of the other.' },
    { q: 'In the proof of ' + m("(A \\cup B)' = A' \\cap B'") + ', which logical law turns ' + m(R`\lnot(p \lor q)`) + ' into ' + m(R`\lnot p \land \lnot q`) + '?', a: 'De Morgan’s law of logic', w: ['Distributive law of logic', 'Double negation', 'Law of the excluded middle'], e: 'De Morgan’s law of logic: ¬(p ∨ q) ≡ ¬p ∧ ¬q.' },
    { q: 'A Venn-diagram proof of an identity with three sets is valid only if the diagram shows…', a: 'all 8 regions', w: ['only the shaded regions', 'only the 3 circles', 'one numerical example'], e: 'Each element lies in exactly one of the 2³ = 8 regions; comparing all of them covers every possible case.' },
    { q: 'Why is checking one numerical example NOT a proof that A ∩ (B ∪ C) = (A ∩ B) ∪ (A ∩ C)?', a: 'It only shows the identity for those particular sets', w: ['Examples are always wrong', 'The identity is false', 'Numbers cannot be put in sets'], e: 'A proof must work for every choice of sets, not just one.' },
    { q: 'Which fact justifies ' + m(R`x \in A \land (x \in B \lor x \in C) \iff (x \in A \land x \in B) \lor (x \in A \land x \in C)`) + '?', a: 'Distributivity of “and” over “or”', w: ['Associativity of “or”', 'Double negation', 'Idempotence'], e: 'p ∧ (q ∨ r) ≡ (p ∧ q) ∨ (p ∧ r).' },
    { q: 'In the proof that ' + m(R`A \cup A' = U`) + ', what does “p or not p is always true” show?', a: 'Every element of U is in A or not in A, so it lies in A ∪ A′', w: ['A and A′ share elements', 'A is empty', 'U has no elements'], e: 'That is the law of the excluded middle applied to “x ∈ A”.' },
    { q: 'Which pair of sets is a counterexample to “A − B = B − A for all sets”?', a: 'A = {1, 2}, B = {2, 3}', w: ['A = {1, 2}, B = {1, 2}', 'A = ∅, B = ∅', 'A = {1}, B = {1}'], e: 'A − B = {1} but B − A = {3}. For equal sets both differences are empty, so those cannot be counterexamples.' },
    { q: 'In the three-set counting formula, an element that lies in all three sets is counted how many times in total?', a: 'Exactly once (3 − 3 + 1)', w: ['Three times', 'Twice', 'Zero times'], e: 'Singles add 3, pairwise intersections subtract 3, the triple intersection adds 1: 3 − 3 + 1 = 1.' }
  ];
  const CONCEPT_BANK = [
    { q: 'The complement ' + m("A'") + ' is the set of…', a: 'elements of U that are not in A', w: ['elements of A that are not in U', 'elements in both A and U', 'all elements of A twice'], e: 'A′ = U − A.' },
    { q: 'A set with 3 elements has how many subsets?', a: '8', w: ['3', '6', '9'], e: '2³ = 8 (including ∅ and the set itself).' },
    { q: 'Two sets with no common element are called…', a: 'disjoint', w: ['equal', 'complementary', 'universal'], e: 'Disjoint sets have A ∩ B = ∅.' },
    { q: 'What is ' + m(R`n(\varnothing)`) + '?', a: '0', w: ['1', 'undefined', '∅'], e: 'The empty set has no elements.' },
    { q: 'In a Venn diagram, the overlap of circles A and B shows…', a: 'A ∩ B – elements in both sets', w: ['A ∪ B – elements in either set', 'A − B', 'The universal set'], e: 'Overlap = “and” = intersection.' },
    { q: 'Which symbol means “is an element of”?', a: '∈', w: ['⊆', '∪', '∅'], e: 'x ∈ A: x is a member of A. ⊆ relates two sets.' },
    { q: m(R`A \triangle B`) + ' contains…', a: 'elements in exactly one of A and B', w: ['elements in both A and B', 'elements in A or B, including both', 'elements in neither'], e: 'A △ B = (A − B) ∪ (B − A).' }
  ];
  function qBank(r, bank, cat, kind, used) {
    const avail = bank.map((_, i) => i).filter((i) => !used.has(kind + i));
    const i = pick(r, avail.length ? avail : bank.map((_, j) => j));
    used.add(kind + i);
    const b = bank[i];
    const q = { type: 'mcq', cat, prompt: b.q, explanation: b.e, meta: { kind } };
    return finish(r, q, [b.a].concat(b.w).map((t) => ({ html: t })));
  }

  const GENS = {
    region: (r) => qRegion(r), compute: (r) => qCompute(r), cardinality: (r) => qCardinality(r),
    formulaTrue: (r) => qFormulaTrue(r), formulaName: (r) => qFormulaName(r),
    proof: (r, u) => qBank(r, PROOF_BANK, 'Proofs', 'proof', u), concept: (r, u) => qBank(r, CONCEPT_BANK, 'Concepts', 'concept', u)
  };
  const MIXED = ['region', 'compute', 'concept', 'cardinality', 'formulaTrue', 'region', 'proof', 'compute', 'formulaName', 'cardinality'];
  const CATEGORIES = {
    mixed: { label: 'Mixed (10 questions)', kinds: MIXED },
    Regions: { label: 'Identify the region', kinds: ['region', 'region', 'region', 'region', 'region'] },
    Computation: { label: 'Union, intersection & operations', kinds: ['compute', 'compute', 'compute', 'compute', 'compute'] },
    Counting: { label: 'Counting formulas', kinds: ['cardinality', 'cardinality', 'cardinality', 'cardinality', 'cardinality'] },
    Formulas: { label: 'Formula identification', kinds: ['formulaTrue', 'formulaName', 'formulaTrue', 'formulaName', 'formulaTrue'] },
    Proofs: { label: 'Proof questions', kinds: ['proof', 'proof', 'proof', 'proof', 'proof'] }
  };

  function generate(opts) {
    const r = rng(opts.seed == null ? Date.now() : opts.seed);
    const kinds = (CATEGORIES[opts.category || 'mixed'] || CATEGORIES.mixed).kinds;
    const used = new Set(), seen = new Set(), out = [];
    kinds.forEach((kind) => {
      for (let t = 0; t < 12; t++) {
        const q = GENS[kind](r, used);
        if (!q) continue;
        const sig = q.prompt + JSON.stringify(q.options);
        if (seen.has(sig)) continue;
        seen.add(sig); out.push(q); break;
      }
    });
    return shuffle(r, out).map((q, i) => Object.assign(q, { id: i + 1 }));
  }
  VD.Quiz = { generate, rng, CATEGORIES, GENERATORS: GENS };

  if (!VD.pages) return;
  const ui = VD.ui;

  VD.pages.register({
    id: 'quiz', num: 10, title: 'Practice & Quiz',
    lead: 'Test what you have learned. Questions are generated fresh every time: identify regions, compute operations, count with formulas, recognise laws and reason about proofs.',
    blurb: 'Instant feedback, explanations and a final score.',
    desc: 'quiz test practice questions score multiple choice identify region formula identification proof questions',
    sections: [{ id: 'quiz', title: 'Take a quiz', kw: 'start score best' }],
    render(root) {
      root.innerHTML = '<section class="sec" id="quiz"><h2 id="quiz-h">Take a quiz</h2><div class="quiz-card card" id="quiz-card"></div></section>';
      const card = root.querySelector('#quiz-card');
      let qs = [], i = 0, score = 0, answers = [];
      const key = (n) => String.fromCharCode(65 + n);

      function start() {
        const best = VD.Storage.get('quizBest', null);
        card.innerHTML = '<h3>Choose a quiz</h3><p class="muted">Each quiz gives instant feedback after every question and a score at the end.' + (best != null ? ' Your best score so far: <b>' + best + '%</b>.' : '') + '</p><div class="options" id="cat-list"></div>';
        const list = card.querySelector('#cat-list');
        Object.keys(CATEGORIES).forEach((c) => {
          const b = ui.el('button', { class: 'opt', type: 'button' }, ui.el('span', { class: 'key', text: '▶' }), ui.el('span', { html: '<b>' + CATEGORIES[c].label + '</b>' }));
          b.addEventListener('click', () => begin(c));
          list.appendChild(b);
        });
      }
      function begin(cat) {
        qs = generate({ category: cat }); i = 0; score = 0; answers = [];
        show();
      }
      function show() {
        const q = qs[i];
        let html = '<div class="quiz-top"><span>Question ' + (i + 1) + ' of ' + qs.length + ' · <span class="badge">' + q.cat + '</span></span><span>Score: ' + score + '</span></div>' +
          '<div class="qbar"><i style="width:' + (i / qs.length * 100) + '%"></i></div><div class="q-prompt">' + q.prompt + '</div>';
        if (q.diagram) html += '<div class="venn-host" id="q-dia" style="max-width:340px"></div>';
        html += '<div class="options" id="q-opts"></div><div id="q-fb"></div><div class="stepper-nav"><span></span><button class="btn btn-primary" id="q-next" type="button" hidden></button></div>';
        card.innerHTML = html;
        if (q.diagram) VD.Diagram.create(card.querySelector('#q-dia'), { layout: q.diagram.layout, highlight: q.diagram.hl, ariaLabel: 'Shaded region to identify' });
        const opts = card.querySelector('#q-opts');
        q.options.forEach((o, n) => {
          const b = ui.el('button', { class: 'opt', type: 'button', 'data-i': n },
            ui.el('span', { class: 'key', text: key(n) }),
            ui.el('span', { html: o.tex ? '$' + o.tex + '$' : o.text != null ? ui.esc(o.text) : o.html }));
          b.addEventListener('click', () => choose(n));
          opts.appendChild(b);
        });
        ui.renderMath(card);
      }
      function choose(n) {
        const q = qs[i], ok = n === q.correct;
        if (ok) score++;
        answers.push({ q, chosen: n, ok });
        card.querySelectorAll('.opt').forEach((b, k) => {
          b.disabled = true;
          if (k === q.correct) b.classList.add('correct'); else if (k === n) b.classList.add('wrong');
        });
        card.querySelector('#q-fb').innerHTML = '<div class="feedback ' + (ok ? 'ok' : 'bad') + '"><b>' + (ok ? '✓ Correct!' : '✗ Not quite. The correct answer is ' + key(q.correct) + '.') + '</b><p style="margin:6px 0 0">' + q.explanation + '</p></div>';
        const next = card.querySelector('#q-next');
        next.hidden = false;
        next.textContent = i === qs.length - 1 ? 'See results' : 'Next question →';
        next.addEventListener('click', () => { if (i === qs.length - 1) finish(); else { i++; show(); } });
        next.focus();
        ui.renderMath(card.querySelector('#q-fb'));
      }
      function finish() {
        const pct = Math.round((score / qs.length) * 100);
        const best = VD.Storage.get('quizBest', 0);
        if (pct > best) VD.Storage.set('quizBest', pct);
        if (pct >= 70 && !VD.Storage.has('completed', 'quiz')) { VD.Storage.toggle('completed', 'quiz'); VD.Nav && VD.Nav.refreshProgress(); ui.toast('Quiz module marked complete'); }
        const byCat = {};
        answers.forEach((a) => { const c = a.q.cat; byCat[c] = byCat[c] || [0, 0]; byCat[c][1]++; if (a.ok) byCat[c][0]++; });
        const msg = pct >= 90 ? 'Outstanding!' : pct >= 70 ? 'Well done!' : pct >= 50 ? 'Good effort – review the explanations below.' : 'Keep practising – revisit the modules and try again.';
        card.innerHTML = '<div class="center"><h3>' + msg + '</h3><div class="score-ring" style="--p:' + pct + '"><span>' + pct + '%</span></div>' +
          '<p>You answered <b>' + score + '</b> of <b>' + qs.length + '</b> correctly. Best: ' + Math.max(pct, best) + '%.</p></div>' +
          '<table class="tbl"><thead><tr><th>Category</th><th>Correct</th></tr></thead><tbody>' + Object.keys(byCat).map((c) => '<tr><td>' + c + '</td><td>' + byCat[c][0] + ' / ' + byCat[c][1] + '</td></tr>').join('') + '</tbody></table>' +
          '<h3 class="mt">Review</h3><div id="review"></div><div class="row mt"><button class="btn btn-primary" id="again" type="button">New quiz</button></div>';
        const rv = card.querySelector('#review');
        answers.forEach((a, n) => {
          const q = a.q, optHtml = (o) => (o.tex ? '$' + o.tex + '$' : o.text != null ? ui.esc(o.text) : o.html);
          rv.appendChild(ui.el('div', { class: 'review-item', html: '<p><b>' + (n + 1) + '. ' + (a.ok ? '✓' : '✗') + '</b> ' + q.prompt + '</p>' +
            '<p class="small">Your answer: ' + optHtml(q.options[a.chosen]) + (a.ok ? '' : ' &nbsp;·&nbsp; Correct: ' + optHtml(q.options[q.correct])) + '</p><p class="small muted">' + q.explanation + '</p>' }));
        });
        card.querySelector('#again').addEventListener('click', start);
        ui.renderMath(card);
      }
      const onKey = (e) => {
        const opts = card.querySelectorAll('.opt:not(:disabled)');
        if (e.key >= '1' && e.key <= '4' && card.querySelector('#q-opts') && opts[Number(e.key) - 1]) opts[Number(e.key) - 1].click();
      };
      document.addEventListener('keydown', onKey);
      start();
      return () => document.removeEventListener('keydown', onKey);
    }
  });
})();
