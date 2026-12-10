/* laws-page.js – Module 5: Mathematical Laws and Formulas */
(function () {
  'use strict';
  const VD = globalThis.VD;
  if (!VD.pages) return;
  const S = VD.Sets, ui = VD.ui, R = String.raw;
  const m = (t) => '$' + t + '$';

  function lawCard(law) {
    const ex = VD.Laws.example(law);
    const n = S.setsNeeded(law.lhs, law.rhs);
    const layout = { 1: 'single', 2: 'inter2', 3: 'inter3' }[n];
    const steps = law.steps.map((s) => '<li><div>' + m(s.tex) + '<span class="why">' + s.why + '</span></div></li>').join('');
    return R`<article class="card law-card flat" id="${law.id}">
      <header><div><h3>${law.name}</h3><span class="badge">Formula</span></div><span class="star-slot" data-star="${law.id}"></span></header>
      ${ui.formula(law.tex)}
      <p>${law.explain}</p>
      <div class="pair">
        <div>${ui.venn(layout, { hl: law.lhs, label: 'Left-hand side' })}<div class="venn-caption">LHS ${m(S.toTex(law.lhs))}</div></div>
        <div class="eq">=</div>
        <div>${ui.venn(layout, { hl: law.rhs, label: 'Right-hand side' })}<div class="venn-caption">RHS ${m(S.toTex(law.rhs))}</div></div>
      </div>
      <details class="proof"><summary>Step-by-step proof</summary><div class="inner">
        <p class="small muted">Take any element <i>x</i>. Every line below is “if and only if” the line before it.</p>
        <ol class="proof-steps">${steps}</ol>
        <p class="small">Hence ${m(law.tex)} ∎ &nbsp; <a href="#/proofs/${law.id}">Open in the Proof Explorer →</a></p></div></details>
      <div class="example-box"><b>Practical example.</b> ${law.story}<br>
        ${ex.sets.map((s) => m(R`${s.v} = ${s.tex}`) + ' <span class="muted">(' + s.label + ')</span>').join(' &nbsp; ')} &nbsp; ${m(R`U = ${ex.universe}`)}<br>
        ${m(R`\text{LHS} = ${ex.lhs.tex} = ${ex.lhs.value}`)}<br>
        ${m(R`\text{RHS} = ${ex.rhs.tex} = ${ex.rhs.value}`)}<br>
        <span class="${ex.equal ? 'ok' : ''}">${ex.equal ? '✓ Both sides give exactly the same set.' : '✗ differ'}</span></div>
    </article>`;
  }

  VD.pages.register({
    id: 'laws', num: 5, title: 'Mathematical Laws and Formulas',
    lead: 'The algebra of sets: seventeen laws, each with its formula, a plain-language explanation, matching Venn diagrams, a proof and a worked example.',
    blurb: 'Identity, domination, idempotent, complement, commutative, associative, distributive, De Morgan.',
    desc: 'laws identity domination idempotent complement commutative associative distributive de morgan set algebra',
    sections: VD.Laws.groups.map((g) => ({ id: 'g-' + g.id, title: g.title, kw: g.blurb })),
    render(root, ctx) {
      root.innerHTML = '<div class="row"><button class="btn btn-sm" id="expand-all" type="button">Expand all proofs</button><span class="small muted">Tap ☆ to bookmark a formula.</span></div>' +
        VD.Laws.groups.map((g) => R`<section class="sec" id="g-${g.id}"><div class="group-head"><h2 id="g-${g.id}-h">${g.title}</h2><p>${g.blurb}</p></div>
          <div class="stack">${VD.Laws.list.filter((l) => l.group === g.id).map(lawCard).join('')}</div></section>`).join('');
      root.querySelectorAll('[data-star]').forEach((slot) => slot.appendChild(ui.starButton(slot.dataset.star)));
      const btn = root.querySelector('#expand-all');
      let open = false;
      btn.addEventListener('click', () => {
        open = !open;
        root.querySelectorAll('details.proof').forEach((d) => { d.open = open; });
        btn.textContent = open ? 'Collapse all proofs' : 'Expand all proofs';
      });
      if (ctx.param && root.querySelector('#' + CSS.escape(ctx.param))) {
        const card = root.querySelector('#' + CSS.escape(ctx.param));
        card.classList.add('flash');
        const d = card.querySelector('details.proof'); if (d) d.open = true;
      }
    }
  });
})();
