/* ==========================================================================
   set-operations.js  –  the mathematical engine (no DOM access)
   --------------------------------------------------------------------------
   Two independent evaluators are provided so that results can cross-check:
     1. Region evaluator : an expression is evaluated on the 2^n Venn regions
        (a region is a bit-mask: bit0 = in A, bit1 = in B, bit2 = in C).
        Two expressions are equal as sets for ALL sets iff they agree on every
        region – this is exactly the truth-table / "Venn diagram" proof.
     2. Concrete evaluator : evaluates an expression on real JavaScript Sets.
   ========================================================================== */
(function () {
  'use strict';
  const VD = (globalThis.VD = globalThis.VD || {});

  const VARS = ['A', 'B', 'C'];
  const VARBIT = { A: 1, B: 2, C: 4 };
  const BIN = { '∪': 'union', '∩': 'inter', '−': 'diff', '△': 'sym' };
  const BINSYM = { union: '∪', inter: '∩', diff: '−', sym: '△' };

  /* ------------------------------ Parser -------------------------------- */
  function parseError(msg, pos) {
    const e = new Error(msg);
    e.name = 'ParseError';
    e.pos = pos;
    return e;
  }

  function tokenize(src) {
    const s = String(src)
      .replace(/[−–—\-\\]/g, '−')
      .replace(/[Δ∆⊕]/g, '△')
      .replace(/[’‘`′]/g, "'")
      .replace(/ᶜ/g, "'");
    const toks = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '(' || ch === ')') { toks.push({ k: ch, p: i }); i++; continue; }
      if (BIN[ch]) { toks.push({ k: 'op', v: BIN[ch], p: i }); i++; continue; }
      if (ch === "'") { toks.push({ k: 'not', p: i }); i++; continue; }
      if (ch === '∅') { toks.push({ k: 'E', p: i }); i++; continue; }
      const m = /^[\p{L}\p{N}_]+/u.exec(s.slice(i));
      if (m) { toks.push({ k: 'id', v: m[0], p: i }); i += m[0].length; continue; }
      throw parseError('Unexpected symbol "' + ch + '"', i);
    }
    return toks;
  }

  function resolveId(name, aliases) {
    if (aliases && Object.prototype.hasOwnProperty.call(aliases, name)) {
      const v = aliases[name];
      return v === 'U' ? { t: 'U' } : { t: 'var', n: v };
    }
    if (name === 'U') return { t: 'U' };
    if (!aliases && VARBIT[name]) return { t: 'var', n: name };
    return null;
  }

  /* Grammar (∩ binds tighter than ∪, −, △; mixing the latter needs brackets)
       expr   := term ( (∪|−|△) term )*
       term   := factor ( ∩ factor )*
       factor := atom ( ' )*
       atom   := name | ∅ | ( expr )                                          */
  function parse(src, aliases) {
    const toks = tokenize(src);
    if (!toks.length) throw parseError('Type an expression first', 0);
    let pos = 0;
    const peek = () => toks[pos];
    const next = () => toks[pos++];

    function atom() {
      const t = next();
      if (!t) throw parseError('The expression ended unexpectedly', String(src).length);
      if (t.k === '(') {
        const e = expr();
        const c = next();
        if (!c || c.k !== ')') throw parseError('Missing closing bracket', t.p);
        e.paren = true;
        return e;
      }
      if (t.k === 'E') return { t: 'E' };
      if (t.k === 'id') {
        const v = resolveId(t.v, aliases);
        if (!v) throw parseError('Unknown set "' + t.v + '"', t.p);
        return v;
      }
      throw parseError('Unexpected "' + (t.k === 'op' ? BINSYM[t.v] : t.k === 'not' ? "'" : t.k) + '"', t.p);
    }
    function factor() {
      let a = atom();
      while (peek() && peek().k === 'not') { next(); a = { t: 'not', a }; }
      return a;
    }
    function term() {
      let l = factor();
      while (peek() && peek().k === 'op' && peek().v === 'inter') {
        next();
        l = { t: 'bin', op: 'inter', l, r: factor() };
      }
      return l;
    }
    function expr() {
      let l = term();
      let first = null;
      while (peek() && peek().k === 'op' && peek().v !== 'inter') {
        const o = next();
        if (first && first !== o.v) throw parseError('Use brackets when mixing ∪, − and △', o.p);
        first = o.v;
        l = { t: 'bin', op: o.v, l, r: term() };
      }
      return l;
    }
    const e = expr();
    if (pos < toks.length) {
      const t = toks[pos];
      throw parseError('Unexpected "' + (t.k === 'id' ? t.v : t.k === 'op' ? BINSYM[t.v] : t.k) + '"', t.p);
    }
    return e;
  }

  const ast = (x, aliases) => (typeof x === 'string' ? parse(x, aliases) : x);

  /* ------------------------------ Printing ------------------------------ */
  function texName(n) {
    if (n.length === 1) return n;
    const esc = n.replace(/[\\{}$&#_%^~]/g, (c) => ({
      '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', $: '\\$', '&': '\\&', '#': '\\#',
      _: '\\_', '%': '\\%', '^': '\\^{}', '~': '\\~{}'
    }[c]));
    return '\\text{' + esc + '}';
  }

  function print(node, mode, names) {
    const T = mode === 'tex';
    const OPS = T
      ? { union: '\\cup', inter: '\\cap', diff: '-', sym: '\\triangle' }
      : BINSYM;
    function nm(v) {
      const label = names && names[v] ? names[v] : v;
      return T ? texName(label) : label;
    }
    function child(c, parent) {
      const s = go(c);
      if (c.t !== 'bin') return s;
      if (parent.t === 'not') return '(' + s + ')';
      const needs = c.paren || c.op !== parent.op;
      return needs ? '(' + s + ')' : s;
    }
    function go(n) {
      switch (n.t) {
        case 'var': return nm(n.n);
        case 'U': return 'U';
        case 'E': return T ? '\\varnothing' : '∅';
        case 'not': {
          if (n.a.t === 'not') return '(' + go(n.a) + ")'";
          return child(n.a, n) + "'";
        }
        case 'bin': return child(n.l, n) + ' ' + OPS[n.op] + ' ' + child(n.r, n);
        default: throw new Error('bad node');
      }
    }
    return go(node);
  }
  const toTex = (x, names) => print(ast(x), 'tex', names);
  const toText = (x, names) => print(ast(x), 'text', names);

  /* ------------------------ Region (Venn) evaluator --------------------- */
  function evalMask(n, m) {
    switch (n.t) {
      case 'var': return !!(m & VARBIT[n.n]);
      case 'U': return true;
      case 'E': return false;
      case 'not': return !evalMask(n.a, m);
      case 'bin': {
        const l = evalMask(n.l, m), r = evalMask(n.r, m);
        if (n.op === 'union') return l || r;
        if (n.op === 'inter') return l && r;
        if (n.op === 'diff') return l && !r;
        return l !== r; // symmetric difference
      }
      default: throw new Error('bad node');
    }
  }

  /** Region masks (0 … 2^n-1) that belong to the expression. */
  function regionsOf(x, n = 3) {
    const a = ast(x);
    const out = [];
    for (let m = 0; m < 1 << n; m++) if (evalMask(a, m)) out.push(m);
    return out;
  }

  function varsIn(x) {
    const seen = new Set();
    (function walk(n) {
      if (n.t === 'var') seen.add(n.n);
      else if (n.t === 'not') walk(n.a);
      else if (n.t === 'bin') { walk(n.l); walk(n.r); }
    })(ast(x));
    return VARS.filter((v) => seen.has(v));
  }

  /** Number of sets a diagram needs to show this expression (1, 2 or 3). */
  function setsNeeded(...xs) {
    let k = 1;
    xs.forEach((x) => varsIn(x).forEach((v) => { k = Math.max(k, VARS.indexOf(v) + 1); }));
    return k;
  }

  /** True when both expressions describe the same set for EVERY choice of sets. */
  function equivalent(a, b, n = 3) {
    const ra = regionsOf(a, n).join(), rb = regionsOf(b, n).join();
    return ra === rb;
  }

  /** Plain-English name of one Venn region (mask) in an n-set diagram. */
  function regionName(n, mask) {
    if (mask === 0) return n === 1 ? 'outside A' : n === 2 ? 'outside both sets' : 'outside all three sets';
    const inn = VARS.slice(0, n).filter((v, i) => mask & (1 << i));
    if (inn.length === n) return n === 1 ? 'inside A' : n === 2 ? 'A and B' : 'A, B and C (all three)';
    if (inn.length === 1) return inn[0] + ' only';
    return inn.join(' and ') + ' only';
  }

  /** Non-leaf sub-expressions, post-order, unique – used for step-by-step Venn proofs. */
  function subExpressions(x) {
    const seen = new Set(), out = [];
    (function walk(n) {
      if (n.t === 'not') walk(n.a);
      else if (n.t === 'bin') { walk(n.l); walk(n.r); }
      else return;
      const key = print(n, 'text');
      if (!seen.has(key)) { seen.add(key); out.push({ node: n, text: key, tex: print(n, 'tex') }); }
    })(ast(x));
    return out;
  }

  /* ------------------------- Concrete evaluator ------------------------- */
  const toSet = (x) => (x instanceof Set ? x : new Set(x || []));
  const union = (a, b) => new Set([...toSet(a), ...toSet(b)]);
  const inter = (a, b) => { const B = toSet(b); return new Set([...toSet(a)].filter((x) => B.has(x))); };
  const diff = (a, b) => { const B = toSet(b); return new Set([...toSet(a)].filter((x) => !B.has(x))); };
  const sym = (a, b) => union(diff(a, b), diff(b, a));
  const comp = (U, a) => diff(U, a);
  const isSubset = (a, b) => { const B = toSet(b); return [...toSet(a)].every((x) => B.has(x)); };
  const equalSets = (a, b) => toSet(a).size === toSet(b).size && isSubset(a, b);

  function evalSets(x, env, U) {
    const Uset = toSet(U);
    function ev(n) {
      switch (n.t) {
        case 'var': return new Set(toSet(env[n.n]));
        case 'U': return new Set(Uset);
        case 'E': return new Set();
        case 'not': return comp(Uset, ev(n.a));
        case 'bin': {
          const l = ev(n.l), r = ev(n.r);
          return { union, inter, diff, sym }[n.op](l, r);
        }
        default: throw new Error('bad node');
      }
    }
    return ev(ast(x));
  }

  function sortElems(arr) {
    const a = [...arr];
    const allNum = a.every((v) => typeof v === 'number' || (v !== '' && !isNaN(Number(v))));
    return allNum ? a.sort((p, q) => Number(p) - Number(q))
      : a.sort((p, q) => String(p).localeCompare(String(q), undefined, { numeric: true }));
  }

  const fmtSet = (s) => { const a = sortElems(toSet(s)); return a.length ? '{' + a.join(', ') + '}' : '∅'; };
  function texElem(e) {
    return typeof e === 'number' || (e !== '' && !isNaN(Number(e))) ? String(e)
      : '\\text{' + String(e).replace(/[\\{}$&#_%^~]/g, (c) => '\\' + (c === '\\' ? 'textbackslash{}' : c)) + '}';
  }
  const fmtSetTex = (s) => {
    const a = sortElems(toSet(s));
    return a.length ? '\\{' + a.map(texElem).join(', ') + '\\}' : '\\varnothing';
  };

  /** Which Venn region (bit-mask) does element x live in? */
  function membershipMask(x, env, n) {
    let m = 0;
    for (let i = 0; i < n; i++) if (env[VARS[i]] && toSet(env[VARS[i]]).has(x)) m |= 1 << i;
    return m;
  }
  /** mask → sorted list of elements of U that are in exactly that region. */
  function regionMap(env, U, n) {
    const out = {};
    for (let m = 0; m < 1 << n; m++) out[m] = [];
    toSet(U).forEach((x) => out[membershipMask(x, env, n)].push(x));
    for (const m in out) out[m] = sortElems(out[m]);
    return out;
  }

  /* ------------------------------ Cardinality --------------------------- */
  const card = {
    n: (s) => toSet(s).size,
    union2: (a, b, ab) => a + b - ab,
    union3: (a, b, c, ab, bc, ca, abc) => a + b + c - ab - bc - ca + abc,
    intersection2: (a, b, aUb) => a + b - aUb,
    complement: (u, a) => u - a,
    diff: (a, ab) => a - ab,
    /** General inclusion–exclusion. size(subsetMask) = |∩ of the chosen sets|. */
    inclusionExclusion(k, size) {
      let total = 0;
      for (let s = 1; s < 1 << k; s++) {
        let bits = 0;
        for (let i = 0; i < k; i++) if (s & (1 << i)) bits++;
        total += (bits % 2 ? 1 : -1) * size(s);
      }
      return total;
    },
    /** Totals → exact count in each of the 2^n Venn regions. */
    regionsFromTotals(t, n) {
      const r = {};
      if (n === 1) { r[1] = t.A; r[0] = t.U - t.A; return r; }
      if (n === 2) {
        r[3] = t.AB; r[1] = t.A - t.AB; r[2] = t.B - t.AB;
        r[0] = t.U - r[1] - r[2] - r[3];
        return r;
      }
      r[7] = t.ABC;
      r[3] = t.AB - t.ABC; r[5] = t.CA - t.ABC; r[6] = t.BC - t.ABC;
      r[1] = t.A - t.AB - t.CA + t.ABC;
      r[2] = t.B - t.AB - t.BC + t.ABC;
      r[4] = t.C - t.BC - t.CA + t.ABC;
      r[0] = t.U - (r[1] + r[2] + r[3] + r[4] + r[5] + r[6] + r[7]);
      return r;
    },
    /** Region counts → totals (inverse of the above). */
    totalsFromRegions(r, n) {
      const g = (m) => r[m] || 0;
      const sumWhere = (pred) => { let s = 0; for (let m = 0; m < 1 << n; m++) if (pred(m)) s += g(m); return s; };
      const t = { U: sumWhere(() => true) };
      t.A = sumWhere((m) => m & 1);
      if (n >= 2) { t.B = sumWhere((m) => m & 2); t.AB = sumWhere((m) => (m & 3) === 3); }
      if (n >= 3) {
        t.C = sumWhere((m) => m & 4);
        t.BC = sumWhere((m) => (m & 6) === 6);
        t.CA = sumWhere((m) => (m & 5) === 5);
        t.ABC = sumWhere((m) => m === 7);
      }
      return t;
    }
  };

  VD.Sets = {
    VARS, VARBIT, parse, toTex, toText, print, evalMask, regionsOf, varsIn, setsNeeded,
    equivalent, subExpressions, regionName, union, inter, diff, sym, comp, isSubset, equalSets,
    evalSets, sortElems, fmtSet, fmtSetTex, texElem, texName, membershipMask, regionMap, card
  };
})();
