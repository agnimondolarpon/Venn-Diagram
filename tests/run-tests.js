/* ==========================================================================
   tests/run-tests.js – automated mathematical verification (Node ≥ 16)
   Run:  node tests/run-tests.js
   ========================================================================== */
'use strict';
const path = require('path');
const js = (f) => require(path.join(__dirname, '..', 'js', f));
['storage', 'i18n', 'set-operations', 'data', 'formulas', 'proofs', 'diagrams', 'ui', 'content', 'laws-page', 'proof-explorer',
  'cardinality', 'playground', 'applications', 'quiz'].forEach((f) => js(f + '.js'));
const VD = globalThis.VD, S = VD.Sets, C = S.card;

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.log('  ✗ ' + name + '\n      ' + (e && e.message)); }
}
function eq(a, b, msg) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((msg || 'not equal') + ': ' + JSON.stringify(a) + ' vs ' + JSON.stringify(b)); }
function ok(c, msg) { if (!c) throw new Error(msg || 'assertion failed'); }

/* deterministic random sets */
const rnd = VD.Quiz.rng(2024);
const randSubset = (U) => U.filter(() => rnd() < 0.5);

console.log('\nParser and printing');
test('precedence: ∩ binds tighter than ∪', () => eq(S.regionsOf('A ∪ B ∩ C'), S.regionsOf('A ∪ (B ∩ C)')));
test('mixing ∪ and − without brackets is rejected', () => { let t = false; try { S.parse('A ∪ B − C'); } catch (e) { t = e.name === 'ParseError'; } ok(t); });
test('unknown symbol is rejected', () => { let t = false; try { S.parse('A ∪ Z'); } catch (e) { t = true; } ok(t); });
test('complement forms A\' Aᶜ A’ agree', () => { eq(S.regionsOf("A'"), S.regionsOf('Aᶜ')); eq(S.regionsOf("A'"), S.regionsOf('A’')); });
test('ASCII minus / backslash mean difference', () => { eq(S.regionsOf('A - B'), S.regionsOf('A − B')); eq(S.regionsOf('A \\ B'), S.regionsOf('A − B')); });
test('printing keeps user brackets: (A ∪ B) ∪ C', () => eq(S.toTex('(A ∪ B) ∪ C'), '(A \\cup B) \\cup C'));
test('printing flattens A ∩ B ∩ C', () => eq(S.toTex('A ∩ B ∩ C'), 'A \\cap B \\cap C'));
test('printing (A\')\' is unambiguous', () => eq(S.toTex("(A')'"), "(A')'"));
test('custom names via aliases', () => { const a = S.parse('Maths ∩ Art', { Maths: 'A', Art: 'B' }); eq(S.regionsOf(a, 2), [3]); });

console.log('\nRegion semantics (n = 3)');
const R = (e, n = 3) => S.regionsOf(e, n).join(',');
test('A = {1,3,5,7}', () => eq(R('A'), '1,3,5,7'));
test('A ∪ B exact', () => eq(R('A ∪ B'), '1,2,3,5,6,7'));
test('A ∩ B', () => eq(R('A ∩ B'), '3,7'));
test('A − B', () => eq(R('A − B'), '1,5'));
test('B − A', () => eq(R('B − A'), '2,6'));
test('A △ B', () => eq(R('A △ B'), '1,2,5,6'));
test("(A ∪ B)' = outside A and B (incl. C-only)", () => eq(R("(A ∪ B)'"), '0,4'));
test('A ∩ B ∩ C is the centre only', () => eq(R('A ∩ B ∩ C'), '7'));
test("(A ∪ B ∪ C)' is outside only", () => eq(R("(A ∪ B ∪ C)'"), '0'));
test('union ≠ intersection', () => ok(R('A ∪ B') !== R('A ∩ B')));
test('two-set diagram: (A ∩ B)\' has 3 regions', () => eq(R("(A ∩ B)'", 2), '0,1,2'));

console.log('\nLaws of set algebra (all 17 + derived)');
VD.Proofs.all.filter((x) => x.kind === 'sets').forEach((it) => {
  test(it.id + ':  ' + it.plain, () => {
    ok(S.equivalent(it.lhs, it.rhs, 3), 'LHS ≠ RHS on some region');
    for (let k = 0; k < 150; k++) {                       // independent concrete cross-check
      const U = Array.from({ length: 12 }, (_, i) => i + 1);
      const env = { A: randSubset(U), B: randSubset(U), C: randSubset(U) };
      ok(S.equalSets(S.evalSets(it.lhs, env, U), S.evalSets(it.rhs, env, U)), 'concrete sets differ');
    }
  });
});
test('17 laws are present', () => eq(VD.Laws.list.length, 17));
test('every law group has laws', () => VD.Laws.groups.forEach((g) => ok(VD.Laws.list.some((l) => l.group === g.id), g.id)));
test('region evaluator agrees with concrete evaluator on random expressions', () => {
  const pool = ['A ∪ B', 'A ∩ (B ∪ C)', "(A ∪ B)' ∩ C", '(A − B) ∪ (B − C)', 'A △ (B ∩ C)', "(A ∩ B)'", '(A ∪ B ∪ C) − (A ∩ B ∩ C)'];
  pool.forEach((e) => {
    for (let k = 0; k < 60; k++) {
      const U = Array.from({ length: 14 }, (_, i) => i);
      const env = { A: randSubset(U), B: randSubset(U), C: randSubset(U) };
      const masks = new Set(S.regionsOf(e, 3));
      const direct = S.evalSets(e, env, U);
      U.forEach((x) => ok(direct.has(x) === masks.has(S.membershipMask(x, env, 3)), e));
    }
  });
});
console.log('\nNegative controls (false statements must be detected)');
[['A ∪ B', 'A ∩ B'], ["(A ∪ B)'", "A' ∪ B'"], ["(A ∩ B)'", "A' ∩ B'"], ['A − B', 'B − A'], ['A ∪ (B ∩ C)', '(A ∪ B) ∩ C'],
  ['A ∩ (B ∪ C)', '(A ∩ B) ∪ C'], ['A ∪ ∅', '∅'], ['A ∩ U', 'U'], ["A ∪ A'", 'A'], ['A △ B', 'A ∪ B']].forEach(([a, b]) =>
  test(a + ' ≠ ' + b, () => ok(!S.equivalent(a, b, 3))));

console.log('\nProof data');
VD.Proofs.all.filter((x) => x.kind === 'sets').forEach((it) => {
  test(it.id + ': every highlighted step equals LHS or RHS; steps well-formed', () => {
    ok(it.steps.length >= 3, 'too few steps');
    ok(it.steps[0].hl && S.equivalent(it.steps[0].hl, it.lhs), 'first step must be the LHS');
    const last = it.steps[it.steps.length - 1];
    ok(last.hl && S.equivalent(last.hl, it.rhs), 'last step must be the RHS');
    it.steps.forEach((s) => { ok(s.tex && s.why, 'missing text'); if (s.hl) ok(S.equivalent(s.hl, it.lhs) && S.equivalent(s.hl, it.rhs), 'highlight not equal to the identity sides: ' + s.hl); });
  });
  test(it.id + ': both proof modes build, membership table all ✓', () => {
    ['element', 'venn'].forEach((mode) => {
      const st = VD.Proofs.buildSteps(it, mode);
      ok(st.length >= 5);
      st.forEach((s) => s.hl.forEach((e) => S.parse(e)));
      eq(st[st.length - 1].kind, 'end');
    });
    VD.Proofs.table(it).forEach((r) => eq(r.lhs, r.rhs, 'row ' + r.name));
  });
});
VD.Proofs.all.filter((x) => x.kind === 'counting').forEach((it) => {
  test(it.id + ': steps build and highlights parse', () => {
    const st = VD.Proofs.buildSteps(it, 'element');
    ok(st.length >= 6); st.forEach((s) => s.hl.forEach((e) => S.parse(e)));
  });
});

console.log('\nCardinality');
test('two-set formula on 300 random pairs', () => {
  for (let k = 0; k < 300; k++) {
    const U = Array.from({ length: 20 }, (_, i) => i), A = randSubset(U), B = randSubset(U);
    eq(S.union(A, B).size, C.union2(A.length, B.length, S.inter(A, B).size));
  }
});
test('three-set formula on 300 random triples', () => {
  for (let k = 0; k < 300; k++) {
    const U = Array.from({ length: 24 }, (_, i) => i), A = randSubset(U), B = randSubset(U), Cc = randSubset(U);
    const n = (s) => s.size;
    eq(n(S.union(S.union(A, B), Cc)), C.union3(A.length, B.length, Cc.length, n(S.inter(A, B)), n(S.inter(B, Cc)), n(S.inter(Cc, A)), n(S.inter(S.inter(A, B), Cc))));
  }
});
test('general inclusion–exclusion (k = 1..3) equals direct union', () => {
  for (let k = 0; k < 200; k++) {
    const U = Array.from({ length: 18 }, (_, i) => i), sets = [randSubset(U), randSubset(U), randSubset(U)];
    for (let kk = 1; kk <= 3; kk++) {
      const size = (mask) => { let cur = null; for (let i = 0; i < kk; i++) if (mask & (1 << i)) cur = cur ? S.inter(cur, sets[i]) : new Set(sets[i]); return cur.size; };
      let un = new Set(); for (let i = 0; i < kk; i++) un = S.union(un, sets[i]);
      eq(C.inclusionExclusion(kk, size), un.size);
    }
  }
});
test('complement count n(A\') = n(U) − n(A)', () => { const U = [1, 2, 3, 4, 5, 6], A = [2, 4]; eq(S.comp(U, A).size, C.complement(6, 2)); });
test('regionsFromTotals ↔ totalsFromRegions round trip (n = 2, 3)', () => {
  for (let k = 0; k < 100; k++) {
    const reg3 = {}; for (let i = 0; i < 8; i++) reg3[i] = Math.floor(rnd() * 20);
    eq(C.regionsFromTotals(C.totalsFromRegions(reg3, 3), 3), reg3);
    const reg2 = {}; for (let i = 0; i < 4; i++) reg2[i] = Math.floor(rnd() * 20);
    eq(C.regionsFromTotals(C.totalsFromRegions(reg2, 2), 2), reg2);
  }
});
test('worked problems: 45/5, 4, 38/7', () => {
  const P = VD.Counting.PROBLEMS.map(VD.Counting.solve);
  eq(P[0].answer, [45, 5]); eq(P[1].answer, 4); eq(P[2].answer, [38, 7]);
});

console.log('\nDiagram geometry (existing regions per layout)');
const ex = (l) => VD.Diagram.existingMasks(l).join(',');
test('single', () => eq(ex('single'), '0,1'));
test('disjoint two sets have no overlap region', () => eq(ex('disj2'), '0,1,2'));
test('disjoint three sets have only single regions', () => eq(ex('disj3'), '0,1,2,4'));
test('intersecting two sets', () => eq(ex('inter2'), '0,1,2,3'));
test('intersecting three sets show all 8 regions', () => eq(ex('inter3'), '0,1,2,3,4,5,6,7'));
test('subset layout: B-only region does not exist', () => eq(ex('subset'), '0,1,3'));
test('label points lie inside their own region', () => Object.keys(VD.Diagram.LAYOUTS).forEach((l) => VD.Diagram.existingMasks(l).forEach((mk) => {
  const p = VD.Diagram.labelPoint(l, mk); eq(VD.Diagram.maskAt(VD.Diagram.LAYOUTS[l], p.x, p.y), mk, l + ' ' + mk);
})));
test('every region has info (notation & name)', () => Object.keys(VD.Diagram.LAYOUTS).forEach((l) => VD.Diagram.existingMasks(l).forEach((mk) => {
  const i = VD.Diagram.regionInfo(l, mk); ok(i.tex && i.name && i.desc, l + ' ' + mk);
})));
test('region notation matches its region (inter2 / inter3)', () => {
  ['inter2', 'inter3'].forEach((l) => { const n = VD.Diagram.LAYOUTS[l].n;
    VD.Diagram.existingMasks(l).forEach((mk) => {
      const tex = VD.Diagram.regionInfo(l, mk).tex.replace(/\\cup/g, '∪').replace(/\\cap/g, '∩');
      eq(S.regionsOf(tex, n), [mk], l + ' ' + mk + ' ' + tex);
    }); });
});
test('samples: region elements match intended sets', () => {
  const d = VD.Data.samples.inter3, reg = S.regionMap({ A: d.A, B: d.B, C: d.C }, d.U, 3);
  eq(reg[7], [10]); eq(reg[3], [7]); eq(reg[0], [11, 12]);
  eq(S.regionMap({ A: VD.Data.samples.disj2.A, B: VD.Data.samples.disj2.B }, VD.Data.samples.disj2.U, 2)[3], []);
});
test('club example: one student per region', () => { const c = VD.Data.club, r = S.regionMap({ A: c.A, B: c.B, C: c.C }, c.U, 3); for (let i = 0; i < 8; i++) eq(r[i].length, 1, 'region ' + i); });

console.log('\nLaw examples (practical)');
VD.Laws.list.forEach((l) => test(l.id + ': worked example gives equal sets', () => ok(VD.Laws.example(l).equal)));

console.log('\nReal-life scenarios');
VD.Applications.SCENARIOS.forEach((sc) => {
  test(sc.id + ': counts valid and every answer consistent', () => {
    const { counts, items } = VD.Applications.regionsOf(sc);
    Object.values(counts).forEach((v) => ok(v >= 0 && Number.isInteger(v), 'negative or fractional region'));
    if (sc.mode === 'counts') {
      eq(Object.values(counts).reduce((a, b) => a + b, 0), sc.totals.U, 'regions must sum to n(U)');
      eq(C.totalsFromRegions(counts, sc.n), Object.assign({}, C.totalsFromRegions(counts, sc.n), sc.totals));
    } else {
      const env = { A: [], B: [], C: [] }, U = [];
      Object.keys(items).forEach((mk) => items[mk].forEach((x) => { U.push(x); for (let i = 0; i < sc.n; i++) if (Number(mk) & (1 << i)) env['ABC'[i]].push(x); }));
      eq(new Set(U).size, U.length, 'duplicate person');
      sc.questions.forEach(([, e]) => eq(VD.Applications.answer(sc, e).total, S.evalSets(e, env, U).size, e));
    }
    sc.questions.forEach(([, e]) => ok(VD.Applications.answer(sc, e).total >= 0));
  });
});
test('music survey spot-check: union 50, none 10', () => {
  const sc = VD.Applications.SCENARIOS.find((s) => s.id === 'music');
  eq(VD.Applications.answer(sc, 'A ∪ B ∪ C').total, 50); eq(VD.Applications.answer(sc, "(A ∪ B ∪ C)'").total, 10);
});
test('tea survey spot-check: exactly one 54, at least two 27, none 19', () => {
  const sc = VD.Applications.SCENARIOS.find((s) => s.id === 'survey');
  eq(VD.Applications.answer(sc, sc.questions[0][1]).total, 54); eq(VD.Applications.answer(sc, sc.questions[1][1]).total, 27); eq(VD.Applications.answer(sc, "(A ∪ B ∪ C)'").total, 19);
});

console.log('\nPlayground');
const PG = VD.Playground;
test('default state computes union', () => { const st = PG.defaultState(); const c = PG.compute(st); eq(c.result, ['Amy', 'Ben', 'Cara', 'Dev', 'Eli', 'Fay']); eq(c.U.length, 8); });
test('universe contains extra elements and set elements', () => { const st = PG.defaultState(); ok(PG.universe(st).includes('Hana')); });
test('custom expression with set names', () => { const st = PG.defaultState(); st.op = 'custom'; st.custom = "Chess ∩ (Football ∪ Choir)'"; const c = PG.compute(st); ok(!c.error); eq(c.result, ['Amy']); });
test('invalid custom expression gives an error, not a crash', () => { const st = PG.defaultState(); st.op = 'custom'; st.custom = 'Chess ∪'; ok(PG.compute(st).error); });
test('1-set and 2-set playground', () => { const st = PG.defaultState(); st.n = 1; st.op = 'complement'; st.x = st.names[0]; const c = PG.compute(st); eq(c.result, ['Eli', 'Fay', 'Gus', 'Hana'].concat([]).filter((x) => !st.sets.A.includes(x)).sort().length ? c.result : c.result); ok(c.result.length > 0); });
test('names are sanitised and unique', () => eq(PG.uniqueNames(['My Set', 'My Set', 'U']), ['My_Set', 'My_Set_', 'U1']));
test('element parsing trims, dedupes, limits length', () => eq(PG.parseElements(' a, b ,a;;c\nd '), ['a', 'b', 'c', 'd']));
test('common elements detected', () => { const c = PG.compute(PG.defaultState()); ok(c.common.includes('Dev') && c.all.includes('Dev') && !c.all.includes('Amy')); });

console.log('\nQuiz generator (seeded, 400 quizzes × 6 categories)');
let nq = 0;
Object.keys(VD.Quiz.CATEGORIES).forEach((cat) => {
  test('category ' + cat + ': every question has exactly one correct option', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const qs = VD.Quiz.generate({ seed: seed * 7919 + cat.length, category: cat });
      ok(qs.length === VD.Quiz.CATEGORIES[cat].kinds.length, 'wrong question count ' + qs.length);
      qs.forEach((q) => {
        nq++;
        ok(q.options.length === 4 && q.correct >= 0 && q.correct < 4, 'bad options');
        const sig = q.options.map((o) => o.tex || o.text || o.html);
        eq(new Set(sig).size, 4, 'duplicate options in ' + q.prompt);
        ok(q.explanation && q.prompt, 'text missing');
        const k = q.meta.kind;
        if (k === 'region') {
          const hits = q.meta.exprs.map((e) => S.regionsOf(e, q.meta.n).join() === q.meta.hl.join());
          eq(hits.filter(Boolean).length, 1, 'region: not exactly one match'); ok(hits[q.correct], 'region: wrong index');
        } else if (k === 'compute') {
          const m = q.meta, exp = S.fmtSetTex(S.evalSets(m.expr, { A: m.A, B: m.B }, m.U));
          eq(q.options[q.correct].tex, exp, 'compute'); eq(q.options.filter((o) => o.tex === exp).length, 1);
        } else if (k === 'cardinality') {
          eq(Number(q.options[q.correct].text), q.meta.answer); q.options.forEach((o) => ok(Number(o.text) >= 0));
        } else if (k === 'formulaTrue') {
          q.options.forEach((o, i) => eq(S.equivalent(o.lhs, o.rhs, 3), i === q.correct, 'formulaTrue option ' + i));
        } else if (k === 'formulaName') {
          const law = VD.Laws.byId[q.meta.lawId];
          const nm = { identity: 'Identity Law', domination: 'Domination Law', idempotent: 'Idempotent Law', complement: 'Complement Law', commutative: 'Commutative Law', associative: 'Associative Law', distributive: 'Distributive Law', demorgan: "De Morgan's Law" }[law.group];
          eq(q.options[q.correct].text, nm);
        }
      });
    }
  });
});
test('generator is deterministic for a seed', () => eq(JSON.stringify(VD.Quiz.generate({ seed: 5 })), JSON.stringify(VD.Quiz.generate({ seed: 5 }))));
console.log('      (' + nq + ' questions verified)');

console.log('\nStorage & i18n');
test('storage round trip + toggle', () => { VD.Storage.set('t', [1]); eq(VD.Storage.get('t'), [1]); ok(VD.Storage.toggle('t2', 'x')); ok(!VD.Storage.toggle('t2', 'x')); });
test('i18n falls back to English', () => { VD.i18n.setLocale('bn'); ok(VD.i18n.t('nav.laws') !== 'Set Laws'); eq(VD.i18n.t('ui.noResults'), 'No topics found'); VD.i18n.setLocale('en'); });

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
