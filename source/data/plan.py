#!/usr/bin/env python3
"""Ski plans (loops from the village and back) and the pistes that need a drag lift. python3 plan.py RESORT   rewrites ../resorts/<resort>/resort.json"""
import json,sys,os,math,re,collections,itertools,heapq,numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra,breadth_first_order
from config import CONF
r0=sys.argv[1];H=os.path.dirname(os.path.abspath(__file__));O=f'{H}/../resorts/{r0}/';M=json.load(open(O+'meta.json'));C=CONF[r0]
R=[r for r in json.load(open(O+'resort.json')) if r['t']!='plan'];Z=np.array([np.cumsum(r)/5 for r in json.load(open(O+'terrain.json'))]);ny,nx=Z.shape;WX,WY=M['WX'],M['WY']
def alt(x,y):
    u=min(nx-1.001,max(0,x/WX*nx-.5));v=min(ny-1.001,max(0,(1-y/WY)*ny-.5));i=int(u);j=int(v);a=u-i;b=v-j
    return float((Z[j,i]*(1-a)+Z[j,i+1]*a)*(1-b)+(Z[j+1,i]*(1-a)+Z[j+1,i+1]*a)*b)
def dense(p,s=10):
    p=list(zip(p[::2],p[1::2]));o=[p[0]]
    for a,b in zip(p,p[1:]):
        n=max(1,int(math.dist(a,b)/s));o+=[(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n) for k in range(1,n+1)]
    return o
N=[];own=[];E=[]                                   # nodes, owner record, edges (a,b,kind)
FAC={'green':1,'blue':1.05,'red':5,'black':40,'link':1.6}
for ri,r in enumerate(R):
    if r['t'] not in('piste','link'):continue
    for s in(r['segs'] if r['t']=='piste' else [r['p']]):
        d=dense(s);k=len(N)
        for q in d:N.append((*q,alt(*q)));own.append(ri)
        flat=r['t']=='link' and abs(N[k][2]-N[-1][2])<8
        for i in range(k,len(N)-1):
            E.append((i,i+1,ri))
            if flat:E.append((i+1,i,ri))
X=np.array(N);own=np.array(own);T=cKDTree(X[:,:2])
for i,near in enumerate(T.query_ball_point(X[:,:2],30)):
    for j in near:
        if own[j]!=own[i] and X[j,2]<=X[i,2]+3:E.append((i,j,-1))
ends=[i for i in range(len(N)) if i==0 or i==len(N)-1 or not(math.dist(X[i][:2],X[i-1][:2])<21 and own[i]==own[i-1]) or not(math.dist(X[i][:2],X[i+1][:2])<21 and own[i]==own[i+1])]
for i in ends:
    for j in T.query_ball_point(X[i,:2],C.get('join',65)):
        if own[j]!=own[i] and math.dist(X[i][:2],X[j][:2])>=30:
            if X[j,2]<=X[i,2]+3:E.append((i,j,-1))
            if X[i,2]<=X[j,2]+3:E.append((j,i,-1))
col=lambda ri:R[ri]['c'] if R[ri]['t']=='piste' else 'link'
def cost(a,b,ri):
    L=math.dist(X[a],X[b])
    return max(.5,L)*(3 if ri<0 else FAC[col(ri)] if R[ri]['t']=='piste' else FAC['link']*(3 if R[ri]['c'] in('red','black') else 1))+(4 if ri<0 else 0)
A=np.array([(a,b,cost(a,b,ri)) for a,b,ri in E]);n=len(N);W=csr_matrix((A[:,2],(A[:,0].astype(int),A[:,1].astype(int))),shape=(n,n))
L=[r for r in R if r['t']=='lift'];BI=C.get('both',());TW=C.get('transfer',130);Q='\u200b'
L+=[dict(l,p=[v for q in list(zip(l['p'][::2],l['p'][1::2]))[::-1] for v in q],n=l['n']+Q,bot=l['top'],top=l['bot']) for l in L if l['n'] in BI];XF={(a['n'],b['n']) for a in L for b in L if a['n'].strip(Q)!=b['n'].strip(Q) and math.dist(a['p'][-2:],b['p'][:2])<TW and 'Moving carpet' not in(a['k'],b['k']) and not a['k']==b['k']=='Drag lift'}
hx,hy=C.get('base') and [(C['base'][1]-M['lo0'])*M['kx'],(C['base'][0]-M['la0'])*M['ky']] or [next(r for r in R if r['t']=='home')[k] for k in 'xy']
LR=C.get('reach',70);nearn=lambda x,y,r:T.query_ball_point((x,y),r)
base=[];print(r0,'nodes',n,'base nodes',len(base),'alt %.0f'%alt(hx,hy))
bot={l['n']:nearn(*l['p'][:2],LR) for l in L};top={l['n']:nearn(*l['p'][-2:],LR) for l in L};LL={l['n']:l for l in L}
base=sorted({p for l in L if (math.dist(l['p'][:2],(hx,hy))<C.get('walk',400) or l['n'] in C.get('start',())) and l['k']!='Moving carpet' for p in bot[l['n']]})
print(' lifts without piste at top/bottom:',[l for l in LL if not top[l] or not bot[l]])
# ---- which pistes can be reached and left without a drag lift
VAL=set(C.get('valley',()))|{l['n'] for l in L if math.dist(l['p'][:2],(hx,hy))<C.get('walk',400)}|set(C.get('start',()))
def flood(back,ok):
    adj=collections.defaultdict(list)
    def e(a,b):
        if back:adj[b].append(a)
        else:adj[a].append(b)
    for a,b,_ in E:e(a,b)
    for l in L:
        if not ok(l):continue
        for p in bot[l['n']]:e(p,'B'+l['n'])
        for q in top[l['n']]:e('T'+l['n'],q)
        e('B'+l['n'],'T'+l['n'])
    for a,b in XF:
        if ok(LL[a]) and ok(LL[b]):e('T'+a,'B'+b)
    # the drawn lines have gaps: follow each piste down past them, and count a lift whose end is a short glide away
    for ri,r in enumerate(R):
        if r['t']=='piste':
            I=sorted(np.where(own==ri)[0],key=lambda i:-X[i,2])
            for i,j in zip(I,I[1:]):e(i,j)
            for l in L:
                if l['k']=='Moving carpet' or not ok(l):continue
                if math.dist(l['p'][-2:],X[I[0]][:2])<240 and X[I[0],2]<=alt(*l['p'][-2:])+6:e('T'+l['n'],I[0])
                if math.dist(l['p'][:2],X[I[-1]][:2])<240 and X[I[-1],2]>=alt(*l['p'][:2])-6:e(I[-1],'B'+l['n'])
    st=['B'+v for v in VAL if v in LL and ok(LL[v])]+([p for v in VAL if v in LL for p in bot[v]] if back else [])
    seen=set(st);q=collections.deque(st)
    while q:
        a=q.popleft()
        for b in adj[a]:
            if b not in seen:seen.add(b);q.append(b)
    return seen
nodrag=lambda l:l['k']!='Drag lift'
f=flood(False,nodrag);b=flood(True,nodrag);no=f&b;dr=[]
for ri,r in enumerate(R):
    if r['t']=='piste':
        r.pop('dr',None);I=np.where(own==ri)[0]
        if min(np.mean([i in f for i in I]),np.mean([i in b for i in I]))<.5:r['dr']=1;dr.append(r['n'])
    if r['t']=='lift' and r['k'] not in('Drag lift','Moving carpet'):
        r.pop('dr',None)
        if bot[r['n']] and 'B'+r['n'] not in f:r['dr']=1;print('  lift only by drag:',r['n'])
print(' need a drag lift:',dr)
# ---- loops
V={'Gondola':5,'Cable car':7,'Funicular':8,'Chairlift':2.3,'Drag lift':2.6,'Moving carpet':.7};KMH={'green':8,'blue':8,'red':6,'black':5,'link':6}
up=lambda l:(4 if l['k'] in('Drag lift','Moving carpet') else 6)+l['len']/(5 if l.get('fast') else V[l['k']])/60
src=[l for l in LL if (top[l] or any(a==l for a,_ in XF)) and l not in C.get('noplan',())]
D,PR={},{}
for l in src:
    if not top[l]:continue
    d,p,s=dijkstra(W,indices=top[l],return_predecessors=True,min_only=True);D[l]=d;PR[l]=p
def path(l,targets):
    if l not in D:return None
    d=D[l][targets];k=int(np.argmin(d))
    if not np.isfinite(d[k]):return None
    j=targets[k];o=[j]
    while PR[l][j]>=0:j=PR[l][j];o.append(j)
    return o[::-1]
EO={(a,b):ri for a,b,ri in E if ri>=0}
def ln(q):return sum(math.dist(X[a],X[b]) for a,b in zip(q,q[1:]))
def mx(q):
    d=np.concatenate([[0],np.cumsum([math.dist(X[a][:2],X[b][:2]) for a,b in zip(q,q[1:])])]);s=np.arange(0,d[-1]+.01,5)
    if len(s)<13:return 0
    z=np.interp(s,d,X[q,2]);return max(0,int(round(float(((z[:-12]-z[12:])/60).max())*100)))
def steps(q):
    o=[[own[q[0]],[q[0]]]]
    for a,b in zip(q,q[1:]):
        if own[b]!=o[-1][0]:o.append([own[b],[a,b]])
        else:o[-1][1].append(b)
    def nm(ri):return R[ri]['n'] if R[ri]['t']=='piste' else None
    g=[]
    for ri,p in o:
        if g and g[-1][0]==nm(ri):g[-1][1]+=p[1:];continue
        g.append([nm(ri),p])
    ch=True
    while ch and len(g)>1:                          # short bits join their neighbour
        ch=False;k=min(range(len(g)),key=lambda i:ln(g[i][1]) if (g[i][0] is None or ln(g[i][1])<90) else 1e9);l=ln(g[k][1])
        if l<(260 if g[k][0] is None else 90):
            if k>0 and (k==len(g)-1 or g[k-1][0] is not None):g[k-1][1]+=g[k][1][1:];g.pop(k)
            else:g[k+1][1]=g[k][1]+g[k+1][1][1:];g.pop(k)
            ch=True
            i=0
            while i<len(g)-1:
                if g[i][0]==g[i+1][0]:g[i][1]+=g[i+1][1][1:];g.pop(i+1)
                else:i+=1
    out=[]
    for nme,p in g:
        r=next((r for r in R if r['t']=='piste' and r['n']==nme),None);c=r['c'] if r else 'blue';l=ln(p)
        if l<25:continue
        out.append({'k':'ski','n':nme or 'Link path','c':c,'top':round(X[p[0],2]),'bot':round(X[p[-1],2]),'len':int(round(l,-1)),'min':l/(KMH[c]*1000/60),'mx':mx(p),'tip':'','p':[round(float(v),1) for i in p for v in X[i][:2]]})
    return out
S={}
for a in src:
    for b in src+['HOME']:
        q=path(a,base if b=='HOME' else bot[b]) if (base if b=='HOME' else bot[b]) else None
        if q is None or b!='HOME' and b==a and ln(q)<150:continue
        s=steps(q)
        if not s and b!='HOME' and ln(q)>120:continue
        c=collections.Counter()
        for x in s:c[x['c']]+=x['len']
        if c['black'] or c['red']>C.get('redmax',900):continue
        S[a,b]=(s,c)
for a,b in XF:
    if a in src and b in src:S[a,b]=([],collections.Counter())
for a in src:
    if a.endswith(Q) and any(math.dist(LL[a]['p'][-2:],LL[b]['p'][:2])<60 for b in LL if not b.endswith(Q) and (math.dist(LL[b]['p'][:2],(hx,hy))<C.get('walk',400) or b in C.get('start',()))):S[a,'HOME']=([],collections.Counter())
st0=[l for l in src if math.dist(LL[l]['p'][:2],(hx,hy))<C.get('walk',400) or l in C.get('start',())];print(' start lifts',st0,'transitions',len(S))
endok=lambda a:(a,'HOME') in S
loops=[];LMAX=C.get('lmax',4)
def go(seq,sk,c,t,used):
    a=seq[-1]
    if endok(a):
        s,k=S[a,'HOME'];cc=c+k;tt=t+sum(x['min'] for x in s);loops.append((list(seq),sk+s,cc,tt))
    if len(seq)>=LMAX:return
    for b in src:
        if (a,b) in S and (b not in used and (b.strip(Q) not in {u.strip(Q) for u in used} or b.endswith(Q) and (b,'HOME') in S and a.strip(Q)!=b.strip(Q))):
            s,k=S[a,b];tt=t+sum(x['min'] for x in s)+up(LL[b])
            if tt>C.get('tmax',95):continue
            go(seq+[b],sk+s+[b],c+k,tt,used|{b})
for l in st0:go([l],[l],collections.Counter(),up(LL[l]),{l})
def lift(l):
    q=LL[l];dn=l.endswith(Q) and q['bot']>q['top'];l=l.strip(Q);return {'k':'lift','n':l,'c':'lift','kind':q['k'],'top':q['top'],'bot':q['bot'],'len':q['len'],'min':up(q),'tip':'Ride the cabin back down' if dn else '','p':q['p']}
def mk(lp):
    seq,sk,c,t=lp;st=[dict(lift(x)) if isinstance(x,str) else dict(x) for x in sk]
    for s in st:s['min']=max(1,round(s['min']))
    ski=[s for s in st if s['k']=='ski'];km=sum(s['len'] for s in ski)/1000;by=collections.Counter()
    for s in ski:by[s['n']]+=s['len']
    names=[n for n,_ in by.most_common() if n!='Link path'];m=max([s['mx'] for s in ski] or [0]);cs={s['c'] for s in ski};rd=sum(s['len'] for s in ski if s['c']=='red')
    col='Greens only.' if cs=={'green'} else 'Blues only.' if cs=={'blue'} else 'Greens and blues.' if cs<={'green','blue'} else (f"Mostly easy, with {rd} m on a red." if rd<.45*km*1000 else f"{rd/1000:.1f} km of it is officially red.")
    k=collections.Counter(LL[x]['k'] for x in seq);lf=', '.join(f"{v} {('drag lift' if a=='Drag lift' else a.lower())}{'s' if v>1 else ''}" for a,v in k.items())
    p=np.array(st[-1]['p'] if len(st) else []).reshape(-1,2);allp=np.concatenate([np.array(s['p']).reshape(-1,2) for s in st]);dirv=allp[np.argmax([alt(*q) for q in allp[::5]])*5]-np.array([hx,hy]);az=int((math.degrees(math.atan2(dirv[0],dirv[1]))+180)%360)
    return {'n':' and '.join(names[:2]) if names else seq[0],'az':az,'d':f"{col} Steepest part about {m}%. {lf[0].upper()+lf[1:]}.",'min':sum(s['min'] for s in st),'km':round(km,1),'drop':sum(s['top']-s['bot'] for s in ski),'steps':st,'_s':set(by),'_b':by,'_l':set(seq),'_c':c,'_m':m}
def good(lp,nd):
    seq,sk,c,t=lp;tot=sum(c.values())
    if max([x['mx'] for x in sk if not isinstance(x,str)] or [0])>C.get('mmax',46):return False
    return tot>C.get('mintot',400) and (not nd or all(LL[x]['k'] not in('Drag lift',) for x in seq)) and not any(LL[x]['k']=='Moving carpet' for x in seq)
def score(p,t0,seen):
    c=p['_c'];tot=sum(c.values());L0=sum(p['_b'].values());new=sum(v for k,v in p['_b'].items() if k not in seen)/max(1,L0)
    return min(p['km'],t0/11)*1.0+(5.5 if seen else 1)*new-abs(p['min']-t0)/9-c['red']/C.get('redpen',150)-max(0,p['_m']-34)/7-.35*len(p['_l'])-(.8 if 'Link path' in p['_s'] else 0)-.5*sum(LL[x]['k']=='Drag lift' for x in p['_l'])
def choose(P,targets,seen):
    o=[]
    for t in targets:
        c=[p for p in P if p['_s'] not in [q['_s'] for q in o] and p['min']<=t*1.5+6]
        if not c:break
        p=dict(max(c,key=lambda p:score(p,t,seen)));fr=[n for n,_ in p['_b'].most_common() if n not in seen and n!='Link path'];al=[n for n,_ in p['_b'].most_common() if n!='Link path'];nm=(fr+[n for n in al if n not in fr])[:2]
        p['n']=' and '.join(nm) if nm else p['n']
        if p['n'] in [q['n'] for q in o]:p['n']+=', by '+next((x.strip(Q) for x in p['_l'] if not any(x in q['_l'] for q in o)),'another way')
        o.append(p);seen=seen|p['_s']
    return o
rest=C.get('rest','in the village');new=[];clean=lambda p:{k:v for k,v in p.items() if k[0]!='_'}
for nd in(0,1):
    G1=[l for l in loops if good(l,nd)];G1.sort(key=lambda l:l[3]);P=[mk(l) for l in G1[:60]+G1[60::max(1,len(G1)//2500)]];print('  loops',len(loops),len(G1))
    if not P:print('  NO LOOPS nd',nd);continue
    stop=lambda n,m:{'stop':n,'min':m};x=C.get('targets',((30,),(35,45),(30,45,55,45)))
    a=choose(P,x[0],set());b2=choose(P,x[1],set());d=choose(P,x[2],set())
    if len(b2)<2:b2=(b2+a)[:2] if b2 else a
    if not a or not d:print('  too few loops');continue
    for name,start,parts in(('1 hour','',sum([[clean(p)] for p in a],[])+[stop('Photos, gloves and a breather',10)]),('2 hours','',[clean(b2[0]),stop(f'Hot drink {rest}',15)]+[clean(p) for p in b2[1:]]),('Full day','09:30',[clean(d[0])]+[clean(p) for p in d[1:2]]+[stop(f'Hot drink {rest}',20)]+[clean(p) for p in d[2:3]]+[stop(f'Lunch {rest}',75)]+[clean(p) for p in d[3:]] if len(d)>1 else [clean(d[0]),stop(f'Lunch {rest}',75),clean(d[0])])):
        r=dict({'t':'plan','n':name,'start':start,'min':sum(p['min'] for p in parts),'parts':parts},**({'nd':1} if nd else {}));new.append(r)
        print('  ==','no drag' if nd else 'any',name,r['min'],'min')
        for p in parts:print('      ',p.get('stop') or p['n'],p['min'],p.get('km',''),p.get('d',''),' > '.join(('^' if s['k']=='lift' else s['c'][0]+':')+s['n']+('' if s['k']=='lift' else f" {s['len']}/{s['mx']}") for s in p.get('steps',[])))
    # the longest easy run without stopping for a lift
    best=None
    for p in P:
        if p['_c']['red'] and not C.get('lred') or p['_m']>C.get('lmx',36):continue
        run=0;cur=[];rr=[]
        for s in p['steps']+[{'k':'lift'}]:
            if s['k']=='ski':cur.append(s)
            else:
                if sum(q['len'] for q in cur)>run:run=sum(q['len'] for q in cur);rr=cur
                cur=[]
        k=(run-22*p['min']-(1500 if any(LL[x]['n'].endswith(Q) for x in p['_l']) and run<1500 else 0)+(900 if run>=1200 and all(q['c']=='green' for q in rr) else 0),p,run,rr)
        if best is None or k[0]>best[0]:best=k
    if best:
        p=dict(clean(best[1]));gr=all(s['c']=='green' for s in best[3]);rl=sum(s['len'] for s in best[3] if s['c']=='red');p['n']=f"{best[2]/1000:.1f} km without stopping for a lift";p['lab']=max(best[3],key=lambda s:s['len'])['n'];p['d']=('All green' if gr else f'{rl/1000:.1f} km of it is officially red' if rl else 'Green and blue only')+f", from {best[3][0]['top']:,} m down to {best[3][-1]['bot']:,} m. "+p['d'].split('. ',1)[1]
        new.append(dict({'t':'plan','n':'Longest green' if gr else 'Longest gentle run' if rl else 'Longest easy run','start':'','min':p['min'],'parts':[p],'w':'part'},**({'nd':1} if nd else {})));print('  == longest',nd,new[-1]['n'],p['n'],p['min'],p['d'],[(s['n'],s['c'],s['len'],s.get('mx')) for s in p['steps']])
i=max(k for k,r in enumerate(R) if r['t']=='lift')+1;R[i:i]=new
open(O+'resort.json','w').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in R)+'\n]\n')
