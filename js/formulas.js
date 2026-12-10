/* ==========================================================================
   formulas.js – the laws of set algebra (pure data, no DOM).
   Every law carries: name, both sides, a plain-language explanation, a
   practical story and an element-based proof written as small ⇔ steps.
   A step may name an expression ("hl") – the set that step is "about".
   The test-suite checks that every highlighted expression really equals the
   law's left-hand side or right-hand side, and that LHS = RHS on all 8 regions.
   ========================================================================== */
(function () {
  'use strict';
  const VD = (globalThis.VD = globalThis.VD || {});
  const S = VD.Sets;
  const R = String.raw;
  const st = (tex, why, hl) => ({ tex, why, hl });

  const groups = [
    { id: 'identity', title: 'Identity Laws', blurb: 'An identity element leaves a set unchanged: ∅ for union, U for intersection.' },
    { id: 'domination', title: 'Domination Laws', blurb: 'Combining with U (union) or ∅ (intersection) "dominates" – the answer no longer depends on A.' },
    { id: 'idempotent', title: 'Idempotent Laws', blurb: 'Repeating a set with itself changes nothing.' },
    { id: 'complement', title: 'Complement Laws', blurb: 'A set and its complement split the universal set into two pieces with nothing in common.' },
    { id: 'commutative', title: 'Commutative Laws', blurb: 'The order of the two sets does not matter.' },
    { id: 'associative', title: 'Associative Laws', blurb: 'With three sets, the way you group them does not matter.' },
    { id: 'distributive', title: 'Distributive Laws', blurb: 'Each operation distributes over the other, just like multiplication over addition – but both directions work here.' },
    { id: 'demorgan', title: "De Morgan's Laws", blurb: 'Taking the complement swaps ∪ with ∩ and complements each part.' }
  ];

  const list = [
    /* ------------------------------ Identity ----------------------------- */
    {
      id: 'identity-union', group: 'identity', name: 'Identity Law (union)', lhs: 'A ∪ ∅', rhs: 'A',
      explain: 'Joining a set with the empty set adds no new elements, so the set stays exactly as it was.',
      story: 'Adding nobody (∅) to the Chess club leaves the Chess club unchanged.',
      steps: [
        st(R`x \in A \cup \varnothing`, 'Take an arbitrary element x of the left-hand side.', 'A ∪ ∅'),
        st(R`x \in A \ \lor\ x \in \varnothing`, 'Definition of union: x is in at least one of the two sets.'),
        st(R`x \in A \ \lor\ \text{false}`, 'Nothing is a member of ∅, so “x ∈ ∅” is always false.'),
        st(R`x \in A`, 'For any statement p, “p or false” has the same truth value as p.', 'A')
      ]
    },
    {
      id: 'identity-inter', group: 'identity', name: 'Identity Law (intersection)', lhs: 'A ∩ U', rhs: 'A',
      explain: 'Every element of A already lies in the universal set, so intersecting with U removes nothing.',
      story: 'Every Chess member is also a student of the school (U), so “Chess members who are students” is just the Chess club.',
      steps: [
        st(R`x \in A \cap U`, 'Take an arbitrary element x of the left-hand side.', 'A ∩ U'),
        st(R`x \in A \ \land\ x \in U`, 'Definition of intersection: x is in both sets.'),
        st(R`x \in A \ \land\ \text{true}`, 'Every element under discussion belongs to U, so “x ∈ U” is true.'),
        st(R`x \in A`, 'For any statement p, “p and true” has the same truth value as p.', 'A')
      ]
    },
    /* ----------------------------- Domination ---------------------------- */
    {
      id: 'domination-union', group: 'domination', name: 'Domination Law (union)', lhs: 'A ∪ U', rhs: 'U',
      explain: 'U already contains every element, so adding A to it cannot add anything new.',
      story: 'The Chess club together with the whole school is simply the whole school.',
      steps: [
        st(R`x \in A \cup U`, 'Take an arbitrary element x of the universe that lies in the left-hand side.', 'A ∪ U'),
        st(R`x \in A \ \lor\ x \in U`, 'Definition of union.'),
        st(R`x \in A \ \lor\ \text{true}`, 'Every element of the universe is in U, so “x ∈ U” is true.'),
        st(R`\text{true}`, '“p or true” is always true, whatever p is.'),
        st(R`x \in U`, 'Every element of the universe is a member of U – this is exactly the set U.', 'U')
      ]
    },
    {
      id: 'domination-inter', group: 'domination', name: 'Domination Law (intersection)', lhs: 'A ∩ ∅', rhs: '∅',
      explain: 'Nothing can be in both A and the empty set, because the empty set has no members.',
      story: 'Students who are in the Chess club and also in a group with nobody in it: there are none.',
      steps: [
        st(R`x \in A \cap \varnothing`, 'Take an arbitrary element x of the left-hand side.', 'A ∩ ∅'),
        st(R`x \in A \ \land\ x \in \varnothing`, 'Definition of intersection.'),
        st(R`x \in A \ \land\ \text{false}`, 'Nothing belongs to ∅, so “x ∈ ∅” is false.'),
        st(R`\text{false}`, '“p and false” is always false.'),
        st(R`x \in \varnothing`, '“x ∈ ∅” is also always false, so the two statements always agree: the set is ∅.', '∅')
      ]
    },
    /* ----------------------------- Idempotent ---------------------------- */
    {
      id: 'idempotent-union', group: 'idempotent', name: 'Idempotent Law (union)', lhs: 'A ∪ A', rhs: 'A',
      explain: 'Joining a set with a copy of itself gives nothing new.',
      story: 'Combining the Chess sign-up list with a duplicate of the same list still names the same four students.',
      steps: [
        st(R`x \in A \cup A`, 'Take an arbitrary element x of the left-hand side.', 'A ∪ A'),
        st(R`x \in A \ \lor\ x \in A`, 'Definition of union.'),
        st(R`x \in A`, 'For any statement p, “p or p” has the same truth value as p.', 'A')
      ]
    },
    {
      id: 'idempotent-inter', group: 'idempotent', name: 'Idempotent Law (intersection)', lhs: 'A ∩ A', rhs: 'A',
      explain: 'What a set shares with itself is the whole set.',
      story: 'Students who are in Chess and also in Chess are just the Chess students.',
      steps: [
        st(R`x \in A \cap A`, 'Take an arbitrary element x of the left-hand side.', 'A ∩ A'),
        st(R`x \in A \ \land\ x \in A`, 'Definition of intersection.'),
        st(R`x \in A`, 'For any statement p, “p and p” has the same truth value as p.', 'A')
      ]
    },
    /* ----------------------------- Complement ---------------------------- */
    {
      id: 'complement-union', group: 'complement', name: 'Complement Law (union)', lhs: "A ∪ A'", rhs: 'U',
      explain: 'Every element of U is either in A or not in A – so A together with its complement covers all of U.',
      story: 'Every student either plays Chess or does not; the two groups together are the whole school.',
      steps: [
        st(R`x \in A \cup A'`, 'Take an arbitrary element x of the universe that lies in the left-hand side.', "A ∪ A'"),
        st(R`x \in A \ \lor\ x \in A'`, 'Definition of union.'),
        st(R`x \in A \ \lor\ x \notin A`, 'For x in U, “x ∈ A′” means “x ∉ A”.'),
        st(R`\text{true}`, '“p or not p” is always true (law of the excluded middle).'),
        st(R`x \in U`, 'Every element of the universe is in U – this is exactly the set U.', 'U')
      ]
    },
    {
      id: 'complement-inter', group: 'complement', name: 'Complement Law (intersection)', lhs: "A ∩ A'", rhs: '∅',
      explain: 'A set and its complement never overlap: nothing is both in A and not in A.',
      story: 'No student both plays Chess and does not play Chess.',
      steps: [
        st(R`x \in A \cap A'`, 'Take an arbitrary element x of the left-hand side.', "A ∩ A'"),
        st(R`x \in A \ \land\ x \in A'`, 'Definition of intersection.'),
        st(R`x \in A \ \land\ x \notin A`, 'For x in U, “x ∈ A′” means “x ∉ A”.'),
        st(R`\text{false}`, '“p and not p” is always false (a contradiction).'),
        st(R`x \in \varnothing`, '“x ∈ ∅” is also always false, so the two statements always agree: the set is ∅.', '∅')
      ]
    },
    {
      id: 'double-complement', group: 'complement', name: 'Double Complement Law', lhs: "(A')'", rhs: 'A',
      explain: 'Taking “everything not in A” and then “everything not in that” brings you back to A.',
      story: 'Students who are not among the students who do not play Chess are exactly the Chess players.',
      steps: [
        st(R`x \in (A')'`, 'Take an arbitrary element x of the left-hand side.', "(A')'"),
        st(R`x \notin A'`, 'Definition of complement: x is in U but not in A′.'),
        st(R`\lnot\,(x \notin A)`, 'x ∈ A′ means x ∉ A, so x ∉ A′ means “not (x ∉ A)”.'),
        st(R`x \in A`, 'Double negation: “not (not p)” has the same truth value as p.', 'A')
      ]
    },
    /* ----------------------------- Commutative --------------------------- */
    {
      id: 'commutative-union', group: 'commutative', name: 'Commutative Law (union)', lhs: 'A ∪ B', rhs: 'B ∪ A',
      explain: 'Union only asks “is x in at least one of them?”, which does not depend on which set you name first.',
      story: 'Chess ∪ Football and Football ∪ Chess both list the same six students.',
      steps: [
        st(R`x \in A \cup B`, 'Take an arbitrary element x of the left-hand side.', 'A ∪ B'),
        st(R`x \in A \ \lor\ x \in B`, 'Definition of union.'),
        st(R`x \in B \ \lor\ x \in A`, '“p or q” is the same as “q or p”.'),
        st(R`x \in B \cup A`, 'Definition of union, read backwards.', 'B ∪ A')
      ]
    },
    {
      id: 'commutative-inter', group: 'commutative', name: 'Commutative Law (intersection)', lhs: 'A ∩ B', rhs: 'B ∩ A',
      explain: 'Intersection only asks “is x in both?”, which does not depend on the order you name the sets.',
      story: 'Students in Chess and Football are the same students as those in Football and Chess.',
      steps: [
        st(R`x \in A \cap B`, 'Take an arbitrary element x of the left-hand side.', 'A ∩ B'),
        st(R`x \in A \ \land\ x \in B`, 'Definition of intersection.'),
        st(R`x \in B \ \land\ x \in A`, '“p and q” is the same as “q and p”.'),
        st(R`x \in B \cap A`, 'Definition of intersection, read backwards.', 'B ∩ A')
      ]
    },
    /* ----------------------------- Associative --------------------------- */
    {
      id: 'associative-union', group: 'associative', name: 'Associative Law (union)', lhs: '(A ∪ B) ∪ C', rhs: 'A ∪ (B ∪ C)',
      explain: 'Joining three sets gives the same result whichever pair you join first; the brackets can be dropped: A ∪ B ∪ C.',
      story: 'Merge Chess and Football first, then add Choir – or merge Football and Choir first, then add Chess: the same seven students.',
      steps: [
        st(R`x \in (A \cup B) \cup C`, 'Take an arbitrary element x of the left-hand side.', '(A ∪ B) ∪ C'),
        st(R`(x \in A \lor x \in B) \lor x \in C`, 'Apply the definition of union twice.'),
        st(R`x \in A \lor (x \in B \lor x \in C)`, 'Associativity of “or”: (p ∨ q) ∨ r ≡ p ∨ (q ∨ r).'),
        st(R`x \in A \cup (B \cup C)`, 'Definition of union, read backwards twice.', 'A ∪ (B ∪ C)')
      ]
    },
    {
      id: 'associative-inter', group: 'associative', name: 'Associative Law (intersection)', lhs: '(A ∩ B) ∩ C', rhs: 'A ∩ (B ∩ C)',
      explain: 'An element must be in all three sets; it does not matter which two you test first. Brackets can be dropped: A ∩ B ∩ C.',
      story: 'Students in Chess and Football, who are also in Choir, are the same students as those in Chess who are also in Football and Choir.',
      steps: [
        st(R`x \in (A \cap B) \cap C`, 'Take an arbitrary element x of the left-hand side.', '(A ∩ B) ∩ C'),
        st(R`(x \in A \land x \in B) \land x \in C`, 'Apply the definition of intersection twice.'),
        st(R`x \in A \land (x \in B \land x \in C)`, 'Associativity of “and”: (p ∧ q) ∧ r ≡ p ∧ (q ∧ r).'),
        st(R`x \in A \cap (B \cap C)`, 'Definition of intersection, read backwards twice.', 'A ∩ (B ∩ C)')
      ]
    },
    /* ----------------------------- Distributive -------------------------- */
    {
      id: 'distributive-inter', group: 'distributive', name: 'Distributive Law (∩ over ∪)', lhs: 'A ∩ (B ∪ C)', rhs: '(A ∩ B) ∪ (A ∩ C)',
      explain: 'Being in A and in (B or C) is the same as being in (A and B) or in (A and C).',
      story: 'Chess players who also do Football or Choir are exactly those who do (Chess and Football) or (Chess and Choir).',
      steps: [
        st(R`x \in A \cap (B \cup C)`, 'Take an arbitrary element x of the left-hand side.', 'A ∩ (B ∪ C)'),
        st(R`x \in A \ \land\ x \in B \cup C`, 'Definition of intersection.'),
        st(R`x \in A \ \land\ (x \in B \lor x \in C)`, 'Definition of union.'),
        st(R`(x \in A \land x \in B) \ \lor\ (x \in A \land x \in C)`, 'Distributivity of “and” over “or”: p ∧ (q ∨ r) ≡ (p ∧ q) ∨ (p ∧ r).'),
        st(R`x \in A \cap B \ \lor\ x \in A \cap C`, 'Definition of intersection, read backwards.'),
        st(R`x \in (A \cap B) \cup (A \cap C)`, 'Definition of union, read backwards.', '(A ∩ B) ∪ (A ∩ C)')
      ]
    },
    {
      id: 'distributive-union', group: 'distributive', name: 'Distributive Law (∪ over ∩)', lhs: 'A ∪ (B ∩ C)', rhs: '(A ∪ B) ∩ (A ∪ C)',
      explain: 'Being in A, or in both B and C, is the same as being in (A or B) and also in (A or C).',
      story: 'Students who play Chess, or do both Football and Choir, are exactly those who are in (Chess or Football) and also in (Chess or Choir).',
      steps: [
        st(R`x \in A \cup (B \cap C)`, 'Take an arbitrary element x of the left-hand side.', 'A ∪ (B ∩ C)'),
        st(R`x \in A \ \lor\ x \in B \cap C`, 'Definition of union.'),
        st(R`x \in A \ \lor\ (x \in B \land x \in C)`, 'Definition of intersection.'),
        st(R`(x \in A \lor x \in B) \ \land\ (x \in A \lor x \in C)`, 'Distributivity of “or” over “and”: p ∨ (q ∧ r) ≡ (p ∨ q) ∧ (p ∨ r).'),
        st(R`x \in A \cup B \ \land\ x \in A \cup C`, 'Definition of union, read backwards.'),
        st(R`x \in (A \cup B) \cap (A \cup C)`, 'Definition of intersection, read backwards.', '(A ∪ B) ∩ (A ∪ C)')
      ]
    },
    /* ------------------------------ De Morgan ---------------------------- */
    {
      id: 'demorgan-union', group: 'demorgan', name: "De Morgan's Law (union)", lhs: "(A ∪ B)'", rhs: "A' ∩ B'",
      explain: 'Not being in “A or B” means being outside A and outside B at the same time.',
      story: 'Students who play neither Chess nor Football are those who are not in Chess and also not in Football.',
      steps: [
        st(R`x \in (A \cup B)'`, 'Take an arbitrary element x of the left-hand side.', "(A ∪ B)'"),
        st(R`x \notin A \cup B`, 'Definition of complement.'),
        st(R`\lnot\,(x \in A \lor x \in B)`, 'Definition of union.'),
        st(R`x \notin A \ \land\ x \notin B`, 'De Morgan’s law of logic: ¬(p ∨ q) ≡ ¬p ∧ ¬q.'),
        st(R`x \in A' \ \land\ x \in B'`, 'Definition of complement, read backwards.'),
        st(R`x \in A' \cap B'`, 'Definition of intersection, read backwards.', "A' ∩ B'")
      ]
    },
    {
      id: 'demorgan-inter', group: 'demorgan', name: "De Morgan's Law (intersection)", lhs: "(A ∩ B)'", rhs: "A' ∪ B'",
      explain: 'Not being in “A and B” means missing at least one of them: outside A, or outside B (or both).',
      story: 'Students who are not in both Chess and Football are those who are not in Chess or not in Football.',
      steps: [
        st(R`x \in (A \cap B)'`, 'Take an arbitrary element x of the left-hand side.', "(A ∩ B)'"),
        st(R`x \notin A \cap B`, 'Definition of complement.'),
        st(R`\lnot\,(x \in A \land x \in B)`, 'Definition of intersection.'),
        st(R`x \notin A \ \lor\ x \notin B`, 'De Morgan’s law of logic: ¬(p ∧ q) ≡ ¬p ∨ ¬q.'),
        st(R`x \in A' \ \lor\ x \in B'`, 'Definition of complement, read backwards.'),
        st(R`x \in A' \cup B'`, 'Definition of union, read backwards.', "A' ∪ B'")
      ]
    }
  ];

  list.forEach((law) => {
    law.kind = 'sets';
    law.tex = S.toTex(law.lhs) + ' = ' + S.toTex(law.rhs);
    law.plain = law.lhs + ' = ' + law.rhs;
  });
  const byId = {};
  list.forEach((l) => { byId[l.id] = l; });

  /** Concrete worked example on the club data (computed, never typed by hand). */
  function example(law) {
    const club = VD.Data.club;
    const env = { A: club.A, B: club.B, C: club.C };
    const used = S.varsIn(law.lhs).concat(S.varsIn(law.rhs)).filter((v, i, a) => a.indexOf(v) === i);
    const l = S.evalSets(law.lhs, env, club.U);
    const r = S.evalSets(law.rhs, env, club.U);
    return {
      universe: S.fmtSetTex(club.U),
      sets: used.map((v) => ({ v, label: club.names[v], tex: S.fmtSetTex(env[v]) })),
      lhs: { tex: S.toTex(law.lhs), value: S.fmtSetTex(l), set: l },
      rhs: { tex: S.toTex(law.rhs), value: S.fmtSetTex(r), set: r },
      equal: S.equalSets(l, r)
    };
  }

  VD.Laws = { groups, list, byId, example };
})();
