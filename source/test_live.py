"""Refresh button: live reading, then the saved copy, then nothing. python3 test_live.py FOLDER (same folder as test.py)"""
import sys,json,threading,http.server,functools,datetime
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=sys.argv[1]));threading.Thread(target=S.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{S.server_port}/'
ST={'isola':json.load(open('/tmp/st_i.json')),'tignes':json.load(open('/tmp/st_t.json'))};now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=1)))
def page(j,key,shut):   # a bulletin page in the resort's format, with every piste closed or open
    h='<html><body><p>Mis à jour le '+now.strftime('%d/%m/%Y')+' à '+now.strftime('%H:%M')+'</p>'
    for k,ic in(('lift','CHAIRLIFT'),('piste','DOWNHILL_SKIING_BLUE')):
        for n in j['items'][k]:
            if n.startswith(key):h+=f'<div><img src="/i/{ic}.svg"><span>{n[len(key):].replace("&","&amp;")}</span><span>09:00 - 16:30</span><img src="/i/groomed.svg"><img src="/i/lp_runway_trail_{"closed" if shut else "opened"}.svg"></div>'
    return h
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for r,d in(('isola','isola-2000-map'),('tignes','tignes-val-disere-map')):
        mode={'live':'open','saved':True};c=b.new_context(viewport={'width':900,'height':700},reduced_motion='reduce',service_workers='block',timezone_id='Europe/Paris');g=c.new_page();g.on('pageerror',lambda e:print('PAGE ERROR',e))
        def live(q):
            if q.request.method=='OPTIONS':return q.fulfill(status=204,headers=CORS)
            if not mode['live']:return q.abort()
            u=q.request.url;key='' if r=='isola' else 'T:' if 'station=tignes' in u else 'V:';q.fulfill(body=page(ST[r],key,mode['live']=='shut'),headers={**CORS,'content-type':'text/html; charset=utf-8'})
        g.route('**/static.avalanche.report/**',lambda q:q.abort());g.route('**/r.jina.ai/**',live);g.route('**/raw.githubusercontent.com/**',lambda q:q.fulfill(body=json.dumps(ST[r]),headers=CORS) if mode['saved'] else q.abort())
        g.goto(U+d+'/');g.wait_for_function('window.__map',timeout=90000);g.evaluate('window.__hold=true');g.wait_for_function("document.getElementById('fresh').textContent=='Refresh'")
        op=lambda:g.evaluate("[__map.pistes.filter(o=>o.st===1).length,__map.pistes.length,__map.bul.at]")
        def press():g.evaluate("document.getElementById('fresh').click()");g.wait_for_function("!/Checking|^Refresh$/.test(document.getElementById('fresh').textContent)",timeout=30000);t=g.inner_text('#fresh');g.wait_for_timeout(3200);return t
        print('##',r,'opened live',op())
        mode['live']='shut';print('   live, all closed:',press(),op());mode['live']=None;print('   live down, saved copy older:',press(),op());mode['saved']=False;print('   both down:',press(),op());c.close()
    b.close()
