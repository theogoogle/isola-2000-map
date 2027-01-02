#!/usr/bin/env python3
"""Corrects pistes by hand and works out their figures again (length, slope, room to turn), with the formulas of bake.py on the app's own terrain.
python3 redraw.py        applies FIX to the resorts below; it can be run again, as each fix looks for the old lines first
python3 redraw.py check  only compares the formulas with the figures already stored
Isola, 2 January 2027, from the official piste map (winter guide, page 4) and the owner: OpenStreetMap had an old Levant beside the Grande Combe lift and drew the real one as part of Louveteau.
  Levant: top of Combe Grosse to the top of the Belvedere lift. Louveteau: from there, on the Roubines side, to the village. Chapelle: beside the Belvedere lift, blue since the bulletin of 1 January 2027."""
import json, math, os, sys, numpy as np
from scipy.ndimage import median_filter
from shapely import contains_xy, prepare
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union
O = os.path.dirname(os.path.abspath(__file__)) + '/../resorts/'; pairs = lambda s: list(zip(s[::2], s[1::2])); flat = lambda p: [round(float(c), 1) for q in p for c in q]
class Ground:
    def __init__(s, r, R):
        sl = json.load(open(f'{O}{r}/slots.json'))['js.NX'].replace(' ', '').split(','); s.nx, s.ny = int(sl[0]), int(sl[1].split('=')[1]); s.WX, s.WY = float(sl[2].split('=')[1]), float(sl[3].split('=')[1])
        s.Z = np.array([np.cumsum(q) for q in json.load(open(f'{O}{r}/terrain.json'))], float); assert s.Z.shape == (s.ny, s.nx), s.Z.shape
        s.Z *= 1 if s.Z.max() < 5000 else .1 if s.Z.max() > 20000 else .2; F = np.zeros((s.ny, s.nx))
        for j, q in enumerate(json.load(open(f'{O}{r}/forest.json'))):
            x = on = 0
            for n in q:
                if on: F[j, x:x + n] = 1
                x += n; on ^= 1
        s.F = F; ob = [Polygon(pairs(o['p'])).buffer(2) for o in R if (o['t'] == 'bld' or o['t'] == 'parking') and len(o.get('p', [])) > 6] + [LineString(pairs(o['p'])).buffer(4) for o in R if o['t'] == 'road' and o.get('k') != 'track' and not o.get('f', 0) & 1 and len(o['p']) > 3]; s.OB = unary_union(ob); prepare(s.OB)
    def at(s, A, x, y):
        u = np.clip(np.asarray(x) / s.WX * s.nx - .5, 0, s.nx - 1.001); v = np.clip((1 - np.asarray(y) / s.WY) * s.ny - .5, 0, s.ny - 1.001); i = u.astype(int); j = v.astype(int); a = u - i; b = v - j
        return (A[j, i] * (1 - a) + A[j, i + 1] * a) * (1 - b) + (A[j + 1, i] * (1 - a) + A[j + 1, i + 1] * a) * b
    def line(s, p, k):
        p = np.array(p); d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))]); q = np.arange(0, d[-1] + .01, k); return q, np.interp(q, d, p[:, 0]), np.interp(q, d, p[:, 1]), d[-1]
    def room(s, p):
        q, x, y, L = s.line(p, 10); oo = np.arange(0, 61, 2.); out = []
        if len(q) < 4: return []
        for i in range(len(q)):
            a, b = max(0, i - 2), min(len(q) - 1, i + 2); t = np.array([x[b] - x[a], y[b] - y[a]]); t /= np.hypot(*t) or 1; tot = 0; ends = []
            for sg in (1, -1):
                X, Y = x[i] - t[1] * sg * oo, y[i] + t[0] * sg * oo; w = ((s.at(s.F, X, Y) > .5) & (oo > 6)) | contains_xy(s.OB, X, Y) & (oo > 4); g = np.abs(np.gradient(s.at(s.Z, X, Y), 2.)); g = np.convolve(np.pad(g, 3, 'edge'), np.ones(7) / 7, 'valid')
                e = min(np.argmax(w) if w.any() else len(oo) - 1, np.argmax(g > .4) if (g > .4).any() else len(oo) - 1); tot += oo[e]; ends.append((x[i] - t[1] * sg * oo[e], y[i] + t[0] * sg * oo[e]))
            out.append((tot, ends))
        return out
    def figures(s, p):
        q, x, y, L = s.line(p, 5); z = s.at(s.Z, x, y); l3 = float(np.hypot(5, np.diff(z)).sum()); g = (z[:-12] - z[12:]) / 60; i = int(np.argmax(g)); avg = round((z[0] - z[-1]) / L * 100); a = s.room(p); w = np.array([v[0] for v in a]); polys = []; m = median_filter(w, 5) >= 60; i0 = 0
        while i0 < len(m):
            j = i0
            while m[i0] and j + 1 < len(m) and m[j + 1]: j += 1
            if m[i0] and j - i0 >= 5:
                sm = lambda q: [(np.mean([c[0] for c in q[max(0, k - 1):k + 2]]), np.mean([c[1] for c in q[max(0, k - 1):k + 2]])) for k in range(len(q))]; polys.append([int(round(c)) for q in sm([v[1][0] for v in a[i0:j + 1]]) + sm([v[1][1] for v in a[i0:j + 1]])[::-1] for c in q])
            i0 = j + 1
        return {'top': round(float(z[0])), 'bot': round(float(z[-1])), 'len': int(round(l3, -1)), 'avg': avg, 'max': max(avg, round(float(g[i]) * 100)), 'sx': round(float(x[i + 6]), 1), 'sy': round(float(y[i + 6]), 1), 'o40': int((g >= .4).sum() * 5), 'w': int(round(np.median(w) / 10) * 10), 'wd': int(np.median(w) >= 80 and np.percentile(w, 15) >= 50), 'wp': round(float((w >= 60).mean()) * 100), 'rm': polys}
def isola(R, G):
    P = {o['n']: o for o in R if o['t'] == 'piste'}; A, B = pairs(P['Louveteau']['segs'][0]), pairs(P['Chapelle']['segs'][0])
    if math.dist(A[0], (4794, 3469)) > 5: return print('isola: already corrected')
    near = lambda L, q: min(range(len(L)), key=lambda i: math.dist(L[i], q)); i, j = near(A, (5216, 2562)), near(B, A[-1]); new = {'Levant': A[:i + 1], 'Louveteau': A[i:] + B[j + 1:], 'Chapelle': B[:j + 1]}
    for n, p in new.items():
        o = P[n]; f = G.figures(p); [o.pop(k, None) for k in ('note', 'dr')]; o.update(f); o['extra'] = 0; o['main'] = flat(p); o['segs'] = [flat(p)]
    P['Chapelle']['c'] = 'blue'; gaps = {n: round(float(P[n]['len'])) for n in new}; print(gaps)
    for o in R:
        if o['t'] != 'plan': continue
        for part in o['parts']:
            if 'steps' not in part: continue
            part['n'] = part['n'].replace('Louveteau, all green', 'Levant and Louveteau, all green'); S = part.get('steps', [])
            for a, b in zip(S, S[1:]):
                if a.get('n') != 'Louveteau' or b.get('n') != 'Chapelle': continue
                assert a['bot'] == b['top']; L2, M2 = a['len'] + b['len'], a['min'] + b['min']; l1 = min(P['Levant']['len'], L2); m1 = round(M2 * l1 / L2)
                a.update(n='Levant', bot=P['Levant']['bot'], len=l1, min=m1, mx=P['Levant']['max'], p=P['Levant']['main']); b.update(n='Louveteau', c='green', top=a['bot'], len=L2 - l1, min=M2 - m1, mx=P['Louveteau']['max'], p=P['Louveteau']['main']); b['tip'] = b['tip'].replace('Louveteau', 'Levant')
    order = ['green', 'blue', 'red', 'black']; ps = sorted((o for o in R if o['t'] == 'piste'), key=lambda o: (order.index(o['c']), -(o['top'] - o['bot']))); it = iter(ps); R[:] = [next(it) if o['t'] == 'piste' else o for o in R]
if __name__ == '__main__':
    R = json.load(open(O + 'isola/resort.json')); G = Ground('isola', R)
    if 'check' in sys.argv:
        for o in R:
            if o['t'] == 'piste' and len(o['segs']) == 1: f = G.figures(pairs(o['segs'][0])); print(f"{o['n']:18}", *(f"{k} {o[k]}/{f[k]}" for k in ('top', 'bot', 'len', 'avg', 'max', 'o40', 'w', 'wd', 'wp')), 'polys', len(o['rm']), len(f['rm']))
    else:
        isola(R, G); open(O + 'isola/resort.json', 'w').write('[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in R) + '\n]\n')
