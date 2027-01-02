"""Playing the forecast. python3 test_play.py FOLDER; pictures in /tmp/pl_*.png"""
import sys, threading, functools, http.server
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=sys.argv[1])); threading.Thread(target=S.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{S.server_port}/isola-2000-map/'; bad = 0
def ok(c, t):
    global bad; bad += not c; print('  ', 'ok  ' if c else 'FAIL', t, flush=True)
# clear until +3 h, then clouds, snow from +5 h to +8 h
WX = """()=>{const m=__map,now=window.__now,e=m.lifts.flatMap(l=>[m.alt(l.p[0],l.p[1]),m.alt(l.p[l.p.length-2],l.p[l.p.length-1])]),a=Math.min(...e),b=Math.max(...e),z=[a,(a+b)/2,b],f=h=>z.map((q,i)=>{const p=h>=5&&h<=8?1.5:0;return {n:['Bottom','Middle','Top'][i],z:q,t:2-h*.5-(q-z[1])*.0065,h:p?95:60,p,code:p?73:1,low:h<3?0:h<5?.6:p?1:.3,mid:p?1:0,high:.1,vis:p?3000:30000,wind:10+h,dir:240,gust:18+h}});const j={at:now,lv:f(0),hr:[]};for(let h=-49;h<=15;h++)j.hr.push({at:Math.floor(now/36e5)*36e5+h*36e5,lv:f(h)});m.setWx(j)}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for k, r in enumerate(['isola', 'auron', 'colmiane', 'valberg', 'tignes', 'flachau', 'old']):
        mob = k % 2 == 0; c = b.new_context(viewport={'width': 400, 'height': 840} if mob else {'width': 1300, 'height': 820}, has_touch=mob, is_mobile=mob, service_workers='block', timezone_id='Europe/Paris'); g = c.new_page(); g.on('pageerror', lambda e: ok(False, 'PAGE ERROR ' + str(e)[:300])); g.add_init_script("window.__now=Date.parse('2027-01-02T09:00:00Z')")
        g.route('**/*', lambda q: q.continue_() if '127.0.0.1' in q.request.url or 'cdn' in q.request.url else q.abort()); g.goto(U.replace('isola-2000-map', 'tignes-val-disere-map') if r == 'old' else U + ('' if r == 'isola' else r + '/')); g.wait_for_function('window.__map', timeout=90000); g.evaluate('window.__hold=true'); print('##', r, 'phone' if mob else 'desktop')
        draw = lambda: [g.evaluate('__map.frame(performance.now())') for _ in range(3)]
        ok(g.evaluate("(()=>{const q=i=>document.querySelector(i).getBoundingClientRect(),a=q('#tp'),s=q('.tw'),n=q('#tn'),l=q('#tl'),t=q('#tt b');return t.right<=a.left+1&&a.right<=s.left+2&&s.right<=n.left+2&&n.right<=l.right&&s.width>120})()"), 'the button fits beside the slider')
        g.click('#tp'); g.wait_for_timeout(1500); t = g.inner_text('#wcap'); ok('Sun and shade only' in t, 'without a forecast: ' + t.replace('\n', ' / ')); g.click('#tp'); ok(g.evaluate('!__map.playing') and not g.is_visible('#wcap'), 'pauses'); g.click('#tn'); ok(g.evaluate('__map.off') == 0, 'Now goes back to live')
        g.evaluate(WX); g.click('#tp'); seen = []; snow = None; n0 = None
        for i in range(140):
            g.wait_for_timeout(250); s = g.evaluate("({off:__map.off,p:!!__map.playing,t:document.querySelector('#wcap').innerText,c:__map.AIR.cloud,z:__map.wq&&__map.wq.lv[1].t})"); seen.append(s)
            if not snow and 'snow' in s['t'].lower() and s['off'] > 330: snow = s; draw(); g.screenshot(path=f'/tmp/pl_{r}.png')
            if not s['p']: break
        O = [s['off'] for s in seen]; ok(O == sorted(O) and O[-1] == 720 and not seen[-1]['p'], f'plays to +12 h in about {len(O) / 4:.0f} s on this machine, {len(set(O))} different moments seen, then stops'); ok(bool(snow), 'snow comes: ' + (snow or {'t': ''})['t'].replace('\n', ' / ')); C = [s['c'] for s in seen if s['p']]; ok(max(C) > .9 and min(C) < .2 and len({round(q, 2) for q in C}) > 4, f'clouds change little by little, {min(C):.2f} to {max(C):.2f}')
        g.click('#tp'); g.wait_for_timeout(700); o = g.evaluate('__map.off'); ok(0 <= o < 300 and g.evaluate('!!__map.playing'), 'starts again from now'); g.evaluate("(()=>{const e=document.querySelector('#tr');e.value=-300;e.dispatchEvent(new Event('input'))})()"); g.wait_for_timeout(300); ok(g.evaluate('!__map.playing&&__map.off===-300'), 'moving the slider stops it'); g.click('#tp'); g.wait_for_timeout(1200); ok(-300 < g.evaluate('__map.off') < 300, 'plays on from there')
        g.evaluate('__map.pick(__map.pistes[2],false)'); g.wait_for_timeout(900); ok(g.evaluate('!!__map.playing'), 'a piste card can be open while it plays'); g.click('#tn'); ok(g.evaluate('!__map.playing&&__map.off===0'), 'Now stops it'); c.close()
    b.close()
print('FAILED' if bad else 'all good', bad); sys.exit(bool(bad))
