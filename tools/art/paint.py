"""Paints the ground and the sea as seen from above. Used by terrain.py."""
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc, distance_transform_edt as edt
T=4096
def rgb(h): return np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
def noise(rng,s):
    n=max(4,int(T/s)); a=gf(rng.normal(0,1,(n,n)),1,mode='wrap'); a/=a.std()
    return np.asarray(Image.fromarray(a.astype('float32')).resize((T,T),Image.BICUBIC))
def smooth(q,it=3):
    q=np.array(q,float)
    for _ in range(it):
        a=.75*q[:-1]+.25*q[1:]; b=.25*q[:-1]+.75*q[1:]; q=np.concatenate([q[:1],np.stack([a,b],1).reshape(-1,2),q[-1:]])
    return q
def ground(H,L,O,Q,R,rivers,PTS,k,season,out):
    rng=np.random.default_rng(1974); g=(np.arange(T)+.5)/T*2*R-R; X,Y=np.meshgrid(g,g); K=np.cos(np.radians(44))*10
    n1,n2,n3,n4=noise(rng,60),noise(rng,60),noise(rng,9),noise(rng,200); wx,wy=X+n1*.10,Y+n2*.10
    up=lambda A,s,o: mc(A.astype('float32'),[(wy+R+o)*s,(wx+R+o)*s],order=1,mode='nearest')
    h=up(np.maximum(H,0),1,0)+n3*14; land=mc(L.astype('float32'),[(Y+R+.5)*Q,(X+R+.5)*Q],order=1,mode='nearest')/255; o=mc(O,[(Y+R+.5)*Q,(X+R+.5)*Q],order=0,mode='nearest')
    c=np.zeros((T,T,3)); A=lambda m,col: c.__iadd__((col-c)*np.clip(m,0,1)[...,None])
    st=lambda a,b,v: np.clip((v-a)/(b-a),0,1)
    WI,AU=season=='winter',season=='autumn'
    # fields: long strips inside each unit square, every square turned its own way
    tx,ty=np.floor(wx).astype(int),np.floor(wy).astype(int); th=((tx*73856093)^(ty*19349663))&0xffff; r1=(th%997)/997; fx,fy=wx-tx,wy-ty
    turn=(th>>4)%2; u=np.where(turn,fx,fy); w=np.where(turn,fy,fx); nst=2+(th>>7)%3; si=np.floor(u*nst); r2=((th*31+si.astype(int)*7919)%1009)/1009
    pal=['#7a8f3f','#94a04a','#c9ab4b','#b98f45','#8d6b3e','#5d7a34','#a8b058']
    if AU: pal=['#8f8a42','#a08a48','#b08a45','#8a653c','#76583a','#7a7a3a','#b59a55']
    ix=np.searchsorted([.2,.4,.6,.74,.84,.93],r2); F=np.array([rgb(x) for x in pal])[ix]
    furrow=np.sin(w*70+n1)*.5+.5; F=F*(1+(furrow-.5)[...,None]*.09); c[:]=F
    edge=np.minimum(np.minimum(fx,1-fx),np.minimum(fy,1-fy)); se=np.minimum(u*nst-si,1-(u*nst-si))/nst
    A((1-st(.0,.045,edge))*.55,rgb('#5f6a30' if not AU else '#6f5a2c')); A((1-st(0,.02,se))*.30,rgb('#6f7038'))
    A(st(190,300,h),np.where((r1<.55)[...,None],rgb('#87904a' if AU else '#7f9643'),rgb('#7f7a3c' if AU else '#5f7d36')))
    wood=rgb('#4f6e32')
    if AU: wood=np.where((n1+n3*.6>.75)[...,None],rgb('#a35e2a'),np.where((n2+n3*.6>.6)[...,None],rgb('#b08a34'),np.where((n1<-.3)[...,None],rgb('#5a6b34'),rgb('#7a6a32'))))
    A(st(430,620,h+n4*60),wood)
    A(st(1280,1500,h+n4*60)*.95,rgb('#94905f')); A(st(1750,1950,h),rgb('#a9a38d')); A(st(2050,2250,h+n3*40),rgb('#eef0f2'))
    seam=(land<.5); dl=edt(~seam)*(2*R/T); ds=edt(seam)*(2*R/T)
    karst=(1-st(1.2,2.6,dl+n2*.35))*st(90,170,h); A(karst*.92,np.where((n1>.2)[...,None],rgb('#a39d86'),rgb('#bcb59c'))); A(karst*st(.7,1.1,n3)*.7,rgb('#6f7a45'))
    A((1-st(.10,.28,dl)),rgb('#e3d4a4'))
    # neighbours: pale paper, only relief
    fr=gf((o==0).astype(float),3); fc=np.where((h>1650)[...,None],rgb('#e6e1d0'),np.where((h>600)[...,None],rgb('#aaa58a'),rgb('#bdb595'))); A(st(.35,.65,fr),fc)
    c*=(1+n3*.028+n4*.035)[...,None]
    if WI:
        cont=st(3.0,9,dl)                               # the coast stays bare, the inland is white
        sn=np.clip(cont*(.78+n4*.22+n1*.12)+st(500,1100,h)*st(.8,2.2,dl),0,1); sn*=1-.5*(1-st(0,.045,edge))*(h<300); sn*=1-.8*fr*(1-st(900,1500,h)); A(np.clip(sn,0,.93),rgb('#eef2f6'))
    S=2; im=Image.new('L',(T*S//2,T*S//2),0); D=ImageDraw.Draw(im); P=lambda q,z:[((x+R)/(2*R)*z,(y+R)/(2*R)*z) for x,y in q]
    def lines(items,scale=1):
        z=T; m=Image.new('L',(z,z),0); d=ImageDraw.Draw(m)
        for q,wd in items:
            p=P(q,z); wp=wd*scale*z/(2*R); d.line(p,fill=255,width=max(1,round(wp)),joint='curve')
            for a in(p[0],p[-1]): d.ellipse([a[0]-wp/2,a[1]-wp/2,a[0]+wp/2,a[1]+wp/2],fill=255)
        return gf(np.asarray(m,float)/255,1.0)
    big={'Danube':.62,'Donau':.62,'Sava':.42,'Tisa':.38,'Tisza':.38,'Drava':.36,'Drau':.30}
    rv=[(smooth(q),big.get(nm,.23)) for nm,q in rivers]; bank=lines([(q,w+.20) for q,w in rv]); wat=lines(rv)
    A(bank*.55*(land>.5),rgb('#d5d3cc' if WI else '#6d7f43')); 
    def xy(p): return ((p[0]-18.2)*K,(p[1]-44)*10)
    ro=[(smooth([xy(p) for p in PTS['paths'][n]]),.13) for n in('road','road2') if n in PTS['paths']]; A(lines(ro,1.5)*.5*(land>.5),rgb('#5d5a45')); A(lines(ro,.8)*.95*(land>.5),rgb('#d9cfae'))
    ra=[(smooth([xy(p) for p in PTS['paths'][n]]),.09) for n in('train','bar') if n in PTS['paths']]; A(lines(ra,1.2)*.75*(land>.5),rgb('#4f4238'))
    A(wat,rgb('#8fb2c4' if WI else '#3f8fb0')); core=lines(rv,.5); A(core*.5,rgb('#7ba3ba' if WI else '#2f7da3'))
    rough=.95-.62*wat
    def save(a,n): Image.fromarray(np.clip(a,0,255).astype('uint8')[::-1]).save(f'{out}/{n}.png'); return f'{out}/{n}.png'
    G=(save(c,'ground'),save(rough*255,'ground_r'))
    c=np.zeros((T,T,3)); c[:]=rgb('#1c5f86'); A=lambda m,col: c.__iadd__((col-c)*np.clip(m,0,1)[...,None])
    if WI: c[:]=rgb('#2a5a74')
    d=ds+n1*.22; A((1-st(.0,6,d))*.45,rgb('#2d7fa3')); A((1-st(.0,1.7,d))*.75,rgb('#3fa3b5')); A((1-st(.0,.55,d))*.75,rgb('#8fd0c4')); c*=(1+n4*.05+n3*.02)[...,None]
    return G,(save(c,'sea'),save(np.full((T,T),.20)*255+n3*12,'sea_r'))
