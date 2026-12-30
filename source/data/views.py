#!/usr/bin/env python3
"""Adds the drive home and the panoramas from the lift tops. python3 views.py RESORT RAW_DIR   (RAW_DIR/views.json, routes.json)"""
import json,sys,os,re,math,numpy as np
from config import CONF
r0,RAW=sys.argv[1:3];H=os.path.dirname(os.path.abspath(__file__));O=f'{H}/../resorts/{r0}/';M=json.load(open(O+'meta.json'));C=CONF[r0]
R=[r for r in json.load(open(O+'resort.json')) if r['t'] not in('view','route')];Z=np.array([np.cumsum(r)/5 for r in json.load(open(O+'terrain.json'))]);ny,nx=Z.shape;WX,WY,KX,KY=M['WX'],M['WY'],M['kx'],M['ky']
def alt(x,y):
    u=min(nx-1.001,max(0,x/WX*nx-.5));v=min(ny-1.001,max(0,(1-y/WY)*ny-.5));i=int(u);j=int(v);a=u-i;b=v-j
    return float((Z[j,i]*(1-a)+Z[j,i+1]*a)*(1-b)+(Z[j+1,i]*(1-a)+Z[j+1,i+1]*a)*b)
V=json.load(open(f'{RAW}/views.json'));E=V['bands'];RT=json.load(open(f'{RAW}/routes.json'))[r0];Re=6371000
p=[((lo-M['lo0'])*KX,(la-M['la0'])*KY) for lo,la in RT['g']];q=[p[0]]
for a in p[1:]:
    if math.dist(a,q[-1])>8:q.append(a)
R.append({'t':'route','n':C['drive'][0],'km':round(RT['km']),'min':round(RT['min']),'len':round(sum(math.dist(a,b) for a,b in zip(q,q[1:]))),'p':[round(v,1) for a in q for v in a]});print(r0,'drive',R[-1]['km'],'km',R[-1]['min'],'min, shown',R[-1]['len'],'m')
LL={r['n']:r for r in R if r['t']=='lift'};A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';NICE={'Cima Sud Argentera':'Monte Argentera','Point de Fond de Chambeyron':'Pointe de Fond de Chambeyron','Grand Pic de la Meije':'La Meije','Gran Paradiso':'Grand Paradis','Großer Hochkönig':'Hochkönig','Matrashaus':'Hochkönig','Hoher Dachstein':'Hoher Dachstein'};tot=0
for n,v in V['tops'][r0].items():
    if n not in LL:print('no lift',n);continue
    x,y=LL[n]['p'][-2:];h0=alt(x,y)+3;B=np.array(v['B'])/50.
    spots=[(x,y)]+[(x+q*np.cos(t),y+q*np.sin(t)) for q in(30,60) for t in np.arange(8)*np.pi/4];spots=[(X,Y,max(alt(X,Y)+2,0)) for X,Y in spots if abs(alt(X,Y)-(h0-3))<12]
    def ray1(br,sp,stop=1e9):
        a=math.radians(br);r=np.full(len(E),-9.);d=25.;X0,Y0,H0=sp;sa,ca=math.sin(a),math.cos(a)
        while d<stop:
            X,Y=X0+sa*d,Y0+ca*d
            if not(5<X<WX-5 and 5<Y<WY-5):break
            g=math.degrees(math.atan((alt(X,Y)-H0-d*d*.87/(2*Re))/d));k=next(i for i,e in enumerate(E) if d<=e)
            if g>r[k]:r[k]=g
            d+=max(12,WX/nx)
        return r
    ray=lambda br,stop=1e9:min((ray1(br,q,stop) for q in spots),key=lambda r:r.max())
    for i in range(1440):B[:,i]=np.maximum(B[:,i],ray(i*.25))
    vis=[]
    for p in v['V']:
        if p['m']<.04:continue
        m=ray(p['b'],p['d']-350).max();mm=min(p['m'],p['a']-m)
        if mm<.04:continue
        p['mm']=round(mm,3);s=(p.get('fr') or p['n']);p['name']=re.split(r';| / | - |/',s)[0].strip();vis.append(p)
    vis.sort(key=lambda p:-p['e']);keep=[]
    for p in vis:
        if any(q['name']==p['name'] or (abs((q['b']-p['b']+180)%360-180)<.7 and abs(q['d']-p['d'])<3500) or math.hypot((q['lat']-p['lat'])*KY,(q['lon']-p['lon'])*KX)<900 for q in keep):continue
        keep.append(p)
    keep=keep[:46];vs=np.zeros(B.shape,bool);m=np.full(1440,-90.)
    for k in range(len(E)):vs[k]=B[k]>m;m=np.maximum(m,B[k])
    rows=[]
    for k in range(len(E)):
        w=vs[k]|np.roll(vs[k],1)|np.roll(vs[k],-1);w&=B[k]>-8.9;q='';i=0
        while i<1440:
            if w[i]:c=min(4095,max(0,int(round((B[k,i]+20)*50))));q+=A[c>>6]+A[c&63];i+=1
            else:
                j=i
                while j<1440 and not w[j]:j+=1
                c=j-i;q+='!'+A[c>>6]+A[c&63];i=j
        rows.append(q)
    P=[[NICE.get(p['name'],p['name']),int(p['e']),round(p['d']/1000,1),round(p['b'],1),round(p['a'],2),int(p['mm']<.12)] for p in keep if p['mm']>=.05]
    rec={'t':'view','n':n,'h':round(h0-3),'B':rows,'P':P};tot+=len(json.dumps(rec));R.append(rec);print('  ',n,round(h0-3),'|',', '.join(f'{a[0]} {a[1]} {a[2]:.0f}km' for a in P[:6]))
open(O+'resort.json','w').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in R)+'\n]\n');print('  bytes',tot)
