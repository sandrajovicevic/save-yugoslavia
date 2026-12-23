"""Step 3: render map sprites. python sprites.py outdir [names...]"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from models import *
OUT=sys.argv[1]; only=sys.argv[2:]
def turn(f):
    with at(0,0,0,-45): f()
def protest(): crowd(26,1.3,.9,4,.6); flag(-.4,-.3,0,1.3,.9,-45); flag(.5,.3,0,1.35,.9,-45); [bar((x,-.7,0),(x,-.7,.85),.015,WOOD) for x in(-.5,.5)]; box(0,-.71,.62,1.05,.02,.28,'#f3efe2')
def police(): protest(); [person(-1.2+i*.24,-1.25,0,1.05,'#3b5578','#26324a','#26324a') for i in range(9)]
def army(): tank(-.6,.6); tank(.7,-.5); [person(-1.5+i*.25,-1.1,0,1,'#6a7048','#4d5236','#4d5236') for i in range(5)]
def stage(): 
    box(0,.6,0,2.2,.9,.4,DARK); [box(x,.6,.4,.3,.35,.9,'#1c1c20') for x in(-.95,.95)]; [bar((x,1,.4),(x,1,1.9),.03,STEEL) for x in(-1.1,1.1)]; bar((-1.1,1,1.9),(1.1,1,1.9),.03,STEEL)
    for i in range(5): ball(-.8+i*.4,.95,1.83,.07,mat(['#ff5a3c','#ffd34d','#58b6ff'][i%3],emit=4,noise=0),sub=2)
    [person(x,.4,.4,1.1,c,arm=1,hair='#2a1c12') for x,c in((-.45,'#f3f1ea'),(0,'#c4231f'),(.45,'#e0a02c'))]; crowd(30,1.4,.6,9,.8,y0=-.65)
def bank(): 
    box(0,0,0,1.9,1.5,1.7,'#d8cdb2'); windows(0,0,.25,1.9,1.5,1.3,4,7); box(0,0,1.7,2.0,1.6,.14,'#bfb292'); [cyl(-.75+i*.375,-.9,0,.06,1.0,CREAM) for i in range(5)]; box(0,-.88,1.0,1.8,.3,.12,CREAM); flag(0,0,1.84,1.0,.9,-45)
def silos(): 
    [cyl(-.8+i*.42,0,0,.22,1.6,'#dcd6c6') for i in range(5)]; box(.05,0,1.6,2.0,.3,.25,'#c9c2b0'); box(1.25,0,0,.4,.5,2.2,'#d0c9b6')
    for i in range(6):
        for j in range(3): cyl(-1+i*.38,-.6-j*.25,0,.015,.25,'#5d7a34',n=5); ball(-1+i*.38,-.62-j*.25,.29,.075,'#e6b422',sub=1)
def coop(): kiosk()
def queue(): shop(); [person(-1.35+i*.2,-.75-(i%2)*.05,0,.95,['#4b5a7a','#8a3b32','#c9b27c','#5a6b4a','#d8d3c5','#7a5c78'][i%6],rz=80) for i in range(14)]
S={ # name: (fn, world width, z centre, px)
'ljubljana':(ljubljana,5,1.2,230),'podgaric':(lambda:turn(podgaric),5,.8,170),'dubrovnik':(dubrovnik,5.2,.4,230),'starimost':(starimost,6,.8,210),'sutjeska':(sutjeska,4.6,1.1,160),
'avala':(avala,6.4,2.8,190),'genex':(genex,6.6,2.9,210),'svetistefan':(svetistefan,4.6,.1,190),'makedonium':(makedonium,4.8,1.1,190),'miners':(miners,4.6,1.3,170),'petrovaradin':(petrovaradin,5.4,1,220),
'factory':(factory,4.8,.9,190),'blokovi':(lambda:blokovi(),4.8,1.3,180),'kiosk':(kiosk,3,.6,90),'crane':(crane,5.4,1.6,190),'petrol':(lambda:(petrol(),fica('#d8462c',0,-2.0,-.6),fica('#e9dfc8',0,-3.8,-.6)),7,.4,220),
'protest':(protest,4.2,.5,160),'police':(police,4.4,.4,170),'army':(army,4.8,.3,180),'stage':(stage,4.4,.6,170),'bank':(bank,4.6,1,170),'silos':(silos,4.4,.8,170),'dam':(dam,5.6,.4,200),'ruin':(ruin,4.4,.2,170),'relay':(relay,2.6,.7,90),
}
for i in range(8):
    a=i*45
    S[f'fica_{i}']=(lambda a=a,c=['#d8462c','#e9dfc8','#3b7fb5','#d6a02a'][i%4]:fica(c,a),2.2,.4,46)
for i in range(4): S[f'train_{i}']=(lambda a=i*45:(loco(0,0,a)),8,.4,170)
for i in range(8): S[f'yugo_{i}']=(lambda a=i*45,c=['#c9372c','#f0ead8','#2f6fb0','#d9a01f'][i%4]:yugo(c,a),2.2,.4,46)
def barricade():
    r=random.Random(2)
    for k in range(8):
        with at(r.uniform(-.2,.2),r.uniform(-.2,.2),.12+(k//3)*.2,r.uniform(-15,15)): bar((-1.1,0,0),(1.1,0,0),.11,'#6b4a2c')
    [person(-.8+i*.4,.5,0,1.1,['#6a7048','#4a4234','#36424f','#5a5f66','#6a7048'][i]) for i in range(5)]
def tents():
    for i in range(3):
        for j in range(2): x=-1.1+i*1.05; y=-.5+j*1.15; prism([(x-.42,0),(x+.42,0),(x,.55)],y-.42,y+.42,'#e6e9e6')
    crowd(16,1.7,.35,12,.1,y0=-1.25)
def uncon(): [truck('#f3f3f0',0,-1.0+i*1.75,.3*i) for i in range(2)]
def brokenbridge():
    for s in(-1,1): prism([(s*1.6,-.1),(s*1.6,1.0),(s*1.0,1.12),(s*.9,.85),(s*1.25,.45)],-.35,.35,'#d8cdb4'); box(s*1.85,0,0,.6,.9,1.5,'#cfc3a8'); roof(s*1.85,0,1.5,.8,1.1,.35,'#8f8676')
def post(): box(.5,.4,0,.9,.7,.75,CREAM); roof(.5,.4,.75,1.05,.95,.25,ROOF); cyl(-.4,0,0,.05,.6,RED); [bar((-.4+k*.35,0,.55),(-.05+k*.35,0,.55),.04,mat([RED,'#f3f1ea'][k%2],noise=0)) for k in range(5)]; person(-.7,.1,0,1.1,'#26324a','#26324a')
S.update({'barricade':(barricade,3.6,.3,140),'tents':(tents,4.6,.2,170),'uncon':(uncon,4.6,.3,165),'brokenbridge':(brokenbridge,5.2,.5,190),'post':(post,3.2,.4,120)})
S['holiday']=(holiday,4.8,.9,185); S['queue']=(queue,4.4,.4,170); S['truck']=(lambda:truck('#c9372c',-45),3.6,.4,110)
S['galeb_0']=(lambda:galeb(-45),6.6,.7,190); S['galeb_1']=(lambda:galeb(135),6.6,.7,190); S['jat']=(lambda:jat(135),4.6,0,120)
S['train_4']=(lambda:loco(0,0,180),8,.4,170); S['train_5']=(lambda:loco(0,0,225),8,.4,170); S['train_6']=(lambda:loco(0,0,270),8,.4,170); S['train_7']=(lambda:loco(0,0,315),8,.4,170)
PAD=2.0; TALL={'genex','avala','miners','relay'}                                                    # wider frame at the same scale, so that long shadows are not cut off; post.py trims it
for k,(f,w,zc,px) in S.items():
    if only and k.split('_')[0] not in only and k not in only: continue
    reset(); random.seed(k); f(); n=2*round(px*(3.4 if k in TALL else PAD)); s=scene(n,n,samples=40,sky=(.62,.72,.9),skyp=1.0,sun=6.2,sunrot=(52,0,-150))
    if k not in('jat',) and not k.startswith('galeb'):
        p=mesh([(-30,-30,0),(30,-30,0),(30,30,0),(-30,30,0)],[(0,1,2,3)],mat('#777777',noise=0)); p.is_shadow_catcher=True
    if k.startswith('galeb'):
        for o in list(bpy.data.objects): pass
    iso(0,0,zc,w*n/(px*2),az=-135,el=35.264); render(f'{OUT}/{k}.png')
