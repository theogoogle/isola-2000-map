"""What differs between resorts: official piste names, colours and bulletin keys, lift names, starting point."""
G,B,R,K='green','blue','red','black'
def T(s,c):return {(x.split('=')[0]):(c,x.split('=')[-1]) for x in s.split(';')}
# ---------------- La Colmiane
CO={**T("L'Edelweiss;La Banane;Accès direct télésiège;Les Dahuts;La Kiwi",G),**T("Le Suc;L'Orange;Les Avocats;La Mandarine;La Citron",B),**T("Les Crêtes;Le Stade de slalom;Les Câbles;Les Myrtilles;La Balma;Les Airelles",R),**T("Les Bachas;La Diable",K)}
CL={'Jardin d\'Enfants (ESF)':('ESF beginners’ lift','Téléski Jardin d’enfants ESF'),'Banane':('Téléski de la Banane','Téléski de la Banane'),'Col':('Téléski du Col','Téléski du Col'),'Conquet':('Téléski du Conquet','Téléski du Conquet')}
# ---------------- Auron
AN={'Câbles':'Sous les câbles','Mélèzes':'Les Mélèzes','Traversée Ubac':'Traversée Ubac','Baisse':'La Baisse','Courtils':'Les Courtils','Familiale':'La Familiale','Stade':'Le Stade','Face':'La Face','Nabines':'Les Nabines','Chalvet':'Chalvet haut','Fournet':'Le Fournet','Prés':'Les Prés','Vallons':'Les Vallons','Combe des Abris':'La Combe des Abris','Lucas':'Le Lucas','Alpages':'Les Alpages','Bois Gaston':'Bois Gaston'}
AO={**T("Eterlou;Les Nabines;Télécorde",G),**T("Baudric;Blainon;Les Prés=Les Près;Les Vallons;Riou;Traversée 2000;Traversée Colombier;Traversée Ubac=Traversée UBAC;Ubac;Bouchiet;Champ Roulon;La Baisse=La baisse;La Familiale=La familiale;Butières;Les Alpages;Les Courtils;Gaudissart",B),
 **T("Ciavalet;Colombier;Fausse Olympique=Fausse olympique;Les Mélèzes;Stade 2B;Combe Armand=Combe armand;Haute Plane=Haute plane;Le Stade=Le stade;La Coupe;Le Fournet;Riounet;Bois Gaston=Bois gaston;Chalvet haut;Le Puy;La Croix, red=La Croix",R),**T("La Combe des Abris;Le Lucas;Mur du Riounet;Roche Iglière;La Croix;La Face=La face;Olympique;Sous les câbles;Lieuson",K)}
def an(n,d,ref,la,lo):
    if not n:return ('Télécorde',) if abs(la-44.246)<.0012 and abs(lo-6.909)<.002 else None
    if n=='La Croix' and d=='intermediate' or n=='La Croix' and d=='red':return ('La Croix, red',)
    return (AN.get(n,n),)
AF={'fast':1}
AL={'Blainon':('Blainon','',None,{}),'Nabines':('Nabines','',None,AF),'Prés':('Les Prés',''),'Butières':('Butières','',None,AF),'Lieuson':('Lieuson',''),'Pinatelle':('Pinatelle',''),'Las Donnas':('Las Donnas',''),'Télériou':('Télériou',''),'Ubac':('Ubac',''),'Éterlou':('Éterlou',''),'Gaudissart':('Gaudissart rope tow',''),'Riou':('Riou',''),'Chalvet Sud':('Chalvet Sud',''),'Dôme':('Dôme','',None,AF),'Abris':('Abris',''),'Haute Plane':('Haute Plane',''),'Colombier':('Colombier',''),"Jardin d'Enfants des Nabines":('Nabines children’s carpet',''),'Jardin des Neiges':('Jardin des Neiges carpet',''),'Tapis 3':('Third carpet','')}
# ---------------- Valberg
VO={**T("Débutants Beuil;Pinsons Beuil;Liaison Dreccia-Tête;Centaurées;Liaison Eguilles-Dreccia;Chemin des Fouines;Gentianes;Liaison Vasson;Alouettes;Débutants Launes;Pinsons Launes;Crêtes",G),**T("Gros Vallon;Clot de Maty;Joubarbes;Renards;Myosotis;Liaison Launes-Beuil;Mésanges;Pigeons;Combe Sainte-Marie=Combe Sainte Marie;Lupins",B),
 **T("Aigles;Bartavelles;Blanchons;Faucons;Grives;Lagopèdes;Géants Rouge;Serres;Anémones;Campanules;Cytises;Lys Martagon;Soldanelles;Violettes;X-Campanules;Biches;Chevreuils;Face de Dreccia;KL;Mouflons;Framboises;Tony;X-Tony;Cailles;Perdrix;Chardons;Genêts;Vallée Blanche",R),**T("Coqs de Bruyère;Géants Noire;Bouquetins;Chamois;La Noire;Jean Pazzi",K)}
def vn(n,d,ref,la,lo):
    if not n or n in('Liaison','Liaison Gentianes'):return None
    if n=='Géants':return ('Géants Noire' if d=='black' else 'Géants Rouge',)
    if n=='Pinsons':return ('Pinsons Beuil' if lo>6.976 else 'Pinsons Launes',)
    if n=='Débutant':return ('Débutants Beuil' if lo>6.974 else 'Débutants Launes',)
    return ({'La Tony':'Tony','La X-Tony':'X-Tony','Vallée blanche':'Vallée Blanche','Stade KL':'KL','Liaison Dreccia-Tete':'Liaison Dreccia-Tête'}.get(n,n),)
VL={'Éguilles':('Éguilles','TSD Eguilles',None,{'fast':1}),'Cinivières 2':('Cinivières 2','TK Cinivières'),'Cinivières 1':('Cinivières 1','TK Cinivières'),'Dreccia':('Dreccia','TS Dreccia'),'Croix du Sapet':('Croix du Sapet','TS Croix du Sapet'),'Clot de Maty':('Clot de Maty','TS Clos de Maty'),'Barzès':('Barzès','TS Barzès'),'Combe Sainte-Marie':('Combe Sainte-Marie','TK Combe Sainte Marie'),'Pra Brûlé':('Pra Brûlé','TK Pra Brûlé'),'Ragès':('Cimes de Ragès','TS Cimes de Ragès'),'Raton':('Raton','TK Raton'),'Tête du Sapet':('Tête du Sapet','TK Tête du Sapet'),'Vasson':('Vasson','TS Vasson'),'Launes':('Launes','TK Launes'),'Olympique':('Olympic','TK Olympic'),'Saint-Jean':('Saint-Jean','TK Saint Jean'),'Éguilles - Saint Jean':('Saint-Jean to Éguilles rope tow','Télécorde liaison Saint Jean-Eguilles'),'Bellecombe':('Bellecombe','TK Bellecombe'),'Bosquet':('Bosquet','TK Bosquet'),'Condamine':('La Condamine','TK La Condamine'),'Collet de Burles':('Collet de Burles','TK Collet de Burles'),'Petit Ourson':('Petit Ourson carpet',''),'Ourson':('Ourson carpet',''),'Garibeuil 1':('Garibeuil carpet 1','Tapis Garibeuil'),'Garibeuil 2':('Garibeuil carpet 2','Tapis Garibeuil')}
CONF={
 'colmiane':dict(off=CO,name=lambda n,d,ref,la,lo:({'Parc à Slalom':'Le Stade de slalom'}.get(n,n),) if n else None,
   lifts=lambda n,k,la,lo:('Télésiège du Pic','Télésiège du Pic') if n=='Pic' and k=='Chairlift' else ('Téléski du Pic','Téléski du Pic') if n=='Pic' else CL.get(n),home=('La Colmiane, at the pass',44.0705,7.2245),ele={'Pic de la Colmiane':0},maxb=1300,pa=180,pd=900),
 'auron':dict(off=AO,name=an,lifts=AL,home=('Auron village centre',44.2263,6.9302),maxb=1700,pd=600,pa=400),
 'valberg':dict(off=VO,name=vn,lifts=VL,home=('Valberg village centre',44.0953,6.9308),maxb=2000,pd=600,pa=500),
}
# ---------------- Flachau: Snow Space Salzburg (Flachau, Wagrain, St. Johann) and the linked Shuttleberg (Flachauwinkl-Kleinarl).
# Bulletin keys: area letter, colour and the name in the resort's own list. F Flachau, W Wagrain, J St. Johann, K Flachauwinkl-Kleinarl
FA={'F':'Flachau','W':'Wagrain','J':'St. Johann','K':'Flachauwinkl-Kleinarl'}
FO={}
def fo(a,c,s):
    for x in s.split(';'):
        n,k=x.split('=');FO[n]=(c,f'{a}:{c}:{k}' if k else '');FO_AREA[n]=a
FO_AREA={}
fo('F',R,'1 Hermann Maier World Cup=1 Hermann Maier Weltcupstrecke (Abfahrt Starjet 1);3 Starjet 3=3 Abfahrt Starjet 3;4 Achterjet=4 Abfahrt Achterjet;5 Spacejet 1=5 Abfahrt Spacejet 1;6 Spacejet 2=6 Abfahrt Spacejet 2;7 Spacejet 3, right=7 Abfahrt Spacejet 3 (rechts);7a Spacejet 3, left=7a Abfahrt Spacejet 3 (links)')
fo('F',B,'2 Starjet 2=2 Abfahrt Skiweg (Starjet 2 Bergstation bis Spacejet 2 Talstation);1a Piggyjet practice slope=1a Übungspiste Piggyjet;1b Hofleitenjet practice slope=1b Übungspiste Hofleitenjet;5b Bingojet practice slope=5b Übungspiste Bingojet;5c Dinojet practice slope=5c Übungspiste Dinojet;5d Speedyjet practice slope=5d Übungspiste Speedyjet')
fo('W',R,'12 Rote 8er=12 Abfahrt Rote 8er;14 Kammabfahrt=14 Kammabfahrt;15 Kogelalm=15 Kogelalmabfahrt;16 Flying Mozart to the valley=16 Flying Mozart Talabfahrt;17 Flying Mozart=17 Abfahrt Flying Mozart;21 Kühberg to the valley=21 Kühberg Talabfahrt;22 Grafenberg=22 Grafenberg Abfahrt 1;22 Vierer=22 Vierer Abfahrt;25 Spathkogel=25 Spathkogel;26 Sonntagskogel 2=26 Sonntagskogel 2;16a Hintere Widmoos=16a Hintere Widmoos;16b Vordere Widmoos=16b Vordere Widmoos - FIS Strecke;11 Rote 8er ski path=11 Skiweg Rote 8er')
fo('W',B,'11 Rote 8er to the valley=11 Rote 8er Talabfahrt;13a Wagrainis practice slope=13a Wagrainis Übungshang;13c Edelweiss practice slope=13c Übungshang Edelweiss;18a Flying Mozart practice slope=18a Übungshang Flying Mozart;18b Bergschlepplift=18b Bergschleppliftabfahrt;18c Egglift=18c Eggliftabfahrt;23a Grafenberg drag lift=23a Piste Grafenberg Schlepplift;23b Grafenberg practice slope=23b Übungshang Grafenberg;24 Hachau=24 Hachau Abfahrt;25 Sonntagskogel 1=25 Sonntagskogel 1;25a Sonntagskogel ski path=25a Skiweg Sonntagskogel')
fo('W',K,'14 Steilhang Mulde=14 Steilhang Mulde;15 Giftabfahrt=15 Giftabfahrt;25 Spathkogel Steilhang=25 Spathkogel Steilhang')
fo('J',B,'31 Hirschkogel=31 Hirschkogel;33 Kessel=33 Einfahrt Kessel;34 Buchau ski path=34 Buchau Skiweg;35 Obergass=35 Obergass;35a Obergass practice slope=35a Übungshang Obergass;35b Obergass practice slope=35b Übungshang Obergass;36 Alpendorf to the valley=36 Talabfahrt Alpendorf;37a Kreisten practice slope=37a Übungshang Kreisten')
fo('J',R,'30 Sonntagskogel=30 Sonntagskogel;31 Hirschkogel, red=31 Hirschkogel;35 Obergass, red=35 Obergass;34 Buchau=34 Buchau Abfahrt')
fo('J',K,'30 Habergeiss-Ritt=30 Habergeiss-Ritt;32 Stegbach=32 Stegbach Abfahrt;32a Schlangengrube=32a Schlangengrube;33 Hexenschuss=33 Hexenschuss')
fo('K',B,'Flachauwinkl beginner area=Beginners Area Flachauwinkl;Kleinarl beginner area=Beginners Area Kleinarl;Family Piste=Family Piste blau;Family Run Absolut to Family=Family Run Absolut - Family;Family Run Bubble=Family Run Bubble;Family Run Champion=Family Run Champion;Family Run Powder=Family Run Powder;Family Run Sunshine=Family Run Sunshine;Panorama Piste=Panorama Piste')
fo('K',R,'Absolut Piste=Absolut Piste;Bubble Piste=Bubble Piste;Family Piste, red=Family Piste rot;Schüttalm Piste=Schüttalm Piste;Sunshine Piste=Sunshine Piste;Lumberjack Piste=Lumberjack Piste rot')
fo('K',K,'Champion Piste=Champion Piste')
FN={'Hermann Maier Weltcupstrecke':'1 Hermann Maier World Cup','starjet 3':'3 Starjet 3','starjet 2':'2 Starjet 2','achterjet':'4 Achterjet','spacejet 1':'5 Spacejet 1','spacejet 2':'6 Spacejet 2','ul piggyjet':'1a Piggyjet practice slope','ÜL Hofleiten':'1b Hofleitenjet practice slope','ÜL bingojet':'5b Bingojet practice slope','ÜL dinojet':'5c Dinojet practice slope',
 '12 Abfahrt "Rote 8er"':'12 Rote 8er','Abfahrt "Rote 8er"':'12 Rote 8er','11 "Rote 8er" Talabfahrt':'11 Rote 8er to the valley','"Rote 8er" Talabfahrt':'11 Rote 8er to the valley','Skiweg "Rote 8er"':'11 Rote 8er ski path','Kammabfahrt':'14 Kammabfahrt','Steilhang Mulde - Top Liner':'14 Steilhang Mulde','Kogelalmabfahrt':'15 Kogelalm','Giftabfahrt':'15 Giftabfahrt','Abfahrt Flying Mozart':'17 Flying Mozart','Flying Mozart Talabfahrt':'16 Flying Mozart to the valley','Vordere Widmoos - FIS Strecke':'16b Vordere Widmoos','Hintere Widmoos':'16a Hintere Widmoos',
 'Eggliftabfahrt':'18c Egglift','Bergschleppliftabfahrt':'18b Bergschlepplift','Übungshang Edelweiss':'13c Edelweiss practice slope',"WAGRAINI's Winterwelt":'13a Wagrainis practice slope','WAGRAINIs Winterwelt':'13a Wagrainis practice slope','Übungshang Flying Mozart':'18a Flying Mozart practice slope','Abfahrt Grafenberg':'22 Grafenberg','Kühberg':'21 Kühberg to the valley','Vierer Abfahrt':'22 Vierer','Piste Grafenberg Schlepplift':'23a Grafenberg drag lift','Übungshang Grafenberg':'23b Grafenberg practice slope','Hachauabfahrt':'24 Hachau','Skiroute Hachau':'24 Hachau','Sonntagskogel I':'25 Sonntagskogel 1','Sonntagskogel II':'26 Sonntagskogel 2','Spathkogelabfahrt':'25 Spathkogel','Skiweg Sonntagskogel':'25a Sonntagskogel ski path','Sonntagskogelbahn 1 Steilhang':'25 Spathkogel Steilhang','Sonntagskogel "Habergeiss-Ritt"':'30 Habergeiss-Ritt',
 'Gernkogel - rote Abfahrt':'35 Obergass, red','Gernkogel - blaue Abfahrt':'35 Obergass','Hirschkogel - blaue Abfahrt':'31 Hirschkogel','Hirschkogel - rote Abfahrt':'31 Hirschkogel, red','Hirschkogel-Zufahrt':'33 Kessel','Talabfahrt':'36 Alpendorf to the valley','Talabfahrt - Abschnitt Kirchwald':'36 Alpendorf to the valley','Skiweg Buchau':'34 Buchau ski path','Kreisten Übungshang':'37a Kreisten practice slope','Übungsgelände Obergassalm':'35b Obergass practice slope','Hexenschuss':'33 Hexenschuss','Stegbach':'32 Stegbach','Stegbach "Schlangengrube"':'32a Schlangengrube',
 'Absolut Piste':'Absolut Piste','Absolut Piste am Park':'Absolut Piste','Absolut Panoramapiste':'Panorama Piste','Beginner Area Flachauwinkl':'Flachauwinkl beginner area','Beginner Area Kleinarl':'Kleinarl beginner area','Bubble Piste':'Bubble Piste','Champion Piste':'Champion Piste','Champions Piste':'Champion Piste','Family Piste':'Family Piste','Family Piste Steilhang':'Family Piste, red','Family Run Absolut - Family':'Family Run Absolut to Family','Family Run Powder':'Family Run Powder','Family Run Sunshine':'Family Run Sunshine','Sunshine Piste':'Sunshine Piste','Powder Piste':'Powder Piste','Fürstwand Piste':'Fürstwand Piste','Family Run Kleinarl':'Family Run Kleinarl'}
def fn(n,d,ref,la,lo):
    if n=='spacejet 3':return ('7a Spacejet 3, left' if ref=='7a' else '7 Spacejet 3, right',) if ref!='3' else ('3 Starjet 3',)
    if n=='Sonntagskogel':return ('26 Sonntagskogel 2' if ref=='26' else '30 Sonntagskogel',)
    if n=='Buchauabfahrt':return ('34 Buchau',)
    if n=='Übungshang Obergassalm':return ('35a Obergass practice slope' if ref=='35a' else '35b Obergass practice slope',)
    if not n and ref=='33':return ('33 Kessel',)
    if not n and ref=='5d':return ('5d Speedyjet practice slope',)
    m=FN.get(n)
    return (m,) if m else None
def FL(a,s):
    o={}
    for x in s.split(';'):
        q=x.split('=');o[q[0]]=(q[1],f'{a}:{q[2]}' if q[2] else '')
    return o
FLI={**FL('F','achterjet=Achterjet=Achterjet;Spacejet 3=Spacejet 3=Spacejet 3;Starjet 3=Starjet 3=Starjet 3;spacejet 1=Spacejet 1=Spacejet 1;spacejet 2=Spacejet 2=Spacejet 2;starjet 1=Starjet 1=Starjet 1;starjet 2=Starjet 2=Starjet 2;piggyjet=Piggyjet=1a Piggyjet ÜL;hofleitenjet=Hofleitenjet=1b Hofleitenjet ÜL;bingojet=Bingojet=5b Bingojet ÜL;dinojet=Dinojet=Dinojet TL;speedyjet=Speedyjet=Speedyjet TL;Lacknerlift=Lackner=5a SL Lackner'),
 **FL('W','Panorama Link=Panorama Link=10 EUB Panorama Link;G-Link Wagrain=G-Link=20 G-LINK Wagrain (130 Personen);Kogelalmbahn=Kogelalmbahn=15 Kogelalmbahn;Flying Mozart I=Flying Mozart 1=Seilbahn Flying Mozart 1;Flying Mozart II=Flying Mozart 2=Seilbahn Flying Mozart 2;Rote 8er I=Rote 8er 1=Rote 8er Gondel 1;Rote 8er II=Rote 8er 2=Rote 8er Gondel 2;Sonntagskogelbahn II=Sonntagskogel 2=Sonntagskogelbahn 2;Hachau-Bahn=Hachau=6er Sesselbahn Hachau;Sonntagskogelbahn I=Sonntagskogel 1=Sonntagskogelbahn 1;Top Liner=Top Liner=14 Topliner - Mulde;WAGRAINi\'s Übungslift=Wagrainis rope tow=13a Wagrainis Schnurlift;WAGRAINI\'s Zauberteppich=Wagrainis magic carpet=13b Wagrainis Zauberteppich;Übungslift Edelweissalm=Edelweiss rope tow=13c Edelweiss Schnurlift;Bergschlepplift=Bergschlepplift=Bergschlepplift;Egglift=Egglift=Egglift;Übungslift Flying Mozart=Flying Mozart rope tow=Übungslift Flying Mozart;Schlepplift Grafenberg=Grafenberg drag lift=23a Schlepplift Grafenberg;Übungslift Grafenberg=Grafenberg magic carpet=23b Übungslift Grafenberg'),
 **FL('J','Buchaubahn=Buchaubahn=Buchaubahn;Strassalmbahn=Strassalmbahn=Strassalmbahn;Alpendorf Gondelbahn=Alpendorf gondola=Alpendorf Gondelbahn;Gernkogelbahn=Gernkogelbahn=Gernkogelbahn;Hirschkogelbahn=Hirschkogelbahn=Hirschkogelbahn;Obergassalmbahn=Obergassalmbahn=Obergassalmbahn;Sonntagskogelbahn III=Sonntagskogel 3=Sonntagskogelbahn 3;Übungslift Obergassalm=Obergass rope tow=35b Übungslift Obergassalm;Tellerlift Kreisten=Kreisten drag lift=Tellerlift Kreistenalm;Tellerlift Obergassalm=Obergass drag lift=Tellerlift Obergassalm;Stegbachlift=Stegbach=32 Stegbachlift'),
 **FL('K','Absolut Shuttle=Absolut Shuttle=6 SB Absolut Shuttle;Champion Shuttle=Champion Shuttle=6 SB Champion Shuttle;Family Shuttle=Family Shuttle=6 SB Family Shuttle;Lumberjack Shuttle=Lumberjack Shuttle=6 SB Lumberjack Shuttle;Powder Shuttle=Powder Shuttle=6 SB Powder Shuttle;Sunshine Shuttle=Sunshine Shuttle=6 SB Sunshine Shuttle;Bubble Shuttle=Bubble Shuttle=4 SB;Beginnerlift Flachauwinkl=Flachauwinkl beginners’ lift=Beginnerlift Flachauwinkl;Beginnerlift Kleinarl=Kleinarl beginners’ lift=Beginnerlift Kleinarl')}
def flift(n,k,la,lo):
    if lo>13.408 or la>47.338 and lo<13.24:return None
    if n=='Grafenbergbahn':return ('Grafenberg 1','W:21 Grafenbergbahn 1') if la>47.3255 else ('Grafenberg 2','W:22 Grafenbergbahn 2')
    return FLI.get(n)
CONF['flachau']=dict(off=FO,name=fn,lifts=flift,home=('Flachau village centre',47.3455,13.3925),area=lambda n,of:FO_AREA.get(n,'K'),
 skip=lambda x,y,WX,WY,n:x>.982*WX or (y>.68*WY and x<.245*WX),noroad=('track','service'),maxb=3600,bcore=700,core=700,rs=2.5,pd=350,pa=1500,chd=400,cut=20,maxp=26,maxc=10,pk='customers')

CONF['colmiane'].update(base=(44.0675,7.2280),walk=260,rest='at the pass',redmax=0,start=('Télésiège du Pic','Téléski du Col'),noplan=('ESF beginners’ lift',),targets=((25,),(30,40),(30,35,45,30)),lmx=44)
CONF['auron'].update(base=(44.2205,6.9265),walk=420,rest='in the village',redmax=300,valley=('Pinatelle','Butières','Lieuson'))
CONF['valberg'].update(base=(44.0915,6.9330),walk=650,rest='in the village',redmax=500,start=('Croix du Sapet',),valley=('Éguilles',))
CONF['flachau'].update(base=(47.3535,13.3860),walk=300,rest='in Flachau',redmax=3200,redpen=900,lmax=6,reach=120,mintot=1800,mmax=36,lred=1,lmx=34,tmax=130,noplan=('Lackner','Dinojet','Bingojet','Speedyjet','Piggyjet','Hofleitenjet'),targets=((50,),(45,60),(50,60,75,70)),start=('Achterjet','Starjet 1','Spacejet 1'),both=('G-Link','Panorama Link','Achterjet'),valley=('Flying Mozart 1','Rote 8er 1','Grafenberg 1','Alpendorf gondola','Gernkogelbahn','Buchaubahn','Sunshine Shuttle','Champion Shuttle','Lumberjack Shuttle'))
CONF['colmiane']['drive']=CONF['auron']['drive']=CONF['valberg']['drive']=('Nice',)
CONF['flachau']['drive']=('Salzburg',)
# Auron's bulletin names its lifts in capitals; the reader ignores accents and spaces
CONF['auron']['lifts']={k:(v[0],{'Les Prés':'Pres','Chalvet Sud':'Chalvet','Gaudissart rope tow':'Gaudissart'}.get(v[0],v[0]) if 'carpet' not in v[0] else '',*v[2:]) for k,v in CONF['auron']['lifts'].items()}
