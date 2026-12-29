"""Opens every resort's page on desktop and phone sizes and uses each feature. python3 test.py FOLDER (holding the two site folders), statuses in /tmp/st_i.json and /tmp/st_t.json"""
import sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=sys.argv[1]));threading.Thread(target=S.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{S.server_port}/'
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
ST={'isola':open('/tmp/st_i.json').read(),'tignes':open('/tmp/st_t.json').read()};R={'isola':'isola-2000-map','tignes':'tignes-val-disere-map'}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for nm,vw in(('d',{'width':1300,'height':860}),('m',{'width':400,'height':840})):
        m=nm=='m';c=b.new_context(viewport=vw,reduced_motion='reduce',service_workers='block',timezone_id='Europe/Paris',has_touch=m,is_mobile=m)
        for r,d in R.items():
            g=c.new_page();g.on('pageerror',lambda e:print('PAGE ERROR',e))
            g.route('**/raw.githubusercontent.com/**',lambda q:q.fulfill(body=ST['isola' if 'isola' in q.request.url else 'tignes'],headers={'access-control-allow-origin':'*'}))
            g.route('**/static.avalanche.report/**',lambda q:q.abort());g.route('**/r.jina.ai/**',lambda q:q.abort())
            g.goto(U+d+'/');g.wait_for_function('window.__map',timeout=90000);g.evaluate('window.__hold=true');shot=lambda f,g=g:(g.evaluate('__map.frame(performance.now())'),g.screenshot(path=f));print('##',nm,r,g.inner_text('.tally').strip(),'| switches',g.locator('#bar button[aria-pressed]').count())
            for x in g.evaluate("__map.pistes.map(o=>o.n).slice(0,3)"):g.evaluate("n=>[...document.querySelectorAll('.tick')].find(e=>e.getAttribute('aria-label')===n+': skied').click()",x)
            g.click('#left');g.wait_for_timeout(700);print('  ',g.inner_text('.tally').strip(),'| list',g.locator('.tick').count(),'|',g.inner_text('#keyl'));shot(f'/tmp/sk_{r}_{nm}0.png')
            g.evaluate("__map.pick(__map.pistes[5],true)");g.click('#did');g.wait_for_timeout(500);print('  ',g.inner_text('#did'))
            g.click('#left');g.click('[data-v="Ski plan"]')
            for i in range(4):
                g.click(f'[data-p="{i}"]');g.wait_for_timeout(250);print('   plan',i,g.inner_text('.sum')[:60])
            g.click('[data-l="0"]');print('  ',g.inner_text('#didloop'));g.click('#didloop');g.click('[data-t="Pistes"]');print('  ',g.inner_text('.tally').strip())
            L=g.evaluate("(()=>{const o=__map.lifts.find(o=>{__map.pick(o);return !!document.getElementById('panob')});return o.n})()");g.click('#panob');g.wait_for_timeout(500);print('   panorama',L,'| follow',g.is_visible('#panog'))
            if m:
                g.click('#panog');g.evaluate("dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute',{alpha:120,beta:88,gamma:0,absolute:true}))");g.wait_for_timeout(700);print('  ',g.inner_text('.hint'));shot(f'/tmp/sk_{r}_{nm}1.png');g.click('#panog')
            g.click('#panox')
            for x in g.evaluate("__map.pistes.map(o=>o.n).slice(6,9)"):g.evaluate("n=>[...document.querySelectorAll('.star')].find(e=>e.getAttribute('aria-label')===n+': favourite').click()",x)
            g.evaluate("__map.pick(__map.pistes[9],true)");g.click('#favb');print('  ',g.inner_text('#favb'),'|',g.inner_text('#favc'));shot(f'/tmp/sk_{r}_{nm}3.png');g.click('#favc');print('   favourites list',g.locator('.star').count(),'|',g.inner_text('#keyf'),'| labels',g.evaluate("[...document.querySelectorAll('.lb.fav')].length"));g.evaluate("__map.pick(null)");shot(f'/tmp/sk_{r}_{nm}4.png');g.click('#favc');print('   back to',g.locator('.star').count())
            for k in('#wide','#nodrag','#open'):g.click(k)
            g.wait_for_timeout(500);shot(f'/tmp/sk_{r}_{nm}2.png');g.click('[data-v="Parking"]');g.wait_for_timeout(500)
        print('   stored',c.pages[-1].evaluate("Object.keys(localStorage).filter(k=>/done|fav/.test(k)).map(k=>k+':'+Object.keys(JSON.parse(localStorage[k])).length)"));c.close()
    b.close()
