"""Hiding the bulletin box. python3 test_key.py FOLDER; pictures in /tmp/ky_*.png"""
import sys, threading, functools, http.server
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=sys.argv[1])); threading.Thread(target=S.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{S.server_port}/isola-2000-map/'; bad = 0
def ok(c, t):
    global bad; bad += not c; print('  ', 'ok  ' if c else 'FAIL', t, flush=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for mob in (True, False) if len(sys.argv) < 3 else (True,):
        c = b.new_context(viewport={'width': 400, 'height': 840} if mob else {'width': 1300, 'height': 820}, has_touch=mob, is_mobile=mob, service_workers='block'); g = c.new_page(); g.on('pageerror', lambda e: ok(False, 'PAGE ERROR ' + str(e)[:300])); g.route('**/*', lambda q: q.continue_() if '127.0.0.1' in q.request.url or 'cdn' in q.request.url else q.abort())
        for r in ('isola', 'auron', 'colmiane', 'valberg', 'tignes', 'flachau', 'old') if len(sys.argv) < 3 else ('isola', 'tignes'):
            def start(): g.goto(U.replace('isola-2000-map', 'tignes-val-disere-map') if r == 'old' else U + ('' if r == 'isola' else r + '/')); g.wait_for_function('window.__map', timeout=90000); g.evaluate('window.__hold=true')
            draw = lambda: [g.evaluate('__map.frame(performance.now())') for _ in range(3)]; start(); print('##', r, 'phone' if mob else 'desktop')
            if g.get_attribute('#open', 'aria-pressed') != 'true': g.click('#open')
            if r == 'isola': ok(g.is_visible('#key') and not g.is_visible('#keyi'), 'open at first'); draw(); g.screenshot(path=f'/tmp/ky_{mob:d}_1.png'); g.click('#keyx'); draw(); g.screenshot(path=f'/tmp/ky_{mob:d}_2.png')
            ok(not g.is_visible('#key') and g.is_visible('#keyi'), 'hidden, with the i'); start(); g.get_attribute('#open', 'aria-pressed') != 'true' and g.click('#open'); ok(not g.is_visible('#key'), 'still hidden when opened again')
            g.evaluate('__map.pick(__map.pistes[3],false)'); ok(not g.is_visible('#keyi'), 'no i under a card'); g.click('#x'); g.click('#open') if g.is_visible('#open') else None; ok(not g.is_visible('#key'), 'switching a filter does not bring it back'); g.get_attribute('#open', 'aria-pressed') != 'true' and g.click('#open')
            g.click('#keyi'); ok(g.is_visible('#key') and 'live bulletin' in g.inner_text('#key').lower() or r not in ('isola',) and g.is_visible('#key'), 'the i brings it back'); g.click('#keyx')
        c.close()
    b.close()
print('FAILED' if bad else 'all good', bad); sys.exit(bool(bad))
