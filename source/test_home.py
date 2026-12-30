"""My place: address search (answers are canned), other matches, moving the pin by hand, reload, reset, no signal. python3 test_home.py FOLDER   Pictures go to /tmp/home_*.png"""
import sys,threading,http.server,functools,json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=sys.argv[1]));threading.Thread(target=S.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{S.server_port}/isola-2000-map/'
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];H={'access-control-allow-origin':'*'}
# lat, lon near each village
SPOT={'auron':(44.2256,6.9315),'flachau':(47.3440,13.3915),'tignes':(45.4690,6.9060),'isola':(44.1870,7.1580)}
def ign(q):
    la,lo=G['spot'];n='street' if 'only' in q.request.url else 'housenumber';q.fulfill(json={'features':[] if 'nowhere' in q.request.url else [{'properties':{'label':'12 Rue des Tests 06660 Ville','score':.9,'type':n},'geometry':{'coordinates':[lo,la]}},{'properties':{'label':'12 Rue de Paris','score':.9,'type':'housenumber'},'geometry':{'coordinates':[2.3,48.8]}}]},headers=H)
def osm(q):
    la,lo=G['spot'];q.fulfill(json=[] if 'nowhere' in q.request.url or 'only' in q.request.url else [{'display_name':'Hôtel <b>Test</b>, Rue des Pistes, Ville, France','category':'tourism','lat':str(la+.001),'lon':str(lo+.001)}],headers=H)
G={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for r in('auron','flachau','tignes','isola'):
        G['spot']=SPOT[r];m=r!='tignes';c=b.new_context(viewport={'width':400,'height':840} if m else {'width':1300,'height':860},has_touch=m,is_mobile=m,service_workers='block',timezone_id='Europe/Paris');g=c.new_page();g.on('pageerror',lambda e:print('PAGE ERROR',r,e))
        for u in('**/r.jina.ai/**','**/static.avalanche.report/**','**/raw.githubusercontent.com/**','**/images.weserv.nl/**'):g.route(u,lambda q:q.abort())
        g.route('**/data.geopf.fr/**',ign);g.route('**/nominatim.openstreetmap.org/**',osm)
        go=lambda:(g.goto(U+('' if r=='isola' else r+'/')),g.wait_for_function('window.__map',timeout=90000),g.evaluate('window.__hold=true'));f=lambda:g.evaluate('__map.frame(performance.now())')
        def settle():
            for i in range(4):f();g.wait_for_timeout(400)
        card=lambda:g.inner_text('#card').replace('\n',' / ')[:330];btn=g.locator('#views button').nth(1)
        go();print('##',r,'| title',g.title(),'| brand',g.inner_text('.brand'),'| button',btn.inner_text());btn.click();settle();print('  start:',card())
        def ask(t):
            if g.locator('#hn').count():g.click('#hn')
            g.fill('#ha',t);g.click('#hgo');g.wait_for_timeout(700);settle();print(f'  "{t}":',card())
        g.screenshot(path=f'/tmp/home0_{r}.png');ask('12 rue des tests');g.screenshot(path=f'/tmp/home_{r}.png')
        if g.locator('[data-h]').count():g.click('[data-h="0"]');settle();print('  other match:',card())
        g.screenshot(path=f'/tmp/home2_{r}.png')
        if r=='auron':ask('14 rue only');ask('nowhere street')
        g.reload();g.wait_for_function('window.__map',timeout=90000);g.evaluate('window.__hold=true');btn.click();settle();print('  after reload:',card(),'| button',btn.inner_text(),'| label',g.locator('.lb.home').inner_text())
        g.click('#mv');settle();print('  moving:',card());x=g.locator('#stage canvas').first.bounding_box();g.mouse.click(x['x']+x['width']*.42,x['y']+x['height']*.42);settle();print('  tapped:',card())
        print('  saved:',g.evaluate(f"localStorage.getItem('{r}-home')"));g.click('#hn');settle();g.click('#hr');settle();print('  reset:',card()[:140],g.evaluate(f"localStorage.getItem('{r}-home')"))
        if r=='auron':
            g.unroute('**/data.geopf.fr/**');g.unroute('**/nominatim.openstreetmap.org/**');g.route('**/data.geopf.fr/**',lambda q:q.abort());g.route('**/nominatim.openstreetmap.org/**',lambda q:q.abort());ask('12 rue des tests')
        c.close()
    b.close()
