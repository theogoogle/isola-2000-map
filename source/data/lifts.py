#!/usr/bin/env python3
"""Adds what a lift looks like to resorts/<r>/resort.json, from OpenStreetMap's own tags.
  python3 lifts.py LIFTS.json     (a list of {n, a, p:[lat,lon,lat,lon], oc, bu, de, ...}, one per aerialway or funicular)
occ seats per chair or cabin, bub:1 bubble cover, dt drag type: p button, t T-bar, r rope tow, tun:1 runs in a tunnel, tr:3 cabins run in groups of three"""
import json,sys,math,re,os
H=os.path.dirname(os.path.abspath(__file__));D=json.load(open(sys.argv[1]))
for r in('isola','auron','colmiane','valberg','tignes','flachau'):
    s=json.load(open(f'{H}/../resorts/{r}/slots.json'));lo,kx,la,ky=map(float,re.match(r"([\d.]+)\) \* ([\d.]+), y = \(c\.latitude - ([\d.]+)\) \* ([\d.]+)",s['js.longitude']).groups())
    f=f'{H}/../resorts/{r}/resort.json';raw=open(f,encoding='utf-8').read();L=json.loads(raw);miss=[];rep=[]
    for o in L:
        if o['t']!='lift':continue
        A,B=o['p'][:2],o['p'][-2:];best=None
        for e in D:
            a=((e['p'][1]-lo)*kx,(e['p'][0]-la)*ky);b=((e['p'][3]-lo)*kx,(e['p'][2]-la)*ky)
            d=min(math.dist(a,A)+math.dist(b,B),math.dist(a,B)+math.dist(b,A))
            if best is None or d<best[0]:best=(d,e)
        for k in('bub','dt','tun','tr'):o.pop(k,None)
        d,e=best
        if d>160:miss.append((o['n'],o['k'],round(d)));e={'a':''}
        n=int(re.sub(r'\D.*','',e.get('oc','') or '') or 0)
        if n and not o.get('occ') and o['k']!='Drag lift':o['occ']=n
        if e.get('bu')=='yes':o['bub']=1
        if o['k']=='Drag lift':o['dt']={'t-bar':'t','rope_tow':'r'}.get(e['a'],'t' if n==2 or o.get('occ')==2 else 'p')
        if o['n'] in('Perce-Neige funicular','Funival'):o['tun']=1
        if o['n']=='Télériou':o['tr']=3          # the resort's new cabins of winter 2025/26 run in trains of three
        rep.append((o['n'],o['k'],o.get('occ'),'bubble' if o.get('bub') else '',o.get('dt',''),e.get('a'),e.get('co','')))
    open(f,'w',encoding='utf-8').write('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in L)+'\n]');print('==',r,'not found:',miss)
    print('  bubble',[x[0] for x in rep if x[3]],'| T-bar',[x[0] for x in rep if x[4]=='t'],'| rope',[x[0] for x in rep if x[4]=='r'],'| no seats',[(x[0],x[1]) for x in rep if not x[2] and x[1] not in('Drag lift','Moving carpet')],'| odd',[x[0]+':'+str(x[5]) for x in rep if x[1] in('Cable car','Gondola') and x[5] not in('gondola','cable_car')],'| colour',[(x[0],x[6]) for x in rep if x[6]])
