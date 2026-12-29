#!/usr/bin/env python3
"""Builds every ski map from one shared core.
  python3 build.py [--private FILE] [--repos ISOLA_DIR TIGNES_DIR]
core/      shared code. ⟦name⟧ is filled from resorts/<resort>/slots.json, so a feature is written once and every resort gets it.
resorts/   what differs: slots.json (texts, coordinates, limits) and the map data.
out/<resort>/claude  files for the Claude artifact     out/<resort>/pages  files for GitHub Pages (one page, works offline, GPS)"""
import json,re,os,sys,shutil,subprocess,hashlib
H=os.path.dirname(os.path.abspath(__file__));P=lambda *a:os.path.join(H,*a);rd=lambda *a:open(P(*a),encoding='utf-8').read()
A=sys.argv[1:];priv=json.load(open(A[A.index('--private')+1])) if '--private' in A else {}
repos=dict(zip(('isola','tignes'),A[A.index('--repos')+1:A.index('--repos')+3])) if '--repos' in A else {}
SITE={'isola':'isola-2000-map','tignes':'tignes-val-disere-map'};VAR={'isola':'ISOLA_STATUS','tignes':'TIGNES_STATUS'};DATA=('terrain.json','forest.json','resort.json','status.json')
def fill(s,v):
    s=re.sub(r'⟦([^⟧]+)⟧',lambda m:v[m.group(1)],s);assert '⟦' not in s;return s
def lib():
    N=P('node_modules','three')
    if not os.path.exists(N):subprocess.run(['npm','i','--no-save','--silent','--prefix',H,'three@0.128.0'],check=True)
    return open(N+'/build/three.min.js').read(),open(N+'/examples/js/controls/OrbitControls.js').read()
esc=lambda t:t.replace('</script','<\\/script')
def once(s,a,b):assert s.count(a)==1,(s.count(a),a[:80]);return s.replace(a,b)
def pages(r,h,js,data):
    js,n=re.subn(r'const (?:total = [^\n]*?, )?get = async f => \{.*?(?=let terr, forest, data)','const get = async f => JSON.parse(document.getElementById(f).textContent);\n',js,count=1,flags=re.S);assert n==1
    tags=''.join(f'<script type="application/json" id="{k}">{esc(v)}</script>\n' for k,v in data.items());three,orbit=lib()
    i=h.index('<script src="https://cdnjs');k=h.index('</body>')
    h=h[:i]+tags+f'<script>window.{VAR[r]}="https://raw.githubusercontent.com/theogoogle/{SITE[r]}/data/status.json"</script>\n<script>/* three.js r128, MIT licence, (c) 2010-2021 three.js authors */\n'+esc(three)+'</script>\n<script>'+esc(orbit)+'</script>\n<script>'+esc(js)+'</script>\n'+h[k:]
    head='<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" sizes="192x192" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="theme-color" content="#2a78bd"><meta name="robots" content="noindex">'
    if 'viewport-fit=cover' not in h:
        h=once(h,'content="width=device-width,initial-scale=1"','content="width=device-width,initial-scale=1,viewport-fit=cover"');head+='<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">'
        h=h.replace('</style></head>','body{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}</style></head>',1)
    h=once(h,'<title>',head+'<title>')
    if 'id="update"' not in h:h=once(h,'<div class="tools">','<button id="update" hidden>New version ready. Tap to update</button>\n<div class="tools">')
    if '#update{' not in h:h=h.replace('#key a{','#update{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9;min-height:54px;padding:0 22px;border-radius:10px;background:var(--sun);font-weight:700;font-size:17px;box-shadow:0 0 0 3px var(--ink)}\n#key a{',1)
    ver=hashlib.sha256(h.encode()).hexdigest()[:12]
    h=once(h,'</body>','<script>'+rd('core','pages.js').replace('⟦ver⟧',ver)+'</script>\n</body>');return h,ver
for r in SITE:
    v=json.loads(rd('resorts',r,'slots.json'));mine=priv.get(r,{});vp={**v,**mine.get('slots',{})}
    data={f:rd('resorts',r,f) for f in DATA if os.path.exists(P('resorts',r,f))}
    C=P('out',r,'claude');G=P('out',r,'pages')
    for d in(C,G):shutil.rmtree(d,ignore_errors=True);os.makedirs(d)
    w=lambda d,f,t:open(os.path.join(d,f),'w',encoding='utf-8').write(t)
    w(C,'index.html',fill(rd('core','index.html'),vp)[:-1]);w(C,'app.js',fill(rd('core','app.js'),vp)[:-1])
    for f,t in data.items():
        if f=='resort.json' and mine.get('home'):t=once(t,'"t":"home",','"t":"home","a":'+json.dumps(mine['home'],ensure_ascii=False)+',')
        w(C,f,t)
    h,ver=pages(r,fill(rd('core','index.html'),v)[:-1],fill(rd('core','app.js'),v)[:-1],data)
    w(G,'index.html',h);w(G,'version.json',json.dumps({'v':ver})+'\n');w(G,'sw.js',fill(rd('core','sw.js'),v))
    if r in repos:
        for f in os.listdir(G):shutil.copy(os.path.join(G,f),repos[r])
    print(r,ver,len(h))
