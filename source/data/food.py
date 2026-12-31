#!/usr/bin/env python3
"""Adds places to eat and toilets near the pistes and the villages. python3 food.py RAW.json
RAW: {resort: [{i, la, lo, t: {OpenStreetMap tags}}]}, from an Overpass query (overpass-api.de) over each resort's box for
  amenity = restaurant, cafe, bar, pub, fast_food, toilets, ice_cream, biergarten, food_court; tourism = alpine_hut; shop = bakery, pastry, supermarket, convenience
with "out center tags". Run it again after bake.py, then slots.py. The date below is shown in the app."""
import json, os, re, sys, math, numpy as np
O = os.path.dirname(os.path.abspath(__file__)) + '/../resorts/'; D = json.load(open(sys.argv[1]))
KIND = {'restaurant': 'Restaurant', 'cafe': 'Café', 'bar': 'Bar', 'pub': 'Bar', 'biergarten': 'Bar', 'fast_food': 'Snacks', 'food_court': 'Snacks', 'ice_cream': 'Snacks', 'alpine_hut': 'Mountain hut', 'bakery': 'Bakery', 'pastry': 'Bakery', 'supermarket': 'Food shop', 'convenience': 'Food shop'}
CUI = {'coffee_shop': 'coffee', 'regional': 'local food', 'savoyard': 'Savoyard', 'french': 'French', 'italian': 'Italian', 'pizza': 'pizza', 'burger': 'burgers', 'crepe': 'crêpes', 'sandwich': 'sandwiches', 'austrian': 'Austrian', 'international': 'international', 'ice_cream': 'ice cream', 'steak_house': 'steaks', 'raclette': 'raclette', 'fondue': 'fondue', 'kebab': 'kebabs', 'asian': 'Asian', 'japanese': 'Japanese', 'sushi': 'sushi', 'chinese': 'Chinese', 'mediterranean': 'Mediterranean', 'barbecue': 'grill', 'grill': 'grill', 'breakfast': 'breakfast', 'pasta': 'pasta', 'seafood': 'seafood', 'tapas': 'tapas', 'tea': 'tea', 'cake': 'cakes', 'mexican': 'Mexican', 'greek': 'Greek', 'indian': 'Indian', 'thai': 'Thai', 'fish': 'fish', 'wine_bar': 'wine', 'bistro': 'bistro'}
SUMMER = re.compile(r'^\s*(May|Jun|Jul)\b[^;]*$'); near = lambda a, P: float(np.min(np.hypot(P[:, 0] - a[0], P[:, 1] - a[1])))
for r, V in D.items():
    R = [o for o in json.load(open(f'{O}{r}/resort.json')) if o['t'] not in ('food', 'wc')]; s = json.load(open(f'{O}{r}/slots.json')); la0, lo0 = map(float, s['llmin'].split(',')); la1, lo1 = map(float, s['llmax'].split(',')); WX, WY = [float(re.search(k + r' = ([\d.]+)', s['js.NX'])[1]) for k in ('WX', 'WY')]
    P = []
    for o in R:
        if o['t'] in ('piste', 'lift'):
            for p in o.get('segs') or [o['p']]:
                q = np.array(p).reshape(-1, 2)
                for a, b in zip(q, q[1:]): n = max(1, int(np.hypot(*(b - a)) / 25)); P += [a + (b - a) * k / n for k in range(n + 1)]
    P = np.array(P); h = next(o for o in R if o['t'] == 'home'); new = []
    for o in V:
        t = o['t']; x, y = (o['lo'] - lo0) / (lo1 - lo0) * WX, (o['la'] - la0) / (la1 - la0) * WY
        if not (30 < x < WX - 30 and 30 < y < WY - 30) or t.get('disused') == 'yes' or t.get('access') in ('private', 'no'): continue
        d = near((x, y), P); home = math.hypot(x - h['x'], y - h['y']); q = {'x': round(x, 1), 'y': round(y, 1)}
        if t.get('amenity') == 'toilets':
            if d > 350 and home > 500: continue
            q = {'t': 'wc', 'n': 'WC' + (' ' + t['name'] if t.get('name') and 'wc' not in t['name'].lower() and 'toil' not in t['name'].lower() else ''), **q}
            if t.get('fee') in ('yes', 'no'): q['fee'] = t['fee'] == 'yes'
            if t.get('access') == 'customers': q['cu'] = 1
            if t.get('changing_table') == 'yes' or t.get('diaper') == 'yes': q['bb'] = 1
        else:
            k = KIND.get(t.get('amenity')) or KIND.get(t.get('tourism')) or KIND.get(t.get('shop')); hrs = t.get('opening_hours', '')
            if not k or not t.get('name') and k not in ('Bakery', 'Food shop') or SUMMER.match(hrs) or d > (160 if k == 'Food shop' and home > 600 else 260) and home > 450: continue
            q = {'t': 'food', 'n': t.get('name') or k, 'k': k, **q}; c = [CUI[v] for v in re.split(r'[;, ]+', t.get('cuisine', '')) if v in CUI][:3]
            if c: q['cu'] = ', '.join(c)
            if t.get('outdoor_seating') in ('yes', 'terrace', 'garden'): q['tr'] = 1
            if t.get('toilets') == 'yes': q['wc'] = 1
            if 0 < len(hrs) < 90: q['oh'] = hrs
            tel = t.get('phone') or t.get('contact:phone'); web = t.get('website') or t.get('contact:website')
            if tel: q['tel'] = tel.split(';')[0].strip()
            if web and re.match(r'https?://[^\s"<>]+$', web): q['url'] = web
        if t.get('wheelchair') in ('yes', 'limited', 'no'): q['hc'] = t['wheelchair']
        if any(a['t'] == q['t'] and math.hypot(a['x'] - x, a['y'] - y) < (160 if q['t'] == 'food' else 20) and a['n'].lower() == q['n'].lower() and a['n'] not in ('Bakery',) for a in new): continue
        new.append(q)
    open(f'{O}{r}/resort.json', 'w').write('[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in R + new) + '\n]\n')
    print(r, 'food', sum(o['t'] == 'food' for o in new), 'WC', sum(o['t'] == 'wc' for o in new), 'terraces', sum('tr' in o for o in new), 'hours', sum('oh' in o for o in new))
