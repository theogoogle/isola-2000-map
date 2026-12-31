#!/usr/bin/env python3
"""Writes resorts/<r>/slots.json for the resorts made with bake.py: Tignes' values, with what differs per resort.
  python3 slots.py            (run after bake.py, plan.py and views.py)"""
import json,os,math
H=os.path.dirname(os.path.abspath(__file__));R=lambda r,f:os.path.join(H,'..','resorts',r,f)
# settings of core/route.js: reach (m between a lift end and a piste), lifts to ride both ways, general hours where no bulletin gives them
TRIPS={'colmiane': {'hours': {'a': '08:45', 'z': '16:45'}}, 'flachau': {'reach': 120, 'both': ['G-Link', 'Panorama Link', 'Achterjet'], 'hours': {'a': '08:30', 'z': '16:00', 'later': [2, '16:15']}}}
HOURSRC={'colmiane': 'Closing times are the resort’s general hours, 8:45 to 16:45, <a href="https://www.explorenicecotedazur.com/?p=76261">as listed for this winter</a>.', 'flachau': 'Closing times are the general hours of <a href="https://www.snow-space.com/operationhours">Snow Space Salzburg</a> and <a href="https://www.shuttleberg.com/en/info-service/opening-hours">Shuttleberg</a>, 8:30 to 16:00, and 16:15 from February.'}
T=json.load(open(R('tignes','slots.json')));J=lambda v:json.dumps(v,ensure_ascii=False);js=lambda t:"'"+t.replace("'","\\'")+"'"
A='<a target="_blank" rel="noopener" href="';HOURS="Math.floor(o.min / 60)} h ${String(o.min % 60).padStart(2, '0')} min`"
MF='https://meteofrance.com/meteo-montagne/';SNOW0={'n':[5,40,80],'s':[0,20,50],'until':'2026-12-30T18:00:00+01:00'}
FRSRC='Elevation, buildings, roads, water and forest: '+A+'https://geoservices.ign.fr/">IGN</a> RGE ALTI and BD TOPO. Pistes, lifts, car parks and summits: © '+A+'https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, 30 December 2026.'
LP='https://bulletinv3.lumiplan.pro/bulletin.php?station=valberg'
D={
 'auron':dict(commune=['06660 Saint-Étienne-de-Tinée'],name='Auron',alps='Southern French Alps',near='Auron',town='the village',towns='village',valley='down the Tinée',alt=1608,vill=(5449,3478),
  bul="30T09:00",min=(25,11),live=[['','0054275170a40615b3662 https://www.skipass.com/neige/auron.html','calameo']],
  off='https://hiver.auron.com/bulletin-des-pistes/',offn='Auron’s bulletin',
  pmap=A[:-6]+'href="https://hiver.auron.com/wp-content/uploads/2026/11/auron-plan-pistes-2026-2027-v10.png">Auron piste map, winter 2026/27</a>',
  weather=dict(massif='Mercantour',region='FR-23',depths='https://www.alti-mag.com/stations/auron/meteo',avalanche=MF+'alpes-du-sud/risques-avalanche',links=[['Auron',MF+'auron/061201'],['Auron at 2,450 m',MF+'auron-2450m/061202']]),
  views=[['Whole resort',3900,3200,60,36,8200],['Village',5449,3478,60,30,1300],'Las Donnas','Haute Plane','Lieuson','Blainon','Chalvet Sud',['Saint-Étienne',5027,6700,20,32,2200]],park=(5230,3250),
  places=[['Auron',5449,3478,92],['Saint-Étienne-de-Tinée',5027,6823,80],['Chastellares',4985,2972,50]],
  cls='43 named pistes and 20 lifts are mapped, about 63 km measured along the centre lines. The resort advertises 135 km. Off-piste routes are left out',
  follow='resort’s own bulletin, which it posts the afternoon before, so from mid-afternoon the app shows the next day. If that bulletin cannot be read, the app uses the one on skipass.com, which has pistes only. The three carpets are kept for the ski school and are not in the bulletin one by one. Not mapped by name: Eterlou and Espace Freeride.</p>\n<p>1,419 buildings come from IGN with their surveyed heights. Roof shapes, colours and trees are illustrative',
  next=[dict(lift='Riou',tag='new gondola 2027',when='planned December 2027',text='To be replaced, with the Les Prés chairlift, by a two-part gondola from Le Riou to Sauma Longue, with a stop at the Chastellares car park.',src='https://nicepresse.com/stations-de-ski-renovation-de-domaines-jeunes-quel-avenir-pour-la-vie-en-montagne-les-pistes-de-lelue-colette-fabron-dans-nice-presse-dimanche/',by='mayor’s interview'),
        dict(lift='Les Prés',when='planned December 2027',text='To be replaced by the same two-part gondola, about 3,000 people an hour.',src='https://www.nicecotedazur.org/wp-content/uploads/2023/12/annexe-deliberation-8.5-remontee-mecanique-auron-visee-prefecture.pdf',by='project file')]),
 'colmiane':dict(commune=['06420 Valdeblore'],name='La Colmiane',alps='Southern French Alps',near='La Colmiane',town='the pass',towns='pass',valley='down the Vésubie',alt=1500,vill=(2372,3431),
  bul="30T09:00",min=(12,4),live=[['','https://colmiane.com/guide-pratique-valdeblore/bulletin-d-enneigement.html','picture']],
  off='https://colmiane.com/guide-pratique-valdeblore/bulletin-d-enneigement.html',offn='La Colmiane’s bulletin',
  pmap=A[:-6]+'href="https://colmiane.com/images/activites/Panneau-pistes-LaColmiane-BD.pdf">La Colmiane piste map</a>',
  weather=dict(massif='Mercantour',region='FR-23',depths='https://www.alti-mag.com/stations/la-colmiane/meteo',avalanche=MF+'alpes-du-sud/risques-avalanche',links=[['La Colmiane',MF+'la-colmiane/061531']]),
  views=[['Whole resort',2650,2700,15,36,3900],['Village',2372,3431,20,30,1100],'Télésiège du Pic','Téléski du Conquet','Téléski du Pic','Téléski du Col'],park=(2400,3300),
  places=[['La Colmiane',2372,3431,92],['Saint-Dalmas',618,3143,80],['Venanson',4800,1428,60]],
  cls='16 of the 18 pistes and 6 of the 7 lifts in the bulletin are mapped, about 14 km measured along the centre lines. The resort advertises 30 km',
  follow='resort’s bulletin of 30 December 2026. La Colmiane only posts a picture each morning, so the app reads the ticks from that picture. If the picture’s layout changes, the app keeps the last bulletin it could read. Not mapped by name: Accès direct télésiège and La Kiwi.</p>\n<p>653 buildings come from IGN with their surveyed heights. Roof shapes, colours and trees are illustrative',
  next=[]),
 'valberg':dict(commune=['06470 Péone', '06470 Beuil', '06470 Guillaumes'],name='Valberg',alps='Southern French Alps',near='Valberg',town='the village',towns='village',valley='through Beuil and the Cians gorges',alt=1675,vill=(2014,5847),
  bul="30T12:44",min=(25,12),live=[['',LP+'&lang=fr']],
  off=LP+'&lang=fr',offn='Valberg’s bulletin',
  pmap=A[:-6]+'href="https://www.valberg.com/app/uploads/2024/03/valberg-plan-des-istes-hiver26-27.pdf">Valberg piste map, winter 2026/27</a>',
  weather=dict(massif='Mercantour',region='FR-23',depths='https://www.alti-mag.com/stations/valberg/meteo',avalanche=MF+'alpes-du-sud/risques-avalanche',links=[['Valberg',MF+'valberg/060941'],['Beuil les Launes',MF+'beuil-les-launes/060161']]),
  views=[['Whole resort',3300,3500,20,38,8200],['Village',2014,5847,20,30,1300],'Croix du Sapet','Éguilles','Dreccia','Cimes de Ragès','Barzès','Raton',['Les Launes and Beuil',5700,5300,10,34,3000]],park=(2150,5600),
  places=[['Valberg',2014,5847,92],['Beuil',6700,5721,85],['Les Launes',4931,5311,75]],
  cls='57 named pistes and 25 lifts are mapped, about 54 km measured along the centre lines. The resort advertises 90 km',
  follow='resort’s bulletin of 30 December 2026. Cinivières is on the map but not in the bulletin.</p>\n<p>1,749 buildings come from IGN with their surveyed heights. Roof shapes, colours and trees are illustrative',
  next=[]),
 'flachau':dict(name='Flachau',alps='Austrian Alps',near='Flachau',town='the village',towns='villages',valley='on the A10 motorway',alt=920,vill=(15671,8655),
  bul="30T12:44",min=(40,30),live=[['','https://www.snow-space.com/openlifts','snowspace']],
  off='https://www.snow-space.com/openlifts',offn='Snow Space Salzburg’s bulletin',
  pmap=A[:-6]+'href="https://www.snow-space.com/PDF/Pistenpanorama/web_Skipanorama_SSPS_26_27.jpg">Snow Space Salzburg piste map, winter 2026/27</a>',
  weather=dict(massif='Flachau, Wagrain and St. Johann',region='AT-05-12',eaws='AT-05',at=1,avalanche='https://lawine.salzburg.at/en/',links=[['Flachau, Wagrain, St. Johann','https://www.snow-space.com/en/winter/information-ski-resort/live/weather-flachau-wagrain-st.johann'],['Flachau, 9 days','https://www.bergfex.com/flachau/wetter/']]),
  views=[['Whole resort',9000,6000,10,40,15500],['Flachau',15400,8900,60,30,3000],'Achterjet','Spacejet 2',['Grießenkareck',12700,6300,40,30,3600],['Wagrain',8933,7300,20,32,3200],'Grafenberg 1','Alpendorf gondola',['Shuttleberg',13900,3700,80,32,5600],['Kleinarl',10900,2300,290,32,3600]],park=(15173,9799),
  places=[['Flachau',15671,8655,93],['Wagrain',8933,7519,92],['St. Johann im Pongau',1320,9100,88],['Alpendorf',788,6282,75],['Kleinarl',10159,1500,80],['Flachauwinkl',15999,3867,80],['Reitdorf',14900,11300,60]],
  cls='71 named pistes and 54 lifts are mapped, about 112 km measured along the centre lines: Snow Space Salzburg (Flachau, Wagrain, St. Johann-Alpendorf) and the linked Shuttleberg (Flachauwinkl-Kleinarl). Zauchensee and Hahnbaum are left out',
  follow='resort’s own page of open lifts and pistes, 30 December 2026. Powder Piste, Fürstwand Piste and Family Run Kleinarl are not on that page. Not mapped by name: Family Run Bubble, Family Run Champion, Schüttalm Piste and Lumberjack Piste.</p>\n<p>The elevation data has about 30 m of detail, so short steep pitches can be steeper than shown.</p>\n<p>The 2,200 building outlines come from OpenStreetMap. Their heights are estimated from their size, and roof shapes, colours and trees are illustrative',
  next=[dict(lift='Achterjet',tag='last winter',when='new gondola in 2027',text='The 1988 gondola runs for its last season. A 10-seat gondola is planned on the same side for winter 2027/28.',src='https://www.sn.at/salzburg/wirtschaft/achterjet-geht-in-die-letzte-saison-flachau-bekommt-2027-eine-neue-zehner-gondel-art-681727',by='Salzburger Nachrichten'),
        dict(lift='Alpendorf gondola',when='after 2027, no date',text='Next to be replaced after the Achterjet.',src='https://www.sn.at/salzburg/wirtschaft/achterjet-geht-in-die-letzte-saison-flachau-bekommt-2027-eine-neue-zehner-gondel-art-681727',by='Salzburger Nachrichten')]),
}
for r,d in D.items():
    m=json.load(open(R(r,'meta.json')));L=json.load(open(R(r,'resort.json')));lift={o['n']:o for o in L if o['t']=='lift'};route=[o for o in L if o['t']=='route'][0];hi=max(o['e'] for o in L if o['t']=='peak');s=dict(T);WX,WY=m['WX'],m['WY'];big=r=='flachau';far=max(WX,WY)
    for q in d['next']:assert 'lift' not in q or q['lift'] in lift,q
    V=[]
    for v in d['views']:
        if isinstance(v,str):
            p=lift[v]['p'];x0,y0,x1,y1=p[0],p[1],p[-2],p[-1];az=round(math.degrees(math.atan2(x0-x1,y0-y1)))%360;v=[v.replace('Télésiège du ','').replace('Téléski du ','') if v!='Téléski du Pic' else 'Téléski du Pic',round((x0+x1)/2),round((y0+y1)/2),az,28,round(min(5200,lift[v]['len']*1.35+800))]
        V.append(js(v[0])+':['+', '.join(map(str,v[1:]))+']')
    V.append("Parking:[%d, %d, %d, 45, %d"%(*d['park'],20,2600 if big else 1500))
    dest=route['n']
    s.update({'id':r,'js.NX':f"{m['NX']}, NY = {m['NY']}, WX = {WX}, WY = {WY}",
     'js.json':', '.join((('' if i==0 else f"'{f}':")+str(os.path.getsize(R(r,f)))) for i,f in enumerate(('terrain.json','forest.json','resort.json','status.json')))+"}; let got = 0;\nconst total = Object.values(sizes).reduce((x, y) => x + y),",
     'js.top':str(m['zmax']+20),'js.window':'SKI_LIVE','js.lerp':str(max(200,m['zmax']-1490)),
     'js.THREE':'15000, 52000' if big else '9000, 34000','js.maxDistance':'28000' if big else str(round(far*2.4)),
     'towns':J(d.get('commune',[])),
     'llmin':f"{m['la0']}, {m['lo0']}",'llmax':f"{m['la0']+WY/m['ky']:.5f}, {m['lo0']+WX/m['kx']:.5f}",
     'js.replace':"[^A-Z0-9:]/g, ''), plainB = b => plain(b" if r=='auron' else "[.\\/]/g, ' ').replace(/ +/g, ' ').trim(), plainB = b => plain(b",'js.bul':d['bul'].replace('30T',"30T")+"', word:''}",
     'js.useStatus':'','js.piste':T['js.piste'],
     'js.items':"{ const id = plainB(n), v = j.items[k][n], q = 'x'; if (look[k][id]) continue; look[k][id] = v; (c[q] = c[q] || [0, 0])[0]++; if (",
     'js.scheduled':T['js.scheduled'].replace('(h >= 17 || h < 9)',"(h >= 17 || h < 9 || j.at.slice(11) === '16:59')"),
     'js.test':T['js.test'].replace("night[o.t + o.b[0][0]]","night[o.t + 'x']"),
     'js.length':str(d['min'][0]),'js.length2':f"{d['min'][1]});\nuseStatus(stat0);\n",
     'js.status':" && !o.nt, stText = o => o.nu ? 'Not published by the resort' : o.nt ? 'Announced in the morning' + (o.a ? `, usually ${o.a} to ${o.z}` : '') :",
     'js.round2':'','js.signs':dest,'js.fillText':f"{dest.upper()}', left ? 118 : 48, 96",
     'js.const3':', '.join(f'[{J(n)}, {x}, {y}, {p}]' for n,x,y,p in d['places'])[1:-1].rsplit(', ',1)[0],
     'js.fill':'My place','html.data':'My place','js.dataset':'My place','js.head':"My place', `${o.moved ?",'js.browser':".' : 'Village centre for now. Use Move pin to put it where you stay",'js.From':'my place',
     'js.length4':"{ const q = dense(pairs(route.p), 20), a = q[(q.length * .8) | 0]; label('sign', '"+dest+" ' + route.km + ' km by road', a[0], a[1], 18, 74, route); }",
     'js.dist':T['js.dist'] if big else '6500 ? (w < 600 ? 5 : 20) : 99, nl = dist > 6500 ? (w < 600 ? 2 : 8) : ',
     'js.dist2':'6500' if big else '5200','js.null':"My place':null, "+', '.join(V),'js.distanceTo':'17000' if big else str(round(far*1.25)),
     'js.piste2':" in ${({F:'Flachau', W:'Wagrain', J:'St. Johann', K:'Shuttleberg'})[o.d] || 'Flachau'}" if big else '',
     'js.Drive':f"{dest}', 'From {d['near']} {d['valley']}",'js.about':'o.min} min`' if big else HOURS,
     'js.sort':f"{m['la0']} + o.y / {m['ky']}).toFixed(5), lon = ({m['lo0']} + o.x / {m['kx']}",'js.longitude':f"{m['lo0']}) * {m['kx']}, y = (c.latitude - {m['la0']}) * {m['ky']}",
     'js.Above':f"{d['name']}', fm(o.e - {d['alt']}",'js.ending':'at '+d['town'] if r=='colmiane' else 'in '+d['town'],
     'js.when':"P.parts.some(o => (o.steps || []).map(stepOf).some(a => a && a.nt && !a.nu)) ? 'The resort announces the open slopes each morning.' : P.parts.some(o => (o.steps || []).map(stepOf).some(a => a && a.nu)) ? `Every piste here is open in the bulletin of ${bul.when}. It does not cover lifts.` : ",
     'js.when2':'Check before you leave: ','js.station':d['off']+'">'+d['offn']+'</a>',
     'js.https':d['pmap'].split('https://',1)[1]+', or take the newest one from the resort’s website','js.fesses':'the pistes',
     'js.hypot':f"{d['vill'][0]}, y - {d['vill'][1]}",'js.from':d['name'],'js.i':'1100' if big else '800','js.target':'90' if big else '50',
     'js.closed':T['js.closed'].replace('o.nt)','o.nt && !o.nu)'),
     'html.scale':T['html.scale'].replace('Tignes and Val d’Isère',d['name']),'html.Interactive':d['name'],'html.lifts':'villages, gradient profiles, ski-down camera, family ski plans, summit panoramas from the lift tops, car parks and a no-drag-lift switch',
     'html.aside':d['name'],'html.from':f"{m['zmin']:,} m in the valley to {hi:,} m on the highest summit shown",'html.class':d['cls'],'html.follow':d['follow'],
     'html.which':f'resort does not publish.</p>\n<p>The drive to {dest}','html.router':'OpenStreetMap’s' if big else 'IGN’s','html.from2':f"{d['towns']} reaches it by cabin",'html.Check':'resort’s',
     'html.station':d['off'].replace('&','&amp;')+'">'+d['offn']+'</a></div>\n<button id="update" hidden>New version ready. Tap to update</button>\n','html.alps':d['alps'],
     'html.sources':FRSRC if not big else 'Elevation: Terrain Tiles (Mapzen, hosted by AWS). Everything else: © '+A+'https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, 30 December 2026.',
     'trip':J(TRIPS.get(r,{})),'html.hours':HOURSRC.get(r,'Closing times come from the resort’s bulletin.'),'bulletins':J(d['live']),'snow0':J({'n':[50,90,130],'s':[50,90,130],'until':'2026-12-30T18:00:00+01:00','limits':''} if big else {**SNOW0,'limits':''}),'weather':J(d['weather']),'next':J(d['next']),'checked':'30','zs':'[900, 1400, 1900]' if big else '[1500, 2000, 2500]'})
    if big:s['html.snowsrc']='the resort’s own depths for the valley and the mountain, spread by altitude. They are measured on the pistes, so off-piste there is often less.'
    json.dump(s,open(R(r,'slots.json'),'w'),ensure_ascii=False,indent=1);print(r,len(s))
