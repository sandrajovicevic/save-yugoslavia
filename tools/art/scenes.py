"""Step 4: event dioramas and title art. python scenes.py outdir i/n [names]"""
import json
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from models import *
OUT=sys.argv[1]; pi,pn=map(int,sys.argv[2].split('/')); only=sys.argv[3:]
RES=float(os.environ.get('RES',1.5)); SPP=int(os.environ.get('SPP',32))
def ground(c='#6f8a3c',w=7,d=7,side='#7a5636'):
    """a plinth in three layers with worn edges; meadows get tufts and pebbles"""
    box(0,0,-.62,w,d,.30,mat('#4d3524',.95,noise=.10,scale=2)); box(0,0,-.33,w,d,.24,mat(side,.95,noise=.16,scale=4)); box(0,0,-.1,w,d,.1,mat(c,.95,noise=.13,scale=2.2),bev=.03)
    q=random.Random(f'{c}{w}'); r,g,b=[int(c[i:i+2],16) for i in(1,3,5)]
    if g>r*1.02 and g>b*1.3:
        for _ in range(int(w*d*5)):
            x,y=q.uniform(-w/2+.1,w/2-.1),q.uniform(-d/2+.1,d/2-.1); m=mat(q.choice(['#7f9a45','#5f7a34','#8fa552']),noise=0)
            for k in range(3): cyl(x+q.uniform(-.03,.03),y+q.uniform(-.03,.03),0,.011,q.uniform(.035,.075),m,0,n=4,smooth=False)
    for _ in range(int(w*d*1.2)): ball(q.uniform(-w/2+.1,w/2-.1),q.uniform(-d/2+.1,d/2-.1),0,q.uniform(.012,.03),mat(q.choice(['#a59e8d','#8b8474']),noise=0),sz=.6,sub=1)
def road(y=-2.2,w=1.1,L=7): box(0,y,0,L,w,.012,TAR); [box(-L/2+.35+k*.7,y,.012,.35,.05,.006,'#eae6d6') for k in range(int(L/.7))]
def hill(x,y,z,r_,c,w,d,y1=None,low=-.05,**k):
    """a ball cut off cleanly at the edges of a w x d base (y1: another back edge)"""
    o=ball(x,y,z,r_,c,sub=5,**k); bm=bmesh.new(); bm.from_mesh(o.data); e=.03; y1=d/2 if y1 is None else y1
    for co,no in(((w/2-e,0,0),(1,0,0)),((e-w/2,0,0),(-1,0,0)),((0,y1-e,0),(0,1,0)),((0,e-d/2,0),(0,-1,0)),((0,0,low),(0,0,-1))):
        g=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=no,clear_outer=True)
        ed=[q for q in g['geom_cut'] if isinstance(q,bmesh.types.BMEdge)]
        if ed: [setattr(f,'smooth',False) for f in bmesh.ops.contextual_create(bm,geom=ed)['faces']]; [setattr(q,'smooth',False) for q in ed if q.is_valid]
    bm.to_mesh(o.data); bm.free(); return o
def room(floor='#9a5f35',wall='#d8c7a0',w=7,d=6,h=2.9):
    NOW[0]=INDOOR; box(0,0,-.3,w,d,.3,floor); box(0,d/2,-.3,w,.15,h+.3,wall); box(w/2,0,-.3,.15,d,h+.3,wall); box(0,d/2-.1,0,w,.06,.9,WOOD); box(w/2-.1,0,0,.06,d,.9,WOOD)
def desk(x,y,sx,sy,c='#6b3d1e',rz=0,h=.55): box(x,y,h,sx,sy,.07,mat(c,.35),rz); box(x,y,0,sx*.9,sy*.8,h,mat(c,.5),rz)
def ftrees(n,seed,con=False,reg=(-3.3,3.3,1,3.3)):
    r=random.Random(seed)
    for _ in range(n): tree(r.uniform(*reg[:2]),r.uniform(*reg[2:]),r.uniform(.8,1.4),r.choice(['#4d6e2b','#5b7a2e','#3d5c2b']),con)
def police_car(x,y,rz): 
    with at(x,y,0,rz): z101('#f1efe8'); box(0,0,.45,1.5,.76,.12,mat('#24569a',noise=0)); box(.1,0,.97,.12,.3,.09,mat('#3b7cff',emit=5,noise=0))
def title():
    ground('#a59e8d',13,9,'#6e4a2e'); road(-2.6,1.7,13); box(-2,-1.3,0,9,.7,.07,'#c9c0ab')
    with at(-3.6,2.2): blokovi(.35,4.4)
    with at(4.6,2.6,0,0,1.05): genex()
    with at(.6,2.4,0,-45,1.25): ball(0,0,-1.0,2.0,'#6f8a3c',sz=.65); 
    with at(.6,2.4,.25,-45,1.15): podgaric()
    kiosk(x=-1.7,y=-.7,lit=3); 
    fica('#d8462c',0,-3.4,-2.2); fica('#e9dfc8',0,-.6,-2.2); fica('#3b7fb5',180,1.9,-3.0); z101('#d6a02a',180,-4.7,-3.05); bus(4.6,-2.15,0)
    for i,(x,y,t) in enumerate(((-2.6,-1.5,'#8a3b32'),(-2.9,-1.35,'#d6a02a'),(-1.2,-1.55,'#4b6a8a'),(.7,-1.3,'#f3f1ea'),(1.0,-1.4,'#5a6b4a'),(2.6,-1.2,'#a86a2c'))): person(x,y,0,1.15,t,rz=i*50)
    for x in(-5.6,2.1,3.4): tree(x,-1.0,1.4)
    for x in(-5.2,-.3,3.0,5.9): cyl(x,-1.65,0,.03,1.9,STEEL); bar((x,-1.65,1.9),(x,-2.1,1.95),.025,STEEL); ball(x,-2.1,1.92,.07,mat('#ffe2a0',emit=8,noise=0),sub=2)
    for x in(-4.6,-3.9): flag(x,-.4,0,1.9,1.2,-45)
    flag(2.2,.2,0,1.9,1.2,-45)
def assembly():
    room('#8a2a24','#cdb98f',8,7,3.4)
    for r in range(4):
        for k in range(9-0):
            a=math.radians(200+k*17.5); R=1.7+r*.62; x,y=1.4+R*math.cos(a),1.2+R*math.sin(a)*.95
            if x<3.6 and y>-3.3 and x>-3.8: box(x,y,0,.42,.3,.38,WOOD,rz=math.degrees(a)+90); person(x+.22*math.cos(a),y+.22*math.sin(a),.05,1,random.choice(['#2f3a4a','#4a3b30','#5a5f66','#6a7048','#7c2f2a']),rz=math.degrees(a)-90)
    desk(2.2,2.3,2.4,.5,rz=-45); [person(2.5+i*.4,2.75-i*.4,.1,1.1,'#2b303a',rz=-45) for i in(-1,0,1)]; star(2.2,3.38,2.3,.5,.08,mat(RED,.3,noise=0)); [flag(x,3.0,0,2.2,1.3,-10) for x in(.4,1.1)]; box(-1.6,3.38,1.2,1.8,.05,1.2,'#8c6a3a')
def office():
    room('#8b5a30','#7d6a45',7,6,3.0); box(.2,-.4,0,4.4,3.2,.03,'#8a2a24'); box(.2,-.4,.01,4.0,2.8,.03,'#b98a4a'); box(.2,-.4,.02,3.7,2.5,.03,'#8a2a24')
    desk(.6,.3,2.5,1.0); box(.3,.1,.62,.6,.42,.02,'#f4efdf'); box(.9,.0,.62,.45,.32,.05,mat(RED,.5,noise=0)); cyl(-.4,.35,.62,.04,.25,GOLD); ball(-.4,.35,.95,.16,mat('#ffe0a0',emit=5,noise=0),sz=.6); box(1.5,.4,.62,.24,.2,.1,mat('#1f1f22',.3,noise=0)); 
    person(.7,1.15,.05,1.5,'#f1efe8','#f1efe8','#b9b2a6',rz=0); box(.7,1.45,0,.6,.18,1.3,mat('#5a1f1c',.5))
    for x in(-2.4,2.6): flag(x,2.5,0,2.4,1.3,-20)
    box(.6,2.9,1.25,1.9,.06,1.2,'#5d3a1e'); box(.6,2.86,1.32,1.74,.03,1.06,'#7c9a5a'); star(3.35,1.2,2.0,.35,.08,mat(RED,.3,noise=0),90); box(3.2,-.9,0,.5,2.4,1.9,WOOD)
    for r in range(4):
        for k in range(14): box(2.93,-1.95+k*.16,.12+r*.45,.06,.12,.3,random.choice(['#7c2f2a','#2b4668','#b9965a','#40563b','#d8ccb0']))
    ball(-2.3,-1.4,.8,.42,mat('#2f7fa6',.3,noise=.4)); cyl(-2.3,-1.4,0,.05,.5,GOLD)
def oil(): ground('#a8a08c'); road(-1.8,1.4); petrol(); [fica(c,0,-1.4+i*1.75,-1.75) for i,c in enumerate(('#d8462c','#e9dfc8'))]; z101('#3b7fb5',0,2.5,-1.75); z101('#d6a02a',0,-3.0+.0,-1.75); person(-.4,-.8,0,1.1,'#4b6a8a'); person(1.2,-.75,0,1.1,'#8a3b32',arm=1); tree(-2.6,2.3,1.6); tree(2.7,2.4,1.5); box(-2.4,.6,0,.08,.08,1.6,STEEL); box(-2.4,.55,1.2,.9,.05,.6,mat('#f0c23a',noise=0))
def border():
    ground('#a39a78'); road(0,1.6); box(.6,1.9,0,1.3,1,.9,CREAM); roof(.6,1.9,.9,1.5,1.3,.3,ROOF); windows(.6,1.9,.2,1.3,1,.5,1,3); cyl(-.4,1.0,0,.06,.7,RED); [bar((-.4,1.0-k*.4,.65+k*.02),(-.4,.6-k*.4,.67+k*.02),.04,mat([RED,'#f3f1ea'][k%2],noise=0)) for k in range(6)]
    flag(1.5,1.2,0,2.3,1.4,-45); flag(-1.9,1.3,0,2.3,1.4,-45,('#2f8a4a','#f1efe9','#c4231f'),'v'); fica('#e9dfc8',180,1.3,-.35); fica('#3b7fb5',180,3.0-.2,-.35); [person(x,1.0,0,1.15,'#6a7048','#4d5236') for x in(.1,2.2)]; person(-1.4,1.0,0,1.15,'#26324a','#26324a'); ftrees(6,3,True,(-3,3,2.6,3.2)); ftrees(4,5,False,(-3,3,-3.1,-2))
def univ():
    ground('#8f9a5c'); box(.4,1.2,0,5,1.9,1.9,'#cfc09a'); windows(.4,1.2,.2,5,1.9,1.55,3,12); box(.4,1.2,1.9,5.2,2.1,.15,'#b9a87e'); [cyl(-.6+i*.5,.05,0,.08,1.5,'#e6dcc0') for i in range(5)]; box(.4,.05,1.5,2.4,.5,.2,'#e6dcc0'); prism([(-.8,1.7),(1.6,1.7),(.4,2.2)],-.2,.3,'#e6dcc0'); crowd(24,1.9,.7,7,.35,y0=-1.6); [box(x,-2.3,.55,.7,.02,.3,'#f3efe2') for x in(-1,.6)]; tree(-3,-1,1.5); tree(3,-.9,1.5)
def night():
    ground('#4a5a44'); road(-1.9,1.2); oldhouse('#b9ad92',.3,1.0,0,1.5); box(-.5,.0,.3,.3,.03,.35,mat('#ffcf6b',emit=6,noise=0)); box(.5,.0,.3,.3,.03,.35,mat('#ffcf6b',emit=6,noise=0)); police_car(-1.6,-1.7,0); police_car(1.3,-1.7,0); [person(x,-.7,0,1.15,'#26324a','#1d2436') for x in(-.6,.2,1.7)]; ftrees(8,8,True)
def summit():
    room('#5d4a33','#a9b7b0',8,6,3.0); o=cyl(-.2,.1,.5,1.75,.09,mat('#6b3d1e',.3),n=40); cyl(-.2,.1,0,.5,.5,WOOD)
    for k in range(14):
        a=k*2*math.pi/14; person(-.2+2.1*math.cos(a),.1+2.1*math.sin(a),.05,1.15,random.choice(['#2b303a','#41464f','#5a4a3a','#6d2a2a','#d9d3c2']),rz=math.degrees(a)-90); box(-.2+1.4*math.cos(a),.1+1.4*math.sin(a),.59,.2,.15,.01,'#f6f2e4',rz=math.degrees(a)+90)
    for i,c in enumerate((('#1d4fa0','#f1efe9','#c4231f'),('#c4231f','#c4231f','#c4231f'),('#2f8a4a','#f1efe9','#c4231f'),('#25262a','#c4231f','#e0a02c'),('#f1efe9','#1d4fa0','#f1efe9'),('#c4231f','#f1efe9','#1d4fa0'))): flag(-3.4+i*1.0,2.7,0,2.3,1.2,-10,c,i==0)
def railway():
    box(0,0,-1.2,8,7,.6,'#6b5a3c'); box(0,0,-.6,8,7,.05,'#6f8a3c'); box(0,-.0,-.56,.9,7,.03,mat('#2f7fa6',.15,noise=.1))
    for s in(-1,1): hill(s*4.2,.8,-.8,2.3,'#6d7f3c',8,7,low=-.6,sz=1.0,sy=1.4); 
    for x in(-1.7,-.55,.6,1.75): prism([(x-.24,-.6),(x+.24,-.6),(x+.13,1.55),(x-.13,1.55)],-.2,.2,CONC)
    box(0,0,1.5,8,.62,.16,'#cfc8b6'); 
    with at(-.7,0,1.66,0,.93): loco()
    with at(0,0,-.6): ftrees(9,4,True,(-3.6,-1.2,-3,-1)); ftrees(9,6,True,(1.2,3.6,-3,-1))
def fog():
    ground('#dfe3e4',7,7,'#8e8a80'); hill(.8,1.2,-.4,2.3,'#d6dadb',7,7,sz=1.05); hill(-1.8,1.8,-.4,1.5,'#c3c9ca',7,7,sz=1.0); ftrees(16,3,True,(-3.2,3.2,-2.2,-.6)); flag(-.3,-1.9,0,2.2,1.5,-45); [person(-1.2+i*.35,-2.6,0,1.1,'#2b303a') for i in range(4)]
    o=cyl(.7,-2.5,.0,.42,.12,'#3f5c2e',.38); star(.7,-2.5,.14,.2,.04,mat(RED,noise=0),flat=True)
def concert(): 
    ground('#5f7a38',8,7); ftrees(14,9,False,(-3.8,3.8,2.4,3.3)); 
    with at(.2,.8,0,0,1.5): 
        box(0,.6,0,2.4,.9,.4,DARK); [box(x,.55,.4,.35,.4,1.0,'#1c1c20') for x in(-1.05,1.05)]; [person(x,.35,.4,1.15,c,'#e9e5da',arm=1,hair='#2a1c12') for x,c in((-.6,'#f3f1ea'),(-.1,'#c4231f'),(.4,'#e0a02c'))]; box(.1,.8,.4,.5,.35,.3,mat('#c4231f',.2,noise=0)); [ball(-.9+i*.45,1.05,1.75,.08,mat(['#ff5a3c','#ffd34d','#58b6ff'][i%3],emit=8,noise=0),sub=2) for i in range(5)]; bar((-1.2,1.05,1.8),(1.2,1.05,1.8),.03,STEEL); [bar((s*1.2,1.05,0),(s*1.2,1.05,1.8),.03,STEEL) for s in(-1,1)]
    crowd(130,3.7,1.7,12,.75,y0=-1.6)
def quake():
    ground('#b7a98a',8,7); box(-0,-3.0,.0,8,1.0,.02,mat('#2f7fa6',.1,noise=.1)); 
    with at(-.4,.5,0,0,1.4): ruin()
    oldhouse(x=2.7,y=1.9,s=1.1); oldhouse(x=-2.8,y=2.1,s=1.1,c='#d9c9a5'); 
    for i in range(4):
        with at(-2.5+i*1.2,-1.8,0): prism([(-.4,0),(.4,0),(0,.55)],-.4,.4,'#7f8a5a')
    [person(-1.5+i*.6,-.9,0,1.1,random.choice(['#6a7048','#c4231f','#f3f1ea']),arm=i%2) for i in range(6)]; bus(2.4,-.6,0,'#6a7048')
def hospital():
    ground('#59694a',8,7); box(.6,1.0,0,5.2,1.8,3.0,'#c2c6c4'); windows(.6,1.0,.2,5.2,1.8,2.7,7,16,lit=.35); box(.6,-.3,0,2,.9,.6,CREAM); with_=box(.6,-.76,.1,1.4,.02,.4,mat('#ffcf6b',emit=4,noise=0)); road(-1.9,1.1,8); z101('#e9e6dc',0,-1,-1.9); crowd(12,1.4,.35,3,0,y0=-1.05); ftrees(5,2,False,(-3.7,-2.4,-.8,2.8)); flag(3.3,-.8,0,1.9,1.3,-45)
def funeral():
    ground('#a59e8d',9,7); box(0,1.2,0,9,1.2,.05,'#6b6255'); [box(0,y,.05,9,.05,.05,STEEL) for y in(1.0,1.45)]
    with at(-1.0,1.22,.08,0,1.0): loco()
    crowd(80,4.1,1.0,21,0,('#2b303a','#25262a','#3b3f49','#4a4234','#5a5f66'),y0=-1.9); [flag(x,.1,0,1.8,1.3,-45) for x in(-3.6,-1.2,1.2,3.6)]; [person(-3+i*.55,-.45,0,1.1,'#6a7048','#4d5236','#4d5236') for i in range(12)]
def works():
    ground('#a59e8d',8,7)
    with at(.5,1.2,0,0,1.55): factory()
    crowd(36,2.3,.6,31,.5,('#2f5f9a','#36659f','#2b5488','#4b5a7a'),y0=-1.9); box(-.4,-1.05,0,1.2,.5,.35,WOOD); person(-.4,-1.0,.35,1.15,'#2b303a',arm=1); flag(2.7,-1.1,0,2,1.3,-45)
def loans():
    ground('#a59e8d',8,7); 
    with at(.5,1.0,0,0,1.6): bank_()
    [z101(c,0,-2.4+i*2.2,-2.1) for i,c in enumerate(('#25262a','#5a1f1c','#25262a'))]
    for i in range(5): box(-2.6+(i%3)*.5,-.6-(i//3)*.4,.0,.4,.3,.22+.1*(i%2),'#8a9a6a')
    [person(-1+i*.7,-1.0,0,1.15,'#2b303a') for i in range(4)]
def bank_():
    box(0,0,0,1.9,1.5,1.7,'#d8cdb2'); windows(0,0,.25,1.9,1.5,1.3,4,7); box(0,0,1.7,2.0,1.6,.14,'#bfb292'); [cyl(-.75+i*.375,-.9,0,.06,1.0,CREAM) for i in range(5)]; box(0,-.88,1.0,1.8,.3,.12,CREAM); flag(0,0,1.84,1.0,.9,-45)
def prison():
    box(0,0,-.3,8,7,.3,mat('#24566e',.15,noise=.15)); ball(0,.5,-.6,3.1,'#cfc9b8',sz=.38,sy=.85); r=random.Random(4)
    for _ in range(90): a,d=r.uniform(0,6.28),r.uniform(.3,2.8); box(d*math.cos(a),.5+d*.8*math.sin(a),max(0,.45-d*d*.055),r.uniform(.1,.4),r.uniform(.1,.35),r.uniform(.1,.28),r.choice(['#ddd8c9','#c5bfae','#aaa594']),rz=r.uniform(0,90))
    box(.2,.7,.35,2.5,.7,.75,'#a39c8b'); windows(.2,.7,.45,2.5,.7,.6,2,9,DARK,fill=.4); roof(.2,.7,1.1,.85,2.6,.28,'#7d6a5a',90); box(-1.6,-.4,.3,1.0,.5,.55,'#b0a997'); [bar((-1.9+i*.42,-1.0,.2),(-1.9+i*.42,-1.0,.85),.015,DARK) for i in range(10)]; [bar((-1.9,-1.0,h),(1.9,-1.0,h),.006,DARK) for h in(.5,.65,.8)]
def kosovo():
    ground('#93944c',8,7); 
    with at(1.0,1.5,.55,-20,.95): miners()
    ball(1.0,1.5,-1.0,2.4,'#7f8a3f',sz=.65); [oldhouse(x=x,y=y,s=.85,c=c,rz=rz) for x,y,c,rz in((-2.8,1.6,'#e9dfc8',0),(-2.6,-.2,'#d9c9a5',90),(-1.2,2.7,'#e3d6b8',0))]; cyl(-1.5,1.2,0,.1,1.5,CREAM); cyl(-1.5,1.2,1.5,.13,.35,'#7d7a72',0); crowd(18,1.8,.6,15,.2,y0=-1.7,x0=.4); ftrees(4,3,False,(2.4,3.6,-1,.5))
def olympic():
    ground('#eef1f3',8,7,'#9a9488'); hill(1.2,2.0,-.8,3.0,'#e6ebee',8,7,sz=1.1); hill(-2.2,2.2,-.6,2.0,'#dde3e7',8,7,sz=1.05); ftrees(26,14,True,(-3.6,3.6,-1.4,.4)); prism([(-.2,0),(.2,0),(.2,2.6),(-.2,2.6)],1.2,1.35,CONC); mesh([(-.25,-1.9,.35),(.25,-1.9,.35),(.25,-.6,1.0),(-.25,-.6,1.0),(.25,1.3,2.9),(-.25,1.3,2.9)],[(0,1,2,3),(3,2,4,5)],'#f7f9fa'); flag(-2.2,-2.2,0,2.2,1.4,-45); crowd(20,1.8,.45,8,.8,('#c4231f','#2f6fb0','#e0a02c','#f3f1ea'),y0=-2.7,x0=.5)
def ship():
    box(0,0,-.5,10,8,.5,mat('#1f7299',.12,noise=.18,scale=2)); 
    with at(.0,.2,.1,-45,1.25): galeb()
    [ball(2.9,2.4,-.6,1.5,'#d9c48e',sz=.6)]; [ (bar((2.6+i*.4,2.2,.2),(2.7+i*.4,2.1,1.2),.04,WOOD),[bar((2.7+i*.4,2.1,1.2),(2.7+i*.4+.45*math.cos(a),2.1+.45*math.sin(a),1.05),.04,'#4d7a2b') for a in(0,1.05,2.1,3.14,4.2,5.2)]) for i in range(3)]
def kiosks():
    ground('#a59e8d',8,7); road(-2.4,1.2,8); 
    with at(1.6,1.9): blokovi(.1,3.6)
    kiosk(x=-1.6,y=-.4); kiosk('#e0a02c',x=.6,y=-.6); crowd(9,1.8,.3,6,.1,y0=-1.5); fica('#3b7fb5',0,-1,-2.4); fica('#d8462c',0,1.6,-2.4); tree(-3.2,1.2,1.6)
def army_():
    ground('#7f8a4a',8,7); tank(-1.2,.8); tank(1.6,.4); [person(-3+i*.35,-1.4-j*.4,0,1.1,'#6a7048','#4d5236','#4d5236') for i in range(16) for j in range(3)]; flag(-3,.6,0,2.4,1.5,-45); ftrees(9,5,True,(-3.4,3.4,2.4,3.3)); box(2.8,1.9,0,1.6,1,.9,'#8a8f6a')
def studio():
    room('#4a3b30','#c98b2e',7,6,2.9); desk(.3,.2,2.8,.9,'#d8c7a0'); person(-.3,.95,.05,1.3,'#7c2f2a'); person(.8,.95,.05,1.3,'#2f3a4a'); box(-.3,-.05,.62,.5,.35,.01,'#f4efdf'); box(.9,-.05,.62,.5,.35,.01,'#f4efdf'); box(-1.9,-1.3,.0,.1,.1,1.0,DARK); box(-1.9,-1.3,1.0,.7,.4,.45,'#5a5f66'); [box(1.4+i*.55,2.86,1.1,.48,.04,.65,random.choice(['#c4231f','#2f6fb0','#e9dfc8'])) for i in range(3)]; box(-1.6,2.86,1.0,1.7,.05,1.1,mat('#2b4668',emit=.6,noise=0)); [box(-2.2+k*.3,-2.0+(k%3)*.1,0,.5,.36,.03,'#f1ead6',rz=k*20) for k in range(6)]
def shopq():
    ground('#a59e8d',8,7); road(-2.7,1.1,8)
    with at(.9,1.2,0,0,1.55): shop()
    kiosk('#e0a02c',x=-2.7,y=1.0)
    r=random.Random(5)
    for i in range(24): x=2.9-i*.27; person(x,-.62-.10*math.sin(i*.8)-(max(0,-x-1.6)*.35),0,1.2,r.choice(['#4b5a7a','#8a3b32','#c9b27c','#5a6b4a','#d8d3c5','#7a5c78','#36424f']),r.choice(['#2e2f38','#4a4234','#3b4a63']),r.choice(['#3a2a1c','#1f1a16','#8a6234','#b9b2a6']),rz=95); box(x+.02,-.78-.10*math.sin(i*.8)-(max(0,-x-1.6)*.35),.1,.1,.07,.16,r.choice(['#c4231f','#2f6fb0','#e0a02c','#f3f1ea'])) if i%3==0 else None
    yugo('#f0ead8',0,-1.2,-2.7); fica('#3b7fb5',0,1.9,-2.7); tree(3.4,-1.1,1.3); [box(2.6+.22*k,.0,0,.5,.34,.26*(1+k%2),'#a5773f') for k in range(2)]
def yugoline():
    room('#8f8a7c','#c9c2ae',8,7,3.0)
    for y in(-1.5,.7): box(0,y,0,7.6,1.0,.12,'#5d5f63'); [box(-3.6+k*.6,y,.12,.05,.95,.02,mat('#e8b41c',noise=0)) for k in range(13)]
    for i,c in enumerate(('#c9372c','#f0ead8','#2f6fb0','#d9a01f')): yugo(c,0,-2.8+i*1.95,-1.5,.13); yugo(['#d9a01f','#2f6fb0','#c9372c','#f0ead8'][i],0,-2.4+i*1.95,.7,.13)
    for x in(-2.6,0,2.6): bar((x,2.9,2.5),(x,-3,2.5),.05,'#e8b41c'); [ball(x,y,2.42,.09,mat('#fff2cc',emit=9,noise=0),sub=2) for y in(-1.5,.7)]
    [person(-3.1+i*1.05,-.45+(i%2)*.1,0,1.25,'#2f5f9a','#2b5488',rz=180*(i%2),arm=i%2) for i in range(7)]; [person(-2.3+i*1.6,1.6,0,1.25,'#2f5f9a','#2b5488') for i in range(4)]
    box(-.6,3.38,1.35,4.6,.05,.75,mat(RED,noise=0)); star(-2.4,3.33,1.72,.26,.04,mat('#f2c230',noise=0)); [box(-1.6+k*.42,3.34,1.6,.26,.02,.26,mat('#f3efe2',noise=0)) for k in range(7)]
def polje():
    ground('#8f8a5a',8.5,7); road(-2.9,.9,8.5); box(.7,1.7,0,4.2,1.8,1.7,'#d8cba8'); box(.7,1.7,1.7,4.4,2.0,.14,'#a8956a'); windows(.7,1.7,.25,4.2,1.8,1.3,2,9,lit=.7); box(.7,.6,.95,1.6,.5,.1,'#c9b98f'); [box(x,.42,0,.12,.12,.95,'#c9b98f') for x in(0,1.4)]; box(.7,.79,.05,.8,.04,.8,mat('#ffcf6b',emit=5,noise=0)); flag(-1.2,.6,0,2.2,1.4,-45)
    crowd(95,3.6,.95,33,.6,y0=-1.5); [person(-1.3+i*.31,.12,0,1.12,'#3b5578','#26324a','#26324a') for i in range(14)]; police_car(-2.9,-2.9,0); person(.7,.55,1.05,1.25,'#2b303a',arm=1,hair='#6f6a63'); ftrees(6,8,False,(-3.9,-2.2,1.4,3.1))
    for x in(-3.3,3.6): cyl(x,-.5,0,.04,2.4,STEEL); ball(x,-.55,2.4,.1,mat('#ffe2a0',emit=12,noise=0),sub=2)
def farm():
    ground('#7f9443',8.5,7.5); road(-2.7,1.2,8.5)
    for i in range(3): box(.6,2.6-i*1.35,0,5.4,.85,.6,'#e8e2d0'); roof(.6,2.6-i*1.35,.6,1.0,5.6,.35,'#b9bec0',90); windows(.6,2.6-i*1.35,.12,5.4,.85,.35,1,14)
    for i in range(3): cyl(-3.1,2.5-i*.8,.25,.33,1.5,'#d3d7d8'); cyl(-3.1,2.5-i*.8,1.75,.33,.3,'#b9bec0',.04); [bar((-3.1+a,2.5-i*.8+b,0),(-3.1+a,2.5-i*.8+b,.3),.03,STEEL) for a in(-.2,.2) for b in(-.2,.2)]
    truck('#c9372c',0,-1.5,-2.7); truck('#2f6fb0',0,1.7,-2.7); r=random.Random(3)
    for _ in range(70): x,y=r.uniform(-2.2,3.6),r.uniform(-1.75,-1.0); ball(x,y,.09,.085,'#f7f5ee',sx=1.3,sub=2); ball(x-.1,y,.19,.045,'#f7f5ee',sub=1); ball(x-.11,y,.24,.02,RED,sub=1)
    [person(-2.7+i*.5,-1.5,0,1.15,'#f1efe8','#f1efe8') for i in range(2)]; flag(-3.7,-1.5,0,2.0,1.3,-45); ftrees(5,11,False,(3.3,3.9,-1.6,3.2))
def court():
    room('#7d4f2c','#b9ae93',7.6,6.4,3.1); box(.4,2.1,0,4.6,1.1,.22,'#5d3a1e'); desk(.4,1.8,4.0,.55,'#6b3d1e',0,.75)
    for i in range(5): person(-1.0+i*.7,2.25,.32,1.35,'#25262a',hair=['#77706a','#3a2a1c','#b9b2a6','#1f1a16','#77706a'][i]); box(-1.0+i*.7,2.52,.2,.42,.08,1.0,'#7a2420')
    star(.4,3.05,2.35,.42,.07,mat(RED,.3,noise=0)); [flag(x,2.7,.2,2.2,1.2,-20) for x in(-2.2,2.9)]
    for r_ in range(2):
        box(-1.6,-.2-r_*.62,0,2.7,.24,.3,WOOD); box(-1.6,-.06-r_*.62,.3,2.7,.05,.35,WOOD); [person(-2.7+k*.44,-.2-r_*.62,.12,1.25,['#4b5a7a','#c9b27c','#5a5f66','#7a5c78','#36424f','#8a6a4a'][(k+r_*2)%6],rz=180) for k in range(6)]
    [bar((-3.1+k*.5,.35,0),(-3.1+k*.5,.35,.6),.03,WOOD) for k in range(7)]; bar((-3.1,.35,.6),(-.1,.35,.6),.04,WOOD); [person(x,.55,0,1.3,'#6a7048' if 0 else '#3b5578','#26324a','#26324a',rz=180) for x in(-3.1,.15)]
    for r_ in range(3): box(1.9,-.7-r_*.7,0,2.2,.26,.3,'#8a5a30'); [person(1.05+k*.42,-.7-r_*.7,.12,1.25,random.choice(['#8a3b32','#c9b27c','#5a6b4a','#d8d3c5','#36424f']),rz=180) for k in range(5) if (k+r_)%4]
    desk(2.6,.7,.9,.5); person(2.6,1.0,.05,1.3,'#4a4234')
def club():
    room('#3b2a2a','#5a2f3f',7,6,2.7); box(.4,1.7,0,5,2.0,.35,'#25262a')
    for i,(c,l) in enumerate((('#f3f1ea','#25262a'),('#c4231f','#1f3a6a'),('#25262a','#25262a'),('#e0a02c','#3b4a63'))): person(-1.3+i*1.05,1.35+.2*(i%2),.35,1.45,c,l,'#1f1510',arm=i in(1,3)); box(-1.25+i*1.05,1.2+.2*(i%2),.78,.5,.05,.1,['#c4231f','#f3f1ea','#e0a02c','#2f6fb0'][i],rz=20) if i!=1 else bar((-.25,1.3,.35),(-.25,1.3,1.0),.02,STEEL)
    for x in(-1.9,2.7): [box(x,2.1,.35+k*.55,.7,.4,.52,'#1c1c20') for k in range(2)]; box(x,1.89,1.3,.5,.01,.06,mat('#f3efe2',noise=0)); [cyl(x-.16+k*.32,1.89,.6,.12,.01,'#3a3a40') for k in range(2)]
    box(.6,2.55,.35,.9,.6,.45,'#c4231f'); [cyl(.3+k*.35,2.2,.35,.16,.25,'#e9e5da') for k in range(3)]
    [ball(-2.2+k*.9,2.5,2.35,.1,mat(['#ff5a3c','#58b6ff','#ffd34d','#ff5ab0','#7dff9a','#58b6ff'][k],emit=10,noise=0),sub=2) for k in range(6)]; bar((-2.5,2.5,2.45),(2.8,2.5,2.45),.03,STEEL)
    crowd(46,3.0,1.1,44,.65,('#25262a','#c4231f','#f3f1ea','#2f6fb0','#7a5c78','#36424f','#e0a02c'),y0=-1.35,s=1.15); star(-2.3,2.9,1.75,.3,.04,mat('#f2c230',noise=0))
def eight():
    room('#6b4a2c','#b3a27c',8,6.6,3.2); box(0,-.2,0,5.4,3.4,.03,'#7b1f1c'); box(0,-.2,.5,3.6,1.3,.1,mat('#5a2f18',.25),bev=.03); [box(x,-.2,0,.3,.9,.5,WOOD) for x in(-1.2,1.2)]
    k=0
    for y,rz in((.85,0),(-1.25,180)):
        for i in range(4):
            x=-1.35+i*.9; box(x,y+(.12 if rz==0 else -.12),0,.5,.5,.42,'#7a2420'); box(x,y+(.36 if rz==0 else -.36),.42,.5,.07,.75,'#7a2420'); box(x,-.2+(.4 if rz==0 else -.4),.6,.34,.24,.01,'#f6f2e4'); cyl(x+.24,-.2+(.42 if rz==0 else -.42),.6,.035,.1,mat('#bcd6de',.1,noise=0))
            if k!=2: person(x,y+(.05 if rz==0 else -.05),.1,1.3,['#2b303a','#41464f','#5a4a3a','#6d2a2a','#36424f','#4a3b30','#5a5f66','#2f3a4a'][k],hair=['#77706a','#1f1a16','#b9b2a6','#3a2a1c','#77706a','#5a4a3a','#b9b2a6','#2a1c12'][k],rz=rz)
            k+=1
    box(0,3.18,1.15,1.35,.06,1.55,GOLD); box(0,3.14,1.22,1.2,.03,1.4,'#3f5a66'); ball(0,3.1,2.12,.2,'#d9a57c',sy=.2); ball(0,3.09,2.26,.2,'#c9c4b8',sy=.2,sz=.5); box(0,3.1,1.3,.62,.03,.62,'#f1efe8',bev=.01)
    [flag(x,2.9,0,2.5,1.4,-15) for x in(-3.1,1.25)]; box(3.6,-.6,0,.5,2.0,.9,WOOD); cyl(3.55,-.6,.9,.16,.35,'#2f6fb0'); 
def tv():
    room('#8a5a34','#c9a86a',6.8,6,2.8); box(-.2,-.6,0,4.0,2.8,.03,'#7b1f1c'); box(-.2,-.6,.01,3.6,2.4,.03,'#c98b2e')
    box(-.6,2.6,0,3.8,.6,2.3,'#6b3d1e'); [box(-2.1+k*.95,2.28,1.5+.0,.8,.02,.65,random.choice(['#8a5a30','#7a4a24'])) for k in range(4)]; [box(-2.2+k*.13,2.27,1.05,.09,.05,.3,random.choice(['#7c2f2a','#2b4668','#b9965a','#40563b'])) for k in range(9)]; [box(-2.1+k*.95,2.28,.1,.8,.02,.4,'#5a2f18') for k in range(4)]
    box(.0,2.15,.55,1.05,.55,.78,'#4a2c16',bev=.03); box(-.08,1.86,.63,.78,.02,.6,mat('#bcdcff',emit=3.5,noise=0)); person(-.08,1.9,.66,.75,'#2b303a'); box(.0,2.1,1.33,.8,.5,.01,'#f6f2e4'); 
    with at(.0,2.1,1.34,-90,.34): box(-.35,0,0,.5,.12,.06,WOOD); prism([(-.3,.06),(.3,.06),(.42,.3),(-.42,.3)],-.1,.1,'#6b3d1e'); bar((0,0,.3),(0,0,.9),.02,WOOD)
    with at(-.2,-1.1,0,180): 
        box(0,.0,0,2.7,.85,.4,'#3f6f70',bev=.05); box(0,.38,.3,2.7,.22,.6,'#3f6f70',bev=.05); [box(s*1.35,0,.2,.25,.85,.45,'#335b5c',bev=.04) for s in(-1,1)]; [person(-.85+i*.55,.0,.22,1.35*[1,1,.7,.95][i],['#8a3b32','#4b5a7a','#e0a02c','#c9b27c'][i],hair=['#3a2a1c','#1f1a16','#8a6234','#b9b2a6'][i]) for i in range(4)]
    box(-.1,.35,.28,1.2,.6,.05,WOOD); [box(-.55+a*.9,.15+b*.4,0,.06,.06,.28,WOOD) for a in(0,1) for b in(0,1)]; cyl(-.3,.35,.33,.05,.12,GOLD); [cyl(.0+k*.17,.3+.1*(k%2),.33,.035,.05,'#f3f1ea') for k in range(3)]
    box(2.7,.9,0,.55,.55,.6,WOOD); box(2.7,.9,.6,.3,.24,.13,mat(RED,.3,noise=0)); box(3.31,-.9,1.1,.05,1.3,.9,GOLD); box(3.27,-.9,1.17,.05,1.15,.76,'#5f7f6a'); cyl(-2.6,1.6,0,.22,.35,'#b04a2c'); [bar((-2.6,1.6,.3),(-2.6+.5*math.cos(a),1.6+.5*math.sin(a),1.0+.25*(k%2)),.05,'#4d7a2b') for k,a in enumerate((0,1,2.1,3.2,4.2,5.3))]
def square():
    ground('#a59e8d',8.5,7); box(1.0,2.0,0,5.4,1.7,2.0,'#d8cba8'); windows(1.0,2.0,.25,5.4,1.7,1.6,3,12); box(1.0,2.0,2.0,5.6,1.9,.16,'#b9a87e'); box(1.0,1.0,.8,1.6,.5,.1,'#c9b98f'); [box(x,.82,0,.12,.12,.8,'#c9b98f') for x in(.3,1.7)]
    [person(.55+i*.45,.98,.9,1.15,'#2b303a',arm=i==1) for i in range(3)]; crowd(120,3.9,1.35,71,.6,y0=-1.35)
    for i,(x,y) in enumerate(((-2.6,-.9),(-1.2,-2.0),(.4,-.7),(1.9,-1.9),(3.1,-.9))): bar((x,y,0),(x,y,1.15),.02,WOOD); box(x,y,1.0,.5,.03,.42,'#f3efe2') if i%2 else flag(x,y,0,1.7,1.0,-45)
    ftrees(5,8,False,(-3.9,-2.4,1.2,3.1)); [box(-2.0+k*.5,-.05+.1*(k%3),.0,.09,.09,.13,'#f7f5ee') for k in range(9)]
def mine():
    box(0,0,-.5,7.5,6.5,.5,'#2c2622'); box(0,3.1,0,7.5,.5,2.9,'#3b332d'); box(3.6,0,0,.5,6.5,2.9,'#3b332d'); r=random.Random(9)
    for k in range(60): ball(r.uniform(-3.6,3.4),2.85,r.uniform(.1,2.7),r.uniform(.15,.4),'#453b33',sub=1); ball(3.35,r.uniform(-3,2.8),r.uniform(.1,2.7),r.uniform(.15,.4),'#453b33',sub=1)
    for x in(-2.6,-.4,1.8): box(x,1.6,0,.16,.16,2.5,WOOD); box(x,-2.2,0,.16,.16,2.5,WOOD); box(x,-.3,2.5,.18,4.0,.16,WOOD)
    for s in(-.16,.16): box(0,-2.6+s,0,7.4,.04,.05,STEEL)
    for i in range(26): x=-2.9+(i%9)*.68; y=1.0-(i//9)*.85+r.uniform(-.1,.1); person(x,y,-.04,1.3,r.choice(['#3f5a80','#4a4234','#5a5f66']),'#2e2f38','#e0b02c',rz=r.uniform(-40,40)); ball(x,y-.07,.63,.03,mat('#fff2c0',emit=22,noise=0),sub=1)
    box(2.4,1.9,0,1.1,.05,.8,'#f3efe2'); ball(-2.6,1.4,2.3,.08,mat('#ffd890',emit=25,noise=0),sub=2)
def congress():
    room('#7b1f1c','#a08c62',8.4,7,3.4); desk(.2,2.4,4.4,.55); [person(-1.5+i*.55,2.75,.1,1.15,'#2b303a' if i%2 else '#4a4234',hair='#77706a') for i in range(7)]; star(.2,3.38,2.35,.6,.08,mat(RED,.3,noise=0)); [flag(x,3.0,0,2.3,1.3,-10) for x in(-2.6,-2.0,2.6,3.2)]
    r=random.Random(4)
    for y in range(5):
        for x in range(13):
            X=-3.5+x*.56; Y=1.1-y*.78
            box(X,Y-.08,0,.36,.3,.34,'#5d3a1e'); box(X,Y-.24,.34,.36,.05,.34,'#5d3a1e')
            if not(x<5 and y<4): person(X,Y-.05,.08,1.12,r.choice(['#2f3a4a','#4a3b30','#5a5f66','#6a7048','#36424f']),rz=180)
    for i in range(5): person(-3.8+i*.42,-2.75+i*.03,0,1.2,'#36424f',rz=-80); box(-3.75+i*.42,-2.9+i*.03,.08,.16,.08,.13,'#5d3a1e')
def ballot():
    room('#9a7a50','#cfc6b0',7.4,6.2,2.9); desk(1.3,1.7,2.6,.6,'#8a5a30'); [person(.5+i*.75,2.1,0,1.3,['#8a3b32','#4b5a7a','#5a6b4a'][i]) for i in range(3)]; [box(.5+i*.4,1.6,.62,.24,.3,.03,'#f6f2e4') for i in range(5)]
    box(-.6,-.2,0,.7,.7,.5,WOOD); box(-.6,-.2,.5,.62,.52,.7,mat('#c9d8dc',.15,noise=0)); box(-.6,-.2,1.2,.66,.56,.04,'#f3efe2'); box(-.6,-.2,1.24,.24,.04,.015,DARK); box(-.6,-.35,1.2,.18,.02,.24,'#ffffff')
    for i in range(3): box(-2.8+i*.95,2.3,0,.05,1.2,1.7,'#8a5a30'); box(-2.35+i*.95,1.75,.35,.8,.03,1.2,mat('#c4231f',noise=0))
    r=random.Random(8); [person(-.75-i*.42,-.85-(i%2)*.14-i*.09,0,1.35,r.choice(['#4b5a7a','#c9b27c','#7a5c78','#d8d3c5','#5a6b4a']),hair=r.choice(['#3a2a1c','#b9b2a6','#8a6234']),rz=-60) for i in range(7)]
    for i,c in enumerate(('#2f6fb0','#e0a02c','#2f8a4a','#c4231f','#f3f1ea','#7a5c78','#25262a')): box(3.64,-2.2+i*.62,1.2,.03,.5,.75,mat(c,emit=.55,noise=0)); box(3.61,-2.2+i*.62,1.45,.03,.26,.26,mat('#f3efe2',emit=.6,noise=0))
def logs():
    ground('#8c8a52',8.5,7); road(-.6,1.5,8.5); r=random.Random(2)
    for k in range(9):
        with at(.6+r.uniform(-.25,.25),-.6+r.uniform(-.3,.3),.14+(k//4)*.22,r.uniform(70,110)): bar((-1.2,0,0),(1.2,0,0),.12,'#6b4a2c')
    truck('#6f7a4a',95,1.7,-.4); [person(1.0+i*.35,.75+.2*(i%2),0,1.2,['#6a7048','#4a4234','#36424f','#5a5f66'][i%4],rz=90) for i in range(5)]; [bar((1.05+i*.7,.62,.45),(1.35+i*.7,.55,.75),.02,DARK) for i in range(2)]
    fica('#e9dfc8',0,-1.6,-.9); fica('#d8462c',0,-3.0,-.9); z101('#3b7fb5',180,-2.4,-.3); person(-1.1,-.1,0,1.2,'#8a3b32',arm=1); ftrees(14,21,True,(-4,4,1.3,3.2)); ftrees(6,5,False,(-4,4,-3.2,-2.2)); oldhouse('#d8cba8',3.0,-2.4,0,.8)
def peace():
    ground('#4a4652',9,7.5); box(.4,2.4,0,7,1.7,.5,'#25262a'); box(.4,3.3,.5,7,.1,2.6,'#2f2440')
    for i in range(6): person(-1.9+i*.9,2.0+.2*(i%2),.5,1.4,['#f3f1ea','#25262a','#c4231f','#2f6fb0','#e0a02c','#d8d3c5'][i],arm=i%2)
    for k in range(9): ball(-3+k*.85,3.0,3.0,.1,mat(['#ffd34d','#ff7a4d','#8fd0ff'][k%3],emit=14,noise=0),sub=2)
    with at(.4,3.22,1.75): o=cyl(0,0,-.03,.75,.06,mat('#f3f1ea',emit=2,noise=0),n=32); o.data.transform(Matrix.Rotation(math.pi/2,4,'X')); 
    with at(.4,3.16,1.75): o=cyl(0,0,-.03,.63,.06,'#2f2440',n=32); o.data.transform(Matrix.Rotation(math.pi/2,4,'X')); [bar((0,-.04,0),(.7*math.sin(a),-.04,.7*math.cos(a)),.05,mat('#f3f1ea',emit=2,noise=0)) for a in(0,math.pi,2.36,3.93)]
    crowd(190,4.2,2.0,77,.8,('#c4231f','#f3f1ea','#2f6fb0','#e0a02c','#5a6b4a','#7a5c78','#36424f'),y0=-1.0); r=random.Random(6); [ball(r.uniform(-3.8,3.8),r.uniform(-2.6,.8),r.uniform(.62,.72),.035,mat('#ffcf6b',emit=24,noise=0),sub=1) for _ in range(46)]
def tower():
    ground('#77765a',8.5,7,'#5d4a36'); r=random.Random(12)
    with at(.6,1.0,0,0,1.0):
        cyl(0,0,0,.62,2.9,'#a8553a',.5,n=24); cyl(0,0,2.9,.5,.5,'#a8553a',1.05,n=24); cyl(0,0,3.4,1.05,.95,'#b05c3f',n=24); cyl(0,0,4.35,1.1,.1,'#8f4530',n=24)
        for _ in range(38):
            a=r.uniform(-2.9,.3); z=r.choice([r.uniform(.4,2.8),r.uniform(3.3,4.3)]); R=.58 if z<3 else 1.02; R=(.62-.12*z/2.9) if z<3 else 1.055; q=r.uniform(.07,.19)
            with at(R*math.cos(a),R*math.sin(a),z,math.degrees(a)): ball(0,0,0,q,'#7d3b29',sx=.12,sub=2); ball(.012,0,0,q*.72,'#2a1c18',sx=.12,sub=2)
    for x,y in((-2.6,1.7),(3.0,1.6),(-2.7,-1.0),(2.7,-1.4)):
        with at(x,y,0,r.uniform(-20,20),.95): ruin()
    [ball(r.uniform(-3.9,3.9),r.uniform(-3.2,3),.02,r.uniform(.05,.18),r.choice(['#8d8676','#a8553a','#6b6458']),sub=1) for _ in range(120)]; [bar((x,y,0),(x+.1,y,1.0),.06,'#4a3f36') for x,y in((-1.2,2.8),(-3.4,.3),(1.6,-2.6),(3.6,.2))]
def candles():
    box(0,0,-.4,8,6.5,.4,'#26242a'); r=random.Random(15)
    for y in range(6):
        for x in range(12):
            X=-3.4+x*.6+(y%2)*.2; Y=2.4-y*.85; box(X,Y,0,.3,.3,.03,'#5a4030'); box(X,Y,.28,.3,.3,.04,'#6b4a34'); box(X,Y+.14,.32,.3,.03,.34,'#6b4a34'); [box(X+a,Y+b,0,.03,.03,.28,'#4a3226') for a in(-.12,.12) for b in(-.12,.12)]
    for _ in range(44): x,y=r.uniform(-3.7,3.7),-2.75+r.uniform(-.3,.25); cyl(x,y,0,.05,r.uniform(.1,.24),'#e9e2cf'); ball(x,y,.29,.035,mat('#ffc76b',emit=32,noise=0),sz=1.6,sub=2)
def stones():
    box(0,1.1,-.5,9,9.7,.5,'#5f7f43'); hill(1,6,-1.2,4.2,'#4f6d3a',9,7.5,y1=5.95,sx=1.5,sz=.75)
    for y in range(1,11):
        for x in range(19): box(-4.1+x*.45+(y%2)*.1,3.2-y*.62,0,.11,.07,.42,'#f7f5ef')
    ftrees(16,31,True,(-4.2,4.2,3.4,3.7))
def siege():
    ground('#8b8f94',8.5,7,'#5d5348'); road(-1.6,1.3,8.5); [box(0,-1.6+s,.012,8.5,.05,.02,STEEL) for s in(-.2,.2)]
    with at(-1.8,1.5,0,0,1.0): blokovi(.0,3.2)
    with at(2.2,1.9,0,0,1.0): holiday()
    with at(.2,-1.55): box(0,0,.14,2.5,.62,.75,'#c9372c'); box(0,0,.5,2.52,.63,.3,mat('#2a2c30',.4,noise=0)); box(0,0,.89,2.5,.6,.06,'#e9dfc8'); [box(x,0,0,.4,.5,.15,DARK) for x in(-.8,.8)]
    r=random.Random(7)
    for X,Y,W,z0,z1,n in((-1.8,1.795,.34,.5,3.0,9),(-.7,.695,.34,.4,2.1,7),(-3.0,.895,.34,.3,1.6,5),(2.2,1.14,.8,.6,1.6,9)):   # shell marks, flat on the fronts
        for _ in range(n): x,z,q=X+r.uniform(-W,W),r.uniform(z0,z1),r.uniform(.05,.12); ball(x,Y,z,q,'#7b7367',sy=.12,sub=2); ball(x,Y-.008,z,q*.7,'#2a2420',sy=.12,sub=2)
    for i in range(4): box(-3.3+i*.62,-.55,0,.56,.4,.75,['#5a6b72','#8a5a30','#6d6a60','#5a6b72'][i])
    [person(-2.9+i*.45,-.15,0,1.2,['#8a3b32','#c9b27c','#4b5a7a'][i%3],rz=60) for i in range(4)]; [cyl(-2.8+i*.45,-.35,0,.06,.16,mat('#e8c23a',noise=0)) for i in range(4)]
    box(2.6,-2.75,0,.3,.3,.3,WOOD); person(2.6,-2.75,.1,1.45,'#25262a','#25262a'); box(2.6,-2.98,.2,.26,.1,.6,'#8a4a20',bev=.04); bar((2.6,-3.0,.8),(2.6,-3.0,1.05),.02,WOOD)
def bridge():
    box(0,0,-1.6,8.5,7,.5,'#6b5a3c'); box(0,0,-1.1,2.8,7,.05,mat('#2f9a8a',.12,noise=.15)); [box(s*2.85,0,-1.1,2.8,7,1.1,'#a59a80') for s in(-1,1)]
    for s in(-1,1): prism([(s*1.45,-.9),(s*1.45,.55),(s*.95,.72),(s*.85,.45),(s*1.15,.1)],.0,.9,'#d8cdb4'); box(s*1.9,.45,0,.9,1.2,1.7,'#cfc3a8'); roof(s*1.9,.45,1.7,1.1,1.4,.4,'#8f8676')
    r=random.Random(5); [ball(r.uniform(-1.1,1.1),r.uniform(-1.2,1.4),-1.05,r.uniform(.07,.2),'#d8cdb4',sub=1) for _ in range(36)]
    for x,y in((-3.2,2.0),(3.2,2.1),(-3.1,-1.6),(3.2,-1.7)):
        with at(x,y,0,0,.9): oldhouse('#d3c7ac') if x*y>0 else ruin()
    [person(-1.75-i*.3,-.9-.2*(i%2),0,1.2,['#4a4234','#36424f','#8a3b32'][i],rz=-90) for i in range(3)]; [person(1.8+i*.3,-1.0-.2*(i%2),0,1.2,['#5a5f66','#c9b27c','#4b5a7a'][i],rz=90) for i in range(3)]
def convoy():
    ground('#a7a68c',9,7); road(-1.0,1.4,9); [truck('#f3f3f0',0,-3.2+i*2.0,-1.0) for i in range(4)]
    for i in range(7): x=-3.2+i*1.05; prism([(x-.42,0),(x+.42,0),(x,.55)],1.0,1.9,'#dfe3e0'); prism([(x-.42,0),(x+.42,0),(x,.55)],2.2,3.1,'#cfd6d4')
    r=random.Random(3); [person(r.uniform(-3.6,3.6),r.uniform(-.1,.8),0,r.choice([1.2,1.15,.8]),r.choice(['#8a3b32','#4b5a7a','#c9b27c','#7a5c78','#5a6b4a']),hair=r.choice(['#3a2a1c','#c9b27c','#8a3b32','#f3f1ea']),rz=r.uniform(-60,60)) for _ in range(26)]; [person(x,-2.0,0,1.2,'#6a7048','#4d5236','#4a90d0') for x in(-2.2,1.6)]; ftrees(7,3,True,(-4.2,4.2,3.2,3.4)); ftrees(5,4,False,(-4,4,-3.2,-2.5))
def tractor(x,y,c):
    with at(x,y): box(-.35,0,.2,.6,.3,.28,c); box(.1,0,.2,.35,.42,.3,c); cyl(-.5,-.05,.48,.03,.3,DARK); person(.12,0,.42,1.1,'#4a4234',rz=90)
    with at(x,y): wheels([-.5],.25,.15); wheels([.15],.3,.27)
    with at(x+1.15,y): box(0,0,.25,1.35,.62,.1,'#8a5a30'); [box(0,s,.35,1.35,.04,.22,'#7a4a24') for s in(-.3,.3)]; wheels([-.4,.4],.3,.14); [person(-.45+i*.3,.05*(-1)**i,.3,[1.1,.8,1.05,.75][i],['#8a3b32','#e0a02c','#36424f','#7a5c78'][i],hair=['#25262a','#8a6234','#b9b2a6','#3a2a1c'][i],rz=i*70) for i in range(4)]; box(.4,.1,.35,.3,.3,.3,'#c9b27c')
def column():
    ground('#b0a45e',9,7); road(-.9,1.9,9); [tractor(-3.6+i*2.35,-.55,c) for i,c in enumerate(('#c4231f','#2f6fb0','#c98b2e'))]; yugo('#f0ead8',0,-2.6,-1.4); z101('#5a6b72',0,-.6,-1.4); fica('#e0a02c',0,1.2,-1.4); yugo('#c9372c',0,3.0,-1.4)
    [box(x,-1.4,.62,.5,.4,.16,'#8a5a30') for x in(-2.6,-.6,3.0)]; r=random.Random(8); [person(-3.8+i*.75,.25,0,r.choice([1.15,.8,1.1]),r.choice(['#4a4234','#8a3b32','#36424f','#c9b27c']),rz=-80) for i in range(10)]
    oldhouse('#d8cba8',2.4,2.3,0,1.0); oldhouse('#c9b98f',-2.6,2.4,0,.9); ftrees(6,9,False,(-1.2,1.0,1.7,3.1))
def october():
    ground('#a59e8d',9,7.5); box(.6,2.3,0,5.6,1.8,1.9,'#dcd0b0'); windows(.6,2.3,.25,5.6,1.8,1.5,3,12); box(.6,2.3,1.9,5.8,2.0,.15,'#b9a87e'); cyl(.6,2.3,2.05,.85,.5,'#dcd0b0',n=24); ball(.6,2.3,2.5,.85,'#6f9a8a',sz=.8); [cyl(-.3+i*.45,1.2,0,.08,1.7,'#e6dcc0') for i in range(5)]; box(.6,1.2,1.7,2.4,.5,.2,'#e6dcc0')
    crowd(200,4.2,1.7,55,.7,y0=-1.2); r=random.Random(5)
    with at(-2.6,-.4,0,20,1.25): box(-.2,0,.2,1.2,.55,.35,'#e0a02c'); box(.35,0,.55,.45,.5,.5,'#e0a02c'); box(.35,0,.62,.47,.52,.25,GLASS); box(-1.0,0,.12,.3,.8,.4,'#c98b2e'); wheels([-.5,.35],.3,.2)
    for i,(x,y) in enumerate(((-1.6,-.3),(.2,-1.7),(1.8,-.5),(3.1,-1.6),(-.6,-.9))): flag(x,y,0,1.8,1.1,-45,st=False)      # no star after 1992
    [ball(1.6+r.uniform(-.2,.4),1.3,.9+k*.22,.12+k*.035,mat('#b9b4ac',noise=.05),sub=2) for k in range(9)]
S={'title':(title,20.5,3.3,1920,1080,'#e2852f'),'assembly':(assembly,9.5,.7,0,0,'#7b1f1c'),'office':(office,8.6,.8,0,0,'#5b2a1c'),'oil':(oil,8.8,.2,0,0,'#e0a13a'),'border':(border,8.8,.4,0,0,'#5f97a8'),'univ':(univ,8.8,.6,0,0,'#d98a3a'),'night':(night,8.8,.4,0,0,'#16243a'),'summit':(summit,9.6,.7,0,0,'#2d5f73'),'railway':(railway,9.6,.2,0,0,'#e8b04a'),'fog':(fog,9,.5,0,0,'#8f9ba1'),'concert':(concert,9.6,.5,0,0,'#c7472e'),'quake':(quake,9.6,.2,0,0,'#a88f6b'),'hospital':(hospital,9.8,1,0,0,'#1b2a45'),'funeral':(funeral,10.4,.3,0,0,'#4d4a4c'),'works':(works,9.8,.9,0,0,'#d6632f'),'loans':(loans,9.6,.9,0,0,'#6f8a5a'),'prison':(prison,9.6,.1,0,0,'#5d6b70'),'kosovo':(kosovo,9.6,.6,0,0,'#d9973f'),'olympic':(olympic,9.6,.7,0,0,'#5fa0c4'),'ship':(ship,9.6,.4,0,0,'#e89a4a'),'kiosks':(kiosks,9.6,.8,0,0,'#d9b04a'),'army':(army_,9.6,.3,0,0,'#8c8a4f'),'studio':(studio,8.8,.7,0,0,'#3f6f70'),
'shop':(shopq,9.6,.5,0,0,'#7f9a8a'),'yugo':(yugoline,9.4,.7,0,0,'#c98b2e'),'polje':(polje,9.8,.5,0,0,'#5b3a4a'),'farm':(farm,10,.3,0,0,'#d9a33a'),'court':(court,8.9,.8,0,0,'#4f5d58'),'club':(club,8.4,.7,0,0,'#2f2440'),'eight':(eight,9.2,.8,0,0,'#6d2a24'),'tv':(tv,8.2,.7,0,0,'#2d5560'),
'square':(square,9.8,.5,0,0,'#8a5a4a'),'mine':(mine,9.0,.9,0,0,'#1f1a18'),'congress':(congress,9.8,.8,0,0,'#5f1c1a'),'ballot':(ballot,8.8,.7,0,0,'#5f7f8a'),'logs':(logs,9.8,.1,0,0,'#a8945a'),'peace':(peace,10,.8,0,0,'#2f2440'),'tower':(tower,10,1.5,0,0,'#6d6a66'),'candles':(candles,9.4,.2,0,0,'#141318'),'stones':(stones,10,.2,0,0,'#5f7060'),'siege':(siege,9.8,.7,0,0,'#6a727a'),'bridge':(bridge,9.8,0,0,0,'#7f8f8a'),'convoy':(convoy,10,.1,0,0,'#8f9a94'),'column':(column,10,.1,0,0,'#b8a35a'),'october':(october,10.2,.6,0,0,'#c98b4a')}
def fit(w,cap=1.36):
    """frame the whole model with a small margin, so that no corner is cut; at most 36 % wider than the hand-set view"""
    import numpy as np; bpy.context.view_layer.update(); P=[]
    for o in bpy.data.objects:
        if o.type=='MESH': v=np.empty(len(o.data.vertices)*3,'f'); o.data.vertices.foreach_get('co',v); M=np.array(o.matrix_world); P.append(v.reshape(-1,3)@M[:3,:3].T+M[:3,3])
    P=np.concatenate(P); r=(P[:,0]-P[:,1])*.70711; u=P[:,2]*.86603+(P[:,0]+P[:,1])*-.35355*-1; W=max(np.ptp(r),np.ptp(u)*1.5)*1.03; q=min(W,w*cap)
    top,bot=u.max()+.05,u.min()-.05; c=(top+bot)/2 if W<=w*cap else max(bot+q/3,min(top-q/3,(top+bot)/2)) if top-bot>q/1.5 else (top+bot)/2
    return float((r.max()+r.min())/2),float(c/.86603),float(q)
NIGHT={'night','hospital'}; DIM={'polje','club','tv','peace','mine','candles'}
for i,(k,(f,w,zc,W,H_,bg)) in enumerate(S.items()):
    if i%pn!=pi or (only and k not in only): continue
    reset(); random.seed(k); NOW[0]=KINDS; f(); W=round((W or 960)*RES); H_=round((H_ or 640)*RES)
    if k=='title': s=scene(W,H_,SPP,True,sun=6,sky=(.75,.55,.55),skyp=.75,sunrot=(62,0,-115),suncol=(1,.72,.42))
    elif k in NIGHT: s=scene(W,H_,SPP,True,sun=1.1,sky=(.25,.35,.7),skyp=.45,suncol=(.6,.72,1),sunrot=(52,0,-120))
    elif k in DIM: s=scene(W,H_,SPP,True,sun=1.5 if k=='candles' else 2.6 if k=='polje' else 4.4,sky=(.55,.5,.75),skyp=.75,suncol=(1,.7,.5),sunrot=(48,0,-80))
    elif k in('assembly','office','summit','studio','court','eight','yugo'): s=scene(W,H_,SPP,True,sun=5,sky=(.95,.85,.7),skyp=1.0,sunrot=(38,0,-60))
    else: s=scene(W,H_,SPP,True,sky=(.62,.72,.9),skyp=1.0,sun=6.2,sunrot=(52,0,-110))
    if k=='fog': [setattr(o.data,'energy',2) for o in bpy.data.objects if o.type=='LIGHT']
    x0,z0,w0=0,zc,w
    if k!='title': x0,z0,w=fit(w)
    iso(x0*.70711,-x0*.70711,z0,w,az=-135,el=30); json.dump([x0,z0,w,zc,w0],open(f'{OUT}/{k}.fit','w')); render(f'{OUT}/{k}.png'); open(f'{OUT}/{k}.txt','w').write(bg)
