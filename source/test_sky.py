"""Sun, shade, weather and the time slider. python3 test_sky.py FOLDER; pictures in /tmp/sk_*.png
Compares the sun with NREL's solar position algorithm (values below) and the shade with a slow walk towards the sun written separately in numpy."""
import sys, os, re, json, math, threading, functools, http.server, datetime as dt, numpy as np
from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/data'); from wide import rows
REF = {
    'isola': [('2026-12-30T08:30', 137.748, 10.618), ('2027-02-15T13:00', 201.248, 30.695), ('2027-04-10T16:30', 264.830, 16.818)],
    'tignes': [('2026-12-30T08:30', 137.757, 9.592), ('2027-02-15T13:00', 200.788, 29.554), ('2027-04-10T16:30', 264.318, 16.825)],
    'flachau': [('2026-12-30T08:30', 143.166, 10.936), ('2027-02-15T13:00', 207.080, 26.082), ('2027-04-10T16:30', 268.490, 12.352)],
}
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=sys.argv[1])); threading.Thread(target=S.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{S.server_port}/isola-2000-map/'
NOW = '2026-12-30T10:00'; MS = lambda t: int(dt.datetime.fromisoformat(t + '+00:00').timestamp() * 1000); bad = 0
def ok(c, t):
    global bad; bad += not c; print('  ', 'ok  ' if c else 'FAIL', t)
def meteo(q):          # dry until now, then rain in the valley and snow above, from 14:00 UTC
    n = q.request.url.split('elevation=')[1].split('&')[0].replace('%2C', ',').split(','); out = []
    for i, z in enumerate(n):
        T = [6, 0, -5][i]; one = lambda wet: dict(temperature_2m=T, relative_humidity_2m=95 if wet else 50, precipitation=[1, 2, 4][i] if wet else 0, weather_code=(61 if i == 0 else 73) if wet else 0, cloud_cover_low=90 if wet else 0, cloud_cover_mid=0, cloud_cover_high=0, visibility=20000, wind_speed_10m=10, wind_direction_10m=200, wind_gusts_10m=25)
        t0 = dt.datetime.fromisoformat(NOW) - dt.timedelta(hours=13); ts = [t0 + dt.timedelta(hours=k) for k in range(28)]; hs = [one(t.day == 30 and t.hour >= 14) for t in ts]
        out.append(dict(elevation=float(z), current=dict(time=NOW, interval=900, **one(False)), hourly=dict(time=[t.strftime('%Y-%m-%dT%H:%M') for t in ts], **{k: [h[k] for h in hs] for k in hs[0]})))
    q.fulfill(body=json.dumps(out), headers={'access-control-allow-origin': '*', 'content-type': 'application/json'})
PLA = [('2026-12-31T02:30', 'Jupiter', 170.79, 59.09), ('2027-02-20T20:00', 'Mars', 102.68, 34.73), ('2026-12-31T02:30', 'Moon', 129.40, 21.52), ('2027-02-20T20:00', 'Moon', 108.67, 31.97)]          # azimuth, height at Isola, from astropy
def check(g, r, t):
    T = np.array([np.cumsum(q) / 5 for q in json.load(open(f'{H}/resorts/{r}/terrain.json'))]); s = json.load(open(f'{H}/resorts/{r}/slots.json')); ny, nx = T.shape; WX, WY = [float(re.search(k + r' = ([\d.]+)', s['js.NX'])[1]) for k in ('WX', 'WY')]; w = next(o for o in json.load(open(f'{H}/resorts/{r}/resort.json')) if o['t'] == 'wide'); Z = rows(w).astype(float)
    def lin(A, u, v): i = np.clip(u, 0, A.shape[1] - 1.001); j = np.clip(v, 0, A.shape[0] - 1.001); a, b = i.astype(int), j.astype(int); p, q = i - a, j - b; return (A[b, a] * (1 - p) + A[b, a + 1] * p) * (1 - q) + (A[b + 1, a] * (1 - p) + A[b + 1, a + 1] * p) * q
    R = np.random.default_rng(3); jj, ii = R.integers(8, ny - 8, 1500), R.integers(8, nx - 8, 1500); x0, y0, h = (ii + .5) * WX / nx, WY - (jj + .5) * WY / ny, T[jj, ii]
    D = g.evaluate("""([ms, K]) => { window.__now = ms; __map.setAir(); const D = __map.seenAt(__map.sunAt(ms)); return [D.x, D.y, D.z, K.map(k => __map.relief.cast[k])]; }""", [MS(t), [int(k) for k in jj * nx + ii]]); hy = math.hypot(D[0], D[2]); dark = np.zeros(1500, bool)
    for d in np.concatenate([np.arange(8, 21000, 8.), np.arange(21000, 40000, 60.)]):
        x, y = x0 + D[0] / hy * d, y0 - D[2] / hy * d; i = (x > 0) & (y > 0) & (x < WX) & (y < WY); u, v = (x - w['x0']) / 160 - .5, (w['y1'] - y) / 160 - .5; far = (u > 0) & (v > 0) & (u < w['nx'] - 1) & (v < w['ny'] - 1)
        g2 = np.where(i, lin(T, x / WX * nx - .5, (1 - y / WY) * ny - .5), np.where(far, lin(Z, u, v), -1e5)) - d * d * 6.83e-8; dark |= g2 > h + d * D[1] / hy
    c = np.array(D[3]); same = ((c > 0) == ~dark); e = np.abs(c) > 1; ok(same.mean() > .98 and same[e].mean() > .99, f'{t} shade agrees at {same.mean():.1%} of points, {same[e].mean():.1%} away from soft edges; {(c > 0).mean():.0%} in the sun')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for k, r in enumerate(['isola', 'auron', 'colmiane', 'valberg', 'tignes', 'flachau']):
        mob = k % 2 == 0; c = b.new_context(viewport={'width': 400, 'height': 840} if mob else {'width': 1300, 'height': 820}, has_touch=mob, is_mobile=mob, service_workers='block', timezone_id='America/New_York'); g = c.new_page(); g.on('pageerror', lambda e: ok(False, 'PAGE ERROR ' + str(e))); g.on('console', lambda m: 'shader' in m.text.lower() and ok(False, m.text[:300]))
        g.add_init_script(f'if(!window.__now)window.__now={MS(NOW)}'); g.route('**/*', lambda q: q.continue_() if '127.0.0.1' in q.request.url or 'cdn' in q.request.url else meteo(q) if 'open-meteo' in q.request.url else q.abort()); g.goto(U + ('' if r == 'isola' else r + '/')); g.wait_for_function('window.__map&&__map.wx', timeout=90000); g.evaluate('window.__hold=true'); print('##', r, 'phone' if mob else 'desktop')
        draw = lambda: (g.evaluate('__map.frame(performance.now())'), g.wait_for_timeout(60), g.evaluate('__map.frame(performance.now())')); slide = lambda v: (g.evaluate("v=>{const r=document.getElementById('tr');r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}))}", v), g.wait_for_timeout(150), draw())
        for t, az, al in REF.get(r, []):
            a = g.evaluate('ms=>{const D=__map.sunAt(ms);return [(Math.atan2(D.x,-D.z)*180/Math.PI+360)%360,__map.altDeg(D)]}', MS(t)); ok(abs(a[0] - az) < .03 and abs(a[1] - al) < .03, f'sun {t}: {a[0]:.2f}, {a[1]:.2f} against {az:.2f}, {al:.2f}')
        if r == 'isola':
            for t, k, az, al in PLA: a = g.evaluate("([k,ms])=>{const m=__map,d=k==='Moon'?(window.__now=ms,m.setAir(),m.AIR.moonT):m.planetAt(k,ms);return [m.azOf(d),m.altDeg(d)]}", [k, MS(t)]); ok(abs(a[0] - az) * math.cos(math.radians(al)) < .15 and abs(a[1] - al) < .15, f'{k} {t}: {a[0]:.2f}, {a[1]:.2f} against {az:.2f}, {al:.2f}')
        for t in ('2026-12-30T08:45', '2026-12-30T14:30', '2027-03-20T15:40'): check(g, r, t)
        g.evaluate(f'window.__now={MS(NOW)};__map.setAir()'); draw(); T = lambda: g.inner_text('#tt').replace('\n', ' '); ok(T() == 'Wed 11:00 Live', T()); g.screenshot(path=f'/tmp/sk_{r}_0.png')
        slide(300); w = g.evaluate("[__map.AIR.wet.value,__map.AIR.line.value,document.querySelector('#sky').title]"); ok(T() == 'Wed 16:00 +5 h' and w[0] == 1, f'{T()}, {w}'); g.screenshot(path=f'/tmp/sk_{r}_1.png')
        g.evaluate('__map.pick(__map.pistes[2])'); d = g.evaluate('[__map.AIR.beam.value,__map.AIR.cloud]'); t2 = g.inner_text('#sunc').replace('\n', ' '); ok(d[0] < .02 and d[1] > .85 and ('Overcast' in t2 or 'In the shade' in t2), f'overcast: no cast shadows, card: {t2[:120]}'); g.evaluate("document.querySelector('[data-t=Pistes]').click();document.querySelector('[data-s=sun]').click()"); ok('no direct sun' in g.inner_text('#list'), 'overcast: the list says so'); g.evaluate('__map.pick(null)')
        slide(720); ok(T() == 'Wed 23:00 +12 h' and g.evaluate('__map.AIR.night.value') > .99, T()); g.screenshot(path=f'/tmp/sk_{r}_2.png'); slide(-720); ok(T() == 'Tue 23:00 −12 h', T()); g.click('#tn'); g.wait_for_timeout(150); ok(T().endswith('Live'), 'Now button: ' + T())
        slide(-90); g.evaluate("document.querySelector('[data-t=Pistes]').click();document.querySelector('[data-s=sun]').click()"); l = g.inner_text('#list'); ok('at 09:30' in l and '%' in l, 'by sun: ' + ' '.join(l.split('another time.')[-1].split())[:110]); a = l.count('%'); slide(60); ok('at 12:00' in g.inner_text('#list'), 'the list follows the slider')
        g.evaluate("__map.pick(__map.pistes[2])"); draw(); ok('in the s' in g.inner_text('#sunc').lower(), 'card: ' + g.inner_text('#sunc').replace('\n', ' ')); bx = g.evaluate("[document.getElementById('card').getBoundingClientRect().bottom,document.getElementById('tl').getBoundingClientRect().top,document.documentElement.scrollWidth<=innerWidth]"); ok(bx[0] <= bx[1] and bx[2], 'card sits above the slider'); g.screenshot(path=f'/tmp/sk_{r}_3.png')
        g.evaluate("__map.pick(null)"); slide(0); cam = 'JSON.stringify([__map.cam.position,__map.ctl.target,__map.cam.fov])'; c0 = g.evaluate(cam); g.click('#sky'); g.click('#skg'); draw(); t = g.inner_text('#sunm'); ok('high' in t and 'behind the mountain' not in t, f"sky view from {g.inner_text('#gw')}: {t}"); g.screenshot(path=f'/tmp/sk_{r}_4.png')
        y0 = g.evaluate('__map.gaze.yaw'); bx = g.evaluate("(()=>{const r=document.querySelector('canvas').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()"); g.mouse.move(*bx); g.mouse.down(); g.mouse.move(bx[0] + 90, bx[1] + 20); g.mouse.up(); draw(); ok(g.evaluate('__map.gaze.yaw') < y0 - .05, 'dragging turns the view'); slide(300); slide(660); draw(); g.screenshot(path=f'/tmp/sk_{r}_5.png'); g.click('#gx'); g.evaluate("document.querySelector('#tn').click()"); draw(); ok(g.evaluate(cam) == c0 or abs(json.loads(g.evaluate(cam))[0]['x'] - json.loads(c0)[0]['x']) < 5, 'back where the map was'); g.click('#sky'); g.click('#skh'); draw(); ok(',' in g.inner_text('#gw'), 'from ' + g.inner_text('#gw')); g.evaluate("document.querySelector('#views [data-v=\"Whole resort\"]').click()"); ok(g.evaluate('!__map.gaze'), 'a view button leaves the sky'); c.close()
    b.close()
print('FAILED' if bad else 'all good', bad); sys.exit(bool(bad))
