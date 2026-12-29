"""Planned lifts: the list opens, each entry opens its lift, the map label shows. python3 test_next.py FOLDER; screenshots /tmp/nx_*.png"""
import sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=sys.argv[1]));threading.Thread(target=S.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{S.server_port}/'
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];ST={'isola':open('/tmp/st_i.json').read(),'tignes':open('/tmp/st_t.json').read()};H={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for r,d in(('isola','isola-2000-map'),('tignes','tignes-val-disere-map')):
        for nm,vw in(('d',{'width':1300,'height':860}),('m',{'width':400,'height':840})):
            mob=nm=='m';c=b.new_context(viewport=vw,reduced_motion='reduce',service_workers='block',timezone_id='Europe/Paris',has_touch=mob,is_mobile=mob);g=c.new_page();g.on('pageerror',lambda e:print('PAGE ERROR',e))
            g.route('**/r.jina.ai/**',lambda q:q.abort());g.route('**/static.avalanche.report/**',lambda q:q.abort());g.route('**/raw.githubusercontent.com/**',lambda q:q.fulfill(body=ST['isola' if 'isola' in q.request.url else 'tignes'],headers=H))
            g.goto(U+d+'/');g.wait_for_function('window.__map',timeout=90000);g.evaluate('window.__hold=true');f=lambda:(g.evaluate('__map.frame(performance.now())'),g.wait_for_timeout(100),g.evaluate('__map.frame(performance.now())'));f()
            g.click('#tabs [data-t=Lifts]');g.click('details.next summary');f();g.wait_for_timeout(300);g.evaluate("document.querySelector('details.next').scrollIntoView()");g.screenshot(path=f'/tmp/nx_{r}_{nm}0.png')
            print('##',r,nm,g.evaluate("[...document.querySelectorAll('details.next div')].map(e=>e.firstChild.textContent+' = '+e.querySelector('em').textContent)"),'overflow',g.evaluate("document.querySelector('details.next').scrollWidth>document.querySelector('details.next').clientWidth"))
            n=g.locator('details.next div button').count()
            for i in range(n):
                g.locator('details.next div button').nth(i).click();f();assert g.is_visible('#card .nx')
                if i==0:g.wait_for_timeout(300);f();g.screenshot(path=f'/tmp/nx_{r}_{nm}1.png');print('  card:',g.inner_text('#card').replace('\n',' ')[:520])
            print('   card clear of the buttons:',g.evaluate("(()=>{const c=document.getElementById('card').getBoundingClientRect(),b=document.querySelector('#bar').firstElementChild.getBoundingClientRect();return innerWidth>760||c.top>=b.bottom})()"));g.evaluate("__map.pick(null)");
            if r=='isola':g.click('#views [data-v=Village]') if False else g.evaluate("__map.goto(3900,1900,200,35,2600,true)");f();g.screenshot(path=f'/tmp/nx_{r}_{nm}2.png')
            print('   opened',n,'| list still open',g.evaluate("document.querySelector('details.next').open"),'| labels',g.evaluate("[...document.querySelectorAll('.lb.next')].map(e=>e.textContent+' '+e.className+' '+getComputedStyle(e).textDecorationLine)"))
            g.fill('#q','zzz');print('   search with no match hides it:',g.locator('details.next').count()==0);c.close()
    b.close()
