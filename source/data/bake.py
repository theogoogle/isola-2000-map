#!/usr/bin/env python3
"""Turns raw map data into a resort: pistes, lifts, gradients, room to turn, roads, buildings, forest, parking.
  python3 bake.py RESORT RAW_DIR      reads RAW_DIR/<resort>.json and .dem, and config.py; writes ../resorts/<resort>/{terrain,forest,resort}.json
Then plan.py (ski plans, no-drag-lift routes) and views.py (summits seen from the lift tops)."""
import json,math,sys,os,re,collections,unicodedata,numpy as np
from shapely.geometry import Polygon,LineString,Point,box,MultiPolygon
from shapely.ops import unary_union,polygonize
from shapely import contains_xy,prepare
from scipy.ndimage import median_filter
from config import CONF
R=sys.argv[1];RAW=sys.argv[2];C=CONF[R];H=os.path.dirname(os.path.abspath(__file__));OUT=f'{H}/../resorts/{R}/';os.makedirs(OUT,exist_ok=True)
J=json.load(open(f'{RAW}/{R}.json'));B0=J['b'];Z=np.array([np.cumsum([int(v) for v in r.split(',')])/5 for r in open(f'{RAW}/{R}.dem').read().split(';')]);ny,nx=Z.shape
f=math.radians((B0[0]+B0[2])/2);KY=111132.954-559.822*math.cos(2*f)+1.175*math.cos(4*f);KX=111412.84*math.cos(f)-93.5*math.cos(3*f)
WX,WY=round((B0[3]-B0[1])*KX,2),round((B0[2]-B0[0])*KY,2);BOX=box(0,0,WX,WY)
def alt(x,y):
    u=min(nx-1.001,max(0,x/WX*nx-.5));v=min(ny-1.001,max(0,(1-y/WY)*ny-.5));i=int(u);j=int(v);a=u-i;b=v-j
    return float((Z[j,i]*(1-a)+Z[j,i+1]*a)*(1-b)+(Z[j+1,i]*(1-a)+Z[j+1,i+1]*a)*b)
XY=lambda la,lo:((lo-B0[1])*KX,(la-B0[0])*KY)
def P(p):return [XY(p[i],p[i+1]) for i in range(0,len(p or []),2)]
flat=lambda p:[round(float(c),1) for q in p for c in q[:2]]
def clip(p):
    if len(p)<2:return []
    g=LineString(p).intersection(BOX);gs=[g] if g.geom_type=='LineString' else [h for h in getattr(g,'geoms',[]) if h.geom_type=='LineString']
    return [list(h.coords) for h in gs if h.length>1]
def dens(p,s=10):
    o=[p[0]]
    for a,b in zip(p,p[1:]):
        L=math.dist(a,b);n=max(1,math.ceil(L/s));o+=[(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n) for k in range(1,n+1)]
    return o
def L3(p):
    q=[(x,y,alt(x,y)) for x,y in dens(p)];return sum(math.dist(a,b) for a,b in zip(q,q[1:]))
OS=J['os'];seen=set();els=[]
for e in OS:
    if (e['t'],e['i']) in seen:continue
    seen.add((e['t'],e['i']));e['g']=e.get('g') or {};els.append(e)
DIF={'novice':'green','easy':'blue','intermediate':'red','advanced':'black','expert':'black','freeride':'free'}
rec=[];OFF=C['off'];unm=[];G=collections.OrderedDict();links=[]
# ---- pistes
for e in els:
    g=e['g']
    if g.get('piste:type')!='downhill' or e['t']!='w' or not e.get('p'):continue
    p=P(e['p'])
    if g.get('area')=='yes' or (len(p)>4 and p[0]==p[-1]):continue
    n=(g.get('piste:name') or g.get('name') or '').strip();d=DIF.get(g.get('piste:difficulty',''),'blue');ref=g.get('piste:ref') or g.get('ref') or ''
    if d=='free' and not C.get('keepfree'):continue
    if not all(BOX.contains(Point(q)) for q in p):
        if not any(BOX.contains(Point(q)) for q in p):continue
    if C.get('skip') and C['skip'](p[0][0],p[0][1],WX,WY,n):continue
    r=C['name'](n,d,ref,e['p'][0],e['p'][1])
    if alt(*p[0])<alt(*p[-1])-2:p=p[::-1]
    if not r or r[0] is None:links.append(('blue' if d=='free' else d,p));continue
    G.setdefault(r[0],[]).append((r[1] if len(r)>1 and r[1] else d,p))
order={'green':0,'blue':1,'red':2,'black':3};OFFK={}
for n,S in G.items():
    c=collections.Counter()
    for k,p in S:c[k if k in order else 'black']+=L3(p)
    c=c.most_common(1)[0][0]
    of=OFF.get(n)            # (colour, bulletin key)
    if of and of[0]:c=of[0]
    seg=[p for _,p in S];tl=sum(map(L3,seg));seg.sort(key=lambda p:-alt(*p[0]));best=None
    for i in range(len(seg)):
        ch=list(seg[i]);left=[s for k,s in enumerate(seg) if k!=i];go=True
        while go:
            go=False
            for s in sorted(left,key=L3,reverse=True):
                if math.dist(s[0],ch[-1])<60:ch+=s;left.remove(s);go=True;break
        if best is None or L3(ch)>L3(best):best=ch
    ch=best;q=[alt(*c) for c in dens(ch)];ml=L3(ch);hd=sum(math.dist(a,b) for a,b in zip(ch,ch[1:]))
    o={'t':'piste','n':n,'c':c,'b':[({'green':'verte:','blue':'bleue:','red':'rouge:','black':'noire:'}[c] if R=='auron' else '')+of[1]] if of and of[1] else [],'top':round(q[0]),'bot':round(q[-1]),'len':int(round(ml,-1)),'extra':int(round(tl-ml,-1)),'avg':round((q[0]-q[-1])/max(1,hd)*100),'main':flat(ch),'segs':[flat(p) for p in seg]}
    if C.get('area'):o['d']=C['area'](n,of)
    if R=='auron' and n=='La Croix, red':o['b'].append('noire:La Croix')   # the bulletin has one La Croix for both
    if not o['b']:unm.append(n)
    rec.append(o)
rec.sort(key=lambda o:(order[o['c']],-(o['top']-o['bot'])))
miss=[n for n in OFF if n not in G]
print(R,'pistes',len(rec),collections.Counter(o['c'] for o in rec),'km %.1f'%sum((o['len']+o['extra'])/1000 for o in rec));print(' not in bulletin:',unm);print(' official but not mapped:',miss)
# ---- lifts
KD={'chair_lift':'Chairlift','gondola':'Gondola','cable_car':'Cable car','mixed_lift':'Gondola','platter':'Drag lift','t-bar':'Drag lift','j-bar':'Drag lift','drag_lift':'Drag lift','rope_tow':'Drag lift','magic_carpet':'Moving carpet'}
lifts=[];LO=C['lifts'];lused=set()
def liftrec(n,k,g,p,b):
    if alt(*p[0])>alt(*p[-1]):p=p[::-1]
    num=lambda v:int(re.sub(r'\D','',v) or 0) if v else 0
    occ,cap=num(g.get('aerialway:occupancy')),num(g.get('aerialway:capacity'));cap=0 if cap>9000 else cap
    o={'t':'lift','n':n,'k':k,'b':[b] if b else [],'cap':cap,'occ':occ,'bot':round(alt(*p[0])),'top':round(alt(*p[-1])),'len':round(L3([p[0],p[-1]])),'p':flat(p)}
    if k=='Chairlift' and (occ>=6 or g.get('aerialway:detachable')=='yes'):o['fast']=1
    return o
for e in els:
    g=e['g'];k=KD.get(g.get('aerialway')) or ('Funicular' if g.get('railway')=='funicular' else None)
    if not k or not e.get('p') or e['t']!='w':continue
    p=P(e['p'])
    if not all(BOX.contains(Point(q)) for q in p):continue
    n=g.get('name','');m=LO(n,k,e['p'][0],e['p'][1]) if callable(LO) else LO.get(n)
    if m is None:print('  lift left out:',n or '(no name)',k,[round(v,3) for v in e['p'][:2]],round(LineString(p).length),'m');continue
    o=liftrec(m[0],m[2] if len(m)>2 and m[2] else k,g,p,m[1])
    if len(m)>3:o.update(m[3])
    if any(a['n']==o['n'] for a in lifts):o['n']+=' 2'
    lifts.append(o)
lifts.sort(key=lambda o:-o['top']);print(' lifts',len(lifts),[(o['n'],o['k'],o['bot'],o['top'],o['len']) for o in lifts])
rec+=[{'t':'link','c':c if c in order else 'blue','p':flat(q)} for c,p in links for q in clip(p)]+lifts
# ---- gradients: steepest 60 m
def prof(p,s=5):
    p=list(zip(p[::2],p[1::2]));d=np.concatenate([[0],np.cumsum([math.dist(a,b) for a,b in zip(p,p[1:])])]);q=np.arange(0,d[-1]+.01,s);x=np.interp(q,d,[a[0] for a in p]);y=np.interp(q,d,[a[1] for a in p]);return q,x,y,np.array([alt(a,b) for a,b in zip(x,y)])
for r in rec:
    if r['t']!='piste':continue
    best=(-1,r['main'][0],r['main'][1]);over=0
    for s in r['segs']:
        q,x,y,z=prof(s);k=12
        if len(q)<=k:continue
        g=(z[:-k]-z[k:])/60;i=int(np.argmax(g));over+=int((g>=.4).sum()*5)
        if g[i]>best[0]:best=(g[i],x[i+k//2],y[i+k//2])
    r['max']=max(r['avg'],round(best[0]*100)) if best[0]>0 else r['avg'];r['sx'],r['sy']=round(float(best[1]),1),round(float(best[2]),1);r['o40']=over
# ---- forest
F=np.zeros((ny,nx),bool)
cx=(np.arange(nx)+.5)/nx*WX;cy=(1-(np.arange(ny)+.5)/ny)*WY;GX,GY=np.meshgrid(cx,cy)
if 'ig' in J:
    v=np.array(list(J['ig'][1])).reshape(ny,nx);F=v!='0'
else:
    polys=[]
    def rings(e):
        if e['t']=='w':return [P(e['p'])]
        o=[LineString(P(m[1])) for m in e.get('m') or [] if m[0]!='inner' and len(m[1])>=4];i=[LineString(P(m[1])) for m in e.get('m') or [] if m[0]=='inner' and len(m[1])>=4]
        return o,i
    for e in els:
        g=e['g']
        if not(g.get('landuse')=='forest' or g.get('natural')=='wood'):continue
        if e['t']=='w':
            q=P(e.get('p'));
            if len(q)>3:polys.append(Polygon(q).buffer(0))
        else:
            o,i=rings(e);o=unary_union(list(polygonize(unary_union(o)))) if o else None
            if o is None or o.is_empty:continue
            i=unary_union(list(polygonize(unary_union(i)))) if i else None;polys.append(o.difference(i) if i is not None and not i.is_empty else o)
    U=unary_union(polys);prepare(U);F=contains_xy(U,GX,GY)
cut=unary_union([LineString(list(zip(s[::2],s[1::2]))).buffer(C.get('cut',13)) for r in rec if r['t']=='piste' for s in r['segs'] if len(s)>3]+[LineString(list(zip(r['p'][::2],r['p'][1::2]))).buffer(9) for r in rec if r['t'] in('lift','link') and len(r['p'])>3]);prepare(cut);F&=~contains_xy(cut,GX,GY)
print(' forest %.0f%%'%(F.mean()*100))
# ---- roads
near=unary_union([LineString(list(zip(s[::2],s[1::2]))) for r in rec if r['t'] in('piste','lift') for s in (r['segs'] if r['t']=='piste' else [r['p']]) if len(s)>3]);core=near.buffer(C.get('core',900))
RK={'motorway':'motorway','motorway_link':'secondary','trunk':'secondary','primary':'secondary','secondary':'secondary','tertiary':'secondary','unclassified':'unclassified','residential':'residential','living_street':'residential','service':'service','track':'track'};nr=0
for e in els:
    g=e['g'];k=RK.get(g.get('highway'))
    if not k or not e.get('p') or e['t']!='w':continue
    if k in C.get('noroad',()):continue
    fl=(1 if g.get('tunnel') and g['tunnel']!='no' else 0)|(2 if g.get('bridge') and g['bridge']!='no' else 0)
    for p in clip(P(e['p'])):
        l=LineString(p)
        if k in('service','residential','track') and not l.intersects(core):continue
        if k=='service' and l.length<40:continue
        q=list(l.simplify(C.get('rs',.8)).coords);rec.append({'t':'road','k':k,'ref':g.get('ref',''),'n':g.get('name',''),'f':fl,'p':flat(q)});nr+=1
print(' roads',nr)
# ---- summits and passes
def num(v):
    try:return float(v.replace(',','.').split()[0])
    except Exception:return None
np0=0;pk=[]
for e in els:
    g=e['g']
    if g.get('natural') not in('peak','saddle') or not e.get('p') or not g.get('name'):continue
    x,y=XY(*e['p'][:2]);
    if not(30<x<WX-30 and 30<y<WY-30):continue
    n=(g.get('name:fr') or g['name']).split(' / ')[0];h=C.get('ele',{}).get(n) or num(g.get('ele','')) or None
    if h is None and g['natural']=='saddle':h=round(alt(x,y))
    if h is None or n in C.get('nopeak',()):continue
    if any(abs(a['x']-x)+abs(a['y']-y)<120 for a in pk):continue
    pk.append({'t':'peak','n':n,'e':round(h),'k':'peak' if g['natural']=='peak' else 'saddle','s':int(near.distance(Point(x,y))<450),'x':round(x,1),'y':round(y,1)})
rec+=pk;print(' summits',len(pk),[(a['n'],a['e'],a['s']) for a in sorted(pk,key=lambda a:-a['e'])][:16])
# ---- buildings
bl=[]
if 'ig' in J:
    for n,h,g0,Ps in J['ig'][0]:
        for q in Ps:
            q=[(q[i+1]/1e5*WX,q[i]/1e5*WY) for i in range(0,len(q),2)];a=Polygon(q).buffer(0) if len(q)>3 else None
            if a is None or a.is_empty or a.geom_type!='Polygon' or a.area<14:continue
            bl.append((a,h or 0,g0,''))
else:
    for e in els:
        g=e['g']
        if not g.get('building') or e['t']!='w' or not e.get('p'):continue
        q=P(e['p']);a=Polygon(q).buffer(0) if len(q)>3 else None
        if a is None or a.is_empty or a.geom_type!='Polygon' or a.area<60:continue
        lv=num(g.get('building:levels',''));h=num(g.get('height','')) or (lv*2.9+2 if lv else (10 if a.area>420 else 7.5 if a.area>120 else 4));bl.append((a,h,None,''))
bc=near.buffer(C.get('bcore',1300));nb=0
bl=[b for b in bl if BOX.contains(b[0].centroid) and b[0].intersects(bc)];nbt=len(bl);bl.sort(key=lambda b:-b[0].area);bl=bl[:C.get('maxb',2200)]
for a,h,g0,n in bl:
    q=list(a.simplify(.6).exterior.coords)[:-1]
    if len(q)<3:continue
    lo=min(alt(*c) for c in q);rec.append({'t':'bld','h':round(h,1),'g':round(g0 if g0 and abs(g0-lo)<12 else lo,1),'n':n,'p':flat(q)});nb+=1
print(' buildings',nb,'of',nbt)
# ---- water
for e in els:
    g=e['g']
    if g.get('natural')=='water' and e['t']=='w' and e.get('p'):
        a=Polygon(P(e['p'])).buffer(0).intersection(BOX) if len(e['p'])>7 else None
        if a is not None and a.geom_type=='Polygon' and a.area>250:rec.append({'t':'water','p':flat(a.simplify(.7).exterior.coords)})
    elif g.get('natural')=='water' and e['t']=='r':
        for m in e.get('m') or []:
            if m[0]!='inner' and len(m[1])>8 and m[1][:2]==m[1][-2:]:
                a=Polygon(P(m[1])).buffer(0).intersection(BOX)
                if a.geom_type=='Polygon' and a.area>250:rec.append({'t':'water','p':flat(a.simplify(.7).exterior.coords)})
    elif g.get('waterway') in('river','stream') and e.get('p') and e['t']=='w' and not g.get('tunnel'):
        for p in clip(P(e['p'])):
            l=LineString(p)
            if l.length>(400 if R=='flachau' and g['waterway']=='stream' else 60):rec.append({'t':'stream','p':flat(l.simplify(1.2).coords)})
# ---- parking and chargers
pl=[];lp=[(o['n'],o['k'],o['p'][:2]) for o in lifts if o['k']!='Moving carpet'];ch=[]
def where(x,y):
    d,n,k=min((math.dist((x,y),q),n,k) for n,k,q in lp);return d,n,k
for e in els:
    g=e['g'];am=g.get('amenity')
    if am not in('parking','charging_station') or not e.get('p') and not e.get('m'):continue
    q=P(e['p']) if e.get('p') else [c for m in e['m'] for c in P(m[1])]
    x=sum(c[0] for c in q)/len(q);y=sum(c[1] for c in q)/len(q);d,n,k=where(x,y)
    if not(0<x<WX and 0<y<WY):continue
    if am=='charging_station':
        if d<C.get('chd',900):ch.append((x,y,g,n,d))
        continue
    if g.get('access') in('private','no','customers') and 'customers' not in C.get('pk','') or g.get('parking') in('street_side','lane'):continue
    a=Polygon(q).area if len(q)>3 else 0
    if d>C.get('pd',450) or (a<C.get('pa',500) and not g.get('name')):continue
    o={'t':'parking','n':C.get('pn',{}).get(g.get('name',''),g.get('name','')) or '','p':flat(q) if len(q)>3 else flat(q[:1]),'near':'','x':round(x,1),'y':round(y,1),'_a':a,'_d':d,'_l':n,'_k':k}
    if g.get('fee')=='no':o['free']=1
    if g.get('fee') and g['fee'] not in('no',):o['fee']=1
    s={'asphalt':'Asphalt','paved':'Asphalt','gravel':'Gravel','unpaved':'Unpaved','ground':'Unpaved','compacted':'Gravel','fine_gravel':'Gravel'}.get(g.get('surface'))
    if s:o['surf']=s
    cp=num(g.get('capacity',''));o['_c']=cp;o['_u']=g.get('parking') in('underground','multi-storey');pl.append(o)
pl.sort(key=lambda o:(-(o['_a']>1500),o['_d']));keep=[]
for o in pl:
    if any(math.dist((o['x'],o['y']),(a['x'],a['y']))<70 for a in keep):continue
    keep.append(o)
LN=lambda l,k:l if re.search(r'gondola|lift|carpet|tow|bahn$|Télés',l) else f'{l} {k.lower()}'
keep=keep[:C.get('maxp',22)];cnt=collections.Counter()
for o in keep:
    l=o.pop('_l');k=o.pop('_k');d=o.pop('_d');a=o.pop('_a');c=o.pop('_c');u=o.pop('_u')
    if not o['n']:o['n']=f"Parking {l}";cnt[l]+=1;o['n']+=f" {cnt[l]}" if cnt[l]>1 else ''
    o['near']=('Covered. ' if u else '')+(f'About {int(c)} spaces. ' if c else 'Large car park. ' if a>4000 else '')+(f"By the {LN(l,k)}." if d<120 else f"{int(round(d,-1))} m from the {LN(l,k)}, in a straight line.")
rec+=keep;print(' parking',[(o['n'],o['near']) for o in keep])
used=[]
for x,y,g,n,d in ch:
    if any(math.dist((x,y),u)<120 for u in used) or len(used)>=C.get('maxc',8):continue
    used.append((x,y));t2=num(g.get('socket:type2','')) or 0;ccs=num(g.get('socket:type2_combo','')) or 0;c=num(g.get('capacity','')) or t2+ccs;kw=[v for k,v in g.items() if k.endswith(':output')]
    kws=max([num(v) or 0 for v in kw] or [0]);rec.append({'t':'charger','n':'EV charging','x':round(x,1),'y':round(y,1),'near':f"{int(round(d,-1))} m from the {n if re.search('lift|gondola|bahn$|Télés',n) else n+' lift'}, in a straight line.",'ev':', '.join(v for v in [f'{int(c)} points' if c and c>1 else '1 point' if c else 'Number of points not listed',f'up to {kws:g} kW' if kws else ''] if v)+(f" ({g['operator']})" if g.get('operator') else '')})
print(' chargers',len(used))
# ---- places, home
pls=[]
for e in els:
    g=e['g']
    if g.get('place') in('town','village','hamlet','suburb','neighbourhood') and g.get('name') and e.get('p'):
        x,y=XY(*e['p'][:2]);
        if 0<x<WX and 0<y<WY:pls.append((g['name'],round(x),round(y),g['place']))
print(' places',pls)
hx,hy=XY(*C['home'][1:3]);rec.append({'t':'home','n':'My place','a':C['home'][0],'x':round(hx,1),'y':round(hy,1)})
# ---- room to turn
Ff=F.astype(float)
def grid(A,x,y):
    u=np.clip(x/WX*nx-.5,0,nx-1.001);v=np.clip((1-y/WY)*ny-.5,0,ny-1.001);i=u.astype(int);j=v.astype(int);a=u-i;b=v-j
    return (A[j,i]*(1-a)+A[j,i+1]*a)*(1-b)+(A[j+1,i]*(1-a)+A[j+1,i+1]*a)*b
ob=[Polygon(list(zip(r['p'][::2],r['p'][1::2]))).buffer(2) for r in rec if r['t']=='bld' or r['t']=='parking' and len(r['p'])>6]
ob+=[LineString(list(zip(r['p'][::2],r['p'][1::2]))).buffer(4) for r in rec if r['t']=='road' and r['k']!='track' and not r['f']&1 and len(r['p'])>3];OB=unary_union(ob);prepare(OB)
oo=np.arange(0,61,2.)
def room(s):
    p=np.array(list(zip(s[::2],s[1::2])));d=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(p,axis=0).T))]);q=np.arange(0,d[-1],10)
    if len(q)<4:return []
    x=np.interp(q,d,p[:,0]);y=np.interp(q,d,p[:,1]);out=[]
    for i in range(len(q)):
        a=max(0,i-2);b=min(len(q)-1,i+2);t=np.array([x[b]-x[a],y[b]-y[a]]);t/=np.hypot(*t) or 1;tot=0;ends=[]
        for sg in(1,-1):
            X=x[i]-t[1]*sg*oo;Y=y[i]+t[0]*sg*oo;w=((grid(Ff,X,Y)>.5)&(oo>6))|contains_xy(OB,X,Y)&(oo>4)
            g=np.abs(np.gradient(grid(Z,X,Y),2.));g=np.convolve(np.pad(g,3,'edge'),np.ones(7)/7,'valid');k=np.argmax(w) if w.any() else len(oo)-1;m=np.argmax(g>.40) if (g>.40).any() else len(oo)-1
            e=min(k,m);tot+=oo[e];ends.append((x[i]-t[1]*sg*oo[e],y[i]+t[0]*sg*oo[e]))
        out.append((tot,ends))
    return out
for r in rec:
    if r['t']!='piste':continue
    a=room(r['main']);w=np.array([v[0] for v in a]) if a else np.array([40]);r['w']=int(round(np.median(w)/10)*10);r['wd']=int(np.median(w)>=80 and np.percentile(w,15)>=50);r['wp']=round(float((w>=60).mean())*100);polys=[]
    for s in r['segs']:
        a=room(s)
        if len(a)<6:continue
        w=median_filter(np.array([v[0] for v in a]),5);on=w>=60;i=0
        while i<len(on):
            if on[i]:
                j=i
                while j+1<len(on) and on[j+1]:j+=1
                if j-i>=5:
                    A=[v[1][0] for v in a[i:j+1]];BB=[v[1][1] for v in a[i:j+1]];sm=lambda q:[(np.mean([c[0] for c in q[max(0,k-1):k+2]]),np.mean([c[1] for c in q[max(0,k-1):k+2]])) for k in range(len(q))]
                    polys.append([int(round(c)) for q in sm(A)+sm(BB)[::-1] for c in q])
                i=j+1
            else:i+=1
    r['rm']=polys
def dump(f,L):open(OUT+f,'w').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in L)+'\n]\n')
dump('resort.json',rec);q=np.rint(Z*5).astype(int);dump('terrain.json',[[int(r[0])]+np.diff(r).tolist() for r in q]);rows=[]
for r in F.astype(int):
    e=np.flatnonzero(np.diff(np.concatenate([[0],r,[0]])));rows.append(np.diff(np.concatenate([[0],e])).tolist())
dump('forest.json',rows)
json.dump({'NX':nx,'NY':ny,'WX':WX,'WY':WY,'la0':B0[0],'lo0':B0[1],'kx':round(KX,3),'ky':round(KY,3),'zmin':round(Z.min()),'zmax':round(Z.max()),'places':pls,'km':round(sum((o['len']+o['extra'])/1000 for o in rec if o['t']=='piste'),1),'unlisted':unm,'missing':miss,'nb':nb},open(OUT+'meta.json','w'),ensure_ascii=False,indent=1)
print(' sizes',{f:os.path.getsize(OUT+f)//1000 for f in('resort.json','terrain.json','forest.json')},WX,WY)
