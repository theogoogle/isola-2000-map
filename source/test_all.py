"""Opens all six resorts of the one app on desktop and phone sizes. python3 test_all.py FOLDER [resort,...]   Pictures go to /tmp/all_*.png"""
import sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=sys.argv[1]));threading.Thread(target=S.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{S.server_port}/isola-2000-map/'
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];R=sys.argv[2].split(',') if len(sys.argv)>2 else ['auron','colmiane','valberg','flachau','tignes','isola']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for nm,vw in(('d',{'width':1300,'height':860}),('m',{'width':400,'height':840})):
        m=nm=='m'
        for r in R:
            c=b.new_context(viewport=vw,reduced_motion='reduce',service_workers='block',timezone_id='Europe/Paris',has_touch=m,is_mobile=m);g=c.new_page();g.on('pageerror',lambda e:print('PAGE ERROR',r,e))
            for u in('**/r.jina.ai/**','**/static.avalanche.report/**','**/raw.githubusercontent.com/**','**/images.weserv.nl/**'):g.route(u,lambda q:q.abort())
            g.goto(U+('' if r=='isola' else r+'/'));g.wait_for_function('window.__map',timeout=90000);g.evaluate('window.__hold=true');f=lambda:g.evaluate('__map.frame(performance.now())')
            print('##',nm,r,'|',g.title(),'|',g.locator('#resort').input_value(),g.locator('#resort option').count(),'|',g.inner_text('#key').replace('\n',' ')[:230])
            n=0
            for v in [x for x in g.evaluate("[...document.querySelectorAll('#views button')].map(b=>b.dataset.v)") if x not in('Ski plan',)][:(99 if nm=='d' else 3)]:
                g.evaluate("v=>document.querySelector(`#views [data-v=\"${v}\"]`).click()",v)
                for i in range(3):f();g.wait_for_timeout(60)
                g.screenshot(path=f'/tmp/all_{r}_{nm}{n}.png');n+=1
            g.evaluate("document.querySelector('#x')&&document.querySelector('#x').click()")
            for t in('Pistes','Lifts','Weather','Summits','PDF map'):
                g.evaluate("t=>document.querySelector(`#tabs [data-t=\"${t}\"]`).click()",t);g.wait_for_timeout(50);s=g.inner_text('#list');print('  ',t,len(s),'|',s[:150].replace('\n',' / '))
            g.evaluate("document.querySelector('#tabs [data-t=Lifts]').click()")
            for q in range(3):
                g.evaluate(f"__map.pick(__map.pistes[{q*3}],true)");f()
            print('   card',g.inner_text('#card')[:260].replace('\n',' / '));g.evaluate("__map.pick(__map.lifts[0],true)");f();print('   lift',g.inner_text('#card')[:260].replace('\n',' / '))
            g.evaluate("document.querySelector('#views [data-v=\"Ski plan\"]').click()");f();g.screenshot(path=f'/tmp/all_{r}_{nm}p.png');print('   plan',g.inner_text('#list')[:420].replace('\n',' / '))
            c.close()
    c=b.new_context(viewport={'width':1300,'height':860},service_workers='block');g=c.new_page();g.route('**/r.jina.ai/**',lambda q:q.abort());g.goto(U);g.wait_for_function('window.__map',timeout=90000)
    for k in('flachau','isola','valberg'):
        g.select_option('#resort',k)
        g.wait_for_url('**/isola-2000-map/'+('' if k=='isola' else k+'/'));g.wait_for_function('window.__map',timeout=90000);print('switched to',k,g.title())
    g.goto(U);g.wait_for_url('**/valberg/');print('reopened on',g.url[-9:]);b.close()
