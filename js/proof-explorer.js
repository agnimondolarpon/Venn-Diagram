/* proof-explorer.js – Module 6: Formula Proofs and Derivations */
(function () {
  'use strict';
  const VD = globalThis.VD;
  if (!VD.pages) return;
  const S = VD.Sets, ui = VD.ui, P = VD.Proofs, R = String.raw;
  const m = (t) => '$' + t + '$';

  VD.pages.register({
    id: 'proofs', num: 6, title: 'Formula Proofs and Derivations',
    lead: 'Choose an identity and walk through its proof one step at a time. See the element-based algebraic proof, or the Venn-diagram proof that compares all regions.',
    blurb: 'Step-by-step proofs with Previous / Next and highlighted regions.',
    desc: 'proof explorer derivation step by step element proof venn proof de morgan distributive absorption inclusion exclusion',
    sections: [
      { id: 'explorer', title: 'Proof explorer', kw: 'previous next steps' },
      { id: 'method', title: 'How the two proof styles work', kw: 'element venn subset' }
    ],
    render(root, ctx) {
      root.innerHTML = R`
      <section class="sec" id="explorer"><h2 id="explorer-h">Proof explorer</h2>
        <div class="stack">
          <label class="field">Choose an identity<select id="id-select" aria-label="Choose an identity"></select></label>
          <div class="stack">
            <div class="card">
              <div class="row" style="justify-content:space-between"><h3 id="pf-title" style="margin:0"></h3><span id="pf-star"></span></div>
              <div id="pf-formula"></div>
              <div class="row"><div class="seg" id="pf-mode" role="group" aria-label="Proof style">
                <button type="button" data-mode="element" class="is-active">Element proof</button>
                <button type="button" data-mode="venn">Venn diagram proof</button></div>
                <span class="small muted" id="pf-hint"></span></div>
              <div class="dots" id="pf-dots"></div>
              <div class="split even">
                <div class="card step-card flat" id="pf-step" aria-live="polite"></div>
                <div class="panel" id="pf-diagrams"></div>
              </div>
              <div class="stepper-nav">
                <button class="btn" id="pf-prev" type="button">← Previous</button>
                <span class="muted small" id="pf-count" style="align-self:center"></span>
                <button class="btn btn-primary" id="pf-next" type="button">Next →</button>
              </div>
            </div>
          </div>
        </div></section>
      <section class="sec" id="method"><h2 id="method-h">How the two proof styles work</h2>
        <div class="cards">
          <div class="card"><h3>Element proof</h3><p>Pick an arbitrary element ${m('x')} and show ${m(R`x \in \text{LHS} \iff x \in \text{RHS}`)}. Every line is an “if and only if”, so we prove ${m(R`\text{LHS} \subseteq \text{RHS}`)} and ${m(R`\text{RHS} \subseteq \text{LHS}`)} at once.</p></div>
          <div class="card"><h3>Venn diagram proof</h3><p>A diagram with all ${m('2^n')} regions gives every possible element a place. If both sides shade exactly the same regions, they hold the same elements for <i>any</i> sets – this is a complete proof, not just an example.</p></div>
          <div class="card"><h3>What a Venn diagram cannot do</h3><p>A diagram that leaves out a region (for instance, drawing two circles that do not overlap) proves nothing. That is why every diagram here shows all regions.</p></div>
        </div></section>`;

      const $ = (s) => root.querySelector(s);
      let item = P.byId[ctx.param] || P.byId['demorgan-union'];
      let mode = 'element', steps = [], k = 0, dias = [];

      // identity chooser (grouped dropdown)
      const list = $('#id-select');
      P.groups.forEach((g) => {
        const its = P.all.filter((x) => x.group === g.id);
        if (!its.length) return;
        const og = ui.el('optgroup', { label: g.title });
        its.forEach((it) => og.appendChild(ui.el('option', { value: it.id, text: it.name + '   —   ' + it.plain })));
        list.appendChild(og);
      });
      list.addEventListener('change', () => choose(P.byId[list.value]));

      function choose(it) {
        item = it; mode = 'element'; k = 0;
        list.value = it.id;
        const counting = it.kind === 'counting';
        $('#pf-mode').hidden = counting;
        $('#pf-hint').textContent = counting ? 'Counting proof – each step names the regions it uses.' : '';
        $('#pf-title').textContent = it.name;
        const star = $('#pf-star'); star.innerHTML = ''; star.appendChild(ui.starButton(it.id));
        $('#pf-formula').innerHTML = ui.formula(it.tex);
        $('#pf-mode').querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === 'element'));
        rebuild();
      }
      function rebuild() {
        steps = P.buildSteps(item, mode); k = 0; draw();
      }

      function draw() {
        const st = steps[k], n = P.nFor(item), layout = P.layoutFor(item);
        const dots = $('#pf-dots'); dots.innerHTML = '';
        steps.forEach((_, i) => {
          const d = ui.el('button', { type: 'button', 'aria-label': 'Go to step ' + (i + 1), class: i < k ? 'is-done' : i === k ? 'is-now' : '' });
          d.addEventListener('click', () => { k = i; draw(); });
          dots.appendChild(d);
        });
        let body = '<h3><span class="step-no">' + (k + 1) + ' / ' + steps.length + '</span>' + st.title + '</h3>' + ui.formula(st.tex) + '<p>' + st.text + '</p>';
        if (st.kind === 'table') {
          body += '<div class="table-wrap"><table class="tbl"><thead><tr><th>Region</th><th>In LHS?</th><th>In RHS?</th><th>Same?</th></tr></thead><tbody>' +
            P.table(item).map((r) => '<tr class="is-match"><td>' + r.name + '</td><td class="' + (r.lhs ? 'yes' : 'no') + '">' + (r.lhs ? '✓ yes' : '✗ no') + '</td><td class="' + (r.rhs ? 'yes' : 'no') + '">' + (r.rhs ? '✓ yes' : '✗ no') + '</td><td class="yes">' + (r.lhs === r.rhs ? '✓' : '✗') + '</td></tr>').join('') + '</tbody></table></div>';
        }
        $('#pf-step').innerHTML = body;
        ui.renderMath($('#pf-step'));

        const two = st.hl.length === 2;
        const box = $('#pf-diagrams');
        box.innerHTML = '<div class="two-diagrams ' + (two ? '' : 'one') + '"></div>';
        const wrap = box.firstChild;
        dias = [];
        const labels = two ? (st.kind === 'end' || st.kind === 'table' ? ['LHS', 'RHS'] : ['Set', 'Piece']) : [''];
        (two ? st.hl : [st.hl[0]]).forEach((expr, i) => {
          const cell = ui.el('div', null, ui.el('div', { class: 'tag', text: labels[i] || '' }), ui.el('div', { class: 'venn-host' }));
          wrap.appendChild(cell);
          dias.push(VD.Diagram.create(cell.lastChild, {
            layout: layout, highlight: expr ? S.regionsOf(expr, n) : [], ariaLabel: 'Venn diagram for step ' + (k + 1)
          }));
        });
        box.appendChild(ui.el('div', { class: 'venn-caption', html: st.hl.length ? 'Shaded: ' + st.hl.map((e) => ui.tex(S.toTex(e))).join(' &nbsp;|&nbsp; ') : 'Nothing shaded yet' }));

        $('#pf-count').textContent = 'Step ' + (k + 1) + ' of ' + steps.length;
        $('#pf-prev').disabled = k === 0;
        $('#pf-next').disabled = k === steps.length - 1;
      }

      $('#pf-prev').addEventListener('click', () => { if (k > 0) { k--; draw(); } });
      $('#pf-next').addEventListener('click', () => { if (k < steps.length - 1) { k++; draw(); } });
      $('#pf-mode').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        mode = b.dataset.mode;
        $('#pf-mode').querySelectorAll('button').forEach((x) => x.classList.toggle('is-active', x === b));
        rebuild();
      });
      const keyNav = (e) => {
        if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
        if (e.key === 'ArrowRight') $('#pf-next').click(); else if (e.key === 'ArrowLeft') $('#pf-prev').click();
      };
      document.addEventListener('keydown', keyNav);
      choose(item);
      return () => document.removeEventListener('keydown', keyNav);
    }
  });
})();
