"""The share of the resort skied. python3 test_pct.py FOLDER; pictures in /tmp/pc_*.png"""
import sys, threading, functools, http.server
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=sys.argv[1])); threading.Thread(target=S.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{S.server_port}/isola-2000-map/'; bad = 0
def ok(c, t):
    global bad; bad += not c; print('  ', 'ok  ' if c else 'FAIL', t, flush=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for k, r in enumerate(['isola', 'auron', 'colmiane', 'valberg', 'tignes', 'flachau', 'old']):
        mob = k % 2 == 0; c = b.new_context(viewport={'width': 400, 'height': 840} if mob else {'width': 1300, 'height': 820}, has_touch=mob, is_mobile=mob, service_workers='block'); g = c.new_page(); g.on('pageerror', lambda e: ok(False, 'PAGE ERROR ' + str(e)[:300]))
        g.route('**/*', lambda q: q.continue_() if '127.0.0.1' in q.request.url or 'cdn' in q.request.url else q.abort()); u = U.replace('isola-2000-map', 'tignes-val-disere-map') if r == 'old' else U + ('' if r == 'isola' else r + '/'); key = ('tignes' if r == 'old' else r) + '-done'
        def start(): g.goto(u); g.wait_for_function('window.__map', timeout=90000); g.evaluate('window.__hold=true')
        def tick(n): g.evaluate("([k,n])=>localStorage.setItem(k,JSON.stringify(Object.fromEntries(__map.pistes.slice(0,n).map(o=>[o.n,'2026-12-30']))))", [key, n]); start(); return g.inner_text('#pct').replace('\n', ' ')
        start(); print('##', r); ok(g.evaluate("document.querySelector('aside').scrollTop") == 0, 'the panel opens at the top'); T = g.evaluate('__map.pistes.length'); t = g.inner_text('#pct'); ok(t.startswith('0%') and f'0 of {T}' in t, 'none')
        t = tick(1); ok(t.startswith(f'{max(1, round(100 / T))}%'), t); n = T * 2 // 3; t = tick(n); ok(t.startswith(f'{int(n / T * 100 + .5)}%') and f'{n} of {T}' in t, t); t = tick(T - 1); ok(t.startswith(f'{min(99, int((T - 1) / T * 100 + .5))}%'), t); t = tick(T); ok(t.startswith('100%') and 'Bravo' in t, t)
        tick(n); g.click('#pct'); ok(not mob or g.evaluate("(()=>{const a=document.querySelector('#tabs').getBoundingClientRect().top-document.querySelector('aside').getBoundingClientRect().top;return a<60})()"), 'a tap scrolls to the list'); ok(g.get_attribute('[data-t=Pistes]', 'aria-current') is not None or g.locator('.pcs').count() == 1, 'opens the list'); L = g.locator('.pcs small').all_inner_texts(); ok(sum(int(q.split(', ')[1].split()[0]) for q in L) == n and sum(int(q.split()[-1]) for q in L) == T, ' | '.join(g.locator('.pcs').inner_text().split('\n')))
        ok(g.evaluate("[...document.querySelectorAll('.pcs small,#pct span')].every(e=>e.scrollWidth<=e.clientWidth+1)"), 'nothing cut off'); g.screenshot(path=f'/tmp/pc_{r}_2.png'); g.evaluate("document.querySelector('aside').scrollTop=0"); g.screenshot(path=f'/tmp/pc_{r}_1.png')
        T2 = g.evaluate("(()=>{const m=__map,items={lift:{},piste:{}};m.bul.old=false;m.pistes.forEach((o,i)=>{if(i%3)o.st=1;else o.st=0});document.querySelector('#left').click();document.querySelector('#left').click();const A=m.pistes.filter(o=>o.st===1),n=A.filter(o=>m.done[o.n]).length;return [n,A.length]})()"); t2 = g.inner_text('#pct').replace('\n', ' '); ok(f'{T2[0]} of {T2[1]}' in t2 and f'{max(1, min(99, int(T2[0] / T2[1] * 100 + .5)))}%' in t2, 'open pistes: ' + t2); g.click('#pct'); ok(f'{T2[0]} of {T2[1]}' in g.inner_text('.tally'), 'and in the list: ' + g.inner_text('.tally').replace('\n', ' ')); g.screenshot(path=f'/tmp/pc_{r}_2.png'); g.evaluate("document.querySelector('aside').scrollTop=0"); g.screenshot(path=f'/tmp/pc_{r}_1.png')
        g.evaluate("__map.bul.old=true;document.querySelector('#left').click();document.querySelector('#left').click()"); ok('waiting' in g.inner_text('#pct'), 'old bulletin: no figure for open pistes')
        b0 = g.inner_text('#pct'); g.evaluate("(()=>{const m=__map,o=m.pistes[m.pistes.length-1];m.pick(o,false);document.querySelector('#did').click()})()"); ok(f'{n + 1} of {T}' in g.inner_text('#pct'), 'a new tick counts at once'); c.close()
    b.close()
print('FAILED' if bad else 'all good', bad); sys.exit(bool(bad))
