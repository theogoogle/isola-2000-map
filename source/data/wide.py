#!/usr/bin/env python3
"""Adds the mountains around the map, so that they can throw their shade onto it.
  python3 wide.py RAW_FILE...      each file holds {resort: {nx, ny, x0, y1, s}} as made by wide.js in a browser
Cells of 160 m, reaching 20 km beyond the map on every side. Heights in tens of metres, written along each row as steps: chr(80 + step), with ~ for a backslash. Each row starts from 150.
Run it again after bake.py."""
import json, os, re, base64, sys, numpy as np
O = os.path.dirname(os.path.abspath(__file__)) + '/../resorts/'
def rows(w):
    a = np.array([[ord(c) if c != '~' else 92 for c in w['s'][j * w['nx']:(j + 1) * w['nx']]] for j in range(w['ny'])]) - 80
    return (150 + a.cumsum(1)) * 10
if __name__ == '__main__':
    for f in sys.argv[1:]:
        t = open(f).read(); m = re.search(r'WQ\[([^\]]*)\]QW', t)
        for r, w in (json.loads(base64.b64decode(m[1])) if m else json.loads(t)).items():
            R = [o for o in json.load(open(f'{O}{r}/resort.json')) if o['t'] != 'wide']
            R.append({'t': 'wide', 'nx': w['nx'], 'ny': w['ny'], 'x0': w['x0'], 'y1': w['y1'], 'c': 160, 's': w['s']}); z = rows(w)
            open(f'{O}{r}/resort.json', 'w').write('[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in R) + '\n]\n')
            T = np.array([np.cumsum(q) / 5 for q in json.load(open(f'{O}{r}/terrain.json'))]); s = json.load(open(f'{O}{r}/slots.json'))['js.NX']; WX, WY = [float(re.search(k + r' = ([\d.]+)', s)[1]) for k in ('WX', 'WY')]; ny, nx = T.shape
            d = []
            for j in range(w['ny']):
                for i in range(w['nx']):
                    x, y = w['x0'] + (i + .5) * 160, w['y1'] - (j + .5) * 160
                    if 100 < x < WX - 100 and 100 < y < WY - 100: d.append(z[j, i] - T[int((1 - y / WY) * ny), int(x / WX * nx)])
            print(r, z.shape, 'highest', z.max(), ' against the map: mean %.0f m, spread %.0f m' % (np.mean(d), np.std(d)), os.path.getsize(f'{O}{r}/resort.json'))
