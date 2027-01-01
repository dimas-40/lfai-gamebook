"""Isolated touch browser check. Pass an optional URL for the public release."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urljoin
import sys
from playwright.sync_api import sync_playwright


def exercise(page, root):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 and '/stage/' not in r.url else None)
    page.route('**/lfai-webgl/stage/**', lambda route: route.abort())
    page.add_init_script("""if (window.top === window && location.protocol.startsWith('http')) localStorage.setItem('lfai.ghost.narrator','off')""")
    page.set_default_timeout(20000)
    page.goto(root, wait_until='domcontentloaded')
    page.wait_for_selector('[data-key="go"][aria-pressed="true"]')
    assert page.locator('#start').get_attribute('href') == 'lesson/pair.html?auto=1'
    assert page.locator('#goPaths a').evaluate_all('nodes=>nodes.map(n=>n.getAttribute("href"))') == [
        'lesson/#go', 'lesson/pair.html', 'go.html']
    for width in (320, 360, 390, 753, 980, 1204, 1440, 390):
        page.set_viewport_size(dict(width=width, height=844))
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
        assert page.locator('#start').bounding_box()['y'] < 844, width
    page.tap('[data-key="singer"]')
    assert page.is_hidden('#goPaths')
    page.tap('[data-key="go"]')
    page.tap('#start')
    page.wait_for_selector('#local[aria-pressed=true]')
    assert page.locator('.cell').count() == 361
    page.tap('[data-coord=D4]')
    page.tap('#commit')
    page.wait_for_selector('.cell.white')
    assert page.locator('.cell.black').count() == page.locator('.cell.white').count() == 1
    assert page.locator('#notes li').count() == 2
    with page.expect_download() as capture:
        page.tap('#export')
    record = capture.value.path().read_text()
    assert 'SZ[19]' in record and ';B[dp]' in record and ';W[' in record, record[:150]
    page.tap('#undo')
    assert not page.locator('.cell.white,.cell.black').count()
    page.tap('#personal')
    page.tap('[data-coord=Q16]')
    page.tap('#commit')
    page.wait_for_selector('#exchange')
    assert page.locator('#prompt').input_value()
    print('PASS home, 19x19, D4, white response, 2 notes, SGF, undo, manual turn')
    for path in ['vocal/','sketch/','lingoa/spelling.html','lingua/','lingua/live.html','lingua/phonics.html']:
        page.goto(urljoin(root,path),wait_until='load')
        assert page.evaluate("""[...document.styleSheets].some(s=>s.href?.endsWith('/assets/ghost/practice.css') && s.cssRules.length>0)"""),path
    assert not errors, errors
    print('PASS shared styling on all six practice pages')


if __name__ == '__main__':
    server = None
    if len(sys.argv) > 1:
        root = sys.argv[1].rstrip('/')+'/'
    else:
        handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parents[1]))
        server = ThreadingHTTPServer(('127.0.0.1',0),handler)
        Thread(target=server.serve_forever,daemon=True).start()
        root = 'http://127.0.0.1:%s/' % server.server_port
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=['--disable-gpu','--disable-software-rasterizer'])
            try:
                exercise(browser.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True,reduced_motion='reduce'),root)
            finally:
                browser.close()
    finally:
        if server:
            server.shutdown()
            server.server_close()
