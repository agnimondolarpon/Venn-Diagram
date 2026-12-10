/* data.js – shared sample data used by diagrams, examples and tests */
(function () {
  'use strict';
  const VD = (globalThis.VD = globalThis.VD || {});
  const S = VD.Sets;

  /** Build {U, A, B, C} from "region mask → elements". */
  function fromRegions(n, regions) {
    const env = { A: [], B: [], C: [] };
    const U = [];
    Object.keys(regions).forEach((m) => {
      regions[m].forEach((x) => {
        U.push(x);
        for (let i = 0; i < n; i++) if (Number(m) & (1 << i)) env['ABC'[i]].push(x);
      });
    });
    return { n, U: S.sortElems(U), A: S.sortElems(env.A), B: S.sortElems(env.B), C: S.sortElems(env.C) };
  }

  /* One concrete sample per diagram layout – every region count is deliberate. */
  const samples = {
    single: fromRegions(1, { 1: [2, 4, 6, 8, 10], 0: [1, 3, 5, 7, 9] }),
    subset: fromRegions(2, { 1: [1, 3, 5], 3: [2, 4, 6], 0: [7, 8, 9, 10] }),
    disj2: fromRegions(2, { 1: [1, 2, 3, 4], 2: [7, 8, 9, 10], 0: [5, 6, 11, 12] }),
    disj3: fromRegions(3, { 1: [1, 2, 3], 2: [5, 6, 7], 4: [9, 10, 11], 0: [4, 8, 12] }),
    inter2: fromRegions(2, { 1: [1, 2, 3, 4], 3: [5, 6], 2: [7, 8, 9], 0: [10, 11, 12] }),
    inter3: fromRegions(3, { 1: [1, 2], 2: [3, 4], 4: [5, 6], 3: [7], 5: [8], 6: [9], 7: [10], 0: [11, 12] })
  };

  /* The running example: a school club.  Each of the 8 Venn regions has
     exactly one student, so every region is easy to point at.            */
  const club = {
    names: { A: 'Chess', B: 'Football', C: 'Choir' },
    U: ['Amy', 'Ben', 'Cara', 'Dev', 'Eli', 'Fay', 'Gus', 'Hana'],
    A: ['Amy', 'Ben', 'Cara', 'Dev'],
    B: ['Cara', 'Dev', 'Eli', 'Fay'],
    C: ['Ben', 'Dev', 'Fay', 'Gus']
  };

  VD.Data = { fromRegions, samples, club };
})();
