# Einzige Quelle fuer den Grundriss. y nach oben, Meter. Wird von build_level.py gelesen und als level.json exportiert.
W,D=14,11
def roofy(z):return 9.4-abs(z-5.5)*.525
# id: x0,z0,x1,z1,y,h, wand,boden,decke, deutsch, russisch
R={
'kitchen':(0,0,5,5,0,2.7,'plaster','plank','ceil','Küche','Кухня'),
'gorn':(5,0,10,5,0,2.7,'log','plank','ceil','Ofenstube','Горница'),
'pantry':(10,0,14,5,0,2.7,'log','old','ceil','Vorratskammer','Кладовка'),
'corr0':(0,5,14,6.8,0,2.7,'paperb','old','ceil','Flur','Коридор'),
'spin':(0,6.8,5,11,0,2.7,'log','plank','ceil','Spinnstube','Прядильня'),
'seni':(5,6.8,10,11,0,2.7,'log','old','ceil','Eingang','Сени'),
'stair':(10,6.8,14,11,-2.8,11.2,'plaster','old','ceil','Treppenhaus','Лестница'),
'bed':(0,0,5,5,3,2.6,'papera','plank','ceil','Schlafzimmer','Спальня'),
'yaga':(5,0,10,5,3,2.6,'log','old','ceil','Ihr Zimmer','Её комната'),
'kids':(10,0,14,5,3,2.6,'paperb','plank','ceil','Kinderzimmer','Детская'),
'corr1':(0,5,14,6.8,3,2.6,'papera','old','ceil','Oberer Flur','Верхний коридор'),
'study':(0,6.8,5,11,3,2.6,'papera','plank','ceil','Arbeitszimmer','Кабинет'),
'bath':(5,6.8,10,11,3,2.6,'plaster','old','ceil','Bad','Ванная'),
'cell1':(0,0,5,5,-2.8,2.4,'brick','dirt','ceil','Keller','Погреб'),
'cell2':(5,0,10,5,-2.8,2.4,'brick','dirt','ceil','Altarraum','Капище'),
'cell3':(10,0,14,5,-2.8,2.4,'brick','dirt','ceil','Käfige','Клетки'),
'corrC':(0,5,14,6.8,-2.8,2.4,'brick','dirt','ceil','Kellergang','Подвал'),
'attic':(0,1,10,10,6,3.4,'log','old','roofin','Dachboden','Чердак'),
'banya':(-10,15,-5,17.6,0,2.3,'log','old','ceil','Vorraum der Banja','Предбанник'),
'parilka':(-10,17.6,-5,21,0,2.3,'log','old','ceil','Banja','Парилка'),
'shed':(17,14,22,18,0,2.4,'log','dirt','ceil','Schuppen','Сарай'),
}
YARD=(-12,-8,26,32)
# id: A,B, achse der Wandlinie ('z' = Wand bei z=const), linie, mitte, y, art
DO={
'd_kit':('corr0','kitchen','z',5,2.5,0,'door'),'d_gorn':('corr0','gorn','z',5,7.5,0,'door'),'a_kg':('kitchen','gorn','x',5,2.0,0,'arch'),
'd_pan':('corr0','pantry','z',5,12,0,'door'),'d_gp':('gorn','pantry','x',10,4.0,0,'door'),'d_spin':('corr0','spin','z',6.8,2.5,0,'door'),
'd_seni':('corr0','seni','z',6.8,7.5,0,'arch'),'d_ss':('spin','seni','x',5,9.4,0,'door'),'d_st0':('corr0','stair','z',6.8,11,0,'arch'),
'front':('seni','yard','z',11,7.5,0,'front'),
'd_bed':('corr1','bed','z',5,2.5,3,'door'),'d_yaga':('corr1','yaga','z',5,7.5,3,'door'),'d_kids':('corr1','kids','z',5,12,3,'door'),
'd_yk':('yaga','kids','x',10,1.4,3,'door'),'d_study':('corr1','study','z',6.8,2.5,3,'door'),'d_bath':('corr1','bath','z',6.8,7.5,3,'door'),
'd_sb':('study','bath','x',5,9.6,3,'door'),'d_st1':('corr1','stair','z',6.8,11,3,'arch'),
'd_cell':('corrC','stair','z',6.8,11,-2.8,'door'),'d_c1':('corrC','cell1','z',5,2.5,-2.8,'arch'),'d_c2':('corrC','cell2','z',5,7.5,-2.8,'door'),
'd_c3':('corrC','cell3','z',5,12,-2.8,'door'),'a_c12':('cell1','cell2','x',5,2.0,-2.8,'arch'),
'd_attic':('attic','stair','x',10,7.4,6,'door'),
'd_banya':('banya','yard','x',-5,16.3,0,'door'),'d_par':('banya','parilka','z',17.6,-7.5,0,'door'),'d_shed':('shed','yard','x',17,16,0,'door'),
}
# raum, achse, linie, mitte, unterkante, breite, hoehe
WI=[('kitchen','z',0,2.5,.95,1.1,1.1),('gorn','z',0,8.6,.95,1.1,1.1),('pantry','x',14,2.5,1.3,.6,.6),('corr0','x',0,5.9,.9,.8,1.2),
('spin','x',0,9,.95,1.1,1.1),('spin','z',11,2.5,.95,1.1,1.1),('seni','z',11,5.8,.95,.6,1.1),('seni','z',11,9.2,.95,.6,1.1),
('bed','z',0,1.6,3.9,1.1,1.1),('bed','x',0,2.6,3.9,1.1,1.1),('yaga','z',0,7.5,3.9,1.1,1.1),('kids','z',0,12,3.9,1.1,1.1),('kids','x',14,2.5,3.9,.9,1.1),
('corr1','x',0,5.9,3.9,.8,1.2),('corr1','x',14,5.9,3.9,.8,1.2),('study','x',0,9,3.9,1.1,1.1),('study','z',11,2.5,3.9,1.1,1.1),('bath','z',11,8.4,4.2,.8,.8),
('stair','z',11,12,4.9,1.0,1.1),('attic','x',0,5.5,6.9,.9,.9),('banya','x',-10,16.3,1.1,.6,.6),('shed','x',22,16,1.2,.7,.7)]
# elektrisches Licht: raum,x,y,z,watt
LA=[('kitchen',2.5,2.15,2.6,40),('corr0',3.6,2.2,5.9,26),('corr0',10.2,2.2,5.9,26),('pantry',12,2.2,2.5,22),('seni',7.5,2.15,9,34),('stair',12,2.35,9.4,28),('stair',12,5.4,9.4,28),
('corr1',3.6,5.15,5.9,24),('corr1',10.2,5.15,5.9,24),('kids',12,5.1,2.5,20),('study',2.5,5.1,8.9,34),('bath',7.5,5.1,8.9,30),('bed',2.6,5.1,2.7,16),('cell1',2.5,-.75,2.5,26),('corrC',4.6,-.7,5.9,18),('corrC',10.6,-.7,5.9,18)]
# Feuer und Kerzen: raum,x,y,z,watt
FI=[('gorn',6.05,.75,2.45,22),('gorn',9.55,1.75,.45,3),('yaga',9.3,3.9,4.4,7),('yaga',5.5,3.95,.55,5),('cell2',7.5,-1.75,.9,9),('cell2',5.6,-2.4,4.4,4),('cell2',9.4,-2.4,4.4,4),('spin',.6,1.0,7.4,6),('attic',5,6.35,3.0,5),('kids',10.5,3.95,.5,3),('parilka',-9.3,.5,20.2,12),('banya',-9.4,1.0,15.4,4),('shed',21.3,1.0,14.6,5)]
# Einrichtung: raum, modell, x, z, drehung, (y ueber boden), kollision
F=[]
def f(r,m,x,z,yaw=0,y=0,s=1,sc=1):F.append((r,m,x,z,yaw,R[r][4]+y if r!='yard' else y,s,sc))
# --- Kueche
f('kitchen','kitchencab',1.05,.55,0);f('kitchen','cupboard',.36,1.7,90);f('kitchen','table',2.7,3.0,90);f('kitchen','chair',2.2,3.8,170);f('kitchen','chair',3.3,2.2,15);f('kitchen','chair',4.3,3.4,250)
f('kitchen','buffet',4.05,.62,0);f('kitchen','stove2',.6,4.35,90)
f('kitchen','claypot',.75,.55,20,.8,0);f('kitchen','kero',1.5,.5,0,.8,0);f('kitchen','teapot',2.2,3.1,40,.81,0);f('kitchen','butcher',2.9,2.85,60,.82,0);f('kitchen','ussr',3.3,3.2,100,.82,0);f('kitchen','jar',.36,1.6,80,1.02,0);f('kitchen','jar',.36,1.95,10,.6,0);f('kitchen','basket',4.45,4.45,0)
f('kitchen','curtain',2.5,.17,0,.75,0);f('kitchen','broom',.35,3.0,90,.02,0)
# --- Ofenstube
f('gorn','stove',5.95,1.05,0,0);f('gorn','benchtable',7.9,2.6,90);f('gorn','samovar',7.9,2.7,30,.76,0);f('gorn','wclock',9.86,2.2,-90,1.3,0);f('gorn','rug',7.8,3.6,90,.012,0);f('gorn','candlestick',9.5,.45,0,1.55,0)
f('gorn','rocking',6.2,4.2,140);f('gorn','wardrobe',9.4,1.35,-90);f('gorn','curtain',8.6,.17,0,.75,0);f('gorn','chest',8.6,4.5,180)
# --- Vorratskammer
f('pantry','cupboard',10.4,.75,90);f('pantry','cupboard',10.4,1.95,90);f('pantry','barrel',13.4,.7,-90);f('pantry','barrel',13.4,1.7,-90);f('pantry','crate',13.5,4.4,12);f('pantry','crate',12.95,4.55,40);f('pantry','crate',13.4,4.4,30,.6,0);f('pantry','table2',12.0,.65,90)
for i,(x,z,y,m) in enumerate([(10.4,.6,1.02,'formalin'),(10.4,.95,1.02,'jar'),(10.4,1.8,1.02,'formalin'),(10.4,2.1,1.4,'jar'),(10.4,.7,1.4,'formalin'),(11.6,.6,.82,'claypot2'),(12.4,.6,.82,'formalin'),(12.65,.7,.82,'jar')]):f('pantry',m,x,z,i*50,y,0)
f('pantry','basket',11.0,4.45,0);f('pantry','sovbox',12.4,3.0,20)
# --- Flur unten
f('corr0','nightstand',.42,5.5,90);f('corr0','phone',.42,5.5,90,.72,0);f('corr0','coatrack',13.6,5.35,0);f('corr0','gclock',9.1,5.42,0);f('corr0','frame',4.1,5.13,0,1.25,0);f('corr0','mirror',5.4,6.66,180,1.0,0)
# --- Spinnstube
f('spin','spinwheel',2.4,9.2,40);f('spin','chair',3.2,9.6,240);f('spin','table2',.62,7.7,0);f('spin','sewing',.6,7.95,90,.82,0);f('spin','candlestick',.6,7.35,0,.82,0);f('spin','chestsmall',4.4,10.55,180);f('spin','basket',.75,10.3,20);f('spin','curtain',2.5,10.83,180,.75,0);f('spin','wardrobe',4.45,7.75,-90);f('spin','doll',3.2,9.6,240,.47,0)
f('spin','rug',2.3,9.0,0,.012,0)
# --- Eingang
f('seni','coatrack',5.5,7.3,0);f('seni','chest',9.35,9.6,-90);f('seni','crate',9.5,10.5,20);f('seni','shovel',5.35,10.75,0,0,0);f('seni','axe',9.4,9.6,30,.79,0)
f('seni','barrel',5.65,10.4,90)
# --- Schlafzimmer (Start)
f('bed','bedmetal',1.0,3.7,180);f('bed','nightstand',1.95,4.62,180);f('bed','wardrobe',4.4,1.3,-90);f('bed','table2',2.95,.6,90);f('bed','chair',2.9,1.35,175);f('bed','rug',2.7,2.9,90,.012,0);f('bed','curtain',1.6,.17,0,.7,0);f('bed','frame',4.86,3.3,-90,1.2,0);f('bed','chestsmall',.5,.6,90);f('bed','candlestick',2.5,.5,0,.82,0)
# --- Ihr Zimmer
f('yaga','bedbig',8.6,1.3,0);f('yaga','dresser',5.65,2.4,90);f('yaga','nightstand',9.55,4.35,-90);f('yaga','candle',9.5,4.4,0,.72,0);f('yaga','chest',6.0,4.5,180);f('yaga','table2',5.55,.95,0);f('yaga','skull',5.5,1.3,70,.82,0);f('yaga','candlestick',5.5,.55,0,.82,0);f('yaga','mortar',5.65,1.0,0,.82,0);f('yaga','voodoo',5.75,.7,30,.82,0);f('yaga','curtain',7.5,.17,0,.7,0);f('yaga','rug',7.5,3.4,90,.012,0);f('yaga','mirror',9.88,3.2,-90,1.0,0)
# --- Kinderzimmer
f('kids','bedwood',13.4,1.3,0);f('kids','smallcab',10.5,.55,0);f('kids','candle',10.35,.5,0,.9,0);f('kids','doll',10.7,.5,10,.9,0);f('kids','doll',13.5,2.15,-120,.55,0);f('kids','rocking',11.2,3.8,120);f('kids','doll',11.2,3.8,120,.42,0,1.15);f('kids','table2',13.5,4.2,0);f('kids','books2',12.3,3.2,30,.01,0);f('kids','rug',12.2,2.8,0,.012,0);f('kids','curtain',12,.17,0,.7,0);f('kids','frame',13.86,3.6,-90,1.2,0)
# --- Oberer Flur
f('corr1','nightstand',9.2,5.42,0);f('corr1','claypot2',9.2,5.42,0,.72,0);f('corr1','chair',13.5,5.5,-60);f('corr1','frame',5.1,5.13,0,1.2,0);f('corr1','mirror',9.2,6.66,180,1.0,0);f('corr1','books',4.7,6.5,180,.0,0)
# --- Arbeitszimmer
f('study','table',2.6,9.0,0);f('study','chair',3.35,9.0,250);f('study','books',2.5,8.35,80,.81,0);f('study','papers',2.6,9.3,80,.815,0);f('study','safe',.65,10.35,45);f('study','buffet',4.3,7.55,-90);f('study','sofa',1.2,7.45,0);f('study','tv',4.45,10.62,215,.0,1);f('study','books2',1.2,9.7,50,.01,0);f('study','curtain',2.5,10.83,180,.7,0);f('study','lantern',2.9,9.75,0,.81,0)
# --- Bad
f('bath','bath',9.0,10.45,0);f('bath','smallcab',9.4,7.35,-90);f('bath','mirror',5.13,8.2,90,1.1,0);f('bath','claypot2',7.2,10.6,0);f('bath','basket',6.0,10.4,0);f('bath','cupboard',5.4,7.4,90)
# --- Keller
f('cell1','cupboard',.36,1.0,90);f('cell1','cupboard',.36,2.1,90);f('cell1','barrel',4.4,.7,-90);f('cell1','barrel',4.4,4.3,-90);f('cell1','fusebox',2.6,.42,0,1.15,0);f('cell1','crate',1.0,4.4,10);f('cell1','crate',1.65,4.45,40);f('cell1','sovbox',3.2,.5,0)
for i,(z,y,m) in enumerate([(.8,1.02,'formalin'),(1.15,1.02,'formalin'),(1.9,1.02,'jar'),(2.25,1.4,'formalin'),(.9,1.4,'jar'),(2.3,.6,'formalin')]):f('cell1',m,.36,z,i*40,y,0)
f('cell2','table2',7.5,.75,90);f('cell2','skull',7.0,.6,0,.82,0);f('cell2','skull',8.0,.6,-10,.82,0);f('cell2','cauldron',7.5,2.6,90);f('cell2','coffin',9.3,2.4,-90,0,1);f('cell2','candle',5.6,4.45,0,.0,0);f('cell2','candle',9.4,4.45,0,.0,0);f('cell2','skull',5.35,3.3,60,0,0);f('cell2','skull',5.5,3.5,130,0,0);f('cell2','barrel',5.65,.8,90)
f('cell3','cage',10.9,1.0,0);f('cell3','cage',13.2,1.0,0);f('cell3','cage',13.2,3.0,0);f('cell3','skull',10.9,1.0,40,.12,0);f('cell3','skull',13.3,3.1,200,.12,0);f('cell3','doll',13.1,1.0,0,.12,0);f('cell3','bedmetal',10.75,3.55,180)
f('corrC','barrel',.75,5.9,90);f('corrC','sovbox',13.4,5.4,0);f('corrC','crate',13.5,6.35,10)
# --- Dachboden
f('attic','coffin',2.2,2.6,20);f('attic','chest',8.8,2.4,-20);f('attic','rocking',5.6,5.2,200);f('attic','crate',1.2,8.0,0);f('attic','crate',1.8,7.7,33);f('attic','crate',1.3,8.0,20,.6,0);f('attic','wardrobe',4.4,7.7,180);f('attic','spinwheel',7.6,2.9,70);f('attic','sovbox',7.6,7.9,10);f('attic','barrel',.8,4.0,90);f('attic','doll',5.6,5.2,200,.42,0,1.2);f('attic','lantern',5.0,3.0,0);f('attic','books2',5.8,3.0,0,.01,0)
# --- Banja
f('banya','table2',-9.45,16.6,0);f('banya','coatrack',-5.5,17.2,0);f('banya','candlestick',-9.45,15.95,0,.82,0);f('banya','barrel',-6.2,15.45,0);f('parilka','stove2',-9.4,20.4,45);f('parilka','table',-5.75,19.6,0);f('parilka','table2',-7.6,20.55,90);f('parilka','barrel',-9.4,18.4,90);f('parilka','claypot2',-7.4,20.5,0,.82,0)
# --- Schuppen
f('shed','table2',21.45,14.95,0);f('shed','hay',17.95,17.2,0);f('shed','hay',19.4,17.25,40);f('shed','pitchfork',19.0,14.2,0,0,0);f('shed','shovel',19.7,14.2,0,0,0);f('shed','crate',20.4,14.5,15);f('shed','barrel',21.4,17.3,-90);f('shed','lantern',21.5,14.45,0,.82,0)
# --- Hof
f('yard','well',14.5,24,20);f('yard','doghouse',10.2,29.6,200);f('yard','deadtree',-3,26,40,0,1,1.7);f('yard','deadtree',22,24,160,0,1,1.5);f('yard','stump',2.5,15.5,0);f('yard','axe',2.5,15.5,20,.8,0);f('yard','hay',24,21,0);f('yard','hay',23.6,22.6,30);f('yard','cauldron',1.5,19.5,30);f('yard','tomb',-8,25.5,10);f('yard','tomb',-6,26.2,-14);f('yard','tomb',-9.6,28,5);f('yard','mush',-1.8,25,0,0,0);f('yard','mush',4.2,28.5,80,0,0);f('yard','mush',20.8,23,30,0,0);f('yard','barrel',4.9,11.9,0);f('yard','crate',16.2,14.6,10);f('yard','hay',-3.2,18.8,70)
# Verstecke: id: raum, kopfposition x,y,z, blickrichtung(yaw, 0=-z), austritt x,z, art
H={
'h_bed_w':('bed',4.42,4.5,1.3,90,3.6,1.3,'schrank'),'h_bed_b':('bed',1.0,3.32,3.7,-90,2.0,3.0,'bett'),
'h_yaga_b':('yaga',8.6,3.3,1.5,180,8.6,3.0,'bett'),'h_kids_b':('kids',13.4,3.3,1.4,90,12.4,1.6,'bett'),
'h_gorn_w':('gorn',9.42,1.5,1.35,90,8.9,.8,'schrank'),
'h_spin_w':('spin',4.47,1.5,7.75,90,3.7,7.75,'schrank'),
'h_cell_f':('cell1',4.4,-2.1,4.35,90,3.4,4.0,'fass'),'h_c2':('cell2',9.45,-1.35,1.95,90,8.5,1.6,'sarg'),'h_c3':('cell3',10.75,-2.5,3.55,-90,11.7,3.3,'bett'),
'h_attic':('attic',4.4,7.5,7.72,0,4.4,6.8,'schrank'),'h_shed':('shed',18.0,.9,17.55,0,18.6,16.2,'heu'),'h_yard':('yard',24.6,.9,21.9,90,22.6,20.9,'heu'),'h_yard2':('yard',-3.2,.9,19.7,0,-3.2,17.6,'heu')}
# Gegenstandsplaetze: name: raum,x,y(ueber boden),z
SP={
'bed_night':('bed',1.95,.72,4.6),'bed_table':('bed',3.2,.82,.6),'bed_floor':('bed',.5,.33,.6),
'corr1_ns':('corr1',9.0,.72,5.45),'corr1_chair':('corr1',13.5,.46,5.5),
'study_desk':('study',2.6,.81,8.75),'study_sofa':('study',1.4,.45,7.45),'study_desk2':('study',2.75,.81,9.45),'study_floor':('study',3.8,.0,10.2),
'bath_tub':('bath',8.8,.35,10.45),'bath_cab':('bath',9.4,.9,7.35),'bath_floor':('bath',6.3,.0,9.8),
'kids_table':('kids',13.5,.82,4.0),'kids_bed':('kids',13.4,.55,.95),'kids_floor':('kids',11.0,.0,2.2),'kids_table2':('kids',13.45,.82,4.6),
'yaga_chest':('yaga',6.0,.78,4.5),'yaga_ns':('yaga',9.5,.72,4.15),'yaga_floor':('yaga',9.6,.0,2.7),
'kit_table':('kitchen',2.6,.81,2.7),'kit_cab':('kitchen',1.15,.8,.6),'kit_floor':('kitchen',4.5,.34,4.4),'kit_table2':('kitchen',3.2,.81,2.9),
'gorn_table':('gorn',8.2,.76,2.5),'gorn_chest':('gorn',8.6,.78,4.5),'gorn_bench':('gorn',7.4,.76,2.75),'gorn_rock':('gorn',6.2,.45,4.2),
'pan_table':('pantry',12.2,.82,.65),'pan_crate':('pantry',13.0,.6,4.5),'pan_box':('pantry',12.4,.26,3.0),
'spin_table':('spin',.62,.82,8.3),'spin_chest':('spin',4.4,.32,10.55),'spin_basket':('spin',.75,.34,10.3),
'seni_chest':('seni',9.35,.78,9.85),'seni_crate':('seni',9.5,.6,10.5),
'corr0_ns':('corr0',.42,.72,5.72),'corr0_floor':('corr0',13.3,.0,6.3),
'c1_box':('cell1',3.2,.26,.55),'c1_crate':('cell1',1.0,.6,4.4),'c3_bed':('cell3',10.75,.52,3.6),'c3_floor':('cell3',12.0,.0,2.0),'cC_box':('corrC',13.4,.26,5.4),
'attic_chest':('attic',8.8,.78,2.4),'attic_box':('attic',7.6,.26,7.9),'attic_crate':('attic',1.8,.6,7.7),'attic_floor':('attic',3.2,.0,5.2),
'banya_table':('banya',-9.45,.82,16.8),'par_table':('parilka',-7.8,.82,20.5),'par_bench':('parilka',-5.75,.81,19.4),
'shed_table':('shed',21.45,.82,15.3),'shed_crate':('shed',20.4,.6,14.5),
'yard_stump':('yard',2.4,.8,15.4),'yard_dog':('yard',12,.0,27),
}
