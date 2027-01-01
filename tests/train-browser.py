"""Run the published Lingua story in an isolated Chromium profile.

Requires Python Playwright with Chromium. Pass a local HTTP site root as
the first argument to test an unpublished build. Only the test profile is
changed. The stage is intentionally offline here to cover the fallback.
"""
import sys
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

BASE = 'https://dimas-40.github.io/lfai-gamebook/'
ROOT = sys.argv[1].rstrip('/') + '/' if len(sys.argv) > 1 else BASE


def exercise(page):
    errors, writes = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda req: writes.append(req.method) if req.method != 'GET' else None)
    page.route('**/lfai-webgl/stage/**', lambda route: route.abort())
    page.goto(ROOT, wait_until='domcontentloaded')
    page.click('#premiere')
    page.wait_for_selector('[data-choice]')
    assert page.url == urljoin(ROOT, 'lingua/train/')
    for width in (320, 360, 390, 412, 720, 980, 1280, 390):
        page.set_viewport_size({'width': width, 'height': 844})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width

    # Decode the whole English cast, including routes the UI does not visit.
    count = page.evaluate("""async () => {
        const {recordings} = await import('./script.js');
        const context = new OfflineAudioContext(1, 1, 24000);
        const keys = Object.keys(recordings());
        for (const key of keys) {
            const response = await fetch('./train-voice/' + key + '.mp3');
            const sound = await context.decodeAudioData(await response.arrayBuffer());
            if (!response.ok || sound.duration < .4 ||
                !sound.getChannelData(0).some(s => Math.abs(s) > .03)) throw Error(key);
        }
        return keys.length;
    }""")
    assert count == 21

    def choose(option):
        page.click(f'[data-choice="{option}"]')

    def solve():
        for part in range(3):
            page.click(f'[data-part="{part}"]')
        page.click('#advance')

    choose(1)
    page.click('[data-part="2"]')
    solve()
    page.click('header nav a:first-child')
    page.wait_for_selector('#premiere:has-text("2장")')
    page.click('#premiere')
    page.wait_for_selector('[data-choice]')
    assert 'latte' in page.inner_text('#call')
    for option in [0, 0, 1, 0]:
        choose(option)
        solve()
    assert '첫 춤' in page.inner_text('#name')
    assert '1개' in page.inner_text('#retry')
    page.click('#retry')
    solve()
    assert '다섯' in page.inner_text('#retry')
    assert page.inner_text('#time') == '20:57'

    for route, title in [([1, 1, 0, 0, 1], '비가 그치는 아침'), ([0, 0, 1, 1, 0], '창 너머의 인사')]:
        page.click('#alternate')
        for option in route:
            choose(option)
            solve()
        assert page.inner_text('#name') == title
    assert '3 / 3' in page.inner_text('#chapter')
    page.click('#personal summary')
    assert 'Could I have' in page.input_value('#prompt')
    page.click('#inspired')
    page.wait_for_selector('#premiere:has-text("결말과 복습")')
    assert page.inner_text('#no') == '02'
    assert not errors, errors
    assert not writes, writes
    print('PASS · 7 widths + return · 21 decoded voices · 3 endings · resume · review · AI script · volume 02')


if __name__ == '__main__':
    with sync_playwright() as browser_api:
        browser = browser_api.chromium.launch(args=['--disable-gpu', '--disable-software-rasterizer'])
        try:
            exercise(browser.new_page(is_mobile=True, has_touch=True, reduced_motion='reduce'))
        finally:
            browser.close()
