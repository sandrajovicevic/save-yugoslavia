"""Low-poly models. Viewer stands at -x,-y, so detail goes on those faces."""
from lib import *
CONC='#b9b3a4'; DCONC='#97917f'; RED='#c4231f'; BLUE='#1f4f9c'; CREAM='#e8dcc0'; GLASS='#33454f'; ROOF='#b04a2c'; WOOD='#7a4a24'; GOLD='#d9a531'; STEEL='#8b9298'; DARK='#25262a'; TAR='#4a4a4c'
def windows(x,y,z,sx,sy,h,rows,cols,m=GLASS,mx=None,fill=.6,lit=0):
    """panels on -y and -x faces of a box"""
    rh=h/rows
    for r in range(rows):
        for c in range(cols):
            w=sx/cols; mm=mat('#ffcf6b',emit=2.2,noise=0) if random.random()<lit else m
            box(x-sx/2+w*(c+.5),y-sy/2-.004,z+rh*(r+.25),w*fill,.012,rh*.55,mm)
        cs=max(1,round(cols*sy/sx))
        for c in range(cs):
            w=sy/cs; mm=mat('#ffcf6b',emit=2.2,noise=0) if random.random()<lit else m
            box(x-sx/2-.004,y-sy/2+w*(c+.5),z+rh*(r+.25),.012,w*fill,rh*.55,mm)
def flag(x,y,z,h=1.2,s=1,rz=0,colors=('#1d4fa0','#f1efe9','#c4231f'),st=True):
    cyl(x,y,z,.018*s,h,STEEL,n=8)
    with at(x,y,z+h,rz):
        fh=.13*s
        if st=='v':
            for i,c in enumerate(colors): box(.227*s*(i+.5),0,-3*fh,.227*s,.02,3*fh,mat(c,noise=0))
        for i,c in enumerate(() if st=='v' else colors): 
            N=8; v=[];f=[]
            for k in range(N+1):
                yy=.035*s*math.sin(k*1.1); xx=k*.085*s
                v+=[(xx,yy,-i*fh),(xx,yy,-(i+1)*fh)]
            f=[(2*k,2*k+2,2*k+3,2*k+1) for k in range(N)]
            mesh(v,f,mat(c,noise=0))
        if st=='v': st=False
        if st: star(.3*s,-.05*s,-fh*1.5,.13*s,.02,mat(RED,noise=0)); star(.3*s,-.045*s,-fh*1.5,.16*s,.01,mat('#f2c230',noise=0))
KINDS=['plain','plain','coat','skirt','plain','cap','scarf']; INDOOR=['plain','plain','skirt','coat','plain']; NOW=[KINDS]
def person(x,y,z=0,s=1,top='#4b5a7a',leg='#2e2f38',hair='#3a2a1c',rz=0,arm=0,skin='#d9a57c',kind=None):
    """A small carved-toy figure: shoes, trousers or skirt, jacket with collar, neck, face, hair or cap. kind: None (varies), plain, skirt, coat, cap, scarf"""
    q=random.Random(f'{x:.3f}{y:.3f}{top}'); plain=top==leg or leg in('#4d5236','#26324a','#1d2436','#2b5488'); kind=kind or ('plain' if plain else q.choice(NOW[0]))
    skin=q.choice([skin,skin,'#cf9669','#e2b48e']) if skin=='#d9a57c' else skin; tm=mat(top,.9,noise=.05); lm=mat(leg,.9,noise=0); hm=mat(hair,.75,noise=0); sm=mat(skin,.65,noise=0); shoe=mat('#1d1a19',.45,noise=0); step=0 if arm else q.uniform(-.018,.018)
    with at(x,y,z,rz,s):
        if kind=='skirt':
            for d in(-1,1): cyl(d*.032,0,0,.02,.13,sm,n=8); ball(d*.032,-.014,.012,.026,shoe,sy=1.5,sz=.6,sub=1)
            cyl(0,0,.1,.088,.14,lm,.058,n=12)
        else:
            for d in(-1,1): cyl(d*.036,d*step,0,.030,.22,lm,.036,n=8); ball(d*.036,d*step-.014,.014,.032,shoe,sy=1.5,sz=.6,sub=1)
        lo=.12 if kind=='coat' else .19
        o=box(0,0,lo,.158,.098,.41-lo,tm,bev=.028); ball(0,0,.385,.076,tm,sx=1.05,sy=.7,sz=.55,sub=2)
        cyl(0,0,.40,.026,.05,sm,n=8); ball(0,0,.487,.056,sm,sz=1.12,sub=2); ball(0,-.055,.478,.011,sm,sub=1)      # neck, head, nose
        if kind=='cap': cyl(0,.004,.512,.060,.034,mat('#2b2d33' if q.random()<.6 else '#5d5242',.9,noise=0),.054,n=12); box(0,-.055,.512,.07,.05,.010,mat('#1f2024',.6,noise=0))
        elif kind=='scarf': ball(0,.012,.494,.064,mat(q.choice(['#d9d0bd','#8a3b32','#36424f','#c9a24a']),.95,noise=0),sz=1.1,sub=2)
        else: ball(0,.016,.503,.059,hm,sz=1.0,sub=2); kind=='skirt' and ball(0,.03,.462,.05,hm,sx=1.1,sz=1.2,sub=1)
        if not plain and not arm and kind in('plain','coat') and sum(int(top[i:i+2],16) for i in(1,3,5))<270: box(0,-.047,.30,.026,.008,.095,mat('#eee8da',.9,noise=0)); box(0,-.052,.29,.010,.006,.095,mat(q.choice(['#7c2f2a','#26324a','#2b2d33']),.8,noise=0))
        for d in(-1,1):
            up=arm and d==1
            p,e,w=((d*.088,0,.375),(d*.125,-.02,.47),(d*.118,-.03,.60)) if up else ((d*.088,0,.375),(d*.108,-.004,.285),(d*.098,-.034,.205))
            bar(p,e,.025,tm); bar(e,w,.022,tm); ball(*e,.024,tm,sub=1); ball(*w,.022,sm,sub=1)
def crowd(n,rx,ry,seed=1,arms=.4,cols=('#4b5a7a','#8a3b32','#c9b27c','#5a6b4a','#d8d3c5','#36424f','#a86a2c','#7a5c78'),y0=0,x0=0,s=1):
    r=random.Random(seed); P=[]
    for _ in range(n*30):
        if len(P)>=n: break
        x,y=r.uniform(-rx,rx),r.uniform(-ry,ry)
        if (x/rx)**2+(y/ry)**2>1 or any((x-a)**2+(y-b)**2<.05*s*s for a,b in P): continue
        P.append((x,y)); person(x+x0,y+y0,0,s*r.uniform(.92,1.08),r.choice(cols),r.choice(['#2e2f38','#4a4234','#3b4a63']),r.choice(['#3a2a1c','#1f1a16','#8a6234','#77706a']),r.uniform(-40,40),r.random()<arms)
def fica(c='#d8462c',rz=0,x=0,y=0,z=0):
    """Zastava 750"""
    with at(x,y,z,rz):
        p=[(-.8,.2),(-.82,.42),(-.7,.56),(-.42,.62),(-.2,.92),(.28,.95),(.58,.66),(.78,.55),(.82,.3),(.78,.2)]
        q=mat(c,rough=.25,noise=0); o=prism(p,-.33,.33,q); d=o.modifiers.new('b','BEVEL'); d.width=.07; d.segments=4
        prism([(-.36,.64),(-.19,.86),(.02,.87),(.02,.64)],-.345,.345,mat(GLASS,rough=.1,noise=0)); prism([(.07,.64),(.07,.87),(.25,.88),(.46,.66)],-.345,.345,mat(GLASS,rough=.1,noise=0))
        prism([(-.435,.66),(-.25,.89),(-.22,.89),(-.4,.66)],-.26,.26,mat(GLASS,rough=.1,noise=0))
        for sx in(-.5,.5):
            for sy in(-.31,.31):
                with at(sx,sy,.17):
                    o=cyl(0,0,-.05,.17,.1,DARK,n=18); o.data.transform(Matrix.Rotation(math.pi/2,4,'X')); o=cyl(0,0,-.056,.08,.112,'#d8d8d8',n=14); o.data.transform(Matrix.Rotation(math.pi/2,4,'X'))
        for sy in(-.24,.24): ball(-.8,sy,.45,.065,mat('#fff6d8',rough=.1,noise=0),sx=.5)
        for a in(-.86,.84): box(a,0,.24,.05,.68,.06,mat('#d9dcdf',.2,.9,noise=0))
def z101(c='#c99a2e',rz=0,x=0,y=0):
    with at(x,y,0,rz):
        p=[(-.95,.22),(-.97,.5),(-.88,.58),(-.38,.64),(-.1,.96),(.5,.98),(.85,.68),(.9,.5),(.88,.22)]
        o=prism(p,-.37,.37,mat(c,.25,noise=0)); d=o.modifiers.new('b','BEVEL'); d.width=.04; d.segments=2
        g=mat(GLASS,.1,noise=0); prism([(-.3,.66),(-.08,.9),(.16,.91),(.16,.66)],-.38,.38,g); prism([(.2,.66),(.2,.91),(.48,.92),(.7,.68)],-.38,.38,g); prism([(-.39,.67),(-.14,.93),(-.11,.93),(-.35,.67)],-.3,.3,g)
        for sx in(-.6,.55):
            for sy in(-.34,.34):
                with at(sx,sy,.18):
                    o=cyl(0,0,-.05,.18,.1,DARK,n=18); o.data.transform(Matrix.Rotation(math.pi/2,4,'X')); o=cyl(0,0,-.056,.08,.112,STEEL,n=14); o.data.transform(Matrix.Rotation(math.pi/2,4,'X'))
        for sy in(-.24,.24): box(-.965,sy,.42,.03,.13,.09,mat('#fff6d8',.1,noise=0))
def kiosk(c=RED,rz=0,x=0,y=0,lit=0):
    """K67-type modular kiosk"""
    with at(x,y,0,rz):
        q=mat(c,.3,noise=.03); o=box(0,0,.06,1.3,1.3,1.35,q,bev=.24)
        g=mat('#ffd98a',emit=lit,noise=0) if lit else mat(GLASS,.1,noise=0)
        for a in(0,90):
            with at(0,0,0,a):
                box(0,.0-.645,.5,.86,.05,.62,mat('#f0e7d2',noise=0),bev=.02); box(0,-.665,.56,.76,.05,.5,g)
                box(0,-.78,.46,.9,.24,.04,mat('#e8e2d0',noise=0)); o=box(0,-.82,1.15,.96,.36,.035,mat(c,.3,noise=0))
        box(-.15,-.7,.56,.12,.04,.2,'#f2c230'); box(.05,-.7,.56,.12,.04,.2,'#2f6fb0'); box(.24,-.7,.56,.1,.04,.2,'#f5f0e4')
        box(0,0,1.36,.9,.9,.08,q,bev=.03)
def factory(level=1):
    box(0,0,0,2.4,1.5,.75,'#b9674a'); windows(0,0,.12,2.4,1.5,.55,1,7)
    for i in range(4): prism([(-1.2+i*.6,.75),(-.6+i*.6,.75),(-1.2+i*.6,1.1)],-.75,.75,'#8d9499')
    for i in range(2): 
        cyl(-.7+i*.7,1.15,0,.17,2.5-i*.3,'#c9bfae',.12); cyl(-.7+i*.7,1.15,2.1-i*.3,.135,.2,RED,.13)
    cyl(1.55,-.2,0,.33,.9,'#cfd3d2'); cyl(1.55,.6,0,.33,.9,'#cfd3d2'); box(-.9,-1.0,0,.7,.5,.4,CREAM); star(0,-.78,.95,.2,.05,mat(RED,.3,noise=0))
def blokovi(lit=0,h=3):
    for x,y,k in((0,.7,h),(1.1,-.4,h*.72),(-1.2,-.2,h*.55)):
        box(x,y,0,.8,.8,k,'#c6bfae'); windows(x,y,.1,.8,.8,k-.2,int(k*3.6),4,lit=lit)
        for r in range(int(k*3.6)): box(x,y-.44,.1+(k-.2)/int(k*3.6)*r,.7,.09,.05,'#e2dccb')
        box(x,y,k,.3,.3,.18,DCONC)
def genex():
    for y,h in((-.55,4.6),(.55,5.2)):
        box(0,y,0,.8,.7,h,CONC,bev=.06); 
        for r in range(int(h*4)): box(-.41,y,.2+r*.24,.03,.5,.11,GLASS)
        for r in range(int(h*4)): 
            if y<0: box(0,y-.36,.2+r*.24,.55,.03,.11,GLASS)
        cyl(0,y+(.42 if y<0 else -.42),0,.2,h+.25,DCONC)
    box(0,0,3.9,.7,1.2,.5,CONC); box(-.36,0,4.0,.03,.9,.3,GLASS); cyl(0,.35,5.2,.3,.12,DCONC); cyl(0,.35,5.32,.55,.38,CONC,n=28); cyl(0,.35,5.42,.57,.16,GLASS,n=28); cyl(0,.35,5.7,.02,.9,STEEL)
def avala():
    for a in(90,210,330): bar((.75*math.cos(math.radians(a)),.75*math.sin(math.radians(a)),0),(0,0,1.7),.11,CONC)
    cyl(0,0,1.4,.17,2.7,CONC,.12,n=3,smooth=False); cyl(0,0,3.9,.2,.25,DCONC,.48,n=24); cyl(0,0,4.15,.5,.22,GLASS,n=24); cyl(0,0,4.37,.5,.1,CREAM,.25,n=24); cyl(0,0,4.45,.07,.9,RED,.05); cyl(0,0,5.35,.05,.7,'#eeeeea',.02)
def makedonium():
    cyl(0,0,0,1.7,.16,DCONC,1.5); w=mat('#efece2',.6,noise=.05)
    for k in range(8):
        a=k*math.pi/4; bar((1.15*math.cos(a),1.15*math.sin(a),.1),(.7*math.cos(a),.7*math.sin(a),.8),.12,w)
    ball(0,0,1.5,1.05,w,sz=.92,sub=4)
    for e,n in((-.25,8),(.45,6)):
        for k in range(n):
            a=2*math.pi*k/n+(.39 if e>0 else 0); r=1.02; 
            x,y,z=r*math.cos(a)*math.cos(e),r*math.sin(a)*math.cos(e),1.5+r*.92*math.sin(e)
            d=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))); p=Vector((x,y,z)); q=p+d*.24
            bar(p-d*.1,q,.3,w,n=20); bar(q,q+d*.02,.21,mat(['#c4231f','#e0a02c','#2f6fb0'][k%3],.2,noise=0),n=20)
    cyl(0,0,2.35,.3,.18,w)
def miners():
    """Bogdanovic's miners' monument, Kosovska Mitrovica"""
    slab([(1.6*math.cos(k*.52),1.6*math.sin(k*.52)) for k in range(12)],0,.15,'#8d8a74')
    for x in(-.62,.62): cyl(x,0,.1,.3,2.2,CONC,.36,n=16); cyl(x,0,2.1,.36,.18,DCONC,.42,n=16)
    prism([(-1.25,2.5),(-1.0,2.28),(1.0,2.28),(1.25,2.5),(1.25,2.95),(1.05,2.95),(.85,2.7),(-.85,2.7),(-1.05,2.95),(-1.25,2.95)],-.42,.42,'#a9a08a')
def sutjeska():
    w=mat('#e6e1d3',.6,noise=.08); slab([(-1.8,-1),(1.8,-1),(1.8,1),(-1.8,1)],0,.1,'#7f8a55')
    for s in(-1,1):
        for i,(x,h,b) in enumerate(((.42,2.7,.5),(.85,2.1,.45),(1.25,1.4,.4))):
            pr=[(s*x-s*.18,0),(s*(x+.28),0),(s*(x+.62),h*.62),(s*(x+.4),h),(s*(x+.12),h*.8),(s*(x+.02),h*.4)]
            prism(pr,-.3+i*.06,.3-i*.06,w); prism([(p*1.0,q*.92+.03) for p,q in pr],-.34+i*.06,-.3+i*.06,'#c9c3b2')
def podgaric():
    w=mat('#dcd7ca',.5,noise=.08); cyl(0,.1,0,.35,.6,CONC,.22); 
    for s in(-1,1): prism([(s*.2,.7),(s*1.0,1.0),(s*1.95,1.95),(s*1.75,1.35),(s*1.9,1.2),(s*1.5,.95),(s*1.6,.75),(s*1.1,.68),(s*.9,.5),(s*.2,.45)],-.16,.16,w)
    o=cyl(0,0,-.2,.42,.4,w,n=28); o.data.transform(Matrix.Rotation(math.pi/2,4,'X')); o.data.transform(Matrix.Translation((0,0,.95)))
    o=cyl(0,0,.2,.26,.04,mat('#c9d2d6',.15,.9,noise=0),n=28); o.data.transform(Matrix.Rotation(math.pi/2,4,'X')); o.data.transform(Matrix.Translation((0,0,.95)))
def starimost():
    st='#d6cbb0'; pts=[]
    for k in range(21): a=math.pi*k/20; pts.append((-1.0*math.cos(a),.25+1.0*math.sin(a)))
    out=[(1.9,0),(1.9,1.05),(0,1.52),(-1.9,1.05),(-1.9,0),(-1.0,0)]
    prism(pts+[(1.0,0)]+out,-.22,.22,st)
    prism([(1.9,1.05),(0,1.52),(-1.9,1.05),(-1.9,1.15),(0,1.63),(1.9,1.15)],-.25,-.19,'#bfb292')
    for s in(-1,1): box(s*2.1,0,0,.75,.85,1.0,'#a89a78'); box(s*2.15,.35,1.0,.55,.55,1.0,st); roof(s*2.15,.35,2.0,.62,.62,.35,'#7d7a72'); box(s*2.15,.06,1.4,.12,.02,.25,DARK)
    box(0,0,-.02,2.0,2.4,.05,mat('#2f9a93',.15,noise=.1))
def petrovaradin():
    slab([(-1.8,-1.1),(1.8,-1.1),(2.0,1),(-2.0,1)],0,.75,'#a8694a'); slab([(-1.7,-1.0),(1.7,-1.0),(1.9,.95),(-1.9,.95)],.75,.8,'#8a9a4a')
    box(.55,.35,.8,1.9,.5,.5,CREAM); windows(.55,.35,.85,1.9,.5,.4,2,8); roof(.55,.35,1.3,.6,2.0,.35,ROOF,90)
    box(-.95,-.3,.8,.55,.55,1.15,'#efe8d8'); 
    for a in(0,-90):
        with at(-.95,-.3,1.6,a): o=cyl(0,0,.28,.2,.02,mat('#fffdf2',noise=0),n=24); o.data.transform(Matrix.Rotation(math.pi/2,4,'X')); bar((0,-.31,0),(0,-.31,.14),.013,DARK); bar((0,-.31,0),(.1,-.31,.02),.013,DARK)
    cyl(-.95,-.3,1.95,.42,.4,'#5d4a3a',.12,n=4,smooth=False); cyl(-.95,-.3,2.35,.1,.2,CREAM); cyl(-.95,-.3,2.55,.12,.25,'#5d4a3a',0,n=8)
def dubrovnik():
    st='#ddd2b8'; ball(0,.1,-.25,1.9,'#b5ab92',sz=.35,sy=.8)
    P=[(-1.5,-.7),(-.3,-1.1),(1.1,-.9),(1.6,.1),(.9,.95),(-.9,.95),(-1.65,.2)]
    for i,p in enumerate(P):
        q=P[(i+1)%7]; L=math.dist(p,q); a=math.degrees(math.atan2(q[1]-p[1],q[0]-p[0])); box((p[0]+q[0])/2,(p[1]+q[1])/2,0,L,.16,.85,st,rz=a)
        for k in range(int(L/.16)): t=(k+.5)/int(L/.16); box(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,.85,.08,.17,.08,st,rz=a)
        cyl(*p,0,.24,1.12,st,.21); cyl(*p,1.12,.25,.1,'#cbbf9f')
    r=random.Random(3)
    for a in range(-4,5):
        for b in range(-2,3):
            x,y=a*.3,b*.34
            if (x/1.35)**2+(y/.8)**2<1: h=r.uniform(.5,.8); box(x,y,0,.24,.27,h,'#ece2ca'); roof(x,y,h,.28,.31,.16,r.choice([ROOF,'#c25a35','#a84024']))
    box(.3,.1,0,.2,.2,1.5,st); ball(.3,.1,1.5,.12,'#6f8f86'); cyl(-.9,.95,0,.36,1.5,st,.33)
def svetistefan():
    ball(0,0,-.35,1.62,'#b3a383',sz=.4); ball(.25,.15,-.3,1.45,'#6f7d3c',sz=.42); r=random.Random(5)
    for k in range(34):
        a=k*2.4; d=.21*math.sqrt(k); x,y=d*math.cos(a),d*math.sin(a); z=.38-.24*d*d*.7; h=r.uniform(.2,.36); w=r.uniform(.2,.3)
        box(x,y,z-.2,w,w*1.1,h+.2,r.choice(['#d9c9a5','#e3d6b8','#c9b78e'])); roof(x,y,z+h,w+.05,w*1.1+.05,.13,r.choice([ROOF,'#c25a35']),r.choice([0,90]))
    with at(1.0,-1.0,0,-45): box(.5,0,-.02,1.5,.3,.12,'#e3cf9c')
def ljubljana():
    """Republic Square towers"""
    box(0,0,0,3.2,2.2,.1,'#c9c2b2')
    for x,rz in((-.75,0),(.85,180)):
        with at(x,.3,0,rz):
            slab([(-.5,-.45),(.5,-.45),(.5,.15),(0,.55),(-.5,.15)],.1,2.7,'#8c8f8e')
            for r in range(12): slab([(-.52,-.47),(.52,-.47),(.52,.16),(0,.58),(-.52,.16)],.3+r*.2,.38+r*.2,GLASS)
            slab([(-.6,-.55),(.6,-.55),(.6,.2),(0,.68),(-.6,.2)],2.5,2.85,'#6e5f4a')
    box(0,-.9,.1,.5,.3,.55,'#4e4a40')
def triglav():
    pass
def tank(x=0,y=0,rz=0):
    with at(x,y,0,rz):
        g='#59633c'; prism([(-.95,.15),(-.75,.42),(.8,.42),(.95,.25),(.85,.1),(-.8,.1)],-.42,.42,g)
        for s in(-.42,.42):
            prism([(-.92,.2),(-.75,.03),(.75,.03),(.92,.2),(.8,.32),(-.8,.32)],s-.1,s+.1,DARK)
            for k in range(5):
                with at(-.6+k*.3,s*1.24,.17): o=cyl(0,0,-.02,.12,.04,'#3f4729',n=12); o.data.transform(Matrix.Rotation(math.pi/2,4,'X'))
        ball(-.05,0,.45,.4,g,sz=.55); bar((-.3,0,.56),(-1.35,0,.62),.04,g); star(0,-.41,.55,.1,.03,mat(RED,noise=0))
def bus(x=0,y=0,rz=0,c='#c9372c'):
    with at(x,y,0,rz):
        box(0,0,.18,2.2,.62,.75,mat(c,.3,noise=0),bev=.07); box(0,0,.55,2.22,.64,.27,mat(GLASS,.1,noise=0)); box(0,0,.93,2.0,.5,.04,CREAM); box(0,0,.42,2.23,.645,.06,mat(CREAM,noise=0))
        for sx in(-.7,.7):
            for s in(-.3,.3):
                with at(sx,s,.18): o=cyl(0,0,-.05,.17,.1,DARK,n=16); o.data.transform(Matrix.Rotation(math.pi/2,4,'X'))
def loco(x=0,y=0,rz=0):
    """Blue Train: diesel + car"""
    b=mat('#1d4b93',.3,noise=0)
    with at(x,y,0,rz):
        for cx,n in((-1.25,0),(1.15,1),(3.35,1)):
            box(cx,0,.2,2.0,.56,.68,b,bev=.06); box(cx,0,.88,1.9,.46,.07,'#9aa0a6',bev=.03); box(cx,0,.5,2.01,.575,.05,mat(GOLD,.3,.5,noise=0))
            if n: 
                for k in range(6): box(cx-.8+k*.32,0,.58,.2,.58,.2,mat('#cfe0ea',.1,noise=0))
            else: box(cx-.95,0,.6,.16,.5,.2,mat(GLASS,.1,noise=0)); box(cx+.1,0,.58,.9,.58,.16,'#12305f'); star(cx-1.03,0,.42,.13,.03,mat(RED,noise=0),90)
            for sx in(-.7,-.4,.4,.7):
                for s in(-.24,.24):
                    with at(cx+sx,s,.13): o=cyl(0,0,-.03,.13,.06,DARK,n=12); o.data.transform(Matrix.Rotation(math.pi/2,4,'X'))
def galeb(rz=0):
    """School ship Galeb"""
    with at(0,0,0,rz):
        def hull(z0,z1,w,c,l=0): slab([(-3+l,0),(-2.1,-w*.8),(-1,-w),(2.2,-w),(2.8,-w*.6),(2.8,w*.6),(2.2,w),(-1,w),(-2.1,w*.8)],z0,z1,c)
        hull(-.2,.12,.5,'#8d2a22'); hull(.12,.62,.54,mat('#f3f1ea',.4,noise=.02)); hull(.62,.66,.52,'#b98c52'); slab([(-2.9,0),(-2.1,-.42),(-1.4,-.5),(-1.4,.5),(-2.1,.42)],.62,.85,'#f3f1ea')
        for z,a,b,w in((.66,-1.1,2.0,.4),(.95,-.9,1.3,.36),(1.24,-.75,.2,.3)):
            box((a+b)/2,0,z,b-a,w*2,.27,'#f3f1ea')
            for k in range(int((b-a)/.2)): box(a+.1+k*.2,-w-.003,z+.1,.1,.01,.1,GLASS)
            box(a-.003,0,z+.1,.01,w*1.6,.1,GLASS)
        cyl(.55,0,1.2,.2,.65,mat('#e8e6df'),.18); cyl(.55,0,1.62,.19,.12,mat('#c4231f',noise=0)); star(.55,-.2,1.5,.08,.03,mat(RED,noise=0))
        bar((-1.5,0,.8),(-1.5,0,2.4),.025,WOOD); bar((1.7,0,.9),(1.7,0,2.3),.025,WOOD); bar((-1.5,0,2.3),(1.7,0,2.2),.007,DARK)
        with at(2.75,0,.6): flag(0,0,0,.6,.6,0)
def jat(rz=0):
    with at(0,0,0,rz):
        w=mat('#f4f3ee',.3,noise=0); r=mat('#b8232a',.3,noise=0); o=cyl(0,0,-1.6,.2,3.0,w); o.data.transform(Matrix.Rotation(math.pi/2,4,'Y')); ball(-1.6,0,0,.2,w,sx=1.8); o=cyl(0,0,1.4,.2,.7,w,.06); o.data.transform(Matrix.Rotation(math.pi/2,4,'Y'))
        box(-.1,-.0,.02,2.9,.404,.05,'#22406f')
        for s in(-1,1): slab([(-.3,s*.12),(.3,s*.12),(.95,s*1.65),(.7,s*1.65)][::s],-.08,-.03,'#d5d8da'); slab([(1.7,0),(2.05,0),(2.2,s*.6),(2.02,s*.6)][::s],.85,.89,w); o=cyl(0,0,1.0,.09,.6,'#c9ccd0'); o.data.transform(Matrix.Rotation(math.pi/2,4,'Y')); o.data.transform(Matrix.Translation((0,s*.3,.05)))
        prism([(1.45,.15),(2.0,.15),(2.15,.88),(1.85,.88)],-.025,.025,r)
def crane():
    y=mat('#e0a21f',noise=.05)
    for a,b in((-.1,-.1),(.1,-.1),(.1,.1),(-.1,.1)): bar((a,b,0),(a,b,3),.02,y)
    for k in range(10): bar((-.1,-.1,k*.3),(.1,-.1,k*.3+.3),.014,y); bar((-.1,.1,k*.3),(-.1,-.1,k*.3+.3),.014,y)
    box(0,0,3,.28,.28,.25,y); box(-.7,0,3.2,2.6,.1,.1,y); box(.85,0,2.95,.3,.25,.3,DCONC); bar((0,0,3.75),(-1.9,0,3.3),.01,DARK); bar((0,0,3.75),(.8,0,3.3),.01,DARK); bar((0,0,3.2),(0,0,3.75),.03,y); bar((-1.6,0,3.2),(-1.6,0,1.9),.008,DARK); box(-1.6,0,1.75,.5,.3,.14,CONC)
    box(-1.4,0,0,1.3,1.0,1.1,'#aaa392'); windows(-1.4,0,.1,1.3,1.0,.95,3,5,DARK)
    for a in(-.55,0,.55):
        for b in(-.4,.4): box(-1.4+a,b,1.1,.09,.09,.35,'#aaa392')
def petrol(queue=True):
    box(0,0,0,2.6,1.6,.06,TAR); box(0,.1,1.05,2.0,1.1,.12,'#f0eadb'); box(0,.1,1.02,2.04,1.14,.08,mat('#1f62ad',noise=0))
    for x in(-.75,.75): cyl(x,.1,0,.05,1.05,'#f0eadb'); box(x,.4,.06,.22,.16,.5,mat(RED,noise=0)); box(x,.31,.38,.15,.02,.12,'#f4f1e4')
    box(.1,1.0,0,1.5,.5,.8,CREAM); windows(.1,1.0,.15,1.5,.5,.5,1,4)
def oldhouse(c='#e9dfc8',x=0,y=0,rz=0,s=1,r=ROOF):
    with at(x,y,0,rz,s): box(0,0,0,1.1,1.3,.8,c); roof(0,0,.8,1.3,1.5,.5,r); windows(0,0,.15,1.1,1.3,.5,1,3,'#4a5a5c'); box(.25,.2,.9,.14,.14,.55,'#a05a40')
def ruin():
    for x,y,h in((-.8,0,.7),(.4,.5,.45),(.9,-.4,.6)): 
        box(x,y,0,.7,.1,h,'#d8ccb0',rz=8); box(x-.3,y-.35,0,.1,.7,h*.6,'#d0c3a4',rz=8)
    r=random.Random(2)
    for _ in range(60): box(r.uniform(-1.4,1.4),r.uniform(-1,1),0,r.uniform(.08,.3),r.uniform(.08,.25),r.uniform(.04,.2),r.choice(['#d8ccb0','#b04a2c','#a99c80','#7a4a24']),rz=r.uniform(0,90))
def tree(x=0,y=0,s=1,c='#4d6e2b',con=False):
    q=random.Random(f'{x:.2f}{y:.2f}'); r,g,b=[int(c[i:i+2],16) for i in(1,3,5)]; sh=lambda k:mat('#%02x%02x%02x'%tuple(min(255,int(v*k)) for v in(r,g,b)),.95,noise=.12,scale=9)
    cyl(x,y,0,.055*s,.5*s,WOOD,.035*s,n=8)
    if con:                                   # spruce: overlapping skirts, slightly turned and uneven
        for k in range(6): cyl(x+q.uniform(-.012,.012)*s,y+q.uniform(-.012,.012)*s,(.18+k*.2)*s,(.36-k*.052)*s,.30*s,sh(.82+.07*k),.03*s if k<5 else 0,n=9,smooth=False)
        return
    for k in range(15):                       # crown of leaf clumps, light on top
        a=k*2.4; h=(k+.5)/15; d=.27*math.sqrt(max(.02,1-(2*h-1)**2)); o=ball(x+d*math.cos(a)*s,y+d*math.sin(a)*s,(.58+h*.5)*s,q.uniform(.15,.2)*s,sh(.74+.42*h+q.uniform(-.06,.06)),sub=2)
        for p in o.data.polygons: p.use_smooth=False

def relay():
    person(0,0,0,2.4,'#f3f1ea','#2b4f91',arm=1,rz=-20); bar((.3,-.1,1.42),(.34,-.13,1.85),.05,mat(GOLD,.2,.8,noise=0)); star(.35,-.13,1.98,.13,.04,mat(RED,noise=0))
def dam():
    prism([(-.3,0),(.45,0),(.1,1.1),(-.25,1.1)],-1.8,1.8,CONC)
    for k in range(7): box(-.32,-1.4+k*.47,.15,.12,.2,.8,'#d9ecf0')
    box(-.75,0,0,.5,2.6,.4,CREAM); windows(-.75,0,.05,.5,2.6,.3,1,2); box(.9,0,.75,1.2,3.6,.05,mat('#2f7fa6',.1,noise=.1))
def wheels(xs,ys,r=.17,c='#d8d8d8'):
    for sx in xs:
        for sy in(-ys,ys):
            with at(sx,sy,r):
                o=cyl(0,0,-.05,r,.1,DARK,n=18); o.data.transform(Matrix.Rotation(math.pi/2,4,'X')); o=cyl(0,0,-.056,r*.5,.112,c,n=14); o.data.transform(Matrix.Rotation(math.pi/2,4,'X'))
def yugo(c='#c9372c',rz=0,x=0,y=0,z=0):
    """Yugo 45: a square little hatchback, nose towards -x"""
    with at(x,y,z,rz):
        q=mat(c,.28,noise=0); g=mat(GLASS,.1,noise=0)
        o=prism([(-.84,.2),(-.86,.46),(-.8,.54),(-.36,.6),(-.08,.93),(.6,.95),(.78,.62),(.82,.5),(.82,.2)],-.34,.34,q); d=o.modifiers.new('b','BEVEL'); d.width=.035; d.segments=2
        prism([(-.27,.62),(-.05,.87),(.2,.88),(.2,.62)],-.35,.35,g); prism([(.25,.62),(.25,.88),(.54,.89),(.66,.62)],-.35,.35,g); prism([(-.37,.63),(-.11,.92),(-.08,.92),(-.33,.63)],-.28,.28,g)
        wheels((-.52,.5),.32,.165,'#b8bcc0'); box(-.86,0,.24,.07,.7,.1,DARK); box(.83,0,.24,.07,.7,.1,DARK); box(-.845,0,.37,.03,.5,.08,DARK)
        for sy in(-.22,.22): box(-.865,sy,.375,.02,.13,.075,mat('#fff6d8',.1,noise=0))
        for sy in(-.36,.36): box(0,sy,.36,1.5,.012,.03,DARK)
def truck(c='#e9dfc8',rz=0,x=0,y=0,load='#f3f1ea'):
    with at(x,y,0,rz):
        box(-1.0,0,.22,.55,.7,.75,mat(c,.3,noise=0),bev=.05); box(-1.28,0,.6,.02,.58,.28,mat(GLASS,.1,noise=0)); box(-1.0,0,.6,.35,.72,.26,mat(GLASS,.1,noise=0)); box(.15,0,.22,1.7,.6,.1,DARK); box(.18,0,.32,1.65,.74,.85,load,bev=.02); wheels((-1.0,.35,.75),.33,.19)
def holiday():
    """the yellow hotel in Sarajevo, built for the Olympics"""
    box(0,0,0,2.3,2.0,.45,'#e8dcc0'); windows(0,0,.1,2.3,2.0,.3,1,9); 
    for i,(sx,h) in enumerate(((1.75,1.7),(1.2,2.15))): box(0,0,.45,sx,sx*.86,h-.45,mat('#e8b41c',.6)); windows(0,0,.5,sx,sx*.86,h-.6,5+i,7-i,'#5a4326')
    box(0,0,2.15,1.28,1.1,.1,'#8a5a1c')
    for i,c in enumerate((RED,'#f3f1ea','#2f6fb0')): flag(-1.2+i*.32,-1.25,0,1.0,.75,-45,(c,c,c),False)
def shop(empty=True):
    box(0,.4,0,2.6,1.4,1.25,'#d9cba6'); box(0,.4,1.25,2.75,1.55,.12,'#a89468'); box(0,-.32,.2,2.2,.03,.68,mat(GLASS,.1,noise=0)); box(0,-.36,.98,2.3,.05,.24,mat(RED,noise=0)); 
    for k in range(5): box(-.72+k*.36,-.40,1.03,.22,.02,.13,mat('#f3efe2',noise=0))
    for k in range(3): box(-.7+k*.7,-.35,.32,.5,.02,.03,'#e6d6a8')
