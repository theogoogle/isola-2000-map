#!/usr/bin/env python3
"""Builds the ski maps from one shared core.
  python3 build.py [--private FILE] [--repos ISOLA_DIR TIGNES_DIR]
core/      shared code. ⟦name⟧ is filled from resorts/<resort>/slots.json, so a feature is written once and every resort gets it.
resorts/   what differs: slots.json (texts, coordinates, limits) and the map data.
out/app            the one app with all resorts, for the isola-2000-map site: Isola at the root, the others in a folder each
out/tignes-only    the older Tignes app, for the tignes-val-disere-map site
out/claude         the Claude artifact with all resorts: index.html loads the chosen one from its folder
out/tignes-claude  the older Tignes artifact"""
import json,re,os,sys,shutil,subprocess,hashlib
H=os.path.dirname(os.path.abspath(__file__));P=lambda *a:os.path.join(H,*a);rd=lambda *a:open(P(*a),encoding='utf-8').read()
A=sys.argv[1:];priv=json.load(open(A[A.index('--private')+1])) if '--private' in A else {}
repos=dict(zip(('isola','tignes'),A[A.index('--repos')+1:A.index('--repos')+3])) if '--repos' in A else {}
RES=('isola','auron','colmiane','valberg','tignes','flachau');SAVED={'isola':'isola-2000-map','tignes':'tignes-val-disere-map'}   # these two also have a copy of the bulletin saved by GitHub
VAR={'isola':'ISOLA_STATUS','tignes':'TIGNES_STATUS'};DATA=('terrain.json','forest.json','resort.json','status.json')
def app():
    # app.js with its parts put in where it says /*<name.js>*/
    return re.sub(r'/\*<(\w+\.js)>\*/',lambda m:rd('core',m[1]).rstrip(),rd('core','app.js'))
def fill(s,v):
    s=re.sub(r'⟦([^⟧]+)⟧',lambda m:v[m.group(1)],s);assert '⟦' not in s;return s
def lib():
    N=P('node_modules','three')
    if not os.path.exists(N):subprocess.run(['npm','i','--no-save','--silent','--prefix',H,'three@0.128.0'],check=True)
    return open(N+'/build/three.min.js').read(),open(N+'/examples/js/controls/OrbitControls.js').read()
esc=lambda t:t.replace('</script','<\\/script')
def once(s,a,b):assert s.count(a)==1,(s.count(a),a[:80]);return s.replace(a,b)
def pages(r,h,js,data,root,own=''):
    # root: the folder of the app with all resorts, own: the folder of this site's service worker and manifest, both seen from this page
    js,n=re.subn(r'const (?:total = [^\n]*?, )?get = async f => \{.*?(?=let terr, forest, data)','const get = async f => JSON.parse(document.getElementById(f).textContent);\n',js,count=1,flags=re.S);assert n==1
    tags=''.join(f'<script type="application/json" id="{k}">{esc(v)}</script>\n' for k,v in data.items());three,orbit=lib()
    i=h.index('<script src="https://cdnjs');k=h.index('</body>')
    h=h[:i]+tags+f'<script>window.SKI_ROOT="{root}";window.{VAR.get(r,"SKI_LIVE")}="'+(f'https://raw.githubusercontent.com/theogoogle/{SAVED[r]}/data/status.json' if r in SAVED else '1')+'"</script>\n<script>/* three.js r128, MIT licence, (c) 2010-2021 three.js authors */\n'+esc(three)+'</script>\n<script>'+esc(orbit)+'</script>\n<script>'+esc(js)+'</script>\n'+h[k:]
    head='<link rel="manifest" href="'+own+'manifest.webmanifest"><link rel="icon" type="image/png" sizes="192x192" href="'+own+'icon-192.png"><link rel="apple-touch-icon" href="'+own+'icon-192.png"><meta name="theme-color" content="#2a78bd"><meta name="robots" content="noindex">'
    if 'viewport-fit=cover' not in h:
        h=once(h,'content="width=device-width,initial-scale=1"','content="width=device-width,initial-scale=1,viewport-fit=cover"');head+='<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">'
        h=h.replace('</style></head>','body{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}</style></head>',1)
    if r=='isola' and root=='./':h=once(h,'<meta charset="utf-8">','<meta charset="utf-8"><script>try{const k=localStorage.getItem("ski-resort");if(/^(auron|colmiane|valberg|tignes|flachau)$/.test(k)&&!location.hash)location.replace(k+"/")}catch(e){}</script>')   # opens on the last resort
    h=once(h,'<title>',head+'<title>')
    if 'id="update"' not in h:h=once(h,'<div class="tools">','<button id="update" hidden>New version ready. Tap to update</button>\n<div class="tools">')
    if '#update{' not in h:h=h.replace('#key a{','#update{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9;min-height:54px;padding:0 22px;border-radius:10px;background:var(--sun);font-weight:700;font-size:17px;box-shadow:0 0 0 3px var(--ink)}\n#key a{',1)
    ver=hashlib.sha256(h.encode()).hexdigest()[:12]
    h=once(h,'</body>','<script>'+rd('core','pages.js').replace('⟦ver⟧',ver).replace('⟦own⟧',own).replace('⟦others⟧',json.dumps([('' if k=='isola' else k+'/') for k in RES] if root!='../isola-2000-map/' else []))+'</script>\n</body>');return h,ver
def put(d,f,t):
    f=P('out',d,f);os.makedirs(os.path.dirname(f),exist_ok=True);open(f,'w',encoding='utf-8').write(t)
def main():
    for d in('app','tignes-only','claude','tignes-claude'):shutil.rmtree(P('out',d),ignore_errors=True)
    for r in RES:
        v=json.loads(rd('resorts',r,'slots.json'));mine=priv.get(r,{});vp={**v,**mine.get('slots',{})}
        data={f:rd('resorts',r,f) for f in DATA if os.path.exists(P('resorts',r,f))}
        html=fill(rd('core','index.html'),vp)[:-1];js=fill(app(),vp)[:-1]
        cd={f:(once(t,'"t":"home",','"t":"home","a":'+json.dumps(mine['home'],ensure_ascii=False)+',') if f=='resort.json' and mine.get('home') else t) for f,t in data.items()}
        for d in([f'claude/{r}']+(['tignes-claude'] if r=='tignes' else [])):
            for f,t in cd.items():put(d,f,t)
            put(d,'app.js',js);put(d,'page.html' if d!='tignes-claude' else 'index.html',html)
        hp,jp=fill(rd('core','index.html'),v)[:-1],fill(app(),v)[:-1];sub='' if r=='isola' else r+'/'
        h,ver=pages(r,hp,jp,data,'./' if r=='isola' else '../','' if r=='isola' else '../');put('app',sub+'index.html',h);put('app',sub+'version.json',json.dumps({'v':ver})+'\n');print(r,ver,len(h))
        if r=='tignes':h,ver=pages(r,hp,jp,data,'../isola-2000-map/');put('tignes-only','index.html',h);put('tignes-only','version.json',json.dumps({'v':ver})+'\n')
    put('app','sw.js',rd('core','sw.js').replace('⟦id⟧','isola'));put('tignes-only','sw.js',rd('core','sw.js').replace('⟦id⟧','tignes'));put('claude','index.html',rd('core','loader.html'))
    for d,k in(('app','isola'),('tignes-only','tignes')):
        if k in repos:shutil.copytree(P('out',d),repos[k],dirs_exist_ok=True)
main()
