"""Opens the app once, waits for the other resorts to be saved, cuts the network and switches resort. python3 test_offline.py FOLDER"""
import sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=sys.argv[1]));threading.Thread(target=S.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{S.server_port}/isola-2000-map/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);c=b.new_context(viewport={'width':400,'height':840},timezone_id='Europe/Paris');g=c.new_page();g.on('pageerror',lambda e:print('PAGE ERROR',e))
    g.goto(U);g.wait_for_function('window.__map',timeout=90000);n=0
    while g.evaluate("caches.open('isola-v2').then(c=>c.keys()).then(k=>k.filter(r=>r.url.endsWith('/')).length)")<6 and n<60:g.wait_for_timeout(1500);n+=1
    print('saved',g.evaluate("caches.open('isola-v2').then(c=>c.keys()).then(k=>k.map(r=>new URL(r.url).pathname).join(' '))"))
    S.shutdown();S.server_close();c.set_offline(True)
    for k in('flachau','auron','isola','tignes'):
        g.select_option('#resort',k);g.wait_for_url('**/isola-2000-map/'+('' if k=='isola' else k+'/'));g.wait_for_function('window.__map',timeout=90000);print('offline',k,g.title(),g.evaluate('__map.pistes.length'))
    b.close()
