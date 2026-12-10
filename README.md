# Venn Diagram Lab – Interactive Set Theory

An offline, interactive learning platform for Venn diagrams, set operations, set laws,
step-by-step proofs, counting formulas, real-life problems and quizzes.
Plain HTML + CSS + vanilla JavaScript (ES6) + SVG. Maths is rendered with a **bundled copy of KaTeX**,
so it works with **no internet connection and no backend**.

## Run it

1. Unzip (see below) and open `Venn-Diagram/index.html` in any modern browser (Chrome, Edge, Firefox, Safari).
2. That's it – double-clicking the file is enough. No server or build step.

```bash
unzip Venn-Diagram.zip -d Venn-Diagram
```

Optional local server: `cd Venn-Diagram && python3 -m http.server 8000`, then visit http://localhost:8000.

## The 10 modules

| # | Module | What you get |
|---|--------|--------------|
| – | Overview | Learning path, animated diagram, symbol cheat sheet |
| 1 | Introduction | Venn diagram, set theory, universal set, subset, element, empty set, complement, why Venn diagrams matter, interactive **notation explorer** |
| 2 | Diagram Types | Single set, two/three disjoint, two/three intersecting – click any region for notation, definition and elements; 8-point anatomy for each |
| 3 | Diagram Components | 13 regions (A, B, C, ∪, ∩, A−B, B−A, A′, (A∪B)′, (A∩B)′, A△B, A∩B∩C, outside all) with definition, notation, visual, explanation, example |
| 4 | Set Operations | Union, intersection, difference, complement, symmetric difference – choose the sets yourself |
| 5 | Set Laws | 17 laws, each with formula, explanation, LHS/RHS diagrams, proof, practical example, ☆ bookmark |
| 6 | Formula Proofs | **Proof Explorer** with Previous / Next: element proofs *and* Venn-diagram proofs (all 2ⁿ regions compared), plus inclusion–exclusion derivations |
| 7 | Cardinality | n(A∪B), n(A∪B∪C), complements, inclusion–exclusion, interactive calculator, worked problems |
| 8 | Playground | 1–3 sets, rename sets, add/remove elements, common elements, universal set, any operation or custom expression, reset |
| 9 | Real-Life Applications | Maths & Physics, multiple subjects, languages, sports, music, survey analysis – with data and step-by-step solutions |
| 10 | Practice & Quiz | Generated questions (regions, operations, counting, formula identification, proofs) with instant feedback, explanations and a final score |

Extras: light/dark theme, responsive layout (phone → desktop), searchable topics (press `/`),
progress tracking and quiz best score in `localStorage`, bookmarks, mark-as-completed, table of contents,
keyboard-accessible diagrams (Tab + Enter), `←` `→` in the proof explorer.

## Project structure

```
Venn-Diagram/
├── index.html
├── css/        style.css (tokens, layout) · components.css · responsive.css
├── js/
│   ├── set-operations.js   math engine: parser, region evaluator, concrete evaluator, cardinality
│   ├── data.js             sample sets and the "school club" running example
│   ├── formulas.js         the 17 laws with proofs, explanations and examples
│   ├── proofs.js           proof step builders (element, Venn, counting)
│   ├── diagrams.js         reusable interactive SVG Venn diagrams (6 layouts)
│   ├── ui.js               DOM helpers, KaTeX rendering, page registry
│   ├── content.js          Overview + Modules 1–4
│   ├── laws-page.js        Module 5          proof-explorer.js   Module 6
│   ├── cardinality.js      Module 7          playground.js       Module 8
│   ├── applications.js     Module 9          quiz.js             Module 10 (+ question generator)
│   ├── navigation.js       router, sidebar, search, progress, theme
│   ├── storage.js          LocalStorage wrapper     i18n.js   translation layer
│   └── app.js
├── vendor/katex/   offline KaTeX (MIT licence included)
├── assets/         icons/ images/
└── tests/          run-tests.js (Node) · smoke.py (browser)
```

## How mathematical accuracy is guaranteed

* Each Venn region is a bit-mask (A = 1, B = 2, C = 4). Every expression is evaluated on all 2ⁿ regions;
  two expressions are equal for **all** sets exactly when they agree on every region (a truth-table proof).
* Diagrams are drawn **from the expression itself**, never hand-shaded.
* Every proof highlight is machine-checked to equal the identity's sides; worked examples are computed, not typed.
* Run the automated checks (157 tests, including 14,000 generated quiz questions):

```bash
node tests/run-tests.js          # needs Node 16+, no packages
python3 tests/smoke.py           # optional: opens every page in Chromium (pip install playwright)
```

## Bengali-ready architecture

All interface text goes through `VD.i18n.t('key')` (`js/i18n.js`). A starter Bengali dictionary is included for the
navigation and buttons; open `index.html?lang=bn` to preview. To translate lessons, move strings from the page
files into dictionaries with `VD.i18n.register('bn', {...})`.

## Customising

* Add a law: append an entry in `js/formulas.js` (`lhs`, `rhs`, `steps`) – diagrams, the proof explorer, search and
  the quiz pick it up automatically, and `tests/run-tests.js` verifies it.
* Colours and spacing: CSS variables at the top of `css/style.css`.

## Credits

Maths rendering: [KaTeX](https://katex.org) (MIT). Everything else is original code.
