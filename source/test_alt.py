"""Altitude numbers sit on the right contour, and a tap reads the altitude. python3 test_alt.py FOLDER (same folder as test.py); screenshots in /tmp/al_*.png"""
import sys,threading,http.server,functools,json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=sys.argv[1]));threading.Thread(target=S.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{S.server_port}/'
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];ST={'isola':open('/tmp/st_i.json').read(),'tignes':open('/tmp/st_t.json').read()}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for r,d in(('isola','isola-2000-map'),('tignes','tignes-val-disere-map')):
        for nm,vw in(('d',{'width':1300,'height':860}),('m',{'width':400,'height':840})):
            m=nm=='m';c=b.new_context(viewport=vw,reduced_motion='reduce',service_workers='block',timezone_id='Europe/Paris',has_touch=m,is_mobile=m);g=c.new_page();g.on('pageerror',lambda e:print('PAGE ERROR',e))
            g.route('**/static.avalanche.report/**',lambda q:q.abort());g.route('**/r.jina.ai/**',lambda q:q.abort());g.route('**/raw.githubusercontent.com/**',lambda q:q.fulfill(body=ST['isola' if 'isola' in q.request.url else 'tignes'],headers={'access-control-allow-origin':'*'}))
            g.goto(U+d+'/');g.wait_for_function('window.__map',timeout=90000);g.evaluate('window.__hold=true')
            f=lambda:g.evaluate('__map.frame(performance.now())')
            def levels():return g.evaluate("""(()=>{const c=document.querySelector('canvas').getBoundingClientRect(),o=[];for(const e of document.querySelectorAll('.lb.lev'))if(e.style.visibility==='visible'){const b=e.getBoundingClientRect(),h=__map.hit(b.left+b.width/2,b.top+b.height/2);o.push([e.textContent,h?Math.round(__map.alt(h.x,h.y)):null]);}return o})()""")
            f();g.wait_for_timeout(200);f();a=levels();print('##',r,nm,'start view',len(a),a[:6]);g.screenshot(path=f'/tmp/al_{r}_{nm}0.png')
            g.evaluate("(()=>{const o=__map.pistes.find(o=>o.c==='blue'&&o.len>1200)||__map.pistes[0],q=o.main||o.segs[0],k=(q.length>>2)*2;__map.goto(q[k],q[k+1],200,42,1500,true)})()")
            for _ in range(3):f();g.wait_for_timeout(120)
            a=levels();off=[abs(int(t.replace(',','').split()[0])-z) for t,z in a if z];print('   close view',len(a),'numbers, worst error',max(off or [0]),'m',a[:5]);bx=g.evaluate("(()=>{const b=document.querySelector('#stage').getBoundingClientRect();return [b.x,b.y,b.width,b.height]})()")
            for fx,fy in((.5,.5),(.42,.62)):
                g.mouse.click(bx[0]+bx[2]*fx,bx[1]+bx[3]*fy);f();g.wait_for_timeout(120);f();print('   tap:',g.evaluate("(()=>{const e=document.querySelector('.lb.spot');return [e.textContent,e.style.visibility,(document.querySelector('.here')||{}).textContent||'',(document.querySelector('#card h2')||{}).textContent||'']})()"))
            g.screenshot(path=f'/tmp/al_{r}_{nm}1.png')
            g.evaluate("(()=>{__map.pick(null);const far=(x,y)=>Math.min(...[...__map.pistes,...__map.lifts].flatMap(o=>(o.segs||[o.p]).map(p=>{let d=1e9;for(let i=0;i<p.length;i+=2)d=Math.min(d,Math.hypot(p[i]-x,p[i+1]-y));return d})));let b=[0,0,0];for(let x=900;x<6000;x+=250)for(let y=900;y<5000;y+=250){const d=far(x,y);if(d>b[2]&&d<700)b=[x,y,d]}__map.goto(b[0],b[1],200,50,1300,true)})()")
            for _ in range(3):f();g.wait_for_timeout(120)
            g.mouse.click(bx[0]+bx[2]*.5,bx[1]+bx[3]*.5);f();g.wait_for_timeout(120);f();print('   empty snow:',g.evaluate("(()=>{const e=document.querySelector('.lb.spot'),c=document.querySelector('canvas').getBoundingClientRect(),h=__map.hit(c.left+c.width/2,c.top+c.height/2);return [e.textContent,e.style.visibility,'terrain '+__map.alt(h.x,h.y).toFixed(1),'card hidden '+document.getElementById('card').hidden]})()"));g.screenshot(path=f'/tmp/al_{r}_{nm}2.png')
            g.evaluate("document.querySelector('#layers [data-k=altitude]').click()");f();print('   switched off:',len(levels()));c.close()
    b.close()
