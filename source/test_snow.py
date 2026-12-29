"""Snow lies deeper on north slopes, the Weather tab fills, and both live sources are read. python3 test_snow.py FOLDER; screenshots in /tmp/sn_*.png"""
import sys,threading,http.server,functools,json,datetime
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=sys.argv[1]));threading.Thread(target=S.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{S.server_port}/'
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];ST={'isola':open('/tmp/st_i.json').read(),'tignes':open('/tmp/st_t.json').read()};H={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
end=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=20)).isoformat()
TAB="## Bulletin neige et avalanches de Météo France du massif : %s\n\nValidité : 31 décembre 2026 à 18:00\n\n### Enneigement du massif\n\n| Altitude | Versant Nord | Versant Sud |\n| --- | --- | --- |\n| 1500 m | 60 cm | 40 cm |\n| 2000 m | 90 cm | 70 cm |\n| 2500 m | 150 cm | 110 cm |\n"
def eaws(c):return json.dumps({'bulletins':[{'regions':[{'regionID':r}],'validTime':{'endTime':end},'dangerRatings':[{'mainValue':'low','elevation':{'upperBound':'2000'}},{'mainValue':'considerable','elevation':{'lowerBound':'2000'}}],'snowpackStructure':{'comment':"Enneigement : bon.\n\nLimites skiables : vers 1300 m en nord, 1500 m en sud.\nQualité : moyenne."}} for r in('FR-23','FR-06')]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A)
    for r,d,m in(('isola','isola-2000-map','Mercantour'),('tignes','tignes-val-disere-map','Haute-Tarentaise')):
        for nm,vw in(('d',{'width':1300,'height':860}),('m',{'width':400,'height':840})):
            mob=nm=='m';c=b.new_context(viewport=vw,reduced_motion='reduce',service_workers='block',timezone_id='Europe/London',has_touch=mob,is_mobile=mob);g=c.new_page();g.on('pageerror',lambda e:print('PAGE ERROR',e));live={'on':False}
            def jina(q):
                if q.request.method=='OPTIONS':return q.fulfill(status=204,headers=H)
                q.fulfill(body=TAB%m,headers=H) if live['on'] and 'alti-mag' in q.request.url else q.abort()
            g.route('**/r.jina.ai/**',jina);g.route('**/static.avalanche.report/**',lambda q:q.fulfill(body=eaws(0),headers=H) if live['on'] else q.abort());g.route('**/raw.githubusercontent.com/**',lambda q:q.fulfill(body=ST['isola' if 'isola' in q.request.url else 'tignes'],headers=H))
            g.goto(U+d+'/');g.wait_for_function('window.__map',timeout=90000);g.evaluate('window.__hold=true');f=lambda:(g.evaluate('__map.frame(performance.now())'),g.wait_for_timeout(100),g.evaluate('__map.frame(performance.now())'))
            print('##',r,nm,'cm at 2,000 m north, flat, south:',g.evaluate("[1,0,-1].map(n=>Math.round(__map.snowDepth(2000,n)))"));f();g.screenshot(path=f'/tmp/sn_{r}_{nm}0.png')
            if nm=='d':
                g.evaluate("document.querySelector('#top').click()");f();g.screenshot(path=f'/tmp/sn_{r}_top.png')
                print('   cover north/south by altitude:',g.evaluate("[1600,1800,2000,2200,2400].map(z=>z+': '+[1,-1].map(n=>Math.round(__map.snowCover(z,n,0)*100)+'%').join(' / '))"))
                g.evaluate("__map.goto(3600,3300,160,30,3600,true)");f();g.screenshot(path=f'/tmp/sn_{r}_s.png');g.evaluate("document.querySelector('#layers [data-k=snow]').click()");f();g.screenshot(path=f'/tmp/sn_{r}_off.png');g.evaluate("document.querySelector('#layers [data-k=snow]').click()")
            g.evaluate("document.querySelector('#views [data-v=Weather]').click()");f();g.screenshot(path=f'/tmp/sn_{r}_{nm}1.png');print('  ',g.inner_text('#list').replace('\n',' ')[:330]);print('   tabs fit:',g.evaluate("document.getElementById('tabs').scrollWidth<=document.getElementById('tabs').clientWidth+1"))
            g.evaluate("document.querySelector('[data-t=Pistes]').click()");f();bx=g.evaluate("(()=>{const r=document.querySelector('canvas').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()");out=[]
            for q,(vx,vy) in enumerate(((.5,.5),(.12,.5),(.8,.42),(.5,.3))):
                g.evaluate("__map.goto(%s,60,38,700,true)"%('3300,900' if r=='isola' else '9000,4000'));f();g.mouse.click(bx[0]+bx[2]*vx,bx[1]+bx[3]*vy);f();g.wait_for_timeout(100);f();g.screenshot(path=f'/tmp/sp_{r}_{nm}{q}.png');out.append(g.evaluate("[document.querySelector('.lb.spot').style.visibility,document.getElementById('card').hidden]"))
            print('   tapped snow, label shown:',out);g.evaluate("__map.pick(null)")
            live['on']=True;g.reload();g.wait_for_function('window.__map',timeout=90000);g.evaluate('window.__hold=true');g.wait_for_function("__map.snow.n[0]===60&&__map.snow.risk",timeout=20000);print('   live:',g.evaluate("[__map.snow.n,__map.snow.s,__map.snow.until,JSON.stringify(__map.snow.risk),__map.snow.limits]"));g.evaluate("document.querySelector('[data-t=Weather]').click()");print('   risk line:',g.evaluate("document.getElementById('list').innerText.split('off-piste').pop().trim().split('\\n')[0]"),'| resort time',(datetime.datetime.fromisoformat(end)+datetime.timedelta(hours=1)).strftime('%H:%M'));c.close()
    b.close()
