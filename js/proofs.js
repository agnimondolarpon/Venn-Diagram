/* ==========================================================================
   proofs.js – proof data + step builders (pure, no DOM).
   Two proof styles are generated for every set identity:
     • "element"  – the algebraic proof (x ∈ LHS ⇔ … ⇔ x ∈ RHS)
     • "venn"     – shade every sub-expression, then compare the 2^n regions
   Counting identities (inclusion–exclusion) carry their own hand-written
   derivation. Nothing here is fabricated: set identities are re-verified by
   the region evaluator in tests/run-tests.js.
   ========================================================================== */
(function () {
  'use strict';
  const VD = (globalThis.VD = globalThis.VD || {});
  const S = VD.Sets;
  const R = String.raw;
  const st = (tex, why, hl) => ({ tex, why, hl });

  const groups = VD.Laws.groups.concat([
    { id: 'derived', title: 'Derived Identities', blurb: 'Useful identities that follow from the definitions.' },
    { id: 'counting', title: 'Counting (Inclusion–Exclusion)', blurb: 'Formulas for the number of elements.' }
  ]);

  const derived = [
    {
      id: 'difference-intersection', group: 'derived', name: 'Difference as an intersection', lhs: 'A − B', rhs: "A ∩ B'",
      explain: 'Removing B from A leaves the part of A that lies outside B.',
      steps: [
        st(R`x \in A - B`, 'Take an arbitrary element x of the left-hand side.', 'A − B'),
        st(R`x \in A \ \land\ x \notin B`, 'Definition of difference.'),
        st(R`x \in A \ \land\ x \in B'`, 'Definition of complement: for x in U, x ∉ B means x ∈ B′.'),
        st(R`x \in A \cap B'`, 'Definition of intersection, read backwards.', "A ∩ B'")
      ]
    },
    {
      id: 'symdiff-alt', group: 'derived', name: 'Symmetric difference (two forms)', lhs: 'A △ B', rhs: '(A ∪ B) − (A ∩ B)',
      explain: '“In exactly one of the two sets” can be written as “in the union but not in the intersection”.',
      steps: [
        st(R`x \in A \,\triangle\, B`, 'Take an arbitrary element x of the left-hand side.', 'A △ B'),
        st(R`x \in (A - B) \cup (B - A)`, 'Definition of symmetric difference.', '(A − B) ∪ (B − A)'),
        st(R`(x \in A \land x \notin B) \ \lor\ (x \in B \land x \notin A)`, 'Definitions of union and difference.'),
        st(R`(x \in A \lor x \in B) \ \land\ \lnot(x \in A \land x \in B)`, 'Logic: “exactly one of p, q” equals “p or q, but not both”. Truth-table check: (T,T) → F and F; (T,F) → T and T; (F,T) → T and T; (F,F) → F and F.'),
        st(R`x \in A \cup B \ \land\ x \notin A \cap B`, 'Definitions of union and intersection.'),
        st(R`x \in (A \cup B) - (A \cap B)`, 'Definition of difference, read backwards.', '(A ∪ B) − (A ∩ B)')
      ]
    },
    {
      id: 'absorption-union', group: 'derived', name: 'Absorption Law (union)', lhs: 'A ∪ (A ∩ B)', rhs: 'A',
      explain: 'The part A ∩ B is already inside A, so adding it changes nothing.',
      steps: [
        st(R`x \in A \cup (A \cap B)`, 'Take an arbitrary element x of the left-hand side.', 'A ∪ (A ∩ B)'),
        st(R`x \in A \ \lor\ (x \in A \land x \in B)`, 'Definitions of union and intersection.'),
        st(R`x \in A`, 'Absorption in logic: p ∨ (p ∧ q) ≡ p. If p is true the statement is true; if p is false then p ∧ q is false too, so the statement is false – it always matches p.', 'A')
      ]
    },
    {
      id: 'absorption-inter', group: 'derived', name: 'Absorption Law (intersection)', lhs: 'A ∩ (A ∪ B)', rhs: 'A',
      explain: 'Everything in A is automatically in A ∪ B, so requiring membership in A ∪ B adds no restriction.',
      steps: [
        st(R`x \in A \cap (A \cup B)`, 'Take an arbitrary element x of the left-hand side.', 'A ∩ (A ∪ B)'),
        st(R`x \in A \ \land\ (x \in A \lor x \in B)`, 'Definitions of intersection and union.'),
        st(R`x \in A`, 'Absorption in logic: p ∧ (p ∨ q) ≡ p. If p is false the statement is false; if p is true then p ∨ q is true, so the statement is true – it always matches p.', 'A')
      ]
    }
  ];
  derived.forEach((d) => { d.kind = 'sets'; d.tex = S.toTex(d.lhs) + ' = ' + S.toTex(d.rhs); d.plain = d.lhs + ' = ' + d.rhs; });

  /* ---------------------------- Counting proofs -------------------------- */
  const counting = [
    {
      id: 'count-two', group: 'counting', kind: 'counting', name: 'Two-set counting formula',
      lhs: 'A ∪ B', rhs: 'A ∪ B', n: 2,
      tex: R`n(A \cup B) = n(A) + n(B) - n(A \cap B)`,
      plain: 'n(A ∪ B) = n(A) + n(B) − n(A ∩ B)',
      explain: 'Adding n(A) and n(B) counts the shared elements twice, so subtract them once.',
      steps: [
        { title: 'Split the union', tex: R`A \cup B = (A - B) \cup (A \cap B) \cup (B - A)`,
          text: 'Every element of A ∪ B is in exactly one of three pieces: only A, both, or only B.', hl: ['A ∪ B'] },
        { title: 'Add the pieces', tex: R`n(A \cup B) = n(A-B) + n(A \cap B) + n(B-A)`,
          text: 'The three pieces share no elements, so their sizes simply add.', hl: ['A ∪ B'] },
        { title: 'Size of “A only”', tex: R`n(A) = n(A-B) + n(A \cap B) \ \Rightarrow\ n(A-B) = n(A) - n(A \cap B)`,
          text: 'A is made of just two pieces: A − B and A ∩ B.', hl: ['A', 'A − B'] },
        { title: 'Size of “B only”', tex: R`n(B) = n(B-A) + n(A \cap B) \ \Rightarrow\ n(B-A) = n(B) - n(A \cap B)`,
          text: 'The same argument for B.', hl: ['B', 'B − A'] },
        { title: 'Substitute', tex: R`n(A \cup B) = \bigl[n(A) - n(A \cap B)\bigr] + n(A \cap B) + \bigl[n(B) - n(A \cap B)\bigr]`,
          text: 'Replace n(A − B) and n(B − A) in the sum from step 2.', hl: ['A ∪ B'] },
        { title: 'Simplify', tex: R`n(A \cup B) = n(A) + n(B) - n(A \cap B)`,
          text: 'One + n(A ∩ B) cancels one − n(A ∩ B), leaving a single subtraction. ∎', hl: ['A ∪ B'] }
      ]
    },
    {
      id: 'count-three', group: 'counting', kind: 'counting', name: 'Three-set counting formula (inclusion–exclusion)',
      lhs: 'A ∪ B ∪ C', rhs: 'A ∪ B ∪ C', n: 3,
      tex: R`n(A \cup B \cup C) = n(A) + n(B) + n(C) - n(A \cap B) - n(B \cap C) - n(C \cap A) + n(A \cap B \cap C)`,
      plain: 'n(A ∪ B ∪ C) = n(A) + n(B) + n(C) − n(A ∩ B) − n(B ∩ C) − n(C ∩ A) + n(A ∩ B ∩ C)',
      explain: 'Add the sets, subtract the pairwise overlaps, then add back the triple overlap that was removed too often.',
      steps: [
        { title: 'Plan', tex: R`\text{Count how many times each element is counted by the right-hand side.}`,
          text: 'We show that every element of A ∪ B ∪ C is counted exactly once, and every element outside it zero times. Take an element that belongs to exactly k of the three sets (k = 1, 2 or 3).', hl: ['A ∪ B ∪ C'] },
        { title: 'Singles', tex: R`n(A) + n(B) + n(C)`,
          text: 'Our element is counted once for each set it belongs to: k times.', hl: ['A ∪ B ∪ C'] },
        { title: 'Pairs', tex: R`-\,\bigl[n(A \cap B) + n(B \cap C) + n(C \cap A)\bigr]`,
          text: 'It is counted once for every pair of its sets: \\(\\binom{k}{2}\\) times, so subtract that many.', hl: ['(A ∩ B) ∪ (B ∩ C) ∪ (C ∩ A)'] },
        { title: 'Triple', tex: R`+\,n(A \cap B \cap C)`,
          text: 'It is counted once if it is in all three sets: \\(\\binom{k}{3}\\) times (1 only when k = 3).', hl: ['A ∩ B ∩ C'] },
        { title: 'Total for one element', tex: R`k - \binom{k}{2} + \binom{k}{3} = \begin{cases} 1 - 0 + 0 = 1 & k=1 \\ 2 - 1 + 0 = 1 & k=2 \\ 3 - 3 + 1 = 1 & k=3 \end{cases}`,
          text: 'Whatever k is, the net count is exactly 1.', hl: ['A ∪ B ∪ C'] },
        { title: 'Conclusion', tex: R`n(A \cup B \cup C) = n(A)+n(B)+n(C)-n(A\cap B)-n(B\cap C)-n(C\cap A)+n(A\cap B\cap C)`,
          text: 'Elements outside all three sets have k = 0 and are counted 0 times. So the right-hand side counts every element of the union exactly once. ∎', hl: ['A ∪ B ∪ C'] }
      ]
    }
  ];

  const all = VD.Laws.list.concat(derived, counting);
  const byId = {};
  all.forEach((x) => { byId[x.id] = x; });

  const nFor = (item) => item.n || S.setsNeeded(item.lhs, item.rhs);
  const layoutFor = (item) => ({ 1: 'single', 2: 'inter2', 3: 'inter3' }[nFor(item)]);

  /** Membership table: one row per Venn region. */
  function table(item) {
    const n = nFor(item);
    const rows = [];
    for (let m = 0; m < 1 << n; m++) {
      rows.push({
        mask: m, name: S.regionName(n, m),
        lhs: S.evalMask(S.parse(item.lhs), m), rhs: S.evalMask(S.parse(item.rhs), m)
      });
    }
    return rows;
  }

  function regionsText(expr, n) {
    const names = S.regionsOf(expr, n).map((m) => S.regionName(n, m));
    return names.length ? names.join('; ') : 'no region at all (the empty set)';
  }

  /** Build the list of stepper steps for one identity and one mode. */
  function buildSteps(item, mode) {
    const n = nFor(item);
    if (item.kind === 'counting') {
      const steps = [{
        kind: 'goal', title: 'What we must prove', tex: item.tex, hl: [],
        text: 'Prove the counting formula below. Each step uses only the Venn regions and the fact that disjoint pieces have sizes that add.'
      }];
      item.steps.forEach((s) => steps.push({ kind: 'step', title: s.title, tex: s.tex, text: s.text, hl: s.hl }));
      steps.push({ kind: 'end', title: 'Conclusion', tex: item.tex, hl: ['A ∪ B' + (n === 3 ? ' ∪ C' : '')],
        text: 'The formula is proved. Try it with numbers on the Cardinality page.' });
      return steps;
    }
    const lhsTex = S.toTex(item.lhs), rhsTex = S.toTex(item.rhs);
    const steps = [{
      kind: 'goal', title: 'What we must prove', tex: item.tex, hl: [],
      text: mode === 'element'
        ? 'Two sets are equal when they have exactly the same elements. We take an arbitrary element x and show that x belongs to the left-hand side if and only if it belongs to the right-hand side. Every step below is an “if and only if”, so the argument works in both directions.'
        : 'Two expressions are equal for every choice of sets exactly when they shade the same regions. The diagram has all ' + (1 << n) + ' regions, so every possible kind of element has a place. We shade each side step by step and then compare region by region.'
    }, {
      kind: 'side', title: 'Left-hand side (LHS)', tex: lhsTex, hl: [item.lhs],
      text: 'The LHS is shaded in the diagram. It consists of: ' + regionsText(item.lhs, n) + '.'
    }, {
      kind: 'side', title: 'Right-hand side (RHS)', tex: rhsTex, hl: [item.rhs],
      text: 'The RHS is shaded in the diagram. It consists of: ' + regionsText(item.rhs, n) + '.'
    }];

    if (mode === 'element') {
      let prev = [item.lhs];
      item.steps.forEach((s, i) => {
        const hl = s.hl ? [s.hl] : prev;
        prev = hl;
        steps.push({ kind: 'step', title: 'Step ' + (i + 1) + ' of ' + item.steps.length, tex: s.tex, text: s.why, hl });
      });
    } else {
      [['LHS', item.lhs], ['RHS', item.rhs]].forEach(([side, expr]) => {
        let subs = S.subExpressions(expr);
        if (!subs.length) subs = [{ text: S.toText(expr), tex: S.toTex(expr) }];
        subs.forEach((sub, i) => {
          steps.push({
            kind: 'step', title: side + ' · shade part ' + (i + 1) + ' of ' + subs.length, tex: sub.tex, hl: [sub.text],
            text: 'Shade ' + sub.text + '. Regions covered: ' + regionsText(sub.text, n) + '.'
          });
        });
      });
      steps.push({
        kind: 'table', title: 'Compare region by region', tex: item.tex, hl: [item.lhs, item.rhs],
        text: 'For each region, ask: is it shaded by the LHS? by the RHS? The columns must match in every row.'
      });
    }
    steps.push({
      kind: 'end', title: 'Conclusion', tex: item.tex + R`\qquad \blacksquare`, hl: [item.lhs, item.rhs],
      text: mode === 'element'
        ? 'x ∈ LHS ⇔ x ∈ RHS for every x, so LHS ⊆ RHS and RHS ⊆ LHS. Therefore the two sets are equal.'
        : 'Both sides cover exactly the same regions, so they contain exactly the same elements whatever the sets are. Therefore LHS = RHS.'
    });
    return steps;
  }

  VD.Proofs = { groups, all, byId, nFor, layoutFor, table, buildSteps, regionsText };
})();
