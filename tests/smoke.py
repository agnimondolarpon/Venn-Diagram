"""Browser smoke test: opens every page, clicks key controls, reports console errors.
Run:  python3 tests/smoke.py   (needs: pip install playwright && playwright install chromium)"""
import sys, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
shots = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
routes = ['overview','intro','types','components','operations','laws','proofs','cardinality','playground','applications','quiz']
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width':1400,'height':900}, device_scale_factor=1)
    pg.on('console', lambda m: errors.append(('console', m.text)) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errors.append(('pageerror', str(e))))
    pg.goto('file://' + str(root / 'index.html'))
    for r in routes:
        pg.goto('file://' + str(root / 'index.html') + '#/' + r); pg.wait_for_timeout(400)
        n_svg = pg.locator('svg.venn').count(); n_err = pg.locator('.katex-error').count()
        print(f'{r:13} svgs={n_svg:3} katex-errors={n_err} h2={pg.locator("h2").count()}')
        if n_err: print('   ', pg.locator('.katex-error').first.text_content()[:120])
        if shots: pg.screenshot(path=str(shots / f'{r}.png'), full_page=False)
    # interactions
    pg.goto('file://' + str(root / 'index.html') + '#/types'); pg.wait_for_timeout(300)
    pg.locator('.region-g[data-mask="7"]').first.click() if pg.locator('.region-g[data-mask="7"]').count() else None
    pg.locator('button.tab', has_text='Three intersecting').click(); pg.wait_for_timeout(200)
    pg.locator('.region-g[data-mask="7"]').click(); pg.wait_for_timeout(200)
    print('region info:', pg.locator('#types-info h3').text_content())
    pg.goto('file://' + str(root / 'index.html') + '#/proofs/distributive-inter'); pg.wait_for_timeout(300)
    for _ in range(3): pg.locator('#pf-next').click()
    pg.locator('button[data-mode="venn"]').click(); pg.wait_for_timeout(100)
    while not pg.locator('#pf-next').is_disabled(): pg.locator('#pf-next').click()
    print('proof last step:', pg.locator('#pf-step h3').text_content())
    pg.goto('file://' + str(root / 'index.html') + '#/playground'); pg.wait_for_timeout(300)
    pg.fill('.pg-set:nth-child(1) .pg-add input', 'Zed, Yan'); pg.keyboard.press('Enter'); pg.wait_for_timeout(150)
    print('pg result:', pg.locator('#pg-result').text_content()[:90].replace('\n',' '))
    pg.goto('file://' + str(root / 'index.html') + '#/quiz'); pg.wait_for_timeout(300)
    pg.locator('#cat-list button').first.click()
    for i in range(10):
        pg.locator('#q-opts .opt').first.click(); pg.locator('#q-next').click(); pg.wait_for_timeout(60)
    print('quiz result:', pg.locator('.score-ring').text_content())
    pg.locator('#theme-btn').click(); pg.wait_for_timeout(200)
    if shots: pg.screenshot(path=str(shots / 'quiz_dark.png'))
    # mobile
    m = b.new_page(viewport={'width':390,'height':800}, device_scale_factor=2)
    m.goto('file://' + str(root / 'index.html') + '#/types'); m.wait_for_timeout(400)
    ow = m.evaluate('document.documentElement.scrollWidth')
    print('mobile scrollWidth', ow)
    if shots: m.screenshot(path=str(shots / 'mobile_types.png'))
    b.close()
print('ERRORS:', errors if errors else 'none')
